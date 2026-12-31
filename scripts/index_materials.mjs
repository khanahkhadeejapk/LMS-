import prisma from "@/lib/prisma";
import { ingestDocumentForRAG } from "../src/lib/ai/document-processor.js";

async function main() {
  console.log("=== Indexing Existing Learning Materials for Local RAG ===");
  const materials = await prisma.material.findMany();
  console.log(`Found ${materials.length} existing materials to index.`);

  for (const m of materials) {
    console.log(`Processing material: ${m.title} (${m.fileUrl})...`);
    const res = await ingestDocumentForRAG(m.id);
    console.log(`Result: ${res.success ? "SUCCESS" : "FAILED"} - Chunks created: ${res.totalChunks}`);
  }

  const chunkTotal = await prisma.documentChunk.count();
  console.log(`\n=== Total Document Chunks in Local Vector Database: ${chunkTotal} ===`);
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
