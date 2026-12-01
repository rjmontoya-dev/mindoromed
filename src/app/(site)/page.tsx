import Link from "next/link";
import { DoctorAvatar, SampleNote, SectionHeading } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { Icon } from "@/components/site/Icon";
import { CountUp, Tilt } from "@/components/site/Motion";
import { HomeHero } from "@/components/site/HomeHero";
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
      <HomeHero lang={lang} t={t} er={er} />

      {/* ---------------- Quick tiles ---------------- */}
      <section aria-label={fil ? "Mabilis na link" : "Quick links"} className="relative z-10 -mt-28 md:-mt-32">
        <ul className="container-page grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {tiles.map((tile, i) => (
            <li key={tile.href} className="reveal" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
              <Tilt className="h-full rounded-3xl" max={5}>
                <Link href={tile.href} className="card flex h-full min-h-[10rem] flex-col gap-4 p-5 transition-shadow hover:shadow-lift md:p-6">
                  <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue">
                    <Icon name={tile.icon} size={24} />
                  </span>
                  <span>
                    <span className="block text-base font-bold leading-tight text-ink md:text-lg">{tile.copy[0]}</span>
                    <span className="mt-1 block text-base leading-relaxed text-subtle">{tile.copy[1]}</span>
                  </span>
                  <Icon name="arrow" size={18} className="mt-auto text-blue transition group-hover:translate-x-1" />
                </Link>
              </Tilt>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- Trust strip ---------------- */}
      <section aria-label={fil ? "Bakit MMCC" : "Why MMCC"} className="container-page mt-12 md:mt-16">
        <ul className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line shadow-soft sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((item, i) => (
            <li key={item.icon} className="reveal flex items-center gap-4 bg-surface p-5" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
              <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mist text-blue">
                <Icon name={item.icon} size={22} />
              </span>
              <span>
                <span className="block font-bold text-ink">{item.copy[0]}</span>
                <span className="block text-base leading-relaxed text-subtle">{item.copy[1]}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- About + stats ---------------- */}
      <section aria-labelledby="home-about" className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
        <div>
          <SectionHeading
            id="home-about"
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
        <ul className="grid grid-cols-2 gap-3 sm:gap-4">
          {s.stats.map((stat, i) => {
            const deep = i === 0;
            const action = i === 3;
            return (
              <li
                key={stat.label}
                className={`reveal rounded-3xl p-5 sm:p-6 ${deep ? "surface-deep shadow-lift" : action ? "bg-action text-white shadow-lift" : "card"}`}
                style={{ ["--reveal-delay" as string]: `${i * 90}ms` }}
              >
                <p className={`text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl ${deep ? "text-sky" : action ? "text-white" : "text-ink"}`}>
                  <CountUp to={stat.value} suffix={stat.suffix} />
                </p>
                <p className={`mt-2 text-sm font-semibold ${deep || action ? "text-white/90" : "text-muted"}`}>{stat.label}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------------- Departments ---------------- */}
      <section aria-labelledby="home-depts" className="border-y border-line bg-surface py-16 md:py-24">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading id="home-depts" kicker={t.home.deptKicker} title={t.home.deptTitle} />
            <Link href="/departments" className="reveal btn btn-ghost">{t.seeAll} <Icon name="arrow" size={16} /></Link>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {db.departments.map((d, i) => (
              <li key={d.id} className="reveal" style={{ ["--reveal-delay" as string]: `${i * 60}ms` }}>
                <Tilt className="h-full rounded-3xl" max={5}>
                  <Link href={`/departments#${d.slug}`} className="card flex h-full flex-col p-6 transition hover:border-blue hover:shadow-lift">
                    <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-2xl bg-action text-white shadow-soft">
                      <Icon name={d.icon} size={26} />
                    </span>
                    <h3 className="mt-5 text-xl font-bold text-ink">{d.name}</h3>
                    <p className="mt-2 flex-1 text-base leading-relaxed text-muted">{d.summary}</p>
                    <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-blue">
                      <Icon name="clock" size={16} /> {d.hours}
                    </p>
                  </Link>
                </Tilt>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- Doctors today ---------------- */}
      <section aria-labelledby="home-today" className="container-page py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading id="home-today" kicker={t.home.todayKicker} title={t.home.todayTitle} />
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
                  <p className="mt-1 text-sm font-semibold text-blue">{d.specialty}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
                    <Icon name="clock" size={14} className="shrink-0 text-subtle" />
                    {scheduleLines(d.schedule.filter((x) => x.day === today))[0]?.hours}
                  </p>
                  <p className="text-sm text-subtle">{d.room}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="reveal card prose-width mt-10 p-6 text-muted">{t.home.noneToday}</p>
        )}
      </section>

      {/* ---------------- Packages ---------------- */}
      <section aria-labelledby="home-packages" className="surface-deep relative overflow-hidden py-16 text-white md:py-24">
        <div className="container-page relative">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading id="home-packages" dark kicker={t.home.packagesKicker} title={t.home.packagesTitle} lead={fil ? "Mga package na pinagsama ang konsulta at mga test. Tumawag para sa presyo at iskedyul." : "Consultation and tests bundled into one visit. Call us for rates and schedules."} />
            <SampleNote />
          </div>
          <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {db.packages.map((p, i) => (
              <li key={p.id} className="reveal glass-panel flex flex-col rounded-3xl p-6" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
                <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-2xl bg-white/12 text-white ring-1 ring-white/25"><Icon name={p.icon} size={22} /></span>
                <h3 className="mt-5 text-xl font-bold text-white">{p.name}</h3>
                <p className="mt-1 text-sm text-white/85">{p.forWho}</p>
                <ul className="mt-5 grid flex-1 gap-2 text-base text-white/90">
                  {p.includes.map((x) => (
                    <li key={x} className="flex gap-2"><Icon name="check" size={16} className="mt-1 shrink-0 text-sky" /> {x}</li>
                  ))}
                </ul>
                <a href={`tel:${s.phones[1]?.tel ?? er.tel}`} className="-mx-2 mt-5 inline-flex min-h-11 items-center gap-2 self-start rounded-full px-2 text-base font-bold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white">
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
        <SectionHeading
          id="home-pay"
          kicker={t.home.payKicker}
          title={t.home.payTitle}
          lead={fil ? "May sariling HMO department ang MMCC na makikipag-ugnayan sa inyong provider, at maaari ninyong hingin ang running bill anumang oras." : "MMCC has its own HMO department to deal with your provider for you, and you can ask for your running bill at any time."}
        />
        <ul className="grid gap-4 sm:grid-cols-2">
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
            <SectionHeading id="home-stories" kicker={t.home.storiesKicker} title={t.home.storiesTitle} />
            <SampleNote />
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {db.stories.map((story, i) => {
              const lead = i === 0;
              return (
                <figure key={story.id} className={`reveal relative rounded-3xl p-7 ${lead ? "surface-deep shadow-lift md:row-span-2 md:p-10" : "card"}`} style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
                  <Icon name="quote" size={36} className={lead ? "text-sky" : "text-blue opacity-40"} strokeWidth={1.4} />
                  <blockquote className={`prose-width mt-4 leading-relaxed ${lead ? "font-serif text-2xl text-white md:text-3xl" : "text-[17px] text-ink"}`}>{story.quote}</blockquote>
                  <figcaption className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    <span>
                      <span className={`block font-bold ${lead ? "text-white" : "text-ink"}`}>{story.name}</span>
                      <span className={`text-sm ${lead ? "text-white/85" : "text-subtle"}`}>{story.department}</span>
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
          <SectionHeading id="home-news" kicker={t.home.newsKicker} title={t.home.newsTitle} />
          <Link href="/news" className="reveal btn btn-ghost">{t.seeAll} <Icon name="arrow" size={16} /></Link>
        </div>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {news.map((n, i) => (
            <li key={n.id} className="reveal" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
              <Link href={`/news/${n.slug}`} className="card group flex h-full flex-col overflow-hidden transition hover:border-blue hover:shadow-lift">
                <div aria-hidden="true" className="relative h-36 overflow-hidden bg-gradient-to-br from-mist to-glass">
                  <Icon name={n.category === "Health tip" ? "heart-pulse" : n.category === "Training" ? "badge" : n.category === "Community" ? "users" : "info"} size={110} strokeWidth={1} className="absolute -bottom-5 -right-2 text-blue opacity-20 transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="flex flex-wrap items-center gap-2 text-sm text-subtle">
                    <span className="rounded-full bg-mist px-2.5 py-0.5 font-bold text-blue">{n.category}</span>
                    <time dateTime={n.date}>{formatDate(n.date)}</time>
                  </p>
                  <h3 className="mt-3 text-lg font-bold leading-snug text-ink group-hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-base text-muted">{n.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-base font-bold text-blue">{t.readMore} <Icon name="arrow" size={16} /></span>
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
          <SectionHeading id="home-find" kicker={t.home.findKicker} title={t.home.findTitle} />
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
        <div className="hero-bg reveal relative overflow-hidden rounded-3xl px-6 py-14 text-center shadow-lift md:px-16 md:py-16">
          <h2 id="home-cta" className="relative text-[clamp(1.875rem,3.6vw,2.75rem)] font-extrabold tracking-tight text-white">{t.home.ctaTitle}</h2>
          <p className="relative mx-auto mt-4 max-w-[56ch] text-lg text-white/90">{t.home.ctaBody}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <ChatButton><Icon name="chat" size={18} /> {t.home.ctaChat}</ChatButton>
            <a href={`tel:${er.tel}`} className="btn btn-glass"><Icon name="phone" size={18} /> {er.display}</a>
          </div>
        </div>
      </section>
    </>
  );
}
