"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Sparkles,
  Send,
  Bot,
  User,
  BookOpen,
  FileText,
  AlertCircle,
  HelpCircle,
  Cpu,
  Database,
  ArrowRight,
  Minimize2,
  Maximize2,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

interface Message {
  id: string;
  sender: "user" | "assistant";
  text: string;
  pipeline?: "LOCAL_RAG" | "NL2SQL";
  model?: string;
  sources?: Array<{
    documentTitle: string;
    fileName: string;
    subjectName: string;
    pageNumber: number | null;
    snippet: string;
  }>;
  timestamp: string;
}

export function AIAssistantModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hello! I am your LMS Academic Assistant. Ask me conceptual questions about your course materials, algorithms, and theory (handled locally via Phi 3.5 & RAG), or inquiries about database records.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStateText, setLoadingStateText] = useState("Searching course materials...");
  const [aiStatus, setAiStatus] = useState<any>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check local AI daemon status
  useEffect(() => {
    if (isOpen) {
      fetch("/api/ai/ask")
        .then((res) => res.json())
        .then((data) => setAiStatus(data))
        .catch(() => setAiStatus({ available: false }));
    }
  }, [isOpen]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  if (!isOpen) return null;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input.trim();
    const userMsg: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setLoadingStateText("Searching course materials & matching vectors...");

    // Staged status animation
    const stageTimer = setTimeout(() => {
      setLoadingStateText("Generating grounded answer with Local Phi 3.5...");
    }, 1200);

    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: userText }),
      });

      clearTimeout(stageTimer);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate answer");
      }

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: "assistant",
        text: data.answer,
        pipeline: data.pipeline,
        model: data.model,
        sources: data.sources || [],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      clearTimeout(stageTimer);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "assistant",
          text: `Local AI service encountered a temporary error: ${err.message}. Please verify the local model runtime is accessible.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sampleQuestions = [
    "What is normalization and 2NF in DBMS?",
    "What is the balance factor of an AVL tree?",
    "Difference between memoization and tabulation?",
    "How many students are enrolled in Grade 10?",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div
        className={`bg-white rounded-2xl shadow-2xl flex flex-col border border-slate-200 overflow-hidden transition-all duration-300 ${
          isExpanded
            ? "w-full h-[95vh] max-w-5xl"
            : "w-full max-w-2xl h-[650px] max-h-[90vh]"
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">LMS Academic AI Assistant</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Local RAG • Private
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Phi 3.5 & nomic-embed-text running locally for privacy-preserving Q&A
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-300">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              title={isExpanded ? "Collapse" : "Expand"}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Runtime Badge Strip */}
        <div className="px-5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-indigo-600" />
              <strong>LLM:</strong> Phi 3.5 (Local)
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-cyan-600" />
              <strong>Embeddings:</strong> nomic-embed-text
            </span>
          </div>
          <span className="text-[11px] text-slate-500 flex items-center gap-1">
            <span
              className={`w-2 h-2 rounded-full ${
                aiStatus?.available ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
            {aiStatus?.available ? "Ollama Active" : "Local Standby Vectorizer"}
          </span>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${
                m.sender === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.sender === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 shadow-sm ${
                  m.sender === "user"
                    ? "bg-indigo-600 text-white rounded-tr-none"
                    : "bg-white text-slate-800 border border-slate-200/80 rounded-tl-none"
                }`}
              >
                {/* Meta header for assistant */}
                {m.sender === "assistant" && m.pipeline && (
                  <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-slate-100 text-[11px] text-slate-500">
                    <span className="font-semibold text-indigo-600 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {m.pipeline === "LOCAL_RAG" ? "Local RAG Pipeline" : "NL2SQL Pipeline"}
                    </span>
                    <span>•</span>
                    <span>Model: {m.model}</span>
                  </div>
                )}

                {/* Body Text */}
                <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                  {m.text.split(/(https?:\/\/\S+)/g).map((part, i) =>
                    i % 2 ? (
                      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="underline text-indigo-600 break-all">
                        {part}
                      </a>
                    ) : (
                      part
                    )
                  )}
                </div>

                {/* Sources & Citations */}
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                      Retrieved Course Sources:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {m.sources.map((s, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 text-[11px] text-slate-700 hover:border-indigo-300 transition-colors"
                        >
                          <div className="font-semibold text-indigo-700 truncate">
                            {s.documentTitle}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center justify-between mt-0.5">
                            <span>{s.subjectName}</span>
                            {s.pageNumber && (
                              <span className="font-medium text-slate-600">
                                Page {s.pageNumber}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  className={`text-[10px] mt-2 flex items-center justify-end ${
                    m.sender === "user" ? "text-indigo-200" : "text-slate-400"
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>

              {m.sender === "user" && (
                <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm animate-pulse">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white rounded-2xl rounded-tl-none p-4 border border-slate-200/80 shadow-sm space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-semibold text-indigo-700 animate-pulse">
                    {loadingStateText}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Processing locally on premise to safeguard institutional privacy...
                </p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        {messages.length <= 2 && (
          <div className="px-5 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-slate-400 shrink-0 text-[11px] font-medium">Try asking:</span>
            {sampleQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setInput(q);
                }}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 text-[11px] shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-3.5 bg-white border-t border-slate-100 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about course materials or database..."
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 focus:border-indigo-600 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-medium text-xs sm:text-sm hover:bg-indigo-700 transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <span>Ask</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
