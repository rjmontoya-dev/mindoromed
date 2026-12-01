import Link from "next/link";
import { ChatWidget, HideWhileChatOpen } from "@/components/site/ChatWidget";
import { TourLauncher } from "@/components/site/Tour";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Icon } from "@/components/site/Icon";
import { RevealObserver } from "@/components/site/Motion";
import { readDb } from "@/lib/db";
import { getDict } from "@/lib/lang";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const { lang, t } = await getDict();
  const { settings, services } = readDb();
  const er = settings.phones.find((p) => p.emergency) ?? settings.phones[0];

  return (
    // Bottom padding on phones keeps the last content clear of the quick-action bar.
    <div lang={lang === "fil" ? "fil" : "en"} className="site-root flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:inline-flex focus:min-h-12 focus:items-center focus:rounded-full focus:bg-navy focus:px-5 focus:text-base focus:font-bold focus:text-white focus:shadow-lift"
      >
        {t.ui.skip}
      </a>
      <Header t={t} lang={lang} er={er} advisory={settings.advisory} />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer t={t} lang={lang} settings={settings} services={services} />

      {/* Phone action bar: the three things a worried visitor needs first. */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-3 gap-1 border-t border-line bg-surface px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgb(5_63_92/0.35)] md:hidden"
        aria-label={t.ui.quickActions}
      >
        <a href={`tel:${er.tel}`} className="my-1.5 flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl bg-er px-1 text-center text-sm font-bold leading-tight text-white">
          <Icon name="phone" size={20} />
          <span>{t.callErShort}</span>
          <span className="sr-only"> {er.display}</span>
        </a>
        <Link href="/contact" className="my-1.5 flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-center text-sm font-bold leading-tight text-ink hover:bg-mist">
          <Icon name="pin" size={20} className="text-blue" />
          <span>{t.nav.contact}</span>
        </Link>
        <Link href="/doctors" className="my-1.5 flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-center text-sm font-bold leading-tight text-ink hover:bg-mist">
          <Icon name="stethoscope" size={20} className="text-blue" />
          <span>{t.nav.doctors}</span>
        </Link>
      </nav>

      {/* Bottom-right stack: the round 3D tour button sits directly above the chat
          button. The open chat panel covers that corner, so the tour button hides
          while the chat is open. */}
      <HideWhileChatOpen>
        <TourLauncher lang={lang} />
      </HideWhileChatOpen>
      <ChatWidget lang={lang} erTel={er.tel} erDisplay={er.display} />
      <RevealObserver />

      <div className="pointer-events-none fixed bottom-4 left-4 z-40 hidden rounded-full bg-navy px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-soft md:block">
        Concept preview
      </div>
    </div>
  );
}
