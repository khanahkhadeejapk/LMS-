import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { routeAIQuery } from "@/lib/ai/router";
import { executeLocalRAG } from "@/lib/ai/rag";
import { checkLocalAIStatus } from "@/lib/ai/local-runtime";
import {
  AIProviderMode,
  UserCloudOverride,
  applyUserCloudOverride,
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
    const {
      question,
      subjectId,
      forcedPipeline,
      provider: requestedProvider,
      cloudOverride,
    } = body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json(
        { error: "Please enter a valid question." },
        { status: 400 }
      );
    }

    const baseConfig = await getResolvedAIConfig();
    const canChoose = baseConfig.allowUserChoice || session.role === "ADMIN";
    const normalizedRequested: AIProviderMode | undefined =
      requestedProvider === "cloud" || requestedProvider === "local"
        ? requestedProvider
        : undefined;

    const effectiveProvider: AIProviderMode =
      canChoose && normalizedRequested
        ? normalizedRequested
        : baseConfig.defaultProvider;

    const safeOverride: UserCloudOverride | null =
      canChoose && effectiveProvider === "cloud" && cloudOverride && typeof cloudOverride === "object"
        ? {
            provider: cloudOverride.provider === "openai" ? "openai" : "gemini",
            model: typeof cloudOverride.model === "string" ? cloudOverride.model : undefined,
            baseUrl: typeof cloudOverride.baseUrl === "string" ? cloudOverride.baseUrl : undefined,
            apiKey: typeof cloudOverride.apiKey === "string" ? cloudOverride.apiKey : undefined,
          }
        : null;

    // Determine query route
    const routing = routeAIQuery(question);
    const pipeline = forcedPipeline || routing.intent;

    if (pipeline === "LOCAL_RAG") {
      const ragResult = await executeLocalRAG(
        question.trim(),
        { userId: session.userId, role: session.role },
        subjectId,
        effectiveProvider,
        safeOverride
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

    // Validate override if needed for NL2SQL metadata display
    const effectiveConfig =
      effectiveProvider === "cloud"
        ? applyUserCloudOverride(baseConfig, safeOverride)
        : baseConfig;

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
      model: effectiveConfig.cloudConfigured
        ? `${effectiveConfig.cloudProvider}/${effectiveConfig.cloudModel} (NL2SQL)`
        : "NL2SQL (configure cloud API key)",
    });
  } catch (error: any) {
    console.error("[API /api/ai/ask] Error:", error?.message || "unknown error");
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
