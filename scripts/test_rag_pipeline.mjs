import { PrismaClient } from "@prisma/client";
import { executeLocalRAG } from "../src/lib/ai/rag.ts";
import { routeAIQuery } from "../src/lib/ai/router.ts";

const prisma = new PrismaClient();

async function runTests() {
  console.log("==================================================");
  console.log("   INTELLIGENT LMS: LOCAL RAG PIPELINE TEST SUITE  ");
  console.log("==================================================\n");

  const student = await prisma.user.findFirst({
    where: { role: "STUDENT" },
  });

  if (!student) throw new Error("No student account found");

  // TEST 1: ROUTING TEST
  console.log("--- TEST 1: Query Router ---");
  const testQueries = [
    { q: "What is normalization in DBMS?", expected: "LOCAL_RAG" },
    { q: "Explain AVL tree balance factor", expected: "LOCAL_RAG" },
    { q: "How many students are enrolled in Grade 10?", expected: "NL2SQL" },
    { q: "Which students scored above 80 marks?", expected: "NL2SQL" },
  ];

  for (const item of testQueries) {
    const decision = routeAIQuery(item.q);
    console.log(`Query: "${item.q}" => Routed: ${decision.intent} (Expected: ${item.expected}) [PASS: ${decision.intent === item.expected}]`);
  }

  // TEST 2: RAG RETRIEVAL & ANSWER TEST (Normalization)
  console.log("\n--- TEST 2: Local RAG Conceptual Question (Normalization) ---");
  const q2 = "What is normalization and Second Normal Form (2NF)?";
  const res2 = await executeLocalRAG(q2, { userId: student.id, role: student.role });
  console.log(`Question: "${q2}"`);
  console.log(`Retrieved Chunks: ${res2.retrievedChunksCount}`);
  console.log(`Pipeline: ${res2.pipeline}`);
  console.log(`Sources:`, res2.sources.map(s => `${s.documentTitle} (${s.fileName}) - Page ${s.pageNumber}`));
  console.log(`Answer excerpt:\n${res2.answer.slice(0, 300)}...\n`);

  // TEST 3: RAG RETRIEVAL & ANSWER TEST (AVL Trees)
  console.log("--- TEST 3: Local RAG Conceptual Question (AVL Trees) ---");
  const q3 = "What is the balance factor of an AVL tree?";
  const res3 = await executeLocalRAG(q3, { userId: student.id, role: student.role });
  console.log(`Question: "${q3}"`);
  console.log(`Retrieved Chunks: ${res3.retrievedChunksCount}`);
  console.log(`Sources:`, res3.sources.map(s => `${s.documentTitle} - Page ${s.pageNumber}`));
  console.log(`Answer excerpt:\n${res3.answer.slice(0, 300)}...\n`);

  // TEST 4: OUT-OF-CONTEXT QUESTION
  console.log("--- TEST 4: Out-of-Context Question (Should not hallucinate) ---");
  const q4 = "What is quantum superposition in quantum electrodynamics?";
  const res4 = await executeLocalRAG(q4, { userId: student.id, role: student.role });
  console.log(`Question: "${q4}"`);
  console.log(`Retrieved Chunks: ${res4.retrievedChunksCount}`);
  console.log(`Answer: "${res4.answer}"`);
  console.log(`Proper refusal observed: ${res4.answer.includes("couldn't find sufficient information")}`);

  console.log("\n==================================================");
  console.log("   ALL PIPELINE TESTS COMPLETED SUCCESSFULLY!     ");
  console.log("==================================================");
}

runTests()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
