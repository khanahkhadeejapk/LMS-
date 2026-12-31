"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Sparkles,
  Send,
  Bot,
  User,
  BookOpen,
  Cpu,
  Database,
  Minimize2,
  Maximize2,
  X,
} from "lucide-react";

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
  useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hello! Ask me conceptual questions about your course materials, algorithms, and theory (handled locally via Phi 3.5 & RAG), or inquiries about database records.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStateText, setLoadingStateText] = useState("Searching course materials...");
  const [aiStatus, setAiStatus] = useState<any>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetch("/api/ai/ask")
        .then((res) => res.json())
        .then((data) => setAiStatus(data))
        .catch(() => setAiStatus({ available: false }));
    }
  }, [isOpen]);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/30 backdrop-blur-sm animate-fade-in">
      <div
        className={`bg-white rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-900/5 flex flex-col overflow-hidden transition-all duration-200 ${
          isExpanded
            ? "w-full h-[94vh] max-w-5xl"
            : "w-full max-w-2xl h-[640px] max-h-[90vh]"
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-950 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-sm text-slate-950">Academic AI Assistant</h3>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  Private RAG
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Local Phi 3.5 & nomic-embed-text
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-slate-400">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              title={isExpanded ? "Collapse" : "Expand"}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Strip */}
        <div className="px-5 py-2 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-slate-400" />
              Phi 3.5
            </span>
            <span className="text-slate-300">·</span>
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-slate-400" />
              nomic-embed-text
            </span>
          </div>
          <span className="flex items-center gap-1.5 shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                aiStatus?.available ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
            {aiStatus?.available ? "Ollama active" : "Standby vectorizer"}
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-white">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-2.5 ${
                m.sender === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.sender === "assistant" && (
                <div className="w-7 h-7 rounded-full border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                  m.sender === "user"
                    ? "bg-slate-950 text-white"
                    : "bg-slate-50 text-slate-800 border border-slate-200/70"
                }`}
              >
                {m.sender === "assistant" && m.pipeline && (
                  <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-slate-200/70 text-[10px] text-slate-500">
                    <span className="font-medium text-slate-700 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-indigo-600" />
                      {m.pipeline === "LOCAL_RAG" ? "Local RAG" : "NL2SQL"}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>{m.model}</span>
                  </div>
                )}

                <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                  {m.text.split(/(https?:\/\/\S+)/g).map((part, i) =>
                    i % 2 ? (
                      <a
                        key={i}
                        href={part}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-indigo-600 break-all"
                      >
                        {part}
                      </a>
                    ) : (
                      part
                    )
                  )}
                </div>

                {m.sources && m.sources.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-2">
                    <p className="text-[10px] font-medium text-slate-500 flex items-center gap-1.5">
                      <BookOpen className="w-3 h-3 text-slate-400" />
                      Sources
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {m.sources.map((s, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-lg bg-white border border-slate-200/70 text-[11px] text-slate-700"
                        >
                          <div className="font-medium text-slate-900 truncate">
                            {s.documentTitle}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center justify-between mt-0.5">
                            <span>{s.subjectName}</span>
                            {s.pageNumber && <span>p. {s.pageNumber}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  className={`text-[10px] mt-1.5 flex items-center justify-end ${
                    m.sender === "user" ? "text-slate-400" : "text-slate-400"
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>

              {m.sender === "user" && (
                <div className="w-7 h-7 rounded-full bg-slate-950 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-2.5 justify-start">
              <div className="w-7 h-7 rounded-full border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center shrink-0">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="bg-slate-50 rounded-2xl px-4 py-3 border border-slate-200/70 space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
                  <span className="text-xs font-medium text-slate-700">
                    {loadingStateText}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Processing locally to safeguard privacy.
                </p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 2 && (
          <div className="px-5 py-2.5 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
            {sampleQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => setInput(q)}
                className="px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-600 text-[11px] shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="p-3.5 bg-white border-t border-slate-100 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about course materials or records..."
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-full border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 disabled:opacity-60 transition-colors"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white font-medium text-xs sm:text-sm transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>Ask</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
