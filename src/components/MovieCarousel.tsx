import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MovieSummary } from '../types/movie.ts';
import { MovieCard } from './MovieCard.tsx';

interface MovieCarouselProps {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  items: MovieSummary[];
  onSelect: (movie: MovieSummary) => void;
  onPlay?: (movie: MovieSummary) => void;
  progressMap?: Record<string, number>;
}

export function MovieCarousel({
  id,
  title,
  subtitle,
  badge,
  items,
  onSelect,
  onPlay,
  progressMap,
}: MovieCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [statusMsg, setStatusMsg] = useState('');

  if (!items.length) return null;

  const scrollTrack = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.78)) * direction;
    el.scrollBy({ left: distance, behavior: 'smooth' });
    setStatusMsg(`Scrolled ${title} ${direction > 0 ? 'forward' : 'backward'}`);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      id={id}
      className="relative space-y-3"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
              {title}
            </h2>
            {badge ? (
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  badge === 'Watch Free'
                    ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                }`}
              >
                {badge}
              </span>
            ) : null}
          </div>
          {subtitle ? <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">{subtitle}</p> : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label={`Previous items in ${title}`}
            className="accent-ring flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/[0.12] hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label={`Next items in ${title}`}
            className="accent-ring flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/[0.12] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        tabIndex={0}
        role="group"
        aria-label={`${title} movies`}
        className="carousel-track no-scrollbar accent-ring -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0"
      >
        {items.map((movie, idx) => (
          <div
            key={movie.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${idx + 1} of ${items.length}: ${movie.title}`}
            className="shrink-0"
          >
            <MovieCard
              movie={movie}
              onSelect={onSelect}
              onPlay={onPlay}
              progressPercent={progressMap?.[movie.id]}
            />
          </div>
        ))}
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {statusMsg}
      </p>
    </section>
  );
}
