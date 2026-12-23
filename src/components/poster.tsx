import { cn } from "@/lib/utils";

/** A TMDB poster, or a tinted block with the title's first letter when there is none. */
export function Poster({
  path,
  title,
  hue = 40,
  eager = false,
  className,
}: {
  path: string | null | undefined;
  title: string;
  hue?: number;
  eager?: boolean;
  className?: string;
}) {
  if (!path) {
    return (
      <div
        aria-hidden="true"
        className={cn("poster flex aspect-[2/3] items-end rounded-xl p-2 font-display text-2xl text-foreground", className)}
        style={{ "--poster-hue": String(hue) } as React.CSSProperties}
      >
        {title.charAt(0)}
      </div>
    );
  }
  return (
    <img
      src={`https://image.tmdb.org/t/p/w185${path}`}
      srcSet={`https://image.tmdb.org/t/p/w185${path} 1x, https://image.tmdb.org/t/p/w342${path} 2x`}
      alt=""
      width={185}
      height={278}
      {...(eager ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      className={cn("aspect-[2/3] rounded-xl bg-muted object-cover", className)}
    />
  );
}
