"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Square,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";

type ProviderMode = "local" | "cloud";
type CloudProviderType = "gemini" | "openai";

interface UserCloudConfig {
  provider: CloudProviderType;
  model: string;
  baseUrl: string;
  apiKey: string;
}

interface SourceItem {
  documentTitle: string;
  fileName: string;
  subjectName: string;
  pageNumber: number | null;
  snippet: string;
}

interface Message {
  id: string;
  sender: "user" | "assistant";
  text: string;
  pipeline?: "LOCAL_RAG" | "CLOUD_RAG" | "NL2SQL";
  provider?: ProviderMode;
  model?: string;
  sources?: SourceItem[];
  isFallback?: boolean;
  isError?: boolean;
  timestamp: string;
}

interface AIStatus {
  available: boolean;
  models?: string[];
  activeModel?: string;
  embeddingModel?: string;
  activeModelReady?: boolean;
  phiReady?: boolean;
  nomicReady?: boolean;
  endpoint?: string;
  defaultProvider?: ProviderMode;
  allowUserChoice?: boolean;
  cloud?: {
    configured: boolean;
    provider: "gemini" | "openai";
    model: string;
  };
}

interface AIChatPanelProps {
  variant?: "page" | "modal";
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onClose?: () => void;
}

function formatInline(text: string): React.ReactNode[] {
  const tokens = text.split(
    /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|https?:\/\/[^\s)]+)/g
  );
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-950">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 text-[12px] font-mono text-slate-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return (
        <em key={idx} className="italic text-slate-600">
          {token.slice(1, -1)}
        </em>
      );
    }
    if (/^https?:\/\//.test(token)) {
      const display = token.replace(/^https?:\/\//, "").replace(/\/$/, "");
      return (
        <a
          key={idx}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900 transition-colors break-all"
        >
          <span>{display.length > 56 ? `${display.slice(0, 56)}…` : display}</span>
          <ExternalLink className="w-3 h-3 shrink-0 text-slate-400" />
        </a>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function CodeBlock({ language, code }: { language?: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 rounded-xl border border-slate-200/80 overflow-hidden bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 text-[11px] text-slate-400">
        <span className="font-mono">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 hover:text-white transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="p-3.5 text-xs leading-relaxed overflow-x-auto font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function MarkdownContent({ text }: { text: string }) {
  const segments = text.split(/```(\w*)\n?([\s\S]*?)```/g);
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < segments.length; i += 3) {
    const plain = segments[i] || "";
    const lang = segments[i + 1];
    const code = segments[i + 2];

    if (plain.trim()) {
      const lines = plain.split(/\r?\n/);
      let listItems: { type: "ul" | "ol"; content: string }[] = [];

      const flushList = (keyPrefix: string) => {
        if (listItems.length === 0) return;
        const listType = listItems[0].type;
        if (listType === "ul") {
          elements.push(
            <ul key={`${keyPrefix}-ul`} className="my-2 ml-4 list-disc space-y-1 text-slate-700">
              {listItems.map((item, j) => (
                <li key={j} className="leading-relaxed">
                  {formatInline(item.content)}
                </li>
              ))}
            </ul>
          );
        } else {
          elements.push(
            <ol key={`${keyPrefix}-ol`} className="my-2 ml-4 list-decimal space-y-1 text-slate-700">
              {listItems.map((item, j) => (
                <li key={j} className="leading-relaxed">
                  {formatInline(item.content)}
                </li>
              ))}
            </ol>
          );
        }
        listItems = [];
      };

      lines.forEach((line, lineIdx) => {
        const trimmed = line.trim();
        const key = `${i}-${lineIdx}`;

        if (!trimmed) {
          flushList(key);
          return;
        }

        const ulMatch = trimmed.match(/^[-*]\s+(.*)$/);
        const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);

        if (ulMatch) {
          if (listItems.length > 0 && listItems[0].type !== "ul") flushList(key);
          listItems.push({ type: "ul", content: ulMatch[1] });
          return;
        }

        if (olMatch) {
          if (listItems.length > 0 && listItems[0].type !== "ol") flushList(key);
          listItems.push({ type: "ol", content: olMatch[1] });
          return;
        }

        flushList(key);

        if (trimmed.startsWith("### ")) {
          elements.push(
            <h4 key={key} className="mt-4 mb-1 text-sm font-semibold text-slate-950">
              {formatInline(trimmed.slice(4))}
            </h4>
          );
        } else if (trimmed.startsWith("## ")) {
          elements.push(
            <h3 key={key} className="mt-4 mb-1 text-base font-semibold text-slate-950">
              {formatInline(trimmed.slice(3))}
            </h3>
          );
        } else if (trimmed.startsWith("# ")) {
          elements.push(
            <h2 key={key} className="mt-4 mb-1.5 text-base font-semibold text-slate-950">
              {formatInline(trimmed.slice(2))}
            </h2>
          );
        } else if (trimmed.startsWith("> ")) {
          elements.push(
            <blockquote
              key={key}
              className="my-2 pl-3 border-l-2 border-slate-200 text-slate-600 text-[13px] leading-relaxed"
            >
              {formatInline(trimmed.slice(2))}
            </blockquote>
          );
        } else {
          elements.push(
            <p key={key} className="my-1.5 leading-relaxed text-slate-700">
              {formatInline(trimmed)}
            </p>
          );
        }
      });

      flushList(`${i}-end`);
    }

    if (code !== undefined) {
      elements.push(
        <CodeBlock key={`code-${i}`} language={lang} code={code.replace(/\n$/, "")} />
      );
    }
  }

  return <div className="text-[13.5px] sm:text-sm space-y-0.5">{elements}</div>;
}

export function AIChatPanel({
  variant = "modal",
  isExpanded = false,
  onToggleExpand,
  onClose,
}: AIChatPanelProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState("Searching course materials…");
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const [provider, setProvider] = useState<ProviderMode>("local");
  const [userCloud, setUserCloud] = useState<UserCloudConfig | null>(null);
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [draftProvider, setDraftProvider] = useState<CloudProviderType>("gemini");
  const [draftModel, setDraftModel] = useState("");
  const [draftBaseUrl, setDraftBaseUrl] = useState("");
  const [draftApiKey, setDraftApiKey] = useState("");
  const [showApiKeyText, setShowApiKeyText] = useState(false);
  const [keyError, setKeyError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedSource, setExpandedSource] = useState<string | null>(null);

  const userCloudStorageKey = user?.id ? `lms_ai_user_cloud_${user.id}` : null;

  // Load personal browser-stored cloud key for the active user account
  useEffect(() => {
    if (!userCloudStorageKey) {
      setUserCloud(null);
      return;
    }
    try {
      const raw = window.localStorage.getItem(userCloudStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.apiKey === "string" && parsed.apiKey.trim()) {
          setUserCloud({
            provider: parsed.provider === "openai" ? "openai" : "gemini",
            model: typeof parsed.model === "string" ? parsed.model : "",
            baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl : "",
            apiKey: parsed.apiKey.trim(),
          });
          return;
        }
      }
    } catch {
      // ignore corrupted or unavailable localStorage
    }
    setUserCloud(null);
  }, [userCloudStorageKey]);

  const openKeyPanel = () => {
    const baseProvider =
      userCloud?.provider || aiStatus?.cloud?.provider || "gemini";
    setDraftProvider(baseProvider);
    setDraftModel(userCloud?.model || "");
    setDraftBaseUrl(userCloud?.baseUrl || "");
    setDraftApiKey(userCloud?.apiKey || "");
    setShowApiKeyText(false);
    setKeyError("");
    setShowKeyPanel((prev) => !prev);
  };

  const handleSaveUserKey = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedKey = draftApiKey.trim();
    if (!trimmedKey) {
      setKeyError("Please enter your API key.");
      return;
    }
    const trimmedUrl = draftBaseUrl.trim();
    if (draftProvider === "openai" && trimmedUrl) {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== "https:") {
          setKeyError("Custom base URL must start with https://");
          return;
        }
      } catch {
        setKeyError("Please enter a valid https:// base URL.");
        return;
      }
    }

    const nextConfig: UserCloudConfig = {
      provider: draftProvider,
      model: draftModel.trim(),
      baseUrl: draftProvider === "openai" ? trimmedUrl : "",
      apiKey: trimmedKey,
    };

    setUserCloud(nextConfig);
    if (userCloudStorageKey) {
      try {
        window.localStorage.setItem(userCloudStorageKey, JSON.stringify(nextConfig));
      } catch {
        // ignore
      }
    }
    setKeyError("");
    setShowKeyPanel(false);
  };

  const handleRemoveUserKey = () => {
    setUserCloud(null);
    setDraftApiKey("");
    setDraftModel("");
    setDraftBaseUrl("");
    setKeyError("");
    if (userCloudStorageKey) {
      try {
        window.localStorage.removeItem(userCloudStorageKey);
      } catch {
        // ignore
      }
    }
    setShowKeyPanel(false);
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchStatus = () => {
    fetch("/api/ai/ask")
      .then((res) => res.json())
      .then((data: AIStatus) => {
        setAiStatus(data);
        const allowChoice = data.allowUserChoice !== false || user?.role === "ADMIN";
        if (!allowChoice && data.defaultProvider) {
          setProvider(data.defaultProvider);
          return;
        }
        try {
          const saved = window.localStorage.getItem("lms_ai_provider");
          if (saved === "local" || saved === "cloud") {
            setProvider(saved);
            return;
          }
        } catch {
          // ignore storage access issues
        }
        if (data.defaultProvider) setProvider(data.defaultProvider);
      })
      .catch(() => setAiStatus({ available: false }));
  };

  useEffect(() => {
    fetchStatus();
  }, [user?.role]);

  const handleSelectProvider = (next: ProviderMode) => {
    setProvider(next);
    try {
      window.localStorage.setItem("lms_ai_provider", next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Auto-grow textarea height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const canSwitchProvider =
    aiStatus?.allowUserChoice !== false || user?.role === "ADMIN";
  const hasUserCloudKey = Boolean(canSwitchProvider && userCloud?.apiKey);
  const localModel = aiStatus?.activeModel || "local model";
  const cloudProviderEffective: CloudProviderType = hasUserCloudKey
    ? userCloud!.provider
    : aiStatus?.cloud?.provider || "gemini";
  const cloudModel = hasUserCloudKey
    ? userCloud!.model ||
      (userCloud!.provider === "openai" ? "gpt-4o-mini" : "gemini-2.0-flash")
    : aiStatus?.cloud?.model || "cloud model";
  const cloudProviderLabel =
    cloudProviderEffective === "openai" ? "OpenAI-compatible" : "Gemini";
  const isLocalOnline = Boolean(
    aiStatus?.available && (aiStatus.activeModelReady ?? aiStatus.phiReady)
  );
  const isCloudReady = hasUserCloudKey || Boolean(aiStatus?.cloud?.configured);
  const activeModel = provider === "cloud" ? cloudModel : localModel;
  const isCurrentReady = provider === "cloud" ? isCloudReady : isLocalOnline;

  const sendQuestion = async (rawText: string) => {
    const userText = rawText.trim();
    if (!userText || loading) return;

    const userMsg: Message = {
      id: `${Date.now()}-u`,
      sender: "user",
      text: userText,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setLoadingStage("Searching course materials…");

    const controller = new AbortController();
    abortRef.current = controller;

    const stageTimer = setTimeout(() => {
      setLoadingStage(
        provider === "cloud"
          ? `Thinking with ${cloudModel} (cloud)…`
          : `Thinking with ${localModel}…`
      );
    }, 1100);

    try {
      const payload: Record<string, any> = { question: userText, provider };
      if (provider === "cloud" && hasUserCloudKey && userCloud) {
        payload.cloudOverride = {
          provider: userCloud.provider,
          model: userCloud.model || undefined,
          baseUrl: userCloud.baseUrl || undefined,
          apiKey: userCloud.apiKey,
        };
      }

      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(stageTimer);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate answer");
      }

      const assistantMsg: Message = {
        id: `${Date.now()}-a`,
        sender: "assistant",
        text: data.answer,
        pipeline: data.pipeline,
        provider: data.provider,
        model: data.model,
        sources: data.sources || [],
        isFallback: Boolean(data.isFallback),
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      clearTimeout(stageTimer);
      if (err?.name === "AbortError") {
        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-stop`,
            sender: "assistant",
            text: "Generation stopped.",
            isError: true,
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-e`,
            sender: "assistant",
            text:
              provider === "cloud"
                ? `Could not complete request: ${err.message}. Check your Cloud API key, model name, or switch to Local.`
                : `Could not complete request: ${err.message}. Check that Ollama is running locally.`,
            isError: true,
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
        ]);
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setMessages([]);
    setExpandedSource(null);
    setInput("");
    setLoading(false);
    textareaRef.current?.focus();
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleRetry = (assistantIndex: number) => {
    if (loading) return;
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i].sender === "user") {
        sendQuestion(messages[i].text);
        break;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendQuestion(input);
    }
  };

  const statusText = !aiStatus
    ? "Checking…"
    : provider === "cloud"
    ? hasUserCloudKey
      ? "Your key"
      : isCloudReady
      ? "Ready"
      : "Key needed"
    : isLocalOnline
    ? "Online"
    : aiStatus.available
    ? "Model missing"
    : "Offline";

  const statusDot = !aiStatus
    ? "bg-slate-300"
    : isCurrentReady
    ? "bg-emerald-500"
    : "bg-amber-400";

  return (
    <div className="flex flex-col h-full bg-white overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 sm:px-5 h-14 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-950 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-sm text-slate-950 truncate">
              Assistant
            </span>

            {canSwitchProvider && (
              <div
                role="tablist"
                aria-label="AI Provider"
                className="inline-flex items-center p-0.5 rounded-full border border-slate-200/80 bg-slate-50 shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={provider === "local"}
                  onClick={() => handleSelectProvider("local")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    provider === "local"
                      ? "bg-slate-950 text-white"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <HardDrive className="w-3 h-3" />
                  <span>Local</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={provider === "cloud"}
                  onClick={() => handleSelectProvider("cloud")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    provider === "cloud"
                      ? "bg-slate-950 text-white"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Cloud className="w-3 h-3" />
                  <span>Cloud</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={fetchStatus}
              title={
                provider === "cloud"
                  ? `Cloud provider: ${cloudProviderLabel} · Click to refresh`
                  : `Ollama: ${aiStatus?.endpoint || "http://127.0.0.1:11434"} · Click to refresh`
              }
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-slate-200/80 bg-slate-50/70 text-[11px] font-medium text-slate-600 hover:border-slate-300 transition-colors shrink-0"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
              <span className="truncate max-w-[130px]">{activeModel}</span>
              <span className="text-slate-300">·</span>
              <span>{statusText}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {canSwitchProvider && provider === "cloud" && (
            <button
              type="button"
              onClick={openKeyPanel}
              title={
                hasUserCloudKey
                  ? "Manage your Cloud API key"
                  : "Add your own Cloud API key"
              }
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                showKeyPanel
                  ? "bg-slate-950 text-white"
                  : "text-slate-600 hover:text-slate-950 hover:bg-slate-100"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">API key</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  hasUserCloudKey
                    ? "bg-emerald-500"
                    : isCloudReady
                    ? "bg-slate-300"
                    : "bg-amber-400"
                }`}
              />
            </button>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors"
              title="New chat"
            >
              <SquarePen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New</span>
            </button>
          )}
          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              title={isExpanded ? "Exit full view" : "Expand"}
            >
              {isExpanded ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Per-User Cloud API Key Panel */}
      {canSwitchProvider && provider === "cloud" && showKeyPanel && (
        <form
          onSubmit={handleSaveUserKey}
          className="px-4 sm:px-5 py-4 border-b border-slate-200/80 bg-slate-50/70 shrink-0 animate-fade-in"
        >
          <div className="max-w-2xl mx-auto space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-950 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                  Your Cloud API key
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Stored only in this browser for your account—never saved on the server.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyPanel(false)}
                className="p-1 text-slate-400 hover:text-slate-900 rounded-md transition-colors"
                aria-label="Close API key settings"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {keyError && (
              <p className="text-[11px] font-medium text-rose-600">{keyError}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Provider
                </label>
                <select
                  value={draftProvider}
                  onChange={(e) => {
                    setDraftProvider(e.target.value as CloudProviderType);
                    setKeyError("");
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI-compatible (OpenAI, Groq, OpenRouter)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Model <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={draftModel}
                  onChange={(e) => setDraftModel(e.target.value)}
                  placeholder={
                    draftProvider === "openai" ? "gpt-4o-mini" : "gemini-2.0-flash"
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
            </div>

            {draftProvider === "openai" && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Base URL <span className="text-slate-400 font-normal">(optional, https://)</span>
                </label>
                <input
                  type="url"
                  value={draftBaseUrl}
                  onChange={(e) => setDraftBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                API key
              </label>
              <div className="relative">
                <input
                  type={showApiKeyText ? "text" : "password"}
                  value={draftApiKey}
                  onChange={(e) => {
                    setDraftApiKey(e.target.value);
                    setKeyError("");
                  }}
                  placeholder="Paste your API key…"
                  autoComplete="off"
                  className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKeyText((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showApiKeyText ? "Hide API key" : "Show API key"}
                >
                  {showApiKeyText ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                {hasUserCloudKey && (
                  <button
                    type="button"
                    onClick={handleRemoveUserKey}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove key
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowKeyPanel(false)}
                  className="px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-slate-950 hover:bg-slate-800 text-xs font-medium text-white transition-colors"
                >
                  Save key
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Scrollable Conversation Area */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pb-4">
        {messages.length === 0 ? (
          <div
            className={`min-h-full flex flex-col items-center justify-center py-10 max-w-2xl mx-auto ${
              variant === "page" ? "sm:py-16" : ""
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-slate-950 text-white flex items-center justify-center mb-5">
              <Sparkles className="w-5 h-5" />
            </div>

            <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.025em] text-slate-950 text-center">
              How can I help you learn?
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-500 text-center max-w-md leading-relaxed">
              Ask about uploaded course materials, lecture notes, or concepts.{" "}
              {provider === "cloud" ? (
                <>
                  Using cloud{" "}
                  <span className="text-slate-700 font-medium">{cloudModel}</span>.
                </>
              ) : (
                <>
                  Processed locally with{" "}
                  <span className="text-slate-700 font-medium">{localModel}</span>.
                </>
              )}
            </p>

            {/* Mobile status pill */}
            <div className="md:hidden mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-600">
              <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
              <span>{activeModel}</span>
              <span className="text-slate-300">·</span>
              <span>{statusText}</span>
            </div>

            {provider === "cloud" && aiStatus && !isCloudReady && !showKeyPanel && (
              <div className="mt-4 px-4 py-3 rounded-xl border border-amber-200/80 bg-amber-50/70 text-xs text-amber-900 text-center max-w-md space-y-2.5">
                <p>
                  {canSwitchProvider
                    ? "Cloud LLM isn't configured yet. Add your own API key to use Cloud, or switch to Local."
                    : "Cloud LLM isn't configured yet. Ask your admin to add a shared API key, or switch to Local."}
                </p>
                {canSwitchProvider && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={openKeyPanel}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[11px] font-medium transition-colors"
                    >
                      <KeyRound className="w-3 h-3" />
                      Add your API key
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectProvider("local")}
                      className="px-3 py-1.5 rounded-full border border-amber-300/80 bg-white/80 hover:bg-white text-amber-900 text-[11px] font-medium transition-colors"
                    >
                      Switch to Local
                    </button>
                  </div>
                )}
                {user?.role === "ADMIN" && (
                  <Link
                    href="/admin/settings"
                    onClick={onClose}
                    className="block text-[11px] text-amber-800/90 underline underline-offset-2 hover:text-amber-950"
                  >
                    Or configure a shared key in Admin Settings
                  </Link>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-3xl mx-auto py-6 space-y-7">
            {messages.map((m, idx) =>
              m.sender === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[82%] rounded-2xl bg-slate-950 text-white px-4 py-2.5 text-[13.5px] sm:text-sm leading-relaxed whitespace-pre-wrap">
                    {m.text}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-3 group">
                  <div className="w-7 h-7 rounded-full border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Subtle Meta Header */}
                    {m.pipeline && (
                      <div className="flex items-center flex-wrap gap-1.5 mb-1.5 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                          {m.pipeline === "CLOUD_RAG" ? (
                            <Cloud className="w-3 h-3" />
                          ) : (
                            <Cpu className="w-3 h-3" />
                          )}
                          {m.pipeline === "CLOUD_RAG"
                            ? "Cloud RAG"
                            : m.pipeline === "LOCAL_RAG"
                            ? "Local RAG"
                            : "NL2SQL"}
                        </span>
                        {m.model && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span>{m.model}</span>
                          </>
                        )}
                        {m.isFallback && (
                          <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200/70 text-amber-700 text-[10px] font-medium">
                            Excerpt fallback
                          </span>
                        )}
                      </div>
                    )}

                    {/* Message Body */}
                    {m.isError ? (
                      <p className="text-sm text-rose-600 leading-relaxed">{m.text}</p>
                    ) : (
                      <MarkdownContent text={m.text} />
                    )}

                    {/* Expandable Sources */}
                    {m.sources && m.sources.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-100">
                        <p className="text-[11px] font-medium text-slate-400 mb-2 flex items-center gap-1.5">
                          <BookOpen className="w-3 h-3" />
                          Sources ({m.sources.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {m.sources.map((s, sIdx) => {
                            const sourceKey = `${m.id}-${sIdx}`;
                            const isOpen = expandedSource === sourceKey;
                            return (
                              <button
                                key={sourceKey}
                                type="button"
                                onClick={() =>
                                  setExpandedSource(isOpen ? null : sourceKey)
                                }
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] transition-colors ${
                                  isOpen
                                    ? "border-slate-900 bg-slate-950 text-white"
                                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300"
                                }`}
                              >
                                <span className="font-medium truncate max-w-[180px]">
                                  {s.documentTitle}
                                </span>
                                {s.pageNumber && (
                                  <span className={isOpen ? "text-slate-300" : "text-slate-400"}>
                                    p.{s.pageNumber}
                                  </span>
                                )}
                                {isOpen ? (
                                  <ChevronUp className="w-3 h-3 shrink-0" />
                                ) : (
                                  <ChevronDown className="w-3 h-3 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {m.sources.map((s, sIdx) => {
                          const sourceKey = `${m.id}-${sIdx}`;
                          if (expandedSource !== sourceKey) return null;
                          return (
                            <div
                              key={`${sourceKey}-detail`}
                              className="mt-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 text-xs text-slate-600 leading-relaxed"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1 text-[11px] text-slate-500">
                                <span className="font-medium text-slate-800 truncate">
                                  {s.documentTitle} — {s.subjectName}
                                </span>
                                {s.pageNumber && <span>Page {s.pageNumber}</span>}
                              </div>
                              <p className="text-slate-600">{s.snippet}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-2.5 flex items-center gap-1 text-slate-400 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => handleCopy(m.id, m.text)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        {copiedId === m.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRetry(idx)}
                        disabled={loading}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] hover:text-slate-900 hover:bg-slate-100 transition-colors disabled:opacity-40"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Retry</span>
                      </button>
                      <span className="text-[10px] ml-1">{m.timestamp}</span>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* Loading State */}
            {loading && (
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                </div>
                <div className="flex items-center gap-2 pt-1.5 text-xs text-slate-500">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                  </div>
                  <span>{loadingStage}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="px-4 sm:px-6 pt-2 pb-4 bg-white shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="max-w-3xl mx-auto"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-900/10 transition-colors">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your courses…"
              disabled={loading}
              className="flex-1 resize-none bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none py-1.5 max-h-40 leading-relaxed disabled:opacity-60"
            />

            {loading ? (
              <button
                type="button"
                onClick={handleStop}
                aria-label="Stop generating"
                className="w-8 h-8 rounded-full bg-slate-950 hover:bg-slate-800 text-white flex items-center justify-center shrink-0 transition-colors mb-0.5"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="w-8 h-8 rounded-full bg-slate-950 hover:bg-slate-800 text-white flex items-center justify-center shrink-0 transition-colors disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed mb-0.5"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="mt-2 text-center text-[10px] text-slate-400">
            Enter to send · Shift + Enter for newline ·{" "}
            {provider === "cloud"
              ? "Excerpts sent to configured cloud LLM"
              : "Private local inference"}
          </p>
        </form>
      </div>
    </div>
  );
}
