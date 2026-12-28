import { Film, Info, Play, Star } from 'lucide-react';
import type { MovieSummary } from '../types/movie.ts';
import { formatRuntime } from '../lib/format.ts';

interface MovieCardProps {
  movie: MovieSummary;
  onSelect: (movie: MovieSummary) => void;
  onPlay?: (movie: MovieSummary) => void;
  progressPercent?: number;
  compact?: boolean;
}

export function MovieCard({
  movie,
  onSelect,
  onPlay,
  progressPercent,
  compact = false,
}: MovieCardProps) {
  const isFree = movie.availability === 'watch_free';
  const runtime = formatRuntime(movie.runtimeSec);

  return (
    <article
      className={`group relative flex shrink-0 flex-col rounded-xl bg-[#111116] ring-1 ring-white/[0.07] transition duration-200 hover:-translate-y-1 hover:ring-white/20 ${
        compact ? 'w-[152px] sm:w-[172px]' : 'w-[164px] sm:w-[192px] md:w-[208px]'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(movie)}
        className="accent-ring relative block aspect-[2/3] w-full overflow-hidden rounded-t-xl bg-zinc-900 text-left"
        aria-label={`View details for ${movie.title}${movie.year ? ` (${movie.year})` : ''}`}
      >
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : null}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-br from-zinc-800/80 via-zinc-900/90 to-black -z-0">
          <Film className="h-9 w-9 text-zinc-600" aria-hidden="true" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#111116] via-[#111116]/60 to-transparent" />

        <div className="absolute left-2 top-2 right-2 flex items-start justify-between gap-1.5">
          {isFree ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-200 uppercase backdrop-blur-md ring-1 ring-emerald-400/35">
              <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              Watch Free
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-sky-200 uppercase backdrop-blur-md ring-1 ring-sky-400/35">
              <Info className="h-2.5 w-2.5" aria-hidden="true" />
              Info &amp; OTT
            </span>
          )}
          {movie.rating ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-black/70 px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-amber-300 backdrop-blur-md">
              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {movie.rating.toFixed(1)}
            </span>
          ) : null}
        </div>

        {onPlay && isFree ? (
          <span
            onClick={(e) => {
              e.stopPropagation();
              onPlay(movie);
            }}
            role="button"
            tabIndex={0}
            aria-label={`Play ${movie.title}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onPlay(movie);
              }
            }}
            className="accent-bg absolute bottom-3 right-3 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full text-zinc-950 opacity-0 shadow-lg transition duration-200 group-hover:translate-y-0 group-hover:opacity-100"
          >
            <Play className="h-4 w-4 fill-current pl-0.5" aria-hidden="true" />
          </span>
        ) : null}

        {typeof progressPercent === 'number' && progressPercent > 0 ? (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
            <div
              className="accent-bg h-full transition-all"
              style={{ width: `${Math.min(100, Math.max(4, progressPercent))}%` }}
            />
          </div>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <button
          type="button"
          onClick={() => onSelect(movie)}
          className="line-clamp-1 text-left font-display text-sm font-semibold text-zinc-100 hover:text-white"
        >
          {movie.title}
        </button>
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
          {movie.year ? <span className="font-mono-tech">{movie.year}</span> : null}
          {movie.year && runtime ? <span aria-hidden="true">•</span> : null}
          {runtime ? <span>{runtime}</span> : null}
          {!runtime && movie.genres[0] ? (
            <>
              {movie.year ? <span aria-hidden="true">•</span> : null}
              <span className="truncate">{movie.genres[0]}</span>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}
