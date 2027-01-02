import path from "path";
import prisma from "@/lib/prisma";
import { extractTextFromFile, cleanDocumentText } from "./document-processor";
import { generatePhiCompletion } from "./local-runtime";
import {
  AIProviderMode,
  UserCloudOverride,
  applyUserCloudOverride,
  generateCloudCompletion,
  getResolvedAIConfig,
} from "./cloud-runtime";

export interface Flashcard {
  question: string;
  answer: string;
}

export interface KeyDefinition {
  term: string;
  definition: string;
}

export interface FormulaItem {
  name: string;
  expression: string;
  explanation: string;
}

export interface StudySummary {
  materialId: string;
  title: string;
  fileName: string;
  overview: string;
  revisionBullets: string[];
  flashcards: Flashcard[];
  keyDefinitions: KeyDefinition[];
  formulas: FormulaItem[];
  sourcePages: number;
  sourceChars: number;
  provider: AIProviderMode;
  model: string;
  isFallback?: boolean;
  fallbackNote?: string;
}

const MAX_CONTEXT_CHARS = 11000;

/**
 * Sample document text evenly across sections if it exceeds MAX_CONTEXT_CHARS
 * so small local models stay well within context limits while covering the full lecture.
 */
function prepareContextText(fullText: string): string {
  const cleaned = cleanDocumentText(fullText);
  if (cleaned.length <= MAX_CONTEXT_CHARS) return cleaned;

  const sliceSize = Math.floor(MAX_CONTEXT_CHARS / 3);
  const start = cleaned.slice(0, sliceSize);
  const midOffset = Math.max(0, Math.floor(cleaned.length / 2 - sliceSize / 2));
  const middle = cleaned.slice(midOffset, midOffset + sliceSize);
  const end = cleaned.slice(-sliceSize);
  return `${start}\n\n[...middle section...]\n\n${middle}\n\n[...final section...]\n\n${end}`;
}

/**
 * Safely parse LLM JSON even when wrapped in markdown fences or extra prose.
 */
function extractJsonObject(raw: string): Record<string, any> | null {
  const trimmed = raw.trim();
  const candidates: string[] = [];

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) candidates.push(fenced[1].trim());

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  candidates.push(trimmed);

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

function normalizeSummaryPayload(raw: Record<string, any>) {
  const overview =
    typeof raw.overview === "string" && raw.overview.trim()
      ? raw.overview.trim()
      : "";

  const revisionBullets: string[] = Array.isArray(raw.revisionBullets)
    ? raw.revisionBullets
        .map((item: any) => (typeof item === "string" ? item.trim() : String(item?.text || item?.point || "").trim()))
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const flashcards: Flashcard[] = Array.isArray(raw.flashcards)
    ? raw.flashcards
        .map((fc: any) => ({
          question: String(fc?.question || fc?.front || fc?.q || "").trim(),
          answer: String(fc?.answer || fc?.back || fc?.a || "").trim(),
        }))
        .filter((fc) => fc.question && fc.answer)
        .slice(0, 10)
    : [];

  const keyDefinitions: KeyDefinition[] = Array.isArray(raw.keyDefinitions)
    ? raw.keyDefinitions
        .map((kd: any) => ({
          term: String(kd?.term || kd?.name || "").trim(),
          definition: String(kd?.definition || kd?.meaning || kd?.description || "").trim(),
        }))
        .filter((kd) => kd.term && kd.definition)
        .slice(0, 12)
    : [];

  const formulas: FormulaItem[] = Array.isArray(raw.formulas)
    ? raw.formulas
        .map((f: any) => ({
          name: String(f?.name || f?.title || "Formula").trim(),
          expression: String(f?.expression || f?.formula || f?.equation || "").trim(),
          explanation: String(f?.explanation || f?.description || "").trim(),
        }))
        .filter((f) => f.expression)
        .slice(0, 12)
    : [];

  return { overview, revisionBullets, flashcards, keyDefinitions, formulas };
}

/**
 * Deterministic extractive fallback used when the local LLM is offline or returns unparseable output.
 * Extracts real sentences, "Term: Definition" pairs, and equation/complexity patterns from the source text.
 */
function buildExtractiveFallback(text: string, title: string) {
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 18);

  const sentences = (text.match(/[^.!?]+[.!?]+/g) || lines)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length >= 28 && s.length <= 260);

  const uniqueSentences: string[] = [];
  const seen = new Set<string>();
  for (const s of sentences) {
    const key = s.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueSentences.push(s);
    }
  }

  const overview =
    uniqueSentences.slice(0, 2).join(" ") ||
    `Key study notes extracted directly from "${title}".`;

  const revisionBullets = uniqueSentences.slice(0, 7);

  // Detect "Term: Definition" or "Term - Definition" patterns
  const keyDefinitions: KeyDefinition[] = [];
  for (const line of lines) {
    const match = line.match(/^([A-Za-z0-9][A-Za-z0-9\s/()\-]{2,40})\s*[:\-–]\s+(.{15,220})$/);
    if (match && !/^https?$/i.test(match[1].trim())) {
      keyDefinitions.push({
        term: match[1].trim(),
        definition: match[2].trim(),
      });
    }
    if (keyDefinitions.length >= 6) break;
  }

  // Detect equations or Big-O complexities
  const formulas: FormulaItem[] = [];
  for (const line of uniqueSentences) {
    const hasFormula =
      /O\([^)]+\)|[A-Za-z]\s*=\s*[^=]{2,45}|[≤≥±∑√∫αβγΔ]|height\(|balance/i.test(line);
    if (hasFormula) {
      const exprMatch = line.match(/([A-Za-z0-9_()+\-*/^≤≥±=\s]{3,55}=[^.,;]{1,40}|O\([^)]+\))/);
      formulas.push({
        name: line.split(/[:=]/)[0].trim().slice(0, 48) || "Key Expression",
        expression: exprMatch ? exprMatch[1].trim() : line.slice(0, 64),
        explanation: line,
      });
    }
    if (formulas.length >= 6) break;
  }

  // Build simple flashcards from definitions or salient sentences
  const flashcards: Flashcard[] = keyDefinitions.slice(0, 5).map((d) => ({
    question: `What is ${d.term}?`,
    answer: d.definition,
  }));

  if (flashcards.length < 3) {
    for (let i = 0; i < uniqueSentences.length && flashcards.length < 4; i++) {
      const s = uniqueSentences[i];
      const lead = s.split(/\s+/).slice(0, 5).join(" ");
      flashcards.push({
        question: `Summarize the concept related to: "${lead}..."`,
        answer: s,
      });
    }
  }

  return {
    overview,
    revisionBullets,
    flashcards,
    keyDefinitions,
    formulas,
  };
}

export async function summarizeMaterial(
  materialId: string,
  options?: {
    provider?: AIProviderMode;
    cloudOverride?: UserCloudOverride | null;
  }
): Promise<StudySummary> {
  const material = await prisma.material.findUnique({
    where: { id: materialId },
    include: {
      subject: { select: { name: true, code: true } },
      chunks: { orderBy: { chunkIndex: "asc" } },
    },
  });

  if (!material) {
    throw new Error("Material not found.");
  }

  // Prefer already-indexed document chunks; otherwise extract directly from disk
  let fullText = "";
  let sourcePages = 0;

  if (material.chunks.length > 0) {
    const pageSet = new Set<number>();
    const parts: string[] = [];
    for (const c of material.chunks) {
      if (c.pageNumber) pageSet.add(c.pageNumber);
      parts.push(c.content);
    }
    sourcePages = pageSet.size || 1;
    fullText = parts.join("\n\n");
  } else {
    let relativePath = material.fileUrl.replace(/^\/+/, "");
    const publicRoot = path.resolve(process.cwd(), "public");
    const diskPath = path.resolve(publicRoot, relativePath);

    if (!diskPath.startsWith(publicRoot + path.sep)) {
      throw new Error("Invalid material file path.");
    }

    const pages = await extractTextFromFile(diskPath, material.fileType);
    sourcePages = pages.length;
    fullText = pages.map((p) => p.text).join("\n\n");
  }

  if (!fullText.trim()) {
    throw new Error(
      `No readable text could be extracted from "${material.fileName}". Currently PDF and plain-text documents are supported for summarization.`
    );
  }

  const contextText = prepareContextText(fullText);

  const baseConfig = await getResolvedAIConfig();
  const provider: AIProviderMode = options?.provider || baseConfig.defaultProvider;
  const aiConfig =
    provider === "cloud"
      ? applyUserCloudOverride(baseConfig, options?.cloudOverride)
      : baseConfig;

  const systemPrompt = `You are an expert academic study-guide generator inside a Learning Management System (LMS).
Given lecture notes or slide text, produce a concise, high-accuracy study pack in STRICT JSON ONLY — no markdown fences, no commentary before or after.
Use ONLY facts supported by the provided lecture text. Do NOT invent formulas or definitions not present in the source.
Return this exact JSON schema:
{
  "overview": "2-3 sentence executive summary of the lecture",
  "revisionBullets": ["5 to 8 concise high-yield exam revision bullet points"],
  "flashcards": [
    { "question": "clear study prompt", "answer": "accurate concise answer" }
  ],
  "keyDefinitions": [
    { "term": "key term", "definition": "precise definition from the text" }
  ],
  "formulas": [
    { "name": "formula or complexity name", "expression": "exact formula/notation", "explanation": "short meaning" }
  ]
}
If the lecture has no mathematical formulas, equations, or complexity expressions, return "formulas": [].`;

  const userPrompt = `DOCUMENT: ${material.title} (${material.subject.name} - ${material.subject.code})
SOURCE CONTENT:
${contextText}

Return ONLY the valid JSON object.`;

  try {
    let rawOutput = "";
    let usedModel = aiConfig.localModel;

    if (provider === "cloud") {
      const res = await generateCloudCompletion(systemPrompt, userPrompt, {
        temperature: 0.2,
        maxTokens: 1600,
        config: aiConfig,
      });
      rawOutput = res.text;
      usedModel = `${res.provider}/${res.model}`;
    } else {
      rawOutput = await generatePhiCompletion(systemPrompt, userPrompt, {
        baseUrl: aiConfig.localBaseUrl,
        model: aiConfig.localModel,
        temperature: 0.2,
        maxTokens: 1400,
      });
    }

    const parsed = extractJsonObject(rawOutput);
    if (parsed) {
      const normalized = normalizeSummaryPayload(parsed);
      if (
        normalized.overview ||
        normalized.revisionBullets.length > 0 ||
        normalized.flashcards.length > 0
      ) {
        return {
          materialId: material.id,
          title: material.title,
          fileName: material.fileName,
          ...normalized,
          sourcePages,
          sourceChars: fullText.length,
          provider,
          model: usedModel,
        };
      }
    }

    // LLM responded with non-JSON — build clean extractive fallback preserving real content
    const fallback = buildExtractiveFallback(fullText, material.title);
    return {
      materialId: material.id,
      title: material.title,
      fileName: material.fileName,
      ...fallback,
      sourcePages,
      sourceChars: fullText.length,
      provider,
      model: `${usedModel} (structured fallback)`,
      isFallback: true,
      fallbackNote:
        "The model response wasn't valid structured JSON, so a direct study pack was extracted from your document.",
    };
  } catch (err: any) {
    // For Cloud errors (e.g., invalid/missing API key), surface the actionable message directly
    if (provider === "cloud") {
      throw err;
    }

    // For Local Ollama offline, provide a helpful extractive fallback
    const fallback = buildExtractiveFallback(fullText, material.title);
    return {
      materialId: material.id,
      title: material.title,
      fileName: material.fileName,
      ...fallback,
      sourcePages,
      sourceChars: fullText.length,
      provider: "local",
      model: `${aiConfig.localModel} (standby)`,
      isFallback: true,
      fallbackNote: `Local Ollama (${aiConfig.localModel}) is offline or unreachable. Showing an extractive study pack pulled directly from the document—start Ollama or switch to Cloud for a full AI summary.`,
    };
  }
}
