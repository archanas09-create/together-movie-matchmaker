import type { Option } from "@/lib/movies";
import { cn } from "@/lib/utils";

type Props = {
  step: number;
  question: string;
  options: Option[];
  value: string | null;
  onChange: (id: string) => void;
};

export function ChoiceGroup({ step, question, options, value, onChange }: Props) {
  const headingId = `question-${step}`;
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="flex items-baseline gap-3 font-display text-xl text-foreground">
        <span className="text-sm font-sans font-semibold tabular-nums text-primary">0{step}</span>
        {question}
      </h2>
      <div role="group" aria-labelledby={headingId} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              className={cn(
                "min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
