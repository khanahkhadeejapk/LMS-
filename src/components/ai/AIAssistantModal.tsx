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
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-lilac-950/25 backdrop-blur-md animate-fade-in"
    >
      <div
        className={`rounded-3xl glass-modal overflow-hidden transition-[width,height,max-width] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] animate-scale-up flex flex-col ${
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
