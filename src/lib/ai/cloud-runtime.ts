import prisma from "@/lib/prisma";

export type AIProviderMode = "local" | "cloud";
export type CloudProviderType = "gemini" | "openai";

export interface ResolvedAIConfig {
  defaultProvider: AIProviderMode;
  allowUserChoice: boolean;
  cloudProvider: CloudProviderType;
  cloudModel: string;
  cloudBaseUrl: string;
  cloudApiKey: string;
  cloudConfigured: boolean;
  localBaseUrl: string;
  localModel: string;
  embeddingModel: string;
}

export interface PublicAIConfig {
  defaultProvider: AIProviderMode;
  allowUserChoice: boolean;
  cloudProvider: CloudProviderType;
  cloudModel: string;
  cloudBaseUrl: string;
  cloudConfigured: boolean;
}

const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";

/**
 * Resolve AI configuration from SystemSetting DB rows with .env fallbacks.
 * NEVER return `cloudApiKey` directly to client responses.
 */
export async function getResolvedAIConfig(): Promise<ResolvedAIConfig> {
  let map: Record<string, string> = {};
  try {
    const rows = await prisma.systemSetting.findMany({
      where: { key: { startsWith: "ai_" } },
    });
    map = rows.reduce((acc, row) => {
      acc[row.key] = row.value;
      return acc;
    }, {} as Record<string, string>);
  } catch {
    // Fall back gracefully to .env if DB is unavailable
  }

  const defaultProvider: AIProviderMode =
    map.ai_default_provider === "cloud" ? "cloud" : "local";

  const allowUserChoice = map.ai_allow_user_choice !== "false";

  const rawCloudProvider = (map.ai_cloud_provider || "").toLowerCase();
  const cloudProvider: CloudProviderType =
    rawCloudProvider === "openai" || (!rawCloudProvider && process.env.OPENAI_API_KEY && !process.env.GEMINI_API_KEY)
      ? "openai"
      : "gemini";

  const envApiKey =
    cloudProvider === "openai"
      ? process.env.OPENAI_API_KEY || ""
      : process.env.GEMINI_API_KEY || "";

  const dbApiKey = (map.ai_cloud_api_key || "").trim();
  const cloudApiKey = dbApiKey || envApiKey.trim();

  const defaultModel =
    cloudProvider === "openai"
      ? process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL
      : process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  const cloudModel = (map.ai_cloud_model || "").trim() || defaultModel;

  const cloudBaseUrl =
    (map.ai_cloud_base_url || "").trim() ||
    (cloudProvider === "openai"
      ? process.env.OPENAI_BASE_URL || DEFAULT_OPENAI_BASE_URL
      : "https://generativelanguage.googleapis.com/v1beta");

  const localBaseUrl = (
    map.ai_local_base_url ||
    process.env.LOCAL_LLM_BASE_URL ||
    "http://127.0.0.1:11434"
  ).replace(/\/+$/, "");

  const localModel =
    (map.ai_local_model || "").trim() ||
    process.env.LOCAL_LLM_MODEL ||
    "phi3.5";

  const embeddingModel =
    (map.ai_embedding_model || "").trim() ||
    process.env.EMBEDDING_MODEL ||
    "nomic-embed-text";

  return {
    defaultProvider,
    allowUserChoice,
    cloudProvider,
    cloudModel,
    cloudBaseUrl: cloudBaseUrl.replace(/\/+$/, ""),
    cloudApiKey,
    cloudConfigured: cloudApiKey.length > 0,
    localBaseUrl,
    localModel,
    embeddingModel,
  };
}

export async function getPublicAIConfig(): Promise<PublicAIConfig> {
  const cfg = await getResolvedAIConfig();
  return {
    defaultProvider: cfg.defaultProvider,
    allowUserChoice: cfg.allowUserChoice,
    cloudProvider: cfg.cloudProvider,
    cloudModel: cfg.cloudModel,
    cloudBaseUrl: cfg.cloudBaseUrl,
    cloudConfigured: cfg.cloudConfigured,
  };
}

export async function generateCloudCompletion(
  systemPrompt: string,
  userPrompt: string,
  options?: {
    temperature?: number;
    maxTokens?: number;
    config?: ResolvedAIConfig;
  }
): Promise<{ text: string; model: string; provider: CloudProviderType }> {
  const cfg = options?.config || (await getResolvedAIConfig());

  if (!cfg.cloudConfigured) {
    throw new Error(
      `Cloud LLM (${cfg.cloudProvider}) is not configured. Add an API key in Admin → Settings or in .env.`
    );
  }

  const temperature = options?.temperature ?? 0.25;
  const maxTokens = options?.maxTokens ?? 1024;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    if (cfg.cloudProvider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        cfg.cloudModel
      )}:generateContent?key=${encodeURIComponent(cfg.cloudApiKey)}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
          },
        }),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          data?.error?.message || `Gemini API returned HTTP ${res.status}`;
        throw new Error(msg);
      }

      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text || "")
          .join("")
          .trim() || "";

      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }

      return { text, model: cfg.cloudModel, provider: "gemini" };
    }

    // OpenAI-compatible endpoint (OpenAI, Groq, OpenRouter, Together, DeepSeek, etc.)
    const url = `${cfg.cloudBaseUrl}/chat/completions`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.cloudApiKey}`,
      },
      body: JSON.stringify({
        model: cfg.cloudModel,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature,
        max_tokens: maxTokens,
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        data?.error?.message ||
        `Cloud LLM endpoint returned HTTP ${res.status}`;
      throw new Error(msg);
    }

    const text = (data?.choices?.[0]?.message?.content || "").trim();
    if (!text) {
      throw new Error("Cloud LLM returned an empty response.");
    }

    return { text, model: cfg.cloudModel, provider: "openai" };
  } finally {
    clearTimeout(timeoutId);
  }
}
