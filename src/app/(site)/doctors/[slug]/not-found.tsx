import Link from "next/link";
import { Icon } from "@/components/site/Icon";
import { getLang } from "@/lib/lang";

export default async function DoctorNotFound() {
  const fil = (await getLang()) === "fil";
  return (
    <section aria-labelledby="doc-404" className="container-page grid place-items-center py-20 text-center md:py-28">
      <span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-2xl bg-mist text-blue">
        <Icon name="stethoscope" size={30} />
      </span>
      <h1 id="doc-404" className="mt-6 text-[clamp(1.875rem,1.125rem_+_2.4vw,2.75rem)] font-extrabold tracking-tight text-ink">
        {fil ? "Hindi makita ang doktor" : "Doctor not found"}
      </h1>
      <p className="prose-width mt-3 text-lg text-muted">
        {fil
          ? "Maaaring nagbago ang link o wala na sa listahan ang doktor. Hanapin sa aming direktoryo."
          : "The link may have changed or the doctor is no longer listed. Please search our directory."}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/doctors" className="btn btn-primary">
          <Icon name="search" size={18} /> {fil ? "Hanapin ang doktor" : "Find a doctor"}
        </Link>
        <Link href="/" className="btn btn-ghost">{fil ? "Bumalik sa Home" : "Back to home"}</Link>
      </div>
    </section>
  );
}
