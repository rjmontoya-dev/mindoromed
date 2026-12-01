"use client";

import type { ReactNode } from "react";

/** Opens the chat panel, optionally asking a question straight away. */
export function ChatButton({ children, question, className = "btn btn-gold" }: { children: ReactNode; question?: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent("mmcc:open-chat", { detail: question }))}>
      {children}
    </button>
  );
}
