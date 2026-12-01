import type { Metadata } from "next";
import { Breadcrumb, PageHero } from "@/components/site/Blocks";
import { FeedbackForm } from "@/components/site/Forms";
import { CallCard, ErNotice, SideSteps } from "@/components/site/pages/forms-search/FormSide";
import { readDb } from "@/lib/db";
import { FEEDBACK_TOPICS } from "@/lib/deptNames";
import { getLang, langMetadata } from "@/lib/lang";
import { mainPhone } from "@/lib/phones";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata({ title: "Feedback" }, { title: "Puna at feedback" });
}

/**
 * Feedback (site-spec 5.7): same `form` hero as the appointment page. Left = what happens to your
 * message (only promises the page already made) and the main line; right = ER notice + form card.
 */
export default async function FeedbackPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const departments = [...db.departments.map((d) => d.name), ...FEEDBACK_TOPICS.map((x) => x.value)];
  const info = mainPhone(db.settings.phones);
  const callLabel = fil ? "Mas gustong tumawag?" : "Prefer to call?";

  return (
    <PageHero
      variant="form"
      fil={fil}
      kicker="Feedback"
      titleText={fil ? "Gusto naming marinig kayo" : "We want to hear from you"}
      accent={1}
      accentStyle="serif-mark"
      lead={
        fil
          ? "Papuri, reklamo o mungkahi, diretso sa aming pamunuan. Pribado ito at hindi ipo-post."
          : "Compliments, concerns or ideas go straight to hospital management. Your message is private and never posted publicly."
      }
      breadcrumb={<Breadcrumb fil={fil} items={[{ label: "Feedback" }]} />}
      watermark="MMCC"
      media={
        <div className="grid gap-5">
          <ErNotice fil={fil} tel={info.tel} display={info.display} title={fil ? "Emergency? Huwag maghintay ng sagot dito." : "Emergency? Don't wait for a reply here."} />
          <FeedbackForm departments={departments} fil={fil} />
          <CallCard fil={fil} label={callLabel} tel={info.tel} display={info.display} className="lg:hidden" />
        </div>
      }
    >
      <div className="grid gap-4">
        {/* Restates what the page and the form already promise; no new claims. */}
        <SideSteps
          id="fb-how"
          title={fil ? "Ano ang mangyayari sa inyong mensahe" : "What happens to your message"}
          items={[
            { icon: "users", title: fil ? "Diretso sa pamunuan" : "Goes to management", text: fil ? "Binabasa ng aming Patient Relations ang bawat mensahe." : "Our Patient Relations team reads every message." },
            { icon: "mail", title: fil ? "Babalikan kayo" : "We reply", text: fil ? "Kung mag-iiwan kayo ng contact, sasagutin namin kayo." : "If you leave your contact details, we will get back to you." },
            { icon: "shield", title: fil ? "Pribado" : "Private", text: fil ? "Hindi ipo-post sa publiko ang inyong mensahe." : "Your message is never posted publicly." },
          ]}
        />
        <CallCard fil={fil} label={callLabel} tel={info.tel} display={info.display} className="max-lg:hidden" />
      </div>
    </PageHero>
  );
}
