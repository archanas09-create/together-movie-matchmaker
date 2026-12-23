import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { ChoiceGroup } from "@/components/choice-group";
import { LANGUAGE_OPTIONS, MOOD_OPTIONS, TIME_OPTIONS, WHO_OPTIONS } from "@/lib/movies";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Movie Night — find something to watch tonight" },
      { name: "description", content: "Answer four quick questions and get movie picks that fit your company, mood, time and language." },
      { property: "og:title", content: "Movie Night — find something to watch tonight" },
      { property: "og:description", content: "Answer four quick questions and get movie picks that fit your company, mood, time and language." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [who, setWho] = useState<string | null>(null);
  const [mood, setMood] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [lang, setLang] = useState<string | null>(null);

  const answered = [who, mood, time, lang].filter(Boolean).length;
  const search = who && mood && time && lang ? { who, mood, time, lang } : {};
  const ready = answered === 4;

  return (
    <div className="min-h-screen bg-background bg-glow">
      <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-32 pt-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Movie Night</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-foreground">
          What are we watching tonight?
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Four quick questions, then a short list that fits.
        </p>

        <div className="mt-10 space-y-9">
          <ChoiceGroup step={1} question="Who are you watching with?" options={WHO_OPTIONS} value={who} onChange={setWho} />
          <ChoiceGroup step={2} question="What mood are you in?" options={MOOD_OPTIONS} value={mood} onChange={setMood} />
          <ChoiceGroup step={3} question="How much time do you have?" options={TIME_OPTIONS} value={time} onChange={setTime} />
          <ChoiceGroup step={4} question="Which language?" options={LANGUAGE_OPTIONS} value={lang} onChange={setLang} />
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto max-w-md px-5 py-4">
          <Link
            to="/picks"
            search={search}
            disabled={!ready}
            aria-disabled={!ready}
            className={cn(
              "flex min-h-12 w-full items-center justify-center rounded-full text-base font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
              ready
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-muted text-muted-foreground",
            )}
          >
            {ready ? "Show my picks" : `${answered} of 4 answered`}
          </Link>
        </div>
      </div>
    </div>
  );
}
