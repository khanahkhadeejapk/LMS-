"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AIChatPanel } from "./AIChatPanel";

export function AIAssistantModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-950/35 backdrop-blur-sm animate-fade-in"
    >
      <div
        className={`rounded-2xl border border-slate-200/80 shadow-2xl shadow-slate-900/10 overflow-hidden bg-white transition-all duration-200 animate-scale-up flex flex-col ${
          isExpanded
            ? "w-full max-w-5xl h-[92vh]"
            : "w-full max-w-2xl h-[660px] max-h-[88vh]"
        }`}
      >
        <AIChatPanel
          variant="modal"
          isExpanded={isExpanded}
          onToggleExpand={() => setIsExpanded((v) => !v)}
          onClose={onClose}
        />
      </div>
    </div>,
    document.body
  );
}
