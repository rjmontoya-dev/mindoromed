"use client";

import Image from "next/image";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { Icon } from "@/components/site/Icon";

/** One thing to pack (or to leave at home), with its 3D icon. Built on the server from the guide text. */
export type PackItem = { id: string; text: string; icon: string; lang?: string };
export type PackGroup = { title: string; lang?: string; items: PackItem[] };

const STORE = "mmcc-packing-v1";

/**
 * "What to bring" as a checklist people can tick while they pack: the bring groups (documents,
 * records, personal items) as tappable rows with a progress bar, and the "leave at home" items in
 * a yellow panel beside them. Ticks are kept in this browser only (localStorage, a convenience:
 * the list works the same without it). Each row is a real checkbox with its text as the label.
 */
export function PackingChecklist({ groups, leave, fil }: { groups: PackGroup[]; leave?: PackGroup; fil: boolean }) {
  const uid = useId();
  const all = groups.flatMap((g) => g.items.map((it) => it.id));
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORE) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore ticks after hydration (server HTML has none).
      if (Array.isArray(saved)) setDone(saved.filter((x): x is string => typeof x === "string"));
    } catch {
      /* storage blocked: start empty */
    }
  }, []);

  const save = (next: string[]) => {
    setDone(next);
    try {
      window.localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* storage blocked: ticks last for this visit only */
    }
  };
  const toggle = (id: string) => save(done.includes(id) ? done.filter((x) => x !== id) : [...done, id]);

  const packed = all.filter((id) => done.includes(id)).length;
  const total = all.length;
  const pct = total ? Math.round((packed / total) * 100) : 0;
  const ready = total > 0 && packed === total;

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Bring: the checklist */}
      <div className="reveal pop min-w-0 rounded-feature bg-surface p-5 shadow-soft ring-1 ring-line md:p-7 lg:col-span-8">
        <div className="flex flex-wrap items-center gap-4">
          <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-[1.25rem] bg-amber-soft">
            <Image src="/images/guide/packing/bring.webp" alt="" width={160} height={160} sizes="3rem" className="h-12 w-12 drop-shadow-[0_6px_8px_rgba(5,63,92,0.18)]" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="title-card text-ink">{fil ? "Ang inyong listahan" : "Your packing list"}</h3>
            <p className="mt-0.5 text-[0.9375rem] text-muted">{fil ? "I-tap ang bawat gamit kapag naimpake na." : "Tap each item as it goes in your bag."}</p>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.9375rem]">
            <p id={`${uid}-progress`} aria-live="polite" className="font-bold text-ink">
              {ready ? (
                <span className="inline-flex items-center gap-1.5 text-ok">
                  <Icon name="check" size={18} /> {fil ? "Handa na kayo!" : "All packed. You're ready!"}
                </span>
              ) : fil ? (
                `${packed} sa ${total} ang naimpake`
              ) : (
                `${packed} of ${total} packed`
              )}
            </p>
            <span className="flex items-center gap-3">
              {packed > 0 ? (
                <button
                  type="button"
                  onClick={() => save([])}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[0.875rem] font-semibold text-blue ring-1 ring-inset ring-line transition-colors hover:bg-mist"
                >
                  <Icon name="x" size={14} /> {fil ? "Burahin ang tsek" : "Clear ticks"}
                </button>
              ) : null}
              <span aria-hidden="true" className="tabular-nums text-muted">{pct}%</span>
            </span>
          </div>
          <div
            role="progressbar"
            aria-labelledby={`${uid}-progress`}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={packed}
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-mist"
          >
            <span className={`block h-full rounded-full transition-[width] duration-500 ${ready ? "bg-ok" : "bg-amber"}`} style={{ width: `${pct}%` }} />
          </div>
        </div>

        {groups.map((g, gi) => {
          const n = g.items.filter((it) => done.includes(it.id)).length;
          return (
            <fieldset key={`${g.title}-${gi}`} className="mt-6 min-w-0">
              <legend className="flex w-full items-center justify-between gap-3">
                <span lang={g.lang} className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-gold-deep">
                  {g.title}
                </span>
                <span className="text-[0.8125rem] font-semibold tabular-nums text-muted">
                  {n}/{g.items.length}
                </span>
              </legend>
              <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                {g.items.map((it) => {
                  const on = done.includes(it.id);
                  return (
                    <li key={it.id}>
                      <label
                        className={`group flex h-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 pr-3 ring-1 ring-inset transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-action ${
                          on ? "bg-amber-soft ring-amber" : "bg-cloud ring-line hover:bg-mist"
                        }`}
                      >
                        <input type="checkbox" checked={on} onChange={() => toggle(it.id)} className="sr-only" />
                        <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white shadow-soft">
                          <Image src={it.icon} alt="" width={160} height={160} sizes="2.5rem" className={`h-9 w-9 transition-transform duration-200 ${on ? "" : "motion-safe:group-hover:scale-110"}`} />
                        </span>
                        <span lang={it.lang} className={`min-w-0 flex-1 text-[0.9375rem] font-semibold leading-snug ${on ? "text-muted line-through decoration-2" : "text-ink"}`}>
                          {it.text}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`grid h-6 w-6 shrink-0 place-items-center rounded-md transition-colors ${on ? "bg-action text-white" : "bg-white ring-2 ring-inset ring-line"}`}
                        >
                          {on ? <Icon name="check" size={15} /> : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
      </div>

      {/* Leave at home */}
      {leave ? (
        <aside aria-labelledby={`${uid}-leave`} className="reveal pop min-w-0 rounded-feature bg-amber-soft p-5 ring-1 ring-inset ring-amber/40 md:p-7 lg:col-span-4" style={{ "--reveal-delay": "80ms" } as CSSProperties}>
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-[1.25rem] bg-white shadow-soft">
              <Image src="/images/guide/packing/home.webp" alt="" width={160} height={160} sizes="3rem" className="h-12 w-12 drop-shadow-[0_6px_8px_rgba(5,63,92,0.18)]" />
            </span>
            <div className="min-w-0">
              <h3 id={`${uid}-leave`} lang={leave.lang} className="title-card text-ink">
                {leave.title}
              </h3>
              <p className="mt-0.5 text-[0.9375rem] text-ink/75">{fil ? "Mas ligtas ang mga ito sa bahay." : "These are safer at home."}</p>
            </div>
          </div>
          <ul className="mt-5 grid gap-2.5">
            {leave.items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 rounded-2xl bg-white/80 p-2.5 pr-3 ring-1 ring-inset ring-amber/30">
                <span aria-hidden="true" className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white shadow-soft">
                  <Image src={it.icon} alt="" width={160} height={160} sizes="2.5rem" className="h-9 w-9 opacity-90" />
                  <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-er text-white ring-2 ring-white">
                    <Icon name="x" size={12} />
                  </span>
                </span>
                <span lang={it.lang} className="min-w-0 flex-1 text-[0.9375rem] font-semibold leading-snug text-ink">
                  <span className="sr-only">{fil ? "Huwag dalhin: " : "Don't bring: "}</span>
                  {it.text}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </div>
  );
}
