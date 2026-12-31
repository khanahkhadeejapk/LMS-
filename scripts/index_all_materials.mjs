import { PrismaClient } from "@prisma/client";
import { ingestDocumentForRAG } from "../src/lib/ai/document-processor.ts";

const prisma = new PrismaClient();

async function main() {
  console.log("=== Indexing All Learning Materials for Local RAG ===");
  const materials = await prisma.material.findMany();
  console.log(`Found ${materials.length} materials in database.`);

  for (const m of materials) {
    console.log(`\nIndexing material: "${m.title}" (${m.fileUrl}) [ID: ${m.id}]...`);
    const res = await ingestDocumentForRAG(m.id);
    console.log(`-> Result: ${res.success ? "SUCCESS" : "FAILED"}, Chunks: ${res.totalChunks} ${res.error ? `(${res.error})` : ""}`);
  }

  const totalChunks = await prisma.documentChunk.count();
  console.log(`\n========================================`);
  console.log(`Total Document Chunks stored in Vector DB: ${totalChunks}`);
  console.log(`========================================`);
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
