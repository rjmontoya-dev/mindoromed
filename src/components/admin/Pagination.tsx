"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "./icons";

/** Rows per page in admin tables. */
export const PAGE_SIZE = 10;

export type Paged<T> = { items: T[]; page: number; pages: number; total: number; size: number; setPage: (n: number) => void };

/**
 * One page of `rows`. Pass `resetKey` (the current filter or search) to go back to page 1 when it
 * changes; otherwise the page only moves when staff turn it, and is pulled back in range when rows
 * disappear (for example after a refresh).
 */
export function usePaged<T>(rows: T[], size = PAGE_SIZE, resetKey?: unknown): Paged<T> {
  const [state, setState] = useState({ page: 1, key: resetKey });
  let page = state.page;
  if (!Object.is(state.key, resetKey)) {
    page = 1;
    setState({ page: 1, key: resetKey });
  }
  const pages = Math.max(1, Math.ceil(rows.length / size));
  page = Math.min(page, pages);
  return {
    items: rows.slice((page - 1) * size, page * size),
    page,
    pages,
    total: rows.length,
    size,
    setPage: (n) => setState({ page: Math.min(Math.max(1, n), pages), key: resetKey }),
  };
}

/** Page numbers with gaps, e.g. 1 … 4 5 6 … 12. */
function pageList(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "gap")[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(pages - 1, page + 1);
  if (from > 2) out.push("gap");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < pages - 1) out.push("gap");
  out.push(pages);
  return out;
}

const BTN = "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";

/**
 * Footer for a table card: "Showing 11–20 of 34" and the page buttons. Shows only the count when
 * everything fits on one page, and nothing when there are no rows.
 */
export function TablePager<T>({ paged, label, noun = "rows", one }: { paged: Paged<T>; label: string; noun?: string; one?: string }) {
  const { page, pages, total, size, setPage } = paged;
  if (total === 0) return null;
  // "1 account", not "1 accounts": `one` when given, otherwise the noun without its final s.
  const word = total === 1 ? (one ?? noun.replace(/s$/, "")) : noun;
  const first = (page - 1) * size + 1;
  const last = Math.min(page * size, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted">
      <p aria-live="polite">
        {pages > 1 ? (
          <>
            Showing <b className="font-semibold text-ink">{first}–{last}</b> of <b className="font-semibold text-ink">{total}</b> {word}
          </>
        ) : (
          <>
            <b className="font-semibold text-ink">{total}</b> {word}
          </>
        )}
      </p>
      {pages > 1 && (
        <nav aria-label={label} className="flex items-center gap-1">
          <button type="button" className={`${BTN} text-navy hover:bg-mist`} disabled={page === 1} onClick={() => setPage(page - 1)}>
            <Icon name="chevron" size={14} className="rotate-180" />
            <span className="sr-only">Previous page</span>
          </button>
          {pageList(page, pages).map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} aria-hidden="true" className="px-1">…</span>
            ) : (
              <button
                key={p}
                type="button"
                aria-current={p === page ? "page" : undefined}
                aria-label={`Page ${p}`}
                className={`${BTN} ${p === page ? "bg-navy text-white" : "text-navy hover:bg-mist"}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ),
          )}
          <button type="button" className={`${BTN} text-navy hover:bg-mist`} disabled={page === pages} onClick={() => setPage(page + 1)}>
            <Icon name="chevron" size={14} />
            <span className="sr-only">Next page</span>
          </button>
        </nav>
      )}
    </div>
  );
}

/**
 * A paged table for server-rendered screens: pass the header row and the body rows as elements.
 * `wrapClassName` styles the scroll wrapper around the table (the pager sits below it).
 */
export function PagedTable({
  head,
  rows,
  tableClassName,
  wrapClassName = "overflow-x-auto",
  bodyClassName = "divide-y divide-line",
  label,
  noun,
  one,
  size = PAGE_SIZE,
}: {
  head: ReactNode;
  rows: ReactNode[];
  tableClassName: string;
  wrapClassName?: string;
  bodyClassName?: string;
  label: string;
  noun?: string;
  one?: string;
  size?: number;
}) {
  const paged = usePaged(rows, size);
  return (
    <>
      <div className={wrapClassName}>
        <table className={tableClassName}>
          {head}
          <tbody className={bodyClassName}>{paged.items}</tbody>
        </table>
      </div>
      <TablePager paged={paged} label={label} noun={noun} one={one} />
    </>
  );
}
