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
        <div className="flex flex-wrap gap-2">
          {db.guide.map((g) => (
            <a key={g.id} href={`#${g.slug}`} className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20">
              <Icon name={g.icon} size={16} /> {g.title}
            </a>
          ))}
        </div>
      </PageHero>

      <div className="container-page grid gap-8 py-16">
        {db.guide.map((g, gi) => (
          <section key={g.id} id={g.slug} className="reveal scroll-mt-28 rounded-[2rem] border border-line bg-white p-7 shadow-soft md:p-10">
            <div className="flex flex-wrap items-start gap-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-navy text-gold"><Icon name={g.icon} size={26} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue">{String(gi + 1).padStart(2, "0")}</p>
                <h2 className="mt-1 text-2xl font-extrabold md:text-3xl">{g.title}</h2>
                <p className="mt-2 text-[16px] text-muted">{g.intro}</p>
              </div>
            </div>
            <ol className="mt-8 grid gap-4 md:grid-cols-2">
              {g.steps.map((st, i) => (
                <li key={st.title} className="flex gap-4 rounded-2xl bg-cloud p-5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold text-sm font-extrabold text-ink">{i + 1}</span>
                  <div>
                    <h3 className="font-bold">{st.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted">{st.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            {g.slug === "hmo" ? (
              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-6">
                <span className="mr-2 text-sm font-semibold text-muted">{fil ? "Mga HMO partner:" : "HMO partners:"}</span>
                {db.hmo.map((h) => (
                  <span key={h.id} className={`rounded-full px-3 py-1 text-[13px] font-bold ${h.verified ? "bg-mist text-navy" : "border border-dashed border-line text-muted"}`}>{h.name}</span>
                ))}
              </div>
            ) : null}
          </section>
        ))}

        <div className="reveal grid gap-4 rounded-[2rem] bg-ink p-8 text-white md:grid-cols-[1fr_auto] md:items-center md:p-10">
          <div>
            <h2 className="text-2xl font-extrabold">{fil ? "May tanong pa?" : "Still have a question?"}</h2>
            <p className="mt-2 text-white/70">{fil ? "Itanong sa aming assistant o tumawag sa amin." : "Ask our assistant, or call us any time."}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ChatButton question={fil ? "Paano ang proseso ng HMO?" : "How does the HMO process work?"}><Icon name="chat" size={18} /> {fil ? "Magtanong" : "Ask MMCC"}</ChatButton>
            <Link href="/contact" className="btn btn-glass">{fil ? "Contact" : "Contact us"}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
