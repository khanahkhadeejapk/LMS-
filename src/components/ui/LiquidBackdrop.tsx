"use client";

import React from "react";

/**
 * Soft drifting luminous backdrop behind translucent liquid glass surfaces.
 * - "lilac": rich #DAB1DA liquid canvas (landing, login, forgot-password)
 * - "light": crisp white canvas with subtle drifting #DAB1DA accents (dashboard)
 */
export function LiquidBackdrop({
  variant = "lilac",
}: {
  variant?: "lilac" | "light";
}) {
  if (variant === "light") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-white"
      >
        {/* Soft top-left #DAB1DA mist */}
        <div className="orb-a absolute -top-40 -left-28 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(218,177,218,0.34)_0%,rgba(218,177,218,0)_68%)]" />

        {/* Soft top-right lavender sheen */}
        <div className="orb-b absolute -top-28 -right-32 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(235,222,255,0.38)_0%,rgba(235,222,255,0)_66%)]" />

        {/* Subtle bottom-left blush-lilac glow */}
        <div className="orb-c absolute -bottom-44 left-[18%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(246,214,242,0.32)_0%,rgba(246,214,242,0)_68%)]" />

        {/* Subtle bottom-right orchid accent */}
        <div className="orb-a absolute -bottom-36 -right-24 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(218,177,218,0.28)_0%,rgba(218,177,218,0)_68%)] [animation-direction:reverse]" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-br from-[#e7cae7] via-[#dab1da] to-[#c996cb]"
    >
      {/* Top-left pearl white highlight */}
      <div className="orb-a absolute -top-36 -left-28 h-[540px] w-[540px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.72)_0%,rgba(255,255,255,0)_68%)]" />

      {/* Top-right soft periwinkle-lilac glow */}
      <div className="orb-b absolute -top-24 -right-32 h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(235,222,255,0.68)_0%,rgba(235,222,255,0)_66%)]" />

      {/* Bottom-left rose-quartz refraction */}
      <div className="orb-c absolute -bottom-40 left-[12%] h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(252,226,245,0.66)_0%,rgba(252,226,245,0)_68%)]" />

      {/* Bottom-right deep orchid depth */}
      <div className="orb-a absolute -bottom-32 -right-20 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(186,122,190,0.5)_0%,rgba(186,122,190,0)_68%)] [animation-direction:reverse]" />
    </div>
  );
}
