"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/site/Icon";
import { LINK_HOVER } from "@/components/site/Links";

type Option = { id: string; name: string; kind?: string; note?: string; noteFil?: string };

const NONE = "__none";

/**
 * "Do you take my HMO?" (spec 7.1). Pick a payer and the answer shows at once in a
 * polite status region (icon + words, never colour alone). Only payers passed in
 * (verified, accepted) are listed, so a "Yes" is always backed by a public list.
 * Without JS, "Check" submits a GET to `?hmo=…#hmo-partners`, i.e. jumps to the full list.
 * Insurers are listed for one plan network only, so their answer names that network (the
 * payer's verified note). "Level 2" is said only while that accreditation is current.
 */
export function HmoChecker({ fil, options, er, level2 }: { fil: boolean; options: Option[]; er: { display: string; tel: string }; level2: boolean }) {
  const [choice, setChoice] = useState("");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("hmo");
    setChoice(typeof value === "string" ? value : "");
  }

  const picked = choice && choice !== NONE ? options.find((o) => o.id === choice) : undefined;

  let result = null;
  if (choice === NONE) {
    result = (
      <>
        <Icon name="info" size={20} className="mt-0.5 shrink-0 text-blue" />
        <span className="text-ink">
          {fil ? "Wala pa ito sa listahang nasuri namin. Tumawag sa " : "It isn't on our checked list yet. Call "}
          {/* Phone icon (not an underline) marks the link inside the sentence. */}
          <a href={`tel:${er.tel}`} className="inline-flex items-center gap-1 whitespace-nowrap font-bold tabular-nums text-blue underline-offset-4 hover:underline focus-visible:underline">
            <Icon name="phone" size={15} className="shrink-0" />
            {er.display}
          </a>
          {fil ? " at magtanong sa aming HMO desk." : " and ask our HMO desk."}
        </span>
      </>
    );
  } else if (picked) {
    const yes = <strong className="font-bold text-ok">{fil ? "Oo." : "Yes."}</strong>;
    const check = fil
      ? "Nakadepende ang coverage sa inyong plan; dalhin ang inyong card at isang valid ID at susuriin ng aming HMO desk ang inyong benefits."
      : "Coverage depends on your plan; bring your card and a valid ID and our HMO desk will check your benefits.";
    // "Health insurance: Allianz Well! … network" → "Allianz Well! … network" (drop the category prefix).
    const note = (fil ? (picked.noteFil ?? picked.note) : picked.note)?.replace(/^[^:]+:\s*/, "");
    let answer: string;
    if (picked.kind === "government") {
      answer = level2
        ? fil
          ? "Kasama ang MMCC sa listahan ng PhilHealth ng mga akreditadong ospital (Level 2)."
          : "MMCC is on PhilHealth's list of accredited hospitals (Level 2)."
        : fil
          ? `Tinatanggap ng MMCC ang PhilHealth. ${check}`
          : `MMCC accepts PhilHealth. ${check}`;
    } else if (picked.kind === "insurer" && note) {
      answer = fil ? `Nakalista ang MMCC sa ${picked.name}, sa ${note} lamang. ${check}` : `${picked.name} lists MMCC in the ${note} only. ${check}`;
    } else {
      answer = fil ? `Nakalista ang MMCC bilang accredited hospital ng ${picked.name}. ${check}` : `${picked.name} lists MMCC as an accredited hospital. ${check}`;
    }
    result = (
      <>
        <Icon name="check" size={20} strokeWidth={2.4} className="mt-0.5 shrink-0 text-ok" />
        <span className="text-ink">
          {yes} {answer}
        </span>
      </>
    );
  }

  return (
    <div className="mt-3">
      <form action="#hmo-partners" method="get" onSubmit={onSubmit}>
        <label htmlFor="hmo-check" className="label">
          {fil ? "Piliin ang inyong HMO" : "Choose your HMO"}
        </label>
        <div className="flex gap-2">
          <select id="hmo-check" name="hmo" className="field min-w-0 flex-1" value={choice} onChange={(e) => setChoice(e.target.value)}>
            <option value="">{fil ? "Pumili…" : "Select…"}</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
            <option value={NONE}>{fil ? "Wala rito ang HMO ko" : "My HMO is not listed"}</option>
          </select>
          <button type="submit" className="btn btn-ghost shrink-0">
            {fil ? "Suriin" : "Check"}
          </button>
        </div>
      </form>

      {/* Always in the DOM so screen readers hear each new answer. */}
      <p role="status" className="mt-3 flex items-start gap-2 text-base empty:mt-0">
        {result}
      </p>

      <a
        href="#hmo-partners"
        className={`group mt-2 inline-flex min-h-11 items-center font-bold text-blue ${LINK_HOVER}`}
      >
        <span>
          {fil ? "Tingnan lahat ng tinatanggap na " : "See all accepted "}
          <span className="whitespace-nowrap">
            HMO{fil ? "" : "s"}
            <Icon name="arrow" size={16} className="arrow-nudge ml-1.5 inline-block align-[-0.18em]" />
          </span>
        </span>
      </a>
    </div>
  );
}
