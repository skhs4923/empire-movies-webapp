import { useEffect, useRef } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  Globe,
  Info,
  Play,
  Star,
  Tv,
  X,
} from 'lucide-react';
import { formatBytes, formatClock, formatRuntime } from '../lib/format.ts';
import type { MovieCollection, MovieDetails, MovieSummary } from '../types/movie.ts';
import { MovieCard } from './MovieCard.tsx';

interface MovieDetailsModalProps {
  movie: MovieDetails | null;
  loading: boolean;
  error: string | null;
  inWatchlist: boolean;
  resumePositionSec: number;
  collections: MovieCollection[];
  onClose: () => void;
  onPlay: () => void;
  onToggleWatchlist: () => void;
  onAddToCollection: (collectionId: string) => void;
  onSelectRelated: (movie: MovieSummary) => void;
}

export function MovieDetailsModal({
  movie,
  loading,
  error,
  inWatchlist,
  resumePositionSec,
  collections,
  onClose,
  onPlay,
  onToggleWatchlist,
  onAddToCollection,
  onSelectRelated,
}: MovieDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (movie || loading || error) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [movie, loading, error]);

  if (!movie && !loading && !error) return null;

  const isFree = movie?.availability === 'watch_free';
  const hasStream = (movie?.streams?.length ?? 0) > 0;
  const whereLinks = movie?.whereToWatch ?? [];

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-label={movie ? movie.title : 'Movie details'}
      className="m-auto w-[min(96vw,960px)] max-h-[92vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0d0d12] p-0 text-zinc-100 shadow-2xl"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close details"
        className="accent-ring fixed right-[max(1.25rem,calc(50vw-460px))] top-[max(1.5rem,5vh)] z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-md ring-1 ring-white/15 hover:bg-black"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>

      {loading ? (
        <div className="space-y-4 p-6">
          <div className="skeleton-shimmer h-56 w-full rounded-xl" />
          <div className="skeleton-shimmer h-7 w-2/3 rounded-lg" />
          <div className="skeleton-shimmer h-20 w-full rounded-lg" />
        </div>
      ) : error ? (
        <div className="p-8 text-center">
          <p className="text-sm font-medium text-amber-300">{error}</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20"
          >
            Close
          </button>
        </div>
      ) : movie ? (
        <div>
          <div className="relative h-56 w-full overflow-hidden bg-zinc-900 sm:h-72">
            {movie.backdropUrl || movie.posterUrl ? (
              <img
                src={movie.backdropUrl || movie.posterUrl || ''}
                alt=""
                className="h-full w-full object-cover opacity-55"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d12] via-[#0d0d12]/65 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 flex items-end gap-5 p-5 sm:p-7">
              {movie.posterUrl ? (
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="hidden aspect-[2/3] w-28 shrink-0 rounded-xl object-cover shadow-xl ring-1 ring-white/15 sm:block"
                />
              ) : null}
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {isFree ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-200 ring-1 ring-emerald-400/35">
                      <Play className="h-3 w-3 fill-current" /> Watch Free Now
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-200 ring-1 ring-sky-400/35">
                      <Info className="h-3 w-3" /> Movie Info &amp; Where to Watch
                    </span>
                  )}
                  {movie.license ? (
                    <span className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[11px] text-zinc-300">
                      {movie.license}
                    </span>
                  ) : null}
                  {movie.ratings?.imdb ? (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30">
                      IMDb {movie.ratings.imdb}
                    </span>
                  ) : null}
                  {movie.ratings?.rottenTomatoes ? (
                    <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-rose-200 ring-1 ring-rose-400/30">
                      RT {movie.ratings.rottenTomatoes}
                    </span>
                  ) : null}
                  {movie.ratings?.metascore ? (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/30">
                      Meta {movie.ratings.metascore}
                    </span>
                  ) : null}
                </div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {movie.title}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                  {movie.year ? <span className="font-mono-tech">{movie.year}</span> : null}
                  {movie.runtimeSec ? (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-zinc-400" />
                      {formatRuntime(movie.runtimeSec)}
                    </span>
                  ) : null}
                  {movie.rating && !movie.ratings?.imdb ? (
                    <span className="inline-flex items-center gap-1 font-mono-tech text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {movie.rating.toFixed(1)}
                    </span>
                  ) : null}
                  {movie.genres.map((g) => (
                    <span key={g} className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px]">
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              {hasStream ? (
                <button
                  type="button"
                  onClick={onPlay}
                  className="accent-bg inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {resumePositionSec > 5 ? `Resume ${formatClock(resumePositionSec)}` : 'Watch Free Now'}
                </button>
              ) : null}

              {isFree ? (
                <>
                  <button
                    type="button"
                    onClick={onToggleWatchlist}
                    className="inline-flex items-center gap-2 rounded-xl bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/[0.12]"
                  >
                    {inWatchlist ? (
                      <>
                        <BookmarkCheck className="accent-text h-4 w-4" />
                        In Watchlist
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" />
                        Watchlist
                      </>
                    )}
                  </button>

                  {collections.length > 0 ? (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          onAddToCollection(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      aria-label="Add to collection"
                      className="rounded-xl border border-white/10 bg-[#18181f] px-3 py-2.5 text-xs font-medium text-zinc-200"
                    >
                      <option value="">+ Add to Collection</option>
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : null}
                </>
              ) : null}

              <div className="ml-auto flex flex-wrap items-center gap-3">
                {movie.wikipediaUrl ? (
                  <a
                    href={movie.wikipediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200"
                  >
                    <Globe className="h-3.5 w-3.5" /> Wikipedia
                  </a>
                ) : null}
                {movie.externalUrl && movie.externalUrl !== movie.wikipediaUrl ? (
                  <a
                    href={movie.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200"
                  >
                    Source Page <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-3 md:col-span-2">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  Synopsis
                </h3>
                <p className="text-sm leading-relaxed text-zinc-200">{movie.overview}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-400">
                  {movie.director ? (
                    <p>
                      Director: <span className="font-medium text-zinc-200">{movie.director}</span>
                    </p>
                  ) : null}
                  {movie.country ? (
                    <p>
                      Country: <span className="font-medium text-zinc-200">{movie.country}</span>
                    </p>
                  ) : null}
                  {movie.language ? (
                    <p>
                      Language: <span className="font-medium text-zinc-200">{movie.language}</span>
                    </p>
                  ) : null}
                </div>
                {movie.attribution ? (
                  <p className="text-[11px] text-zinc-500">{movie.attribution}</p>
                ) : null}
              </div>

              <div className="space-y-3 rounded-xl bg-white/[0.03] p-4 ring-1 ring-white/[0.07]">
                {hasStream ? (
                  <>
                    <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Playable Mirrors
                    </h3>
                    <ul className="space-y-1.5 text-xs text-zinc-300">
                      {movie.streams.slice(0, 5).map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">{s.label}</span>
                          <span className="shrink-0 font-mono-tech text-[11px] text-zinc-500">
                            {formatBytes(s.sizeBytes)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {movie.subtitles.length > 0 ? (
                      <p className="pt-1 text-[11px] text-emerald-300">
                        {movie.subtitles.length} subtitle track(s) ready
                      </p>
                    ) : null}
                  </>
                ) : (
                  <>
                    <h3 className="inline-flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      <Tv className="h-3.5 w-3.5" />
                      Where to Watch Legally
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      This title is copyrighted and not hosted as a free public-domain stream. Check official platforms:
                    </p>
                    <div className="flex flex-col gap-2">
                      {whereLinks.map((link) => (
                        <a
                          key={link.id}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-between gap-2 rounded-lg bg-white/[0.07] px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/[0.14]"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
                        </a>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {movie.cast.length > 0 ? (
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  Cast
                </h3>
                <div className="flex flex-wrap gap-2">
                  {movie.cast.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-lg bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-zinc-200 ring-1 ring-white/[0.08]"
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {movie.related.length > 0 ? (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  More Free Classics
                </h3>
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                  {movie.related.slice(0, 8).map((r) => (
                    <MovieCard key={r.id} movie={r} compact onSelect={onSelectRelated} />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
