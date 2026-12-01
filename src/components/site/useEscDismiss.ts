"use client";

import { useEffect, useState } from "react";

/**
 * Hover/focus labels must be dismissible without moving the pointer or focus (WCAG 1.4.13).
 * Esc hides the label; it comes back the next time the trigger is hovered or focused.
 * Spread `handlers` on the trigger and add `invisible` to the label while `hidden` is true.
 */
export function useEscDismiss() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setHidden(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const reset = () => setHidden(false);
  return { hidden, handlers: { onMouseEnter: reset, onMouseLeave: reset, onFocus: reset, onBlur: reset } };
}
