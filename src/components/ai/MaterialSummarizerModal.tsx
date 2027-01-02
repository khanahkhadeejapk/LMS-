"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Download,
  HardDrive,
  Layers,
  ListChecks,
  RotateCcw,
  Shuffle,
  Sigma,
  Sparkles,
  X,
} from "lucide-react";

type ProviderMode = "local" | "cloud";
type TabKey = "bullets" | "flashcards" | "definitions" | "formulas";

interface Flashcard {
  question: string;
  answer: string;
}

interface KeyDefinition {
  term: string;
  definition: string;
}

interface FormulaItem {
  name: string;
  expression: string;
  explanation: string;
}

interface StudySummary {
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
  provider: ProviderMode;
  model: string;
  isFallback?: boolean;
  fallbackNote?: string;
}

export interface SummarizerMaterial {
  id: string;
  title: string;
  fileName?: string;
  subject?: { name?: string; code?: string };
}

function buildMarkdown(summary: StudySummary): string {
  const lines: string[] = [
    `# ${summary.title} — AI Study Pack`,
    ``,
    `> Generated via ${summary.provider === "cloud" ? "Cloud" : "Local"} LLM (${summary.model}) · ${summary.sourcePages} page(s)`,
    ``,
    `## Overview`,
    summary.overview,
    ``,
  ];

  if (summary.revisionBullets.length > 0) {
    lines.push(`## Revision Bullets`);
    summary.revisionBullets.forEach((b) => lines.push(`- ${b}`));
    lines.push(``);
  }

  if (summary.keyDefinitions.length > 0) {
    lines.push(`## Key Definitions`);
    summary.keyDefinitions.forEach((d) => lines.push(`- **${d.term}:** ${d.definition}`));
    lines.push(``);
  }

  if (summary.formulas.length > 0) {
    lines.push(`## Formula Sheet`);
    summary.formulas.forEach((f) => {
      lines.push(`### ${f.name}`);
      lines.push(`\`${f.expression}\``);
      if (f.explanation) lines.push(f.explanation);
      lines.push(``);
    });
  }

  if (summary.flashcards.length > 0) {
    lines.push(`## Flashcards`);
    summary.flashcards.forEach((fc, idx) => {
      lines.push(`**${idx + 1}. Q:** ${fc.question}`);
      lines.push(`**A:** ${fc.answer}`);
      lines.push(``);
    });
  }

  return lines.join("\n").trim();
}

export function MaterialSummarizerModal({
  material,
  onClose,
}: {
  material: SummarizerMaterial | null;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [mounted, setMounted] = useState(false);

  const [provider, setProvider] = useState<ProviderMode>("local");
  const [activeTab, setActiveTab] = useState<TabKey>("bullets");
  const [summary, setSummary] = useState<StudySummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  // Flashcards state
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Simple in-memory cache keyed by materialId::provider
  const cacheRef = useRef<Map<string, StudySummary>>(new Map());

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync preferred provider from localStorage when opening
  useEffect(() => {
    if (!material) return;
    try {
      const saved = window.localStorage.getItem("lms_ai_provider");
      if (saved === "local" || saved === "cloud") {
        setProvider(saved);
        return;
      }
    } catch {
      // ignore
    }
    setProvider("local");
  }, [material?.id]);

  // Body scroll lock & keyboard shortcuts (Esc to close, Space to flip, arrows to step flashcards)
  useEffect(() => {
    if (!material) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (activeTab === "flashcards" && cards.length > 0) {
        if (e.key === " " && (e.target as HTMLElement)?.tagName !== "BUTTON") {
          e.preventDefault();
          setFlipped((f) => !f);
        } else if (e.key === "ArrowRight") {
          setFlipped(false);
          setCardIndex((i) => (i + 1) % cards.length);
        } else if (e.key === "ArrowLeft") {
          setFlipped(false);
          setCardIndex((i) => (i - 1 + cards.length) % cards.length);
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [material, activeTab, cards.length, onClose]);

  const applySummary = (data: StudySummary) => {
    setSummary(data);
    setCards(data.flashcards || []);
    setCardIndex(0);
    setFlipped(false);
  };

  const generateSummary = async (
    targetMaterial: SummarizerMaterial,
    targetProvider: ProviderMode,
    forceRefresh = false
  ) => {
    const cacheKey = `${targetMaterial.id}::${targetProvider}`;
    if (!forceRefresh && cacheRef.current.has(cacheKey)) {
      applySummary(cacheRef.current.get(cacheKey)!);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setSummary(null);

    try {
      const payload: Record<string, any> = {
        materialId: targetMaterial.id,
        provider: targetProvider,
      };

      // Attach user's personal Cloud BYOK override if saved in this browser
      if (targetProvider === "cloud" && user?.id) {
        try {
          const raw = window.localStorage.getItem(`lms_ai_user_cloud_${user.id}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.apiKey) {
              payload.cloudOverride = {
                provider: parsed.provider === "openai" ? "openai" : "gemini",
                model: parsed.model || undefined,
                baseUrl: parsed.baseUrl || undefined,
                apiKey: parsed.apiKey,
              };
            }
          }
        } catch {
          // ignore storage errors
        }
      }

      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate summary.");
      }

      cacheRef.current.set(cacheKey, data.summary);
      applySummary(data.summary);
    } catch (err: any) {
      setError(err.message || "Could not summarize this material.");
    } finally {
      setLoading(false);
    }
  };

  // Auto-generate when opening or switching provider
  useEffect(() => {
    if (!material) return;
    setActiveTab("bullets");
    generateSummary(material, provider, false);
  }, [material?.id, provider]);

  const handleCopyMarkdown = () => {
    if (!summary) return;
    navigator.clipboard.writeText(buildMarkdown(summary)).catch(() => {});
    setCopied(true);
    showToast("Study pack copied as Markdown");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadMarkdown = () => {
    if (!summary) return;
    const blob = new Blob([buildMarkdown(summary)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = summary.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${safeName || "study-pack"}-summary.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShuffleCards = () => {
    setCards((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
    setCardIndex(0);
    setFlipped(false);
  };

  if (!material || !mounted) return null;

  const tabs: Array<{ key: TabKey; label: string; icon: React.ElementType; count?: number }> = [
    { key: "bullets", label: "Revision", icon: ListChecks, count: summary?.revisionBullets.length },
    { key: "flashcards", label: "Flashcards", icon: Layers, count: cards.length },
    { key: "definitions", label: "Definitions", icon: BookOpen, count: summary?.keyDefinitions.length },
    { key: "formulas", label: "Formulas", icon: Sigma, count: summary?.formulas.length },
  ];

  const currentCard = cards[cardIndex];

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-lilac-950/25 backdrop-blur-md animate-fade-in"
    >
      <div className="w-full max-w-3xl h-[680px] max-h-[88vh] glass-modal rounded-3xl overflow-hidden flex flex-col animate-scale-up">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/55 bg-white/45 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl glass-pill-lilac text-lilac-950 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-lilac-950 truncate">
                {material.title}
              </h2>
              <p className="text-[11px] text-lilac-900/70 truncate mt-0.5">
                AI Study Pack
                {material.subject?.name ? ` · ${material.subject.name}` : ""}
                {summary?.sourcePages ? ` · ${summary.sourcePages} page(s)` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Local | Cloud Toggle */}
            <div className="inline-flex items-center p-0.5 rounded-full border border-lilac-200/80 bg-white/60">
              <button
                type="button"
                onClick={() => setProvider("local")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all apple-press ${
                  provider === "local"
                    ? "glass-pill-lilac text-lilac-950 font-semibold"
                    : "text-lilac-900/70 hover:text-lilac-950"
                }`}
              >
                <HardDrive className="w-3 h-3" />
                <span className="hidden sm:inline">Local</span>
              </button>
              <button
                type="button"
                onClick={() => setProvider("cloud")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all apple-press ${
                  provider === "cloud"
                    ? "glass-pill-lilac text-lilac-950 font-semibold"
                    : "text-lilac-900/70 hover:text-lilac-950"
                }`}
              >
                <Cloud className="w-3 h-3" />
                <span className="hidden sm:inline">Cloud</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close summarizer"
              className="p-1.5 rounded-xl text-lilac-800 hover:text-lilac-950 hover:bg-white/60 transition-colors apple-press"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs & Action Strip */}
        <div className="px-5 py-3 border-b border-lilac-100/80 bg-white/35 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-full border border-lilac-200/70 bg-white/65">
            {tabs.map(({ key, label, icon: Icon, count }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all apple-press ${
                  activeTab === key
                    ? "glass-pill-lilac text-lilac-950 font-semibold"
                    : "text-lilac-900/70 hover:text-lilac-950"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
                {typeof count === "number" && !loading && summary && (
                  <span className="text-[10px] opacity-70">{count}</span>
                )}
              </button>
            ))}
          </div>

          {summary && !loading && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => generateSummary(material, provider, true)}
                title="Regenerate"
                className="p-1.5 rounded-lg text-lilac-800 hover:text-lilac-950 hover:bg-white/60 transition-colors apple-press"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCopyMarkdown}
                title="Copy as Markdown"
                className="p-1.5 rounded-lg text-lilac-800 hover:text-lilac-950 hover:bg-white/60 transition-colors apple-press"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                title="Download .md study pack"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-pill text-[11px] font-medium text-lilac-950"
              >
                <Download className="w-3 h-3" />
                <span>.md</span>
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5">
          {loading ? (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2.5 text-xs font-medium text-lilac-900/80">
                <div className="w-4 h-4 border-2 border-lilac-200 border-t-lilac-700 rounded-full animate-spin" />
                <span>
                  Generating revision bullets, flashcards, definitions &amp; formulas via{" "}
                  {provider === "cloud" ? "Cloud LLM" : "Local Ollama"}…
                </span>
              </div>
              <div className="h-20 rounded-2xl bg-white/60 animate-pulse" />
              <div className="space-y-2.5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="h-10 rounded-xl bg-white/50 animate-pulse" />
                ))}
              </div>
            </div>
          ) : error ? (
            <div className="py-12 text-center max-w-md mx-auto space-y-3">
              <p className="text-sm font-semibold text-rose-700">Couldn&apos;t summarize this document</p>
              <p className="text-xs text-lilac-900/75 leading-relaxed">{error}</p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => generateSummary(material, provider, true)}
                  className="px-4 py-2 rounded-full glass-pill-lilac liquid-shine text-xs font-semibold text-lilac-950"
                >
                  Try again
                </button>
                {provider === "cloud" && (
                  <button
                    type="button"
                    onClick={() => setProvider("local")}
                    className="px-4 py-2 rounded-full glass-pill text-xs font-medium text-lilac-950"
                  >
                    Switch to Local
                  </button>
                )}
              </div>
            </div>
          ) : summary ? (
            <>
              {/* Model / fallback strip */}
              {summary.isFallback && summary.fallbackNote && (
                <div className="px-4 py-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/75 text-xs text-amber-900 leading-relaxed">
                  {summary.fallbackNote}
                </div>
              )}

              {/* TAB 1: Overview & Revision Bullets */}
              {activeTab === "bullets" && (
                <div className="space-y-5 animate-fade-in">
                  {summary.overview && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-white/75 border border-white/80">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-lilac-700 mb-1.5">
                        Overview
                      </p>
                      <p className="text-sm text-lilac-950 leading-relaxed">
                        {summary.overview}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-lilac-800/80 px-1">
                      High-Yield Revision Bullets
                    </p>
                    {summary.revisionBullets.length === 0 ? (
                      <p className="text-xs text-lilac-900/60 px-1">No revision bullets generated.</p>
                    ) : (
                      <ul className="space-y-2">
                        {summary.revisionBullets.map((bullet, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/70 border border-white/80 text-sm text-lilac-950 leading-relaxed"
                          >
                            <span className="w-5 h-5 rounded-full bg-lilac-200/80 text-lilac-950 text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: Interactive Flashcards */}
              {activeTab === "flashcards" && (
                <div className="space-y-5 animate-fade-in">
                  {cards.length === 0 ? (
                    <div className="py-12 text-center text-xs text-lilac-900/65">
                      No flashcards were extracted from this material.
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs text-lilac-900/75">
                        <span>
                          Card <strong className="text-lilac-950">{cardIndex + 1}</strong> of{" "}
                          {cards.length}
                        </span>
                        <button
                          type="button"
                          onClick={handleShuffleCards}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-[11px] font-medium text-lilac-950"
                        >
                          <Shuffle className="w-3 h-3" /> Shuffle
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setFlipped((f) => !f)}
                        className="w-full min-h-[260px] p-7 sm:p-10 rounded-3xl glass-panel glass-panel-hover flex flex-col items-center justify-center text-center apple-press cursor-pointer"
                      >
                        <span className="px-2.5 py-0.5 rounded-full bg-lilac-200/70 text-[10px] font-semibold uppercase tracking-wider text-lilac-900 mb-5">
                          {flipped ? "Answer" : "Question"}
                        </span>
                        <p className="text-base sm:text-lg font-medium text-lilac-950 leading-relaxed max-w-xl">
                          {flipped ? currentCard.answer : currentCard.question}
                        </p>
                        <span className="mt-6 text-[11px] text-lilac-800/60">
                          Click card or press Space to {flipped ? "see question" : "reveal answer"}
                        </span>
                      </button>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setFlipped(false);
                            setCardIndex((i) => (i - 1 + cards.length) % cards.length);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full glass-pill text-xs font-medium text-lilac-950"
                        >
                          <ChevronLeft className="w-4 h-4" /> Previous
                        </button>

                        <div className="flex items-center gap-1.5">
                          {cards.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              aria-label={`Go to card ${i + 1}`}
                              onClick={() => {
                                setFlipped(false);
                                setCardIndex(i);
                              }}
                              className={`h-1.5 rounded-full transition-all ${
                                i === cardIndex
                                  ? "w-5 bg-lilac-700"
                                  : "w-1.5 bg-lilac-300/80 hover:bg-lilac-400"
                              }`}
                            />
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setFlipped(false);
                            setCardIndex((i) => (i + 1) % cards.length);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full glass-pill-lilac liquid-shine text-xs font-semibold text-lilac-950"
                        >
                          Next <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 3: Key Definitions */}
              {activeTab === "definitions" && (
                <div className="animate-fade-in">
                  {summary.keyDefinitions.length === 0 ? (
                    <div className="py-12 text-center text-xs text-lilac-900/65">
                      No key definitions were detected in this document.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {summary.keyDefinitions.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-2xl bg-white/75 border border-white/85 space-y-1.5"
                        >
                          <h4 className="text-sm font-semibold text-lilac-950">
                            {item.term}
                          </h4>
                          <p className="text-xs text-lilac-900/80 leading-relaxed">
                            {item.definition}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Formula Sheet */}
              {activeTab === "formulas" && (
                <div className="animate-fade-in">
                  {summary.formulas.length === 0 ? (
                    <div className="py-12 text-center space-y-1.5">
                      <Sigma className="w-7 h-7 text-lilac-400 mx-auto" />
                      <p className="text-sm font-medium text-lilac-950">
                        No formulas detected
                      </p>
                      <p className="text-xs text-lilac-900/65">
                        This material doesn&apos;t appear to contain mathematical formulas or complexity expressions.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {summary.formulas.map((f, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-2xl bg-white/75 border border-white/85 space-y-2"
                        >
                          <p className="text-xs font-semibold text-lilac-800">{f.name}</p>
                          <div className="px-3.5 py-2.5 rounded-xl bg-lilac-950 text-lilac-50 font-mono text-xs sm:text-sm overflow-x-auto">
                            {f.expression}
                          </div>
                          {f.explanation && (
                            <p className="text-xs text-lilac-900/80 leading-relaxed">
                              {f.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer Meta */}
        {summary && !loading && (
          <div className="px-5 py-2.5 border-t border-white/45 bg-white/35 flex items-center justify-between text-[10px] text-lilac-900/70 shrink-0">
            <span>
              {summary.provider === "cloud" ? "Cloud" : "Local"} · {summary.model}
            </span>
            <span>{Math.ceil(summary.sourceChars / 1000)}k chars analyzed</span>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
