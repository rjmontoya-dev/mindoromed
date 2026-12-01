import Image from "next/image";
import Link from "next/link";
import { DoctorAvatar, SampleNote, SectionHeading } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { FiguresBand } from "@/components/site/FiguresBand";
import { Icon } from "@/components/site/Icon";
import { HomeHero } from "@/components/site/HomeHero";
import { readDb } from "@/lib/db";
import { formatDate, scheduleLines, todayKey } from "@/lib/format";
import { getDict } from "@/lib/lang";
import { BUILDING, PHOTOS, photoFor } from "@/lib/media";
import { newsPhoto } from "@/lib/newsPhoto";

/** Heading with its last word(s) in teal (or aqua on navy bands). */
function accent(title: string, words = 1, className = "text-blue") {
  const parts = title.split(" ");
  return (
    <>
      {parts.slice(0, -words).join(" ")} <span className={className}>{parts.slice(-words).join(" ")}</span>
    </>
  );
}

export default async function HomePage() {
  const { lang, t } = await getDict();
  const db = readDb();
  const s = db.settings;
  const er = s.phones.find((p) => p.emergency) ?? s.phones[0];
  const today = todayKey(new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" })));
  const onToday = db.doctors.filter((d) => d.schedule.some((x) => x.day === today && d.departmentId !== "dep-er"));
  const news = db.news.filter((n) => n.status === "published").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const fil = lang === "fil";
  const sampleWord = fil ? "Halimbawa" : "Sample";

  const tiles = [
    { href: "/doctors", icon: "stethoscope", copy: t.tiles.doctor },
    { href: "/appointment", icon: "calendar", copy: t.tiles.appointment },
    { href: "/services", icon: "heart-pulse", copy: fil ? ["Mga serbisyo", "ER, laboratoryo, imaging at iba pa"] : ["Our services", "ER, laboratory, imaging and more"] },
    { href: "/patient-guide", icon: "clipboard", copy: t.tiles.guide },
    { href: "/patient-guide#hmo", icon: "card", copy: t.tiles.hmo },
  ];
  const trust = [
    { icon: "clock", copy: t.trust.open },
    { icon: "shield", copy: t.trust.hmo },
    { icon: "heart-pulse", copy: t.trust.nurses },
    { icon: "pin", copy: t.trust.location },
  ];

  return (
    <>
      <HomeHero lang={lang} t={t} er={er} />

      {/* ---------------- How can we help (quick links), overlapping the hero ---------------- */}
      <section aria-labelledby="home-help" className="relative z-10 -mt-20 lg:-mt-24">
        <div className="container-page">
          <div className="rounded-3xl border border-line bg-surface p-5 shadow-lift sm:p-6 md:p-8">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <h2 id="home-help" className="text-[1.625rem] font-extrabold tracking-tight text-ink md:text-[1.875rem]">
                {fil ? accent("Paano namin kayo matutulungan?") : accent("How can we help you?", 2)}
              </h2>
              <p className="text-base text-muted">{fil ? "Piliin ang kailangan ninyo." : "Choose what you need."}</p>
            </div>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {tiles.map((tile) => (
                <li key={tile.href} className="sm:last:col-span-2 lg:last:col-span-1">
                  <Link
                    href={tile.href}
                    className="group flex h-full min-h-11 items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-blue hover:bg-mist xl:flex-col xl:items-start xl:p-5"
                  >
                    <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue transition group-hover:bg-action group-hover:text-white">
                      <Icon name={tile.icon} size={24} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold leading-snug text-ink md:text-lg">{tile.copy[0]}</span>
                      <span className="mt-0.5 block text-base leading-snug text-muted">{tile.copy[1]}</span>
                    </span>
                    <Icon name="arrow" size={18} className="shrink-0 text-blue transition group-hover:translate-x-1 xl:mt-auto" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------------- About: building photo, why MMCC, emergency ---------------- */}
      <section aria-labelledby="home-about" className="container-page pb-12 pt-16 md:pb-16 md:pt-24">
        <SectionHeading
          id="home-about"
          kicker={t.home.aboutKicker}
          title={accent(t.home.aboutTitle, fil ? 1 : 2)}
          lead={
            fil
              ? "Binasbasan at binuksan noong Marso 2024, ang Mindoro Medical Center-Calapan ay itinayo para hindi na kailangang tumawid ng dagat ang mga taga-Mindoro para sa maayos na ospital."
              : "Blessed and opened in March 2024, Mindoro Medical Center-Calapan was built so families in Mindoro don't have to cross the sea for hospital care they can trust."
          }
        />

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Real building photo with a solid caption card overlapping its lower edge */}
          <figure className="reveal flex flex-col">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line bg-mist shadow-soft lg:aspect-auto lg:min-h-[19rem] lg:flex-1">
              <Image
                src={BUILDING.frontRamp.src}
                alt={BUILDING.frontRamp.alt}
                fill
                sizes="(min-width: 1248px) 24rem, (min-width: 1024px) 31vw, (min-width: 768px) 46vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="relative z-10 mx-4 -mt-12 flex items-center gap-3 rounded-2xl bg-action p-4 text-white shadow-lift sm:mx-6 sm:p-5">
              <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/30">
                <Icon name="pin" size={22} />
              </span>
              <span className="min-w-0">
                <span className="block font-bold leading-snug">{t.hero.kicker}</span>
                <span className="block text-base leading-snug">{t.trust.location[1]}</span>
              </span>
            </figcaption>
          </figure>

          {/* Why MMCC */}
          <div className="reveal card flex flex-col p-6 md:p-8" style={{ ["--reveal-delay" as string]: "80ms" }}>
            <h3 className="text-2xl font-extrabold tracking-tight text-ink">{fil ? accent("Bakit MMCC?") : accent("Why choose MMCC?")}</h3>
            <ul className="mt-5 grid gap-4">
              {trust.map((item) => (
                <li key={item.icon} className="flex gap-3">
                  <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mist text-blue">
                    <Icon name="check" size={14} strokeWidth={2.4} />
                  </span>
                  <span>
                    <span className="block font-bold leading-snug text-ink">{item.copy[0]}</span>
                    <span className="block text-base leading-relaxed text-muted">{item.copy[1]}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-7">
              <Link href="/about" className="btn btn-ghost">{fil ? "Kilalanin kami" : "Get to know us"} <Icon name="arrow" size={16} /></Link>
              <Link href="/services" className="-mx-2 inline-flex min-h-11 items-center rounded-full px-2 text-base font-bold text-blue underline decoration-blue/40 underline-offset-4 hover:decoration-blue">{t.nav.services}</Link>
            </div>
          </div>

          {/* Emergency: status in words and icon, number large, one tap to call */}
          <div className="hero-bg reveal flex flex-col rounded-3xl p-6 shadow-lift md:col-span-2 md:p-8 lg:col-span-1" style={{ ["--reveal-delay" as string]: "160ms" }}>
            <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-2xl bg-er text-white shadow-soft">
              <Icon name="siren" size={26} />
            </span>
            <p className="mt-5 text-base font-bold text-aqua">{fil ? "Kailangan ng agarang tulong?" : "Need emergency help?"}</p>
            <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-white">{t.hero.erTitle}</h3>
            <p className="mt-3 inline-flex items-center gap-1.5 self-start rounded-full bg-white/12 px-3 py-1 text-base font-bold text-white ring-1 ring-white/30">
              <Icon name="check" size={16} /> {t.openNow} · 24/7
            </p>
            <p className="mt-4 text-base leading-relaxed text-white">{t.hero.erBody}</p>
            <p className="mt-4 text-3xl font-extrabold tabular-nums tracking-wide text-white">{er.display}</p>
            <div className="mt-auto pt-6">
              <a href={`tel:${er.tel}`} className="btn btn-light">
                <Icon name="phone" size={18} /> {t.callEr}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Figures (from settings.stats) ---------------- */}
      <section aria-labelledby="home-figures" className="container-page pb-16 md:pb-24">
        <h2 id="home-figures" className="visually-hidden">{fil ? "Ang MMCC sa mga numero" : "MMCC in figures"}</h2>
        <FiguresBand stats={s.stats} fil={fil} className="reveal" />
      </section>

      {/* ---------------- Departments ---------------- */}
      <section aria-labelledby="home-depts" className="border-y border-line bg-surface py-16 md:py-24">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading
              id="home-depts"
              kicker={t.home.deptKicker}
              title={accent(t.home.deptTitle, 2)}
              lead={
                fil
                  ? `${db.departments.length} departamento, kasama ang emergency room na bukas 24 oras.`
                  : `${db.departments.length} departments, including an emergency room open 24 hours.`
              }
            />
            <Link href="/departments" className="reveal btn btn-ghost">{t.seeAll} <Icon name="arrow" size={16} /></Link>
          </div>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {db.departments.map((d, i) => (
              <li key={d.id} className="reveal" style={{ ["--reveal-delay" as string]: `${i * 60}ms` }}>
                <Link
                  href={`/departments#${d.slug}`}
                  className="card group flex h-full flex-col overflow-hidden transition hover:border-blue hover:shadow-lift motion-safe:hover:-translate-y-0.5"
                >
                  {/* Illustrative stock photo; the card's text names the department, so the image is decorative here */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-mist">
                    <Image
                      src={photoFor(d.slug).src}
                      alt=""
                      fill
                      sizes="(min-width: 1248px) 24rem, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    {/* Icon tile overlaps the photo edge, as on /services and /departments */}
                    <span aria-hidden="true" className={`relative -mt-14 grid h-14 w-14 place-items-center rounded-2xl text-white shadow-soft ring-4 ring-surface ${d.id === "dep-er" ? "bg-er" : "bg-action"}`}>
                      <Icon name={d.icon} size={26} />
                    </span>
                    <h3 className="mt-4 text-xl font-bold text-ink">{d.name}</h3>
                    <p className="mt-3 flex-1 text-base leading-relaxed text-muted">{d.summary}</p>
                    <div className="mt-5 flex items-end justify-between gap-3">
                      <p className="flex items-start gap-2 text-base font-semibold leading-snug text-blue">
                        <Icon name="clock" size={16} className="mt-1 shrink-0" /> {d.hours}
                      </p>
                      <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-action text-white shadow-soft transition group-hover:bg-cobalt-deep">
                        <Icon name="arrow" size={18} />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- Doctors today ---------------- */}
      <section aria-labelledby="home-today" className="container-page py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading id="home-today" kicker={t.home.todayKicker} title={accent(t.home.todayTitle)} />
          <div className="reveal flex flex-wrap items-center gap-3">
            <SampleNote />
            <Link href="/doctors" className="btn btn-ghost">{t.findDoctor} <Icon name="arrow" size={16} /></Link>
          </div>
        </div>
        {onToday.length ? (
          <ul className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4 [scrollbar-width:none]">
            {onToday.slice(0, 8).map((d, i) => (
              <li key={d.id} className="reveal w-[78%] max-w-[18rem] shrink-0 snap-start md:w-auto md:max-w-none" style={{ ["--reveal-delay" as string]: `${i * 60}ms` }}>
                <Link href={`/doctors?d=${d.id}`} className="card group flex h-full flex-col items-start p-5 transition hover:border-blue hover:shadow-lift">
                  <div className="flex w-full items-start justify-between gap-2">
                    <span aria-hidden="true" className="flex shrink-0"><DoctorAvatar doctor={d} size={64} /></span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-sm font-bold text-ok">
                      <Icon name="check" size={14} /> {fil ? "Ngayon" : "Today"}
                    </span>
                  </div>
                  <p className="mt-4 text-lg font-bold leading-tight text-ink group-hover:text-blue">{d.name}</p>
                  <p className="mt-1 text-base font-semibold text-blue">{d.specialty}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-base text-muted">
                    <Icon name="clock" size={15} className="shrink-0 text-subtle" />
                    {scheduleLines(d.schedule.filter((x) => x.day === today))[0]?.hours}
                  </p>
                  <p className="text-base text-subtle">{d.room}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="reveal card prose-width mt-10 p-6 text-muted">{t.home.noneToday}</p>
        )}
      </section>

      {/* ---------------- Packages ---------------- */}
      <section aria-labelledby="home-packages" className="surface-soft py-16 md:py-24">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading id="home-packages" kicker={t.home.packagesKicker} title={accent(t.home.packagesTitle, 2)} lead={fil ? "Mga package na pinagsama ang konsulta at mga test. Tumawag para sa presyo at iskedyul." : "Consultation and tests bundled into one visit. Call us for rates and schedules."} />
            <SampleNote />
          </div>
          <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {db.packages.map((p, i) => (
              <li key={p.id} className="reveal card flex flex-col !rounded-3xl p-6 transition hover:-translate-y-0.5 hover:shadow-lift" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
                <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue"><Icon name={p.icon} size={24} /></span>
                <h3 className="mt-4 text-xl font-bold text-ink">{p.name}</h3>
                <p className="mt-1 text-base text-muted">{p.forWho}</p>
                <ul className="mt-4 grid flex-1 gap-2.5 text-base text-ink">
                  {p.includes.map((x) => (
                    <li key={x} className="flex items-start gap-3">
                      <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mist text-blue">
                        <Icon name="check" size={14} strokeWidth={2.4} />
                      </span>
                      {x}
                    </li>
                  ))}
                </ul>
                <a href={`tel:${s.phones[1]?.tel ?? er.tel}`} className="btn btn-ghost mt-6">
                  <Icon name="phone" size={16} /> {t.home.askRates}
                  <span className="visually-hidden">: {p.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- Paying for care ---------------- */}
      <section aria-labelledby="home-pay" className="container-page grid gap-12 py-16 md:py-24 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading
            id="home-pay"
            kicker={t.home.payKicker}
            title={accent(t.home.payTitle, 2)}
            lead={fil ? "May sariling HMO department ang MMCC na makikipag-ugnayan sa inyong provider, at maaari ninyong hingin ang running bill anumang oras." : "MMCC has its own HMO department to deal with your provider for you, and you can ask for your running bill at any time."}
          />
          <div className="reveal relative mt-8 aspect-[16/10] overflow-hidden rounded-3xl border border-line bg-mist shadow-soft">
            <Image
              src={PHOTOS.billing.src}
              alt={PHOTOS.billing.alt}
              fill
              sizes="(min-width: 1248px) 32rem, (min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
        <ul className="grid content-start gap-4 sm:grid-cols-2">
          {[
            { icon: "shield", title: fil ? "HMO department" : "HMO department", body: fil ? "Tutulungan kayo sa letter of authorization at coverage." : "We request your letter of authorization and keep your HMO updated." },
            { icon: "wallet", title: fil ? "Cashier 24 oras" : "24-hour cashier", body: fil ? "Cash, card at e-wallet." : "Cash, debit and credit cards, and e-wallets." },
            { icon: "receipt", title: fil ? "Malinaw na bill" : "Itemised bills", body: fil ? "Ipapaliwanag ang bawat singil bago umuwi." : "Every charge explained before you go home." },
            { icon: "percent", title: fil ? "Senior at PWD" : "Senior and PWD discounts", body: fil ? "Ipakita lang ang inyong ID." : "Applied when you show your ID." },
          ].map((x, i) => (
            <li key={x.title} className="reveal card p-6" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
              <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue">
                <Icon name={x.icon} size={24} />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">{x.title}</h3>
              <p className="mt-1 text-base text-muted">{x.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- Stories ---------------- */}
      <section aria-labelledby="home-stories" className="surface-soft py-16 md:py-24">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading id="home-stories" kicker={t.home.storiesKicker} title={accent(t.home.storiesTitle, 2)} />
            <SampleNote />
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {db.stories.map((story, i) => {
              const lead = i === 0;
              return (
                <figure key={story.id} className={`reveal relative rounded-3xl p-7 ${lead ? "surface-deep shadow-lift md:row-span-2 md:p-10" : "card"}`} style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
                  <Icon name="quote" size={36} className={lead ? "text-aqua" : "text-blue opacity-40"} strokeWidth={1.4} />
                  <blockquote className={`prose-width mt-4 leading-relaxed ${lead ? "text-2xl font-semibold text-white md:text-[1.75rem]" : "text-[17px] text-ink"}`}>{story.quote}</blockquote>
                  <figcaption className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    <span>
                      <span className={`block font-bold ${lead ? "text-white" : "text-ink"}`}>{story.name}</span>
                      <span className={`text-base ${lead ? "text-white" : "text-subtle"}`}>{story.department}</span>
                    </span>
                    <span className={`flex gap-0.5 ${lead ? "text-gold" : "text-gold-deep"}`} role="img" aria-label={fil ? `${story.rating} sa 5 bituin` : `${story.rating} out of 5 stars`}>
                      {Array.from({ length: story.rating }, (_, k) => <Icon key={k} name="star" size={16} className="fill-current" />)}
                    </span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------- News ---------------- */}
      <section aria-labelledby="home-news" className="container-page py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading id="home-news" kicker={t.home.newsKicker} title={accent(t.home.newsTitle)} />
          <Link href="/news" className="reveal btn btn-ghost">{t.seeAll} <Icon name="arrow" size={16} /></Link>
        </div>
        <ul className="mt-10 grid gap-4 lg:grid-cols-3 lg:gap-5">
          {news.map((n, i) => (
            <li key={n.id} className="reveal" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
              <Link href={`/news/${n.slug}`} className="card group flex h-full gap-4 p-3 transition hover:border-blue hover:shadow-lift sm:p-4">
                {/* Thumbnail only; the title says what the story is about */}
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-mist sm:h-28 sm:w-28">
                  <Image src={newsPhoto(n).src} alt="" fill sizes="112px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col py-0.5 pr-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-mist px-2.5 py-0.5 text-sm font-bold text-blue">{n.category}</span>
                    {n.sample ? <span className="sample-tag">{sampleWord}</span> : null}
                  </p>
                  <h3 className="mt-2 text-lg font-bold leading-snug text-ink group-hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</h3>
                  <p className="mt-1 line-clamp-2 text-base text-muted">{n.excerpt}</p>
                  <p className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-3 text-base">
                    <time dateTime={n.date} className="text-subtle">{formatDate(n.date)}</time>
                    <span className="inline-flex items-center gap-1.5 font-bold text-blue">{t.readMore} <Icon name="arrow" size={16} /></span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- HMO strip ---------------- */}
      <section aria-labelledby="home-hmo" className="border-y border-line bg-surface py-10">
        <div className="container-page flex flex-col items-center gap-6 md:flex-row">
          <h2 id="home-hmo" className="eyebrow shrink-0">{t.home.hmoKicker}</h2>
          <ul className="flex flex-1 flex-wrap items-center justify-center gap-3 md:justify-end">
            {db.hmo.map((h) => (
              <li
                key={h.id}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-bold ${h.verified ? "border-blue bg-mist text-blue" : "border-dashed border-field text-muted"}`}
              >
                {h.verified ? <Icon name="check" size={14} /> : null}
                {h.name}
                {h.verified ? <span className="visually-hidden"> ({fil ? "nakalistang provider" : "listed provider"})</span> : null}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- Find us ---------------- */}
      <section aria-labelledby="home-find" className="container-page grid gap-10 py-16 md:py-24 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <SectionHeading id="home-find" kicker={t.home.findKicker} title={accent(t.home.findTitle, 2)} />
          <address className="mt-8 grid gap-1 not-italic">
            <p className="flex gap-3 py-2 text-base text-ink"><Icon name="pin" size={20} className="mt-0.5 shrink-0 text-blue" /> {s.address}</p>
            {s.phones.map((p) => (
              <a key={p.tel} href={`tel:${p.tel}`} className="-mx-2 flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-base text-ink hover:bg-mist hover:text-blue">
                <Icon name="phone" size={20} className={`shrink-0 ${p.emergency ? "text-er-text" : "text-blue"}`} />
                <span>
                  <span className="font-bold tabular-nums">{p.display}</span> <span className="text-muted">· {p.label}</span>
                </span>
              </a>
            ))}
            <a href={`mailto:${s.email}`} className="-mx-2 flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-base text-ink hover:bg-mist hover:text-blue">
              <Icon name="mail" size={20} className="shrink-0 text-blue" /> <span className="min-w-0 break-words">{s.email}</span>
            </a>
          </address>
          <div className="reveal mt-8 flex flex-wrap gap-3">
            <a className="btn btn-primary" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.mapQuery)}`} target="_blank" rel="noopener noreferrer">
              <Icon name="car" size={18} /> {fil ? "Kumuha ng direksyon" : "Get directions"}
              <span className="visually-hidden"> ({fil ? "bubukas sa bagong tab" : "opens in a new tab"})</span>
            </a>
            <Link href="/contact" className="btn btn-ghost">{fil ? "Lahat ng contact" : "All contact details"}</Link>
          </div>
        </div>
        <div className="reveal overflow-hidden rounded-3xl border border-line bg-mist shadow-soft">
          <iframe
            title="Map to Mindoro Medical Center-Calapan"
            src={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed`}
            className="h-[340px] w-full md:h-full md:min-h-[440px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section aria-labelledby="home-cta" className="container-page pb-16 md:pb-24">
        <div className="surface-teal on-dark reveal relative overflow-hidden rounded-3xl px-6 py-12 shadow-lift md:px-14 md:py-14">
          {/* Decorative rings at the far edge, clear of the text */}
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full border-[28px] border-white/[0.06]" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-[56ch]">
              <h2 id="home-cta" className="text-[clamp(1.875rem,3.6vw,2.5rem)] font-extrabold tracking-tight text-white">{t.home.ctaTitle}</h2>
              <p className="mt-3 text-lg leading-relaxed text-white">{t.home.ctaBody}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <ChatButton><Icon name="chat" size={18} /> {t.home.ctaChat}</ChatButton>
              <a href={`tel:${er.tel}`} className="btn btn-glass"><Icon name="phone" size={18} /> {er.display}</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
