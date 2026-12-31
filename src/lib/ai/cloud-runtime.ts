import prisma from "@/lib/prisma";

export type AIProviderMode = "local" | "cloud";
export type CloudProviderType = "gemini" | "openai";

export interface UserCloudOverride {
  provider?: CloudProviderType;
  model?: string;
  baseUrl?: string;
  apiKey?: string;
}

export interface ResolvedAIConfig {
  defaultProvider: AIProviderMode;
  allowUserChoice: boolean;
  cloudProvider: CloudProviderType;
  cloudModel: string;
  cloudBaseUrl: string;
  cloudApiKey: string;
  cloudConfigured: boolean;
  cloudSource?: "user" | "shared";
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
 * Check whether an IPv4/IPv6 hostname targets a private, loopback, or link-local host.
 * Used to block SSRF on user-supplied OpenAI-compatible base URLs.
 */
function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "::" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }

  // IPv6 private/link-local ranges
  if (
    host.startsWith("fe80:") ||
    host.startsWith("fc") ||
    host.startsWith("fd") ||
    host.startsWith("::ffff:")
  ) {
    return true;
  }

  // IPv4 private/loopback/link-local/CGNAT ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return true;
    }
  }

  return false;
}

export function validateUserBaseUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid cloud API base URL.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("Custom cloud API base URL must use https://.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Cloud API base URL must not contain embedded credentials.");
  }
  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw new Error("Custom cloud API base URL cannot target a private or local network address.");
  }
  return parsed.toString().replace(/\/+$/, "");
}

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
    cloudSource: cloudApiKey.length > 0 ? "shared" : undefined,
    localBaseUrl,
    localModel,
    embeddingModel,
  };
}

/**
 * Overlay a user's personal browser-stored Cloud LLM key onto the resolved config.
 * Never logs or persists the key.
 */
export function applyUserCloudOverride(
  baseConfig: ResolvedAIConfig,
  override?: UserCloudOverride | null
): ResolvedAIConfig {
  if (!override || typeof override !== "object") return baseConfig;
  const apiKey =
    typeof override.apiKey === "string" ? override.apiKey.trim() : "";
  if (!apiKey) return baseConfig;
  if (apiKey.length > 4096) {
    throw new Error("API key is unexpectedly long.");
  }

  const cloudProvider: CloudProviderType =
    override.provider === "openai" ? "openai" : "gemini";

  const rawModel =
    typeof override.model === "string" ? override.model.trim() : "";
  if (rawModel.length > 120) {
    throw new Error("Model name is too long.");
  }
  const cloudModel =
    rawModel ||
    (cloudProvider === "openai" ? DEFAULT_OPENAI_MODEL : DEFAULT_GEMINI_MODEL);

  let cloudBaseUrl =
    cloudProvider === "openai"
      ? DEFAULT_OPENAI_BASE_URL
      : "https://generativelanguage.googleapis.com/v1beta";

  if (cloudProvider === "openai") {
    const rawBaseUrl =
      typeof override.baseUrl === "string" ? override.baseUrl.trim() : "";
    if (rawBaseUrl) {
      cloudBaseUrl = validateUserBaseUrl(rawBaseUrl);
    }
  }

  return {
    ...baseConfig,
    cloudProvider,
    cloudModel,
    cloudBaseUrl,
    cloudApiKey: apiKey,
    cloudConfigured: true,
    cloudSource: "user",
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
      `Cloud LLM (${cfg.cloudProvider}) is not configured. Add your own API key in the chat settings or configure a shared key in Admin → Settings.`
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
