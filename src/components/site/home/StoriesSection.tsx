import { SampleNote } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { Deck } from "@/components/site/motion/Deck";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import type { Dict } from "@/lib/i18n";
import type { Story } from "@/lib/types";

/**
 * 09 · Patient stories: one manual coverflow deck (kit Deck, no autoplay).
 * Without JS the deck is a plain 1/2-column grid of every story.
 * The stories are sample content, so the section carries exactly one SampleNote.
 */
export function StoriesSection({ fil, t, stories }: { fil: boolean; t: Dict; stories: Story[] }) {
  if (stories.length === 0) return null;

  const items = stories.map((story) => (
    <figure key={story.id} className="surface-deep on-dark flex h-full flex-col rounded-3xl p-7 shadow-lift ring-1 ring-white/10 md:p-10">
      <Icon name="quote" size={36} strokeWidth={1.4} className="text-aqua" />
      {/* Quotes keep the language they were said in; lang lets screen readers pronounce them right. */}
      <blockquote lang={story.lang && story.lang !== (fil ? "fil" : "en") ? story.lang : undefined} className="mt-4 text-xl font-semibold leading-relaxed text-white md:text-2xl">
        {story.quote}
      </blockquote>
      <figcaption className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
        <span className="min-w-0">
          <span className="block font-bold text-white">{story.name}</span>
          {/* Department captions are stored in English. */}
          <span lang={fil ? "en" : undefined} className="block text-base text-white/85">
            {story.department}
          </span>
        </span>
        <span role="img" aria-label={fil ? `${story.rating} sa 5 bituin` : `${story.rating} out of 5 stars`} className="flex gap-0.5 text-gold">
          {Array.from({ length: story.rating }, (_, k) => (
            <Icon key={k} name="star" size={16} className="fill-current" />
          ))}
        </span>
      </figcaption>
    </figure>
  ));

  return (
    <section aria-labelledby="home-stories" className="border-y border-line bg-surface section-pad">
      <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-center">
        <div>
          <SectionTitle id="home-stories" index="09" kicker={t.home.storiesKicker} title={t.home.storiesTitle} accent={2} accentStyle="serif" />
          <div className="mt-4">
            <SampleNote fil={fil} />
          </div>
        </div>
        <Deck
          label={fil ? "Mga kuwento ng pasyente" : "Patient stories"}
          prevLabel={fil ? "Nakaraang kuwento" : "Previous story"}
          nextLabel={fil ? "Susunod na kuwento" : "Next story"}
          slideWord={fil ? "Kuwento" : "Story"}
          fil={fil}
          itemLabels={stories.map((s) => s.name)}
          items={items}
          className="min-w-0"
        />
      </div>
    </section>
  );
}
