import fs from "fs/promises";
import path from "path";
// @ts-ignore
import PDFParser from "pdf2json";
import prisma from "@/lib/prisma";
import { generateLocalEmbedding } from "./local-runtime";

export interface ProcessedChunk {
  chunkIndex: number;
  pageNumber: number;
  content: string;
  tokenCount: number;
  embedding: number[];
}

export interface IngestionResult {
  materialId: string;
  totalChunks: number;
  fileType: string;
  success: boolean;
  error?: string;
}

/**
 * Clean and normalize text extracted from documents
 */
export function cleanDocumentText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\t ]+/g, " ") // normalize spacing
    .replace(/\n{3,}/g, "\n\n") // collapse multiple linebreaks
    .trim();
}

/**
 * Semantic chunking with context preservation
 * Groups sentences into coherent conceptual sections (400-750 characters)
 * with an overlap window of ~100 characters so boundary context is preserved.
 */
export function semanticChunk(
  text: string,
  pageNumber: number = 1,
  chunkTargetSize: number = 650,
  chunkOverlap: number = 120
): Array<{ content: string; pageNumber: number }> {
  const cleaned = cleanDocumentText(text);
  if (!cleaned) return [];

  // Split into paragraphs or major concept boundaries
  const paragraphs = cleaned.split(/\n\n+/);
  const rawSegments: string[] = [];

  for (const para of paragraphs) {
    if (para.length > chunkTargetSize) {
      // Split large paragraphs by sentence boundary
      const sentences = para.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [para];
      rawSegments.push(...sentences.map((s) => s.trim()).filter(Boolean));
    } else if (para.trim()) {
      rawSegments.push(para.trim());
    }
  }

  const chunks: Array<{ content: string; pageNumber: number }> = [];
  let currentChunk = "";

  for (const segment of rawSegments) {
    if (!currentChunk) {
      currentChunk = segment;
      continue;
    }

    if (currentChunk.length + segment.length + 1 <= chunkTargetSize) {
      currentChunk += " " + segment;
    } else {
      chunks.push({
        content: currentChunk.trim(),
        pageNumber,
      });

      // Retain semantic overlap from the tail of current chunk
      const words = currentChunk.split(/\s+/);
      const overlapWords = words.slice(-Math.min(words.length, 16)).join(" ");
      currentChunk = overlapWords + " " + segment;
    }
  }

  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      pageNumber,
    });
  }

  return chunks;
}

/**
 * Extract raw text and pages from files (PDF, TXT, DOCX, etc.)
 */
export async function extractTextFromFile(
  absolutePath: string,
  fileType: string
): Promise<Array<{ text: string; pageNumber: number }>> {
  const normalizedType = fileType.toLowerCase().replace(".", "");

  if (normalizedType === "pdf") {
    return new Promise((resolve) => {
      const pdfParser = new PDFParser();
      const pages: Array<{ text: string; pageNumber: number }> = [];

      pdfParser.on("pdfParser_dataReady", (pdfData: any) => {
        try {
          if (pdfData && pdfData.Pages) {
            pdfData.Pages.forEach((p: any, idx: number) => {
              const pageTexts = (p.Texts || [])
                .map((t: any) => {
                  try {
                    return decodeURIComponent(t.R[0].T);
                  } catch {
                    return t.R[0].T;
                  }
                })
                .join(" ");
              if (pageTexts.trim()) {
                pages.push({
                  text: cleanDocumentText(pageTexts),
                  pageNumber: idx + 1,
                });
              }
            });
          }
          resolve(pages);
        } catch {
          resolve([]);
        }
      });

      pdfParser.on("pdfParser_dataError", (errData: any) => {
        console.warn(`[PDF Parser] Error reading ${absolutePath}:`, errData);
        resolve([]);
      });

      pdfParser.loadPDF(absolutePath);
    });
  }

  // Plain text / markdown / code
  if (["txt", "md", "json", "csv"].includes(normalizedType)) {
    try {
      const content = await fs.readFile(absolutePath, "utf-8");
      return [{ text: cleanDocumentText(content), pageNumber: 1 }];
    } catch {
      return [];
    }
  }

  // Fallback for docx or other formats
  try {
    const content = await fs.readFile(absolutePath, "utf-8");
    return [{ text: cleanDocumentText(content), pageNumber: 1 }];
  } catch {
    return [];
  }
}

/**
 * End-to-end ingestion pipeline:
 * Document -> Text Extraction -> Semantic Chunking -> Local nomic-embed-text -> Vector DB
 */
export async function ingestDocumentForRAG(
  materialId: string
): Promise<IngestionResult> {
  console.log(`[RAG] Document received for ingestion: ${materialId}`);

  try {
    const material = await prisma.material.findUnique({
      where: { id: materialId },
    });

    if (!material) {
      throw new Error(`Material with ID ${materialId} not found.`);
    }

    // Resolve file path on disk
    let relativePath = material.fileUrl;
    if (relativePath.startsWith("/")) relativePath = relativePath.slice(1);
    const diskPath = path.join(process.cwd(), "public", relativePath);

    console.log(`[RAG] Extracting text from: ${diskPath} (${material.fileType})`);
    const pages = await extractTextFromFile(diskPath, material.fileType);

    if (!pages || pages.length === 0) {
      console.warn(`[RAG] No text extractable from material ${material.fileName}`);
      return {
        materialId,
        totalChunks: 0,
        fileType: material.fileType,
        success: false,
        error: "No extractable text found in document.",
      };
    }

    // Perform semantic chunking across all pages
    const allChunks: Array<{ content: string; pageNumber: number }> = [];
    for (const page of pages) {
      const chunks = semanticChunk(page.text, page.pageNumber);
      allChunks.push(...chunks);
    }

    console.log(`[RAG] Chunks created: ${allChunks.length}`);

    // Clean existing chunks for this material (idempotent ingestion)
    await prisma.documentChunk.deleteMany({
      where: { materialId },
    });

    // Generate local embeddings and write to database
    let createdCount = 0;
    for (let i = 0; i < allChunks.length; i++) {
      const item = allChunks[i];
      const embedding = await generateLocalEmbedding(item.content);

      await prisma.documentChunk.create({
        data: {
          materialId: material.id,
          chunkIndex: i,
          pageNumber: item.pageNumber,
          content: item.content,
          embedding: JSON.stringify(embedding),
          tokenCount: Math.ceil(item.content.length / 4),
        },
      });
      createdCount++;
    }

    console.log(`[RAG] Embeddings generated & vector stored: ${createdCount} chunks for ${material.title}`);

    return {
      materialId,
      totalChunks: createdCount,
      fileType: material.fileType,
      success: true,
    };
  } catch (error: any) {
    console.error(`[RAG] Document ingestion error for ${materialId}:`, error);
    return {
      materialId,
      totalChunks: 0,
      fileType: "unknown",
      success: false,
      error: error.message || "Failed to process document.",
    };
  }
}
