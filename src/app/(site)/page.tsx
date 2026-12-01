import Link from "next/link";
import { DoctorAvatar, SampleNote, SectionHeading } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { Icon } from "@/components/site/Icon";
import { CountUp, Tilt, TimeGreeting } from "@/components/site/Motion";
import { LogoCanvas } from "@/components/three/LogoCanvas";
import { readDb } from "@/lib/db";
import { formatDate, scheduleLines, todayKey } from "@/lib/format";
import { getDict } from "@/lib/lang";

export default async function HomePage() {
  const { lang, t } = await getDict();
  const db = readDb();
  const s = db.settings;
  const er = s.phones.find((p) => p.emergency) ?? s.phones[0];
  const today = todayKey(new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" })));
  const onToday = db.doctors.filter((d) => d.schedule.some((x) => x.day === today && d.departmentId !== "dep-er"));
  const news = db.news.filter((n) => n.status === "published").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const fil = lang === "fil";

  const tiles = [
    { href: "/doctors", icon: "stethoscope", copy: t.tiles.doctor },
    { href: "/appointment", icon: "calendar", copy: t.tiles.appointment },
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
      {/* ---------------- Hero ---------------- */}
      <section className="hero-bg relative overflow-hidden text-white">
        <div className="petal-pattern absolute inset-0 opacity-40" />
        <div className="absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-sky/20 blur-3xl" />
        <div className="container-page relative grid items-center gap-6 pb-36 pt-10 md:pb-44 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div className="order-2 lg:order-1">
            <p className="text-sm font-semibold text-gold" style={{ animation: "rise 0.7s var(--ease-out-soft) both" }}>
              <TimeGreeting lang={lang} />
            </p>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-sky" style={{ animation: "rise 0.7s var(--ease-out-soft) 0.05s both" }}>{t.hero.kicker}</p>
            <h1 className="mt-4 text-[clamp(2.6rem,6.4vw,4.9rem)] font-extrabold leading-[0.98] tracking-tight">
              <span className="block" style={{ animation: "rise 0.8s var(--ease-out-soft) 0.1s both" }}>{t.hero.title1}</span>
              <span className="block font-serif text-[1.08em] font-normal italic text-gold" style={{ animation: "rise 0.8s var(--ease-out-soft) 0.2s both" }}>{t.hero.title2}</span>
              <span className="block" style={{ animation: "rise 0.8s var(--ease-out-soft) 0.3s both" }}>{t.hero.title3}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75" style={{ animation: "rise 0.8s var(--ease-out-soft) 0.4s both" }}>{t.hero.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3" style={{ animation: "rise 0.8s var(--ease-out-soft) 0.5s both" }}>
              <a href={`tel:${er.tel}`} className="btn btn-gold !min-h-13 !px-6 !text-base">
                <Icon name="phone" size={18} /> {t.callUs}
              </a>
              <Link href="/contact" className="btn btn-glass !min-h-13 !px-6 !text-base">
                <Icon name="pin" size={18} /> {t.findUs}
              </Link>
            </div>

            {/* ER card */}
            <a
              href={`tel:${er.tel}`}
              className="glass-panel group mt-10 flex max-w-md items-center gap-4 rounded-3xl p-4 pr-5 transition hover:bg-white/20"
              style={{ animation: "rise 0.8s var(--ease-out-soft) 0.6s both" }}
            >
              <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-er text-white">
                <span className="absolute inset-0 rounded-2xl bg-er animate-pulse-ring" />
                <Icon name="siren" size={26} className="relative" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-bold">
                  {t.hero.erTitle}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-ok/90 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" /> {t.openNow} · 24/7
                  </span>
                </span>
                <span className="mt-1 block text-[13px] leading-snug text-white/70">{t.hero.erBody}</span>
                <span className="mt-1.5 block text-lg font-extrabold tabular-nums tracking-wide">{er.display}</span>
              </span>
              <Icon name="arrow" size={20} className="shrink-0 text-white/60 transition group-hover:translate-x-1 group-hover:text-white" />
            </a>
          </div>

          <div className="relative order-1 lg:order-2">
            <div className="absolute inset-[12%] rounded-full bg-sky/30 blur-3xl" />
            <LogoCanvas className="mx-auto aspect-square w-[min(78vw,540px)]" padding={1.12} fallbackSize="78%" placeholder />
          </div>
        </div>

        {/* Wave edge */}
        <svg className="absolute inset-x-0 bottom-0 h-16 w-full text-cloud md:h-24" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 60c240 40 480 40 720 10s480-50 720-10v40H0z" fill="currentColor" />
        </svg>
      </section>

      {/* ---------------- Quick tiles ---------------- */}
      <section className="relative z-10 -mt-28 md:-mt-32">
        <div className="container-page grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {tiles.map((tile, i) => (
            <Tilt key={tile.href} className="reveal rounded-3xl" max={9}>
              <Link href={tile.href} className="card flex h-full flex-col gap-4 rounded-3xl p-5 transition-shadow hover:shadow-lift md:p-6" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue transition group-hover:bg-navy group-hover:text-gold">
                  <Icon name={tile.icon} size={24} />
                </span>
                <span>
                  <span className="block text-[15px] font-bold leading-tight text-ink md:text-lg">{tile.copy[0]}</span>
                  <span className="mt-1 block text-[13px] text-muted">{tile.copy[1]}</span>
                </span>
                <Icon name="arrow" size={18} className="mt-auto text-blue transition group-hover:translate-x-1" />
              </Link>
            </Tilt>
          ))}
        </div>
      </section>

      {/* ---------------- Trust strip ---------------- */}
      <section className="container-page mt-14">
        <ul className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((item, i) => (
            <li key={item.icon} className="reveal flex items-center gap-4 bg-white p-5" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold/20 text-gold-deep">
                <Icon name={item.icon} size={22} />
              </span>
              <span>
                <span className="block font-bold text-ink">{item.copy[0]}</span>
                <span className="block text-[13px] text-muted">{item.copy[1]}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- About + stats ---------------- */}
      <section className="container-page mt-24 grid items-center gap-12 lg:grid-cols-2">
        <div>
          <SectionHeading
            kicker={t.home.aboutKicker}
            title={<>{t.home.aboutTitle.split(" ").slice(0, -1).join(" ")} <span className="font-serif font-normal italic text-blue">{t.home.aboutTitle.split(" ").slice(-1)}</span></>}
            lead={
              fil
                ? "Binasbasan at binuksan noong Marso 2024, ang Mindoro Medical Center-Calapan ay itinayo para hindi na kailangang tumawid ng dagat ang mga taga-Mindoro para sa maayos na ospital."
                : "Blessed and opened in March 2024, Mindoro Medical Center-Calapan was built so families in Mindoro don't have to cross the sea for hospital care they can trust."
            }
          />
          <div className="reveal mt-8 flex flex-wrap gap-3">
            <Link href="/about" className="btn btn-primary">{fil ? "Kilalanin kami" : "Get to know us"} <Icon name="arrow" size={16} /></Link>
            <Link href="/services" className="btn btn-ghost">{t.nav.services}</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {s.stats.map((stat, i) => (
            <div key={stat.label} className={`reveal rounded-3xl p-6 ${i === 0 ? "bg-navy text-white" : i === 3 ? "bg-gold text-ink" : "card"}`} style={{ ["--reveal-delay" as string]: `${i * 90}ms` }}>
              <p className={`text-5xl font-extrabold tracking-tight md:text-6xl ${i === 0 ? "text-gold" : i === 3 ? "text-ink" : "text-navy"}`}>
                <CountUp to={stat.value} suffix={stat.suffix} />
              </p>
              <p className={`mt-2 text-sm font-semibold ${i === 0 ? "text-white/75" : i === 3 ? "text-ink/70" : "text-muted"}`}>{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Departments ---------------- */}
      <section className="mt-28 bg-white py-20">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading kicker={t.home.deptKicker} title={t.home.deptTitle} />
            <Link href="/departments" className="reveal btn btn-ghost">{t.seeAll} <Icon name="arrow" size={16} /></Link>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {db.departments.map((d, i) => (
              <Tilt key={d.id} className="reveal rounded-3xl">
                <Link href={`/departments#${d.slug}`} className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-cloud p-6 transition hover:border-sky hover:bg-white hover:shadow-lift" style={{ ["--reveal-delay" as string]: `${i * 60}ms` }}>
                  <span className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-glass/40 transition-transform duration-500 group-hover:scale-150" />
                  <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-navy text-gold shadow-soft">
                    <Icon name={d.icon} size={26} />
                  </span>
                  <h3 className="relative mt-5 text-xl font-bold text-ink">{d.name}</h3>
                  <p className="relative mt-2 flex-1 text-[15px] leading-relaxed text-muted">{d.summary}</p>
                  <p className="relative mt-5 flex items-center gap-2 text-[13px] font-semibold text-blue">
                    <Icon name="clock" size={15} /> {d.hours}
                  </p>
                </Link>
              </Tilt>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Doctors today ---------------- */}
      <section className="container-page py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading kicker={t.home.todayKicker} title={t.home.todayTitle} />
          <div className="reveal flex items-center gap-3">
            <SampleNote />
            <Link href="/doctors" className="btn btn-ghost">{t.findDoctor} <Icon name="arrow" size={16} /></Link>
          </div>
        </div>
        {onToday.length ? (
          <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4 [scrollbar-width:none]">
            {onToday.slice(0, 8).map((d, i) => (
              <Link key={d.id} href={`/doctors?d=${d.id}`} className="reveal card group flex w-[78%] shrink-0 snap-start flex-col items-start p-5 transition hover:-translate-y-1 hover:shadow-lift md:w-auto" style={{ ["--reveal-delay" as string]: `${i * 60}ms` }}>
                <div className="flex w-full items-start justify-between">
                  <DoctorAvatar doctor={d} size={64} />
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f6ef] px-2.5 py-1 text-[11px] font-bold text-ok">
                    <span className="h-1.5 w-1.5 rounded-full bg-ok" /> {fil ? "Ngayon" : "Today"}
                  </span>
                </div>
                <p className="mt-4 font-bold leading-tight text-ink">{d.name}</p>
                <p className="mt-1 text-[13px] font-semibold text-blue">{d.specialty}</p>
                <p className="mt-3 text-[13px] text-muted">{scheduleLines(d.schedule.filter((x) => x.day === today))[0]?.hours}</p>
                <p className="text-[13px] text-muted">{d.room}</p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="reveal card mt-10 p-6 text-muted">{t.home.noneToday}</p>
        )}
      </section>

      {/* ---------------- Packages ---------------- */}
      <section className="relative overflow-hidden bg-ink py-24 text-white">
        <div className="petal-pattern absolute inset-0 opacity-30" />
        <div className="container-page relative">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading dark kicker={t.home.packagesKicker} title={t.home.packagesTitle} lead={fil ? "Mga package na pinagsama ang konsulta at mga test. Tumawag para sa presyo at iskedyul." : "Consultation and tests bundled into one visit. Call us for rates and schedules."} />
            <SampleNote />
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {db.packages.map((p, i) => (
              <div key={p.id} className="reveal glass-panel flex flex-col rounded-3xl p-6" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold text-ink"><Icon name={p.icon} size={22} /></span>
                <h3 className="mt-5 text-xl font-bold">{p.name}</h3>
                <p className="mt-1 text-[13px] text-white/60">{p.forWho}</p>
                <ul className="mt-5 grid flex-1 gap-2 text-[14px] text-white/85">
                  {p.includes.map((x) => (
                    <li key={x} className="flex gap-2"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-sky" /> {x}</li>
                  ))}
                </ul>
                <a href={`tel:${s.phones[1]?.tel ?? er.tel}`} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-gold hover:underline">
                  {t.home.askRates} <Icon name="arrow" size={16} />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Paying for care ---------------- */}
      <section className="container-page grid gap-12 py-24 lg:grid-cols-[0.9fr_1.1fr]">
        <SectionHeading
          kicker={t.home.payKicker}
          title={t.home.payTitle}
          lead={fil ? "May sariling HMO department ang MMCC na makikipag-ugnayan sa inyong provider, at maaari ninyong hingin ang running bill anumang oras." : "MMCC has its own HMO department to deal with your provider for you, and you can ask for your running bill at any time."}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { icon: "shield", title: fil ? "HMO department" : "HMO department", body: fil ? "Tutulungan kayo sa letter of authorization at coverage." : "We request your letter of authorization and keep your HMO updated." },
            { icon: "wallet", title: fil ? "Cashier 24 oras" : "24-hour cashier", body: fil ? "Cash, card at e-wallet." : "Cash, debit and credit cards, and e-wallets." },
            { icon: "receipt", title: fil ? "Malinaw na bill" : "Itemised bills", body: fil ? "Ipapaliwanag ang bawat singil bago umuwi." : "Every charge explained before you go home." },
            { icon: "percent", title: fil ? "Senior at PWD" : "Senior and PWD discounts", body: fil ? "Ipakita lang ang inyong ID." : "Applied when you show your ID." },
          ].map((x, i) => (
            <div key={x.title} className="reveal card p-6" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
              <Icon name={x.icon} size={26} className="text-blue" />
              <h3 className="mt-4 font-bold text-ink">{x.title}</h3>
              <p className="mt-1 text-[14px] text-muted">{x.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Stories ---------------- */}
      <section className="bg-mist py-24">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading kicker={t.home.storiesKicker} title={t.home.storiesTitle} />
            <SampleNote />
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {db.stories.map((story, i) => (
              <figure key={story.id} className={`reveal relative rounded-3xl p-7 ${i === 0 ? "bg-navy text-white md:row-span-2 md:p-10" : "bg-white shadow-soft"}`} style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
                <Icon name="quote" size={36} className={i === 0 ? "text-gold" : "text-glass"} strokeWidth={1.4} />
                <blockquote className={`mt-4 leading-relaxed ${i === 0 ? "font-serif text-2xl md:text-3xl" : "text-[16px] text-ink"}`}>{story.quote}</blockquote>
                <figcaption className="mt-6 flex items-center justify-between gap-4">
                  <span>
                    <span className="block font-bold">{story.name}</span>
                    <span className={`text-[13px] ${i === 0 ? "text-white/60" : "text-muted"}`}>{story.department}</span>
                  </span>
                  <span className="flex gap-0.5 text-gold" aria-label={`${story.rating} out of 5`}>
                    {Array.from({ length: story.rating }, (_, k) => <Icon key={k} name="star" size={16} className="fill-current" />)}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- News ---------------- */}
      <section className="container-page py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading kicker={t.home.newsKicker} title={t.home.newsTitle} />
          <Link href="/news" className="reveal btn btn-ghost">{t.seeAll} <Icon name="arrow" size={16} /></Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {news.map((n, i) => (
            <Link key={n.id} href={`/news/${n.slug}`} className="reveal card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lift" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
              <div className="hero-bg relative h-40 overflow-hidden">
                <div className="petal-pattern absolute inset-0 opacity-50" />
                <span className="absolute left-5 top-5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy">{n.category}</span>
                <Icon name={n.category === "Health tip" ? "heart-pulse" : n.category === "Training" ? "badge" : n.category === "Community" ? "users" : "info"} size={96} strokeWidth={1} className="absolute -bottom-4 -right-2 text-white/20 transition-transform duration-500 group-hover:scale-110" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="text-[12px] font-semibold text-muted">{formatDate(n.date)}</p>
                <h3 className="mt-2 text-lg font-bold leading-snug text-ink group-hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</h3>
                <p className="mt-2 line-clamp-3 flex-1 text-[14px] text-muted">{n.excerpt}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-blue">{t.readMore} <Icon name="arrow" size={16} /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------------- HMO strip ---------------- */}
      <section className="border-y border-line bg-white py-10">
        <div className="container-page flex flex-col items-center gap-6 md:flex-row">
          <p className="eyebrow shrink-0">{t.home.hmoKicker}</p>
          <ul className="flex flex-1 flex-wrap items-center justify-center gap-3 md:justify-end">
            {db.hmo.map((h) => (
              <li key={h.id} className={`rounded-full border px-4 py-2 text-sm font-bold ${h.verified ? "border-navy/20 bg-mist text-navy" : "border-dashed border-line text-muted"}`}>
                {h.name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- Find us ---------------- */}
      <section className="container-page grid gap-10 py-24 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <SectionHeading kicker={t.home.findKicker} title={t.home.findTitle} />
          <div className="reveal mt-8 grid gap-4">
            <p className="flex gap-3 text-[15px] text-ink"><Icon name="pin" size={20} className="mt-0.5 shrink-0 text-blue" /> {s.address}</p>
            {s.phones.map((p) => (
              <a key={p.tel} href={`tel:${p.tel}`} className="flex gap-3 text-[15px] text-ink hover:text-blue">
                <Icon name="phone" size={20} className={`mt-0.5 shrink-0 ${p.emergency ? "text-er" : "text-blue"}`} />
                <span><span className="font-bold tabular-nums">{p.display}</span> <span className="text-muted">· {p.label}</span></span>
              </a>
            ))}
            <a href={`mailto:${s.email}`} className="flex gap-3 text-[15px] text-ink hover:text-blue"><Icon name="mail" size={20} className="mt-0.5 shrink-0 text-blue" /> {s.email}</a>
          </div>
          <div className="reveal mt-8 flex flex-wrap gap-3">
            <a className="btn btn-primary" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.mapQuery)}`} target="_blank" rel="noopener noreferrer">
              <Icon name="car" size={18} /> {fil ? "Kumuha ng direksyon" : "Get directions"}
            </a>
            <Link href="/contact" className="btn btn-ghost">{fil ? "Lahat ng contact" : "All contact details"}</Link>
          </div>
        </div>
        <div className="reveal overflow-hidden rounded-3xl border border-line bg-mist shadow-soft">
          <iframe
            title="Map to Mindoro Medical Center-Calapan"
            src={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed`}
            className="h-[380px] w-full md:h-full md:min-h-[440px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="container-page pb-24">
        <div className="hero-bg reveal relative overflow-hidden rounded-[2rem] px-6 py-14 text-center text-white md:px-16">
          <div className="petal-pattern absolute inset-0 opacity-40" />
          <h2 className="relative text-[clamp(1.8rem,4vw,3rem)] font-extrabold tracking-tight">{t.home.ctaTitle}</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/75">{t.home.ctaBody}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <ChatButton><Icon name="chat" size={18} /> {t.home.ctaChat}</ChatButton>
            <a href={`tel:${er.tel}`} className="btn btn-glass"><Icon name="phone" size={18} /> {er.display}</a>
          </div>
        </div>
      </section>
    </>
  );
}
