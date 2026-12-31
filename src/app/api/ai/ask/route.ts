import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { routeAIQuery } from "@/lib/ai/router";
import { executeLocalRAG } from "@/lib/ai/rag";
import { checkLocalAIStatus } from "@/lib/ai/local-runtime";
import {
  AIProviderMode,
  getPublicAIConfig,
  getResolvedAIConfig,
} from "@/lib/ai/cloud-runtime";

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Please log in." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { question, subjectId, forcedPipeline, provider: requestedProvider } = body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json(
        { error: "Please enter a valid question." },
        { status: 400 }
      );
    }

    const aiConfig = await getResolvedAIConfig();
    const canChoose = aiConfig.allowUserChoice || session.role === "ADMIN";
    const normalizedRequested: AIProviderMode | undefined =
      requestedProvider === "cloud" || requestedProvider === "local"
        ? requestedProvider
        : undefined;

    const effectiveProvider: AIProviderMode =
      canChoose && normalizedRequested
        ? normalizedRequested
        : aiConfig.defaultProvider;

    // Determine query route
    const routing = routeAIQuery(question);
    const pipeline = forcedPipeline || routing.intent;

    if (pipeline === "LOCAL_RAG") {
      const ragResult = await executeLocalRAG(
        question.trim(),
        { userId: session.userId, role: session.role },
        subjectId,
        effectiveProvider
      );

      return NextResponse.json({
        success: true,
        pipeline: ragResult.pipeline,
        provider: ragResult.provider,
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
      provider: effectiveProvider,
      question: question.trim(),
      answer:
        "NL2SQL Query Routing Activated: This question asks for structured database records. Cloud LLM with schema-only access handles this query securely.",
      sources: [],
      retrievedChunksCount: 0,
      model: aiConfig.cloudConfigured
        ? `${aiConfig.cloudProvider}/${aiConfig.cloudModel} (NL2SQL)`
        : "NL2SQL (configure cloud API key)",
    });
  } catch (error: any) {
    console.error("[API /api/ai/ask] Error:", error);
    return NextResponse.json(
      {
        error:
          error?.message ||
          "AI service encountered an error. Please try again.",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  const aiConfig = await getResolvedAIConfig();
  const [localStatus, publicConfig] = await Promise.all([
    checkLocalAIStatus({
      baseUrl: aiConfig.localBaseUrl,
      model: aiConfig.localModel,
      embeddingModel: aiConfig.embeddingModel,
    }),
    getPublicAIConfig(),
  ]);

  return NextResponse.json({
    ...localStatus,
    defaultProvider: publicConfig.defaultProvider,
    allowUserChoice: publicConfig.allowUserChoice,
    cloud: {
      configured: publicConfig.cloudConfigured,
      provider: publicConfig.cloudProvider,
      model: publicConfig.cloudModel,
    },
  });
}
