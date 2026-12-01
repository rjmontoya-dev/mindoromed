"use client";

import { setMotionPreference, staticReason } from "./gate";
import { useMotionLevel, usePrefersReducedMotion } from "./useMotion";

/**
 * Footer switch: "Reduce motion" / "Bawasan ang galaw". Pressed when the motion
 * level is static. Applies live (no reload). When the level is forced by the
 * device (OS reduced-motion setting, low memory) or the connection (Save-Data,
 * 2g) it stays pressed and disabled with a note saying why: clicking could not
 * change anything. Hidden without JavaScript (`js-only`), since it needs scripts.
 */
export function MotionToggle({ fil, className = "" }: { fil: boolean; className?: string }) {
  const level = useMotionLevel();
  const osReduce = usePrefersReducedMotion() === true;
  // `level` is null on the server and while hydrating, so the reason is too (no mismatch).
  const reason = osReduce ? "os" : level === "static" ? staticReason() : null;
  const forced = reason === "os" || reason === "network" || reason === "device";
  const pressed = level === "static" || osReduce;

  let note: string | null = null;
  if (reason === "os" || reason === "device") note = fil ? "(itinakda ng inyong device)" : "(set by your device)";
  else if (reason === "network") note = fil ? "(itinakda ng data saver o mabagal na koneksyon)" : "(set by data saver or a slow connection)";

  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={forced}
      onClick={() => setMotionPreference(pressed ? "auto" : "static")}
      className={`js-only motion-toggle inline-flex min-h-11 items-center gap-2.5 rounded-full border border-white/40 px-4 py-2 text-left text-sm font-bold text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:hover:bg-transparent ${className}`}
    >
      {/* Switch track: position of the knob (and the filled track) shows the state, not colour alone. */}
      <span aria-hidden="true" className={`relative inline-block h-5 w-9 shrink-0 rounded-full border-2 border-white ${pressed ? "bg-white" : "bg-transparent"}`}>
        <span className={`absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full transition-[left] duration-200 ${pressed ? "left-[1.125rem] bg-[#053f5c]" : "left-0.5 bg-white"}`} />
      </span>
      <span>
        {fil ? "Bawasan ang galaw" : "Reduce motion"}
        {note ? <span className="font-semibold text-white/85"> {note}</span> : null}
      </span>
    </button>
  );
}
