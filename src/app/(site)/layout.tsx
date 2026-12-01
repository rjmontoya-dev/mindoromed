import Link from "next/link";
import { ChatWidget } from "@/components/site/ChatWidget";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Icon } from "@/components/site/Icon";
import { RevealObserver } from "@/components/site/Motion";
import { Loader } from "@/components/three/Loader";
import { readDb } from "@/lib/db";
import { getDict } from "@/lib/lang";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const { lang, t } = await getDict();
  const { settings } = readDb();
  const er = settings.phones.find((p) => p.emergency) ?? settings.phones[0];

  return (
    <div lang={lang === "fil" ? "fil" : "en"} className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-navy focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <Loader />
      <Header t={t} lang={lang} er={er} advisory={settings.advisory} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer t={t} settings={settings} />

      {/* Phone action bar: the three things a worried visitor needs first. */}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-3 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Quick actions">
        <a href={`tel:${er.tel}`} className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold text-er">
          <Icon name="phone" size={20} /> {t.callEr}
        </a>
        <Link href="/contact" className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold text-navy">
          <Icon name="pin" size={20} /> {t.findUs}
        </Link>
        <Link href="/doctors" className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold text-navy">
          <Icon name="stethoscope" size={20} /> {t.nav.doctors}
        </Link>
      </nav>

      <ChatWidget lang={lang} erTel={er.tel} erDisplay={er.display} />
      <RevealObserver />

      <div className="pointer-events-none fixed bottom-4 left-4 z-40 hidden rounded-full bg-ink/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/80 backdrop-blur md:block">
        Concept preview
      </div>
    </div>
  );
}
