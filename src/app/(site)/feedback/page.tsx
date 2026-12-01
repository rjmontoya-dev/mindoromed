import type { Metadata } from "next";
import { Accent, PageHero } from "@/components/site/Blocks";
import { FeedbackForm } from "@/components/site/Forms";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Feedback" };

export default async function FeedbackPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const departments = [...db.departments.map((d) => d.name), "Billing", "Front desk", "Facilities"];
  const info = db.settings.phones[1] ?? db.settings.phones[0];

  // Restates what the page and the form already promise; no new claims.
  const points: [icon: string, title: string, text: string][] = fil
    ? [
        ["shield", "Pribado", "Hindi ipo-post sa publiko ang inyong mensahe."],
        ["users", "Diretso sa pamunuan", "Binabasa ng aming Patient Relations ang bawat mensahe."],
        ["mail", "Babalikan kayo", "Kung mag-iiwan kayo ng contact, sasagutin namin kayo."],
      ]
    : [
        ["shield", "Private", "Your message is never posted publicly."],
        ["users", "Goes to management", "Our Patient Relations team reads every message."],
        ["mail", "We reply", "If you leave your contact details, we will get back to you."],
      ];

  return (
    <>
      <PageHero
        kicker="Feedback"
        title={fil ? <>Gusto naming <Accent>marinig kayo</Accent></> : <>We want to <Accent>hear from you</Accent></>}
        lead={fil ? "Papuri, reklamo o mungkahi, diretso sa aming pamunuan. Pribado ito at hindi ipo-post." : "Compliments, concerns or ideas go straight to hospital management. Your message is private and never posted publicly."}
      />
      <section aria-label={fil ? "Form ng feedback" : "Feedback form"} className="container-page grid items-start gap-8 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <FeedbackForm departments={departments} fil={fil} />
        <aside aria-labelledby="fb-about" className="grid content-start gap-4 lg:sticky lg:top-24">
          <div className="card p-6">
            <h2 id="fb-about" className="text-lg font-extrabold">{fil ? "Tungkol sa inyong mensahe" : "About your message"}</h2>
            <ul className="mt-5 grid gap-4">
              {points.map(([icon, title, text]) => (
                <li key={title} className="flex gap-3">
                  <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mist text-blue ring-1 ring-line"><Icon name={icon} size={20} /></span>
                  <span className="min-w-0">
                    <span className="block font-bold text-ink">{title}</span>
                    <span className="block text-[16px] text-muted">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <a href={`tel:${info.tel}`} className="card group flex min-h-20 items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:border-blue hover:shadow-lift">
            <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue"><Icon name="phone" size={22} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] text-subtle">{fil ? "Mas gusto tumawag?" : "Prefer to call?"}</span>
              <span className="text-lg font-bold tabular-nums text-ink">{info.display}</span>
            </span>
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-action text-white transition-transform group-hover:translate-x-0.5"><Icon name="arrow" size={18} /></span>
          </a>
        </aside>
      </section>
    </>
  );
}
