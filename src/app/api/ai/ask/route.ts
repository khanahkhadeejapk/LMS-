import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { routeAIQuery } from "@/lib/ai/router";
import { executeLocalRAG } from "@/lib/ai/rag";
import { checkLocalAIStatus } from "@/lib/ai/local-runtime";

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized: Please log in." }, { status: 401 });
    }

    const body = await req.json();
    const { question, subjectId, forcedPipeline } = body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json(
        { error: "Please enter a valid question." },
        { status: 400 }
      );
    }

    // Determine query route
    const routing = routeAIQuery(question);
    const pipeline = forcedPipeline || routing.intent;

    if (pipeline === "LOCAL_RAG") {
      // Execute Private Local RAG
      const ragResult = await executeLocalRAG(
        question.trim(),
        { userId: session.userId, role: session.role },
        subjectId
      );

      return NextResponse.json({
        success: true,
        pipeline: "LOCAL_RAG",
        question: question.trim(),
        answer: ragResult.answer,
        sources: ragResult.sources,
        retrievedChunksCount: ragResult.retrievedChunksCount,
        model: ragResult.model,
        isFallback: ragResult.isFallback || false,
      });
    }

    // Reserved for NL2SQL Pipeline (Cloud LLM schema-only)
    return NextResponse.json({
      success: true,
      pipeline: "NL2SQL",
      question: question.trim(),
      answer:
        "NL2SQL Query Routing Activated: This question asks for structured database records. Cloud LLM with schema-only access handles this query securely.",
      sources: [],
      retrievedChunksCount: 0,
      model: "gemini-flash (NL2SQL)",
    });
  } catch (error: any) {
    console.error("[API /api/ai/ask] Error:", error);
    return NextResponse.json(
      { error: "Local AI service encountered an error. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Returns operational status of the local AI daemon
  const status = await checkLocalAIStatus();
  return NextResponse.json(status);
}
