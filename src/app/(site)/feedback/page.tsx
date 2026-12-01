import type { Metadata } from "next";
import { PageHero } from "@/components/site/Blocks";
import { FeedbackForm } from "@/components/site/Forms";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Feedback" };

export default async function FeedbackPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const departments = [...db.departments.map((d) => d.name), "Billing", "Front desk", "Facilities"];

  return (
    <>
      <PageHero
        kicker="Feedback"
        title={fil ? "Gusto naming marinig kayo" : "We want to hear from you"}
        lead={fil ? "Papuri, reklamo o mungkahi, diretso sa aming pamunuan. Pribado ito at hindi ipo-post." : "Compliments, concerns or ideas go straight to hospital management. Your message is private and never posted publicly."}
      />
      <section aria-label={fil ? "Form ng feedback" : "Feedback form"} className="container-page max-w-4xl py-16 md:py-24">
        <FeedbackForm departments={departments} fil={fil} />
      </section>
    </>
  );
}
