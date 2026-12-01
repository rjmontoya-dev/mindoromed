import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Patient guide" };

export default async function PatientGuidePage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();

  return (
    <>
      <PageHero
        kicker={fil ? "Gabay ng pasyente" : "Patient guide"}
        title={fil ? "Alam ninyo ang aasahan, bago pa dumating" : "Know what to expect before you arrive"}
        lead={fil ? "Admission, mga dadalhin, bayarin, HMO at oras ng dalaw, hakbang-hakbang." : "Admission, what to bring, billing, HMO and visiting hours, step by step."}
      >
        <nav aria-label={fil ? "Sa pahinang ito" : "On this page"}>
          <ul className="flex flex-wrap gap-2">
            {db.guide.map((g) => (
              <li key={g.id}>
                <a href={`#${g.slug}`} className="chip shadow-soft hover:border-blue hover:text-blue">
                  <Icon name={g.icon} size={18} /> {g.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <div className="container-page grid gap-8 py-16 md:py-24">
        {db.guide.map((g, gi) => (
          <section key={g.id} id={g.slug} aria-labelledby={`${g.slug}-title`} className="reveal card scroll-mt-28 p-6 md:p-10">
            <div className="flex flex-wrap items-start gap-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-action text-white shadow-soft"><Icon name={g.icon} size={26} /></span>
              <div className="min-w-0 flex-1">
                <p className="eyebrow">
                  <span className="visually-hidden">{fil ? "Bahagi" : "Part"} </span>
                  {String(gi + 1).padStart(2, "0")}
                </p>
                <h2 id={`${g.slug}-title`} className="mt-1 text-2xl font-extrabold md:text-3xl">{g.title}</h2>
                <p className="prose-width mt-3 text-[17px] text-muted md:text-lg">{g.intro}</p>
              </div>
            </div>
            <ol className="mt-8 grid gap-4 md:grid-cols-2">
              {g.steps.map((st, i) => (
                <li key={st.title} className="flex gap-4 rounded-2xl border border-line bg-cloud p-5">
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-action text-sm font-extrabold text-white">{i + 1}</span>
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-ink">{st.title}</h3>
                    <p className="mt-1 text-[17px] text-muted">{st.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            {g.slug === "hmo" ? (
              <div className="mt-6 border-t border-line pt-6">
                <h3 className="text-[17px] font-bold text-ink">{fil ? "Mga HMO partner" : "HMO partners"}</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {db.hmo.map((h) => (
                    <li
                      key={h.id}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-bold ${h.verified ? "border-blue bg-mist text-blue" : "border-dashed border-field text-muted"}`}
                    >
                      {h.verified ? <Icon name="check" size={16} /> : null}
                      {h.name}
                      {h.verified ? <span className="visually-hidden"> ({fil ? "nakalistang provider" : "listed provider"})</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        ))}

        <section aria-labelledby="guide-help" className="reveal hero-bg grid gap-6 rounded-3xl p-8 text-white shadow-lift md:grid-cols-[1fr_auto] md:items-center md:p-10">
          <div>
            <h2 id="guide-help" className="text-2xl font-extrabold">{fil ? "May tanong pa?" : "Still have a question?"}</h2>
            <p className="mt-2 text-[17px] text-white/85">{fil ? "Itanong sa aming assistant o tumawag sa amin." : "Ask our assistant, or call us any time."}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ChatButton question={fil ? "Paano ang proseso ng HMO?" : "How does the HMO process work?"}><Icon name="chat" size={18} /> {fil ? "Magtanong" : "Ask MMCC"}</ChatButton>
            <Link href="/contact" className="btn btn-glass">{fil ? "Contact" : "Contact us"}</Link>
          </div>
        </section>
      </div>
    </>
  );
}
