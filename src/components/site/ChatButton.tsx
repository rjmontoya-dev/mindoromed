"use client";

import type { ReactNode } from "react";
import { OPEN_CHAT_EVENT } from "./ChatWidget";

/**
 * Opens the chat panel, optionally asking a question straight away.
 * Default style is the white button for deep blue bands; pass `btn btn-primary`
 * or `btn btn-ghost` on light surfaces.
 */
export function ChatButton({ children, question, className = "btn btn-light" }: { children: ReactNode; question?: string; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      aria-haspopup="dialog"
      aria-controls="mmcc-chat-panel"
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT, { detail: question }))}
    >
      {children}
    </button>
  );
}
