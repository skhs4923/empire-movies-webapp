import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Clock,
  Compass,
  ExternalLink,
  Film,
  FolderPlus,
  History,
  LogIn,
  LogOut,
  Play,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { MovieCard } from './components/MovieCard.tsx';
import { MovieCarousel } from './components/MovieCarousel.tsx';
import { MovieDetailsModal } from './components/MovieDetailsModal.tsx';
import { VideoPlayerModal } from './components/VideoPlayerModal.tsx';
import { useLibrary } from './hooks/useLibrary.ts';
import { fetchDiscover, fetchMovieDetails, fetchSearch } from './lib/api.ts';
import type {
  DiscoverResponse,
  MovieDetails,
  MovieSummary,
  SearchResponse,
  UserPreferences,
} from './types/movie.ts';

type TabId = 'home' | 'search' | 'library' | 'settings';

const SEARCH_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'free', label: 'Watch Free Now' },
  { id: 'info', label: 'Info & Where to Watch' },
  { id: 'archive', label: 'Internet Archive' },
  { id: 'wikimedia', label: 'Wikimedia Commons' },
  { id: 'shorts', label: 'Blender Shorts' },
];

const GENRES = ['Horror', 'Sci-Fi', 'Noir', 'Silent', 'Animation', 'Comedy', 'Mystery', 'Thriller', 'Classic'];

export function App() {
  const lib = useLibrary();
  const [tab, setTab] = useState<TabId>('home');

  const [discover, setDiscover] = useState<DiscoverResponse | null>(null);
  const [discoverLoading, setDiscoverLoading] = useState(true);
  const [discoverError, setDiscoverError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState('all');
  const [selectedDecade, setSelectedDecade] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [searchData, setSearchData] = useState<SearchResponse | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const [activeDetails, setActiveDetails] = useState<MovieDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [playerMovie, setPlayerMovie] = useState<MovieDetails | null>(null);
  const [newColName, setNewColName] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setDiscoverLoading(true);
    setDiscoverError(null);
    fetchDiscover(controller.signal)
      .then((data) => {
        setDiscover(data);
        setDiscoverLoading(false);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setDiscoverError(err instanceof Error ? err.message : 'Unable to load catalog.');
        setDiscoverLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (tab !== 'search') return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearchLoading(true);
      fetchSearch(
        { q: query, filter: searchFilter, decade: selectedDecade, genre: selectedGenre },
        controller.signal
      )
        .then((res) => {
          setSearchData(res);
          setSearchLoading(false);
        })
        .catch((err) => {
          if ((err as Error).name === 'AbortError') return;
          setSearchLoading(false);
        });
    }, 260);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [tab, query, searchFilter, selectedDecade, selectedGenre]);

  const progressMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of lib.continueWatching) {
      if (c.durationSec > 0) {
        map[c.movieId] = Math.min(100, Math.round((c.positionSec / c.durationSec) * 100));
      }
    }
    return map;
  }, [lib.continueWatching]);

  const openDetails = async (movie: MovieSummary) => {
    setActiveDetails(null);
    setDetailsError(null);
    setDetailsLoading(true);
    try {
      const full = await fetchMovieDetails(movie.id);
      setActiveDetails(full);
    } catch (err) {
      setDetailsError(err instanceof Error ? err.message : 'Could not load movie details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const playMovieDirect = async (movie: MovieSummary) => {
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const full = await fetchMovieDetails(movie.id);
      setDetailsLoading(false);
      setActiveDetails(null);
      setPlayerMovie(full);
    } catch (err) {
      setDetailsLoading(false);
      setDetailsError(err instanceof Error ? err.message : 'Could not start playback.');
    }
  };

  const jumpToDecade = (decade: string) => {
    setSelectedDecade(decade);
    setSelectedGenre('');
    setQuery('');
    setSearchFilter('all');
    setTab('search');
  };

  const continueAsCards: MovieSummary[] = useMemo(
    () =>
      lib.continueWatching.map((c) => ({
        id: c.movieId,
        source: c.source,
        sourceId: c.movieId.split(':')[1] || c.movieId,
        availability: c.availability,
        title: c.title,
        year: c.year,
        genres: [],
        overview: '',
        posterUrl: c.posterUrl,
        backdropUrl: c.posterUrl,
      })),
    [lib.continueWatching]
  );

  const spotlight = discover?.spotlight ?? null;

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#070709]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="accent-ring flex shrink-0 items-center gap-2.5 rounded-lg text-left"
          >
            <span className="accent-bg flex h-9 w-9 items-center justify-center rounded-xl text-zinc-950 shadow-md">
              <Film className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-sm font-extrabold tracking-tight text-white sm:text-base">
                Empire Movies
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-widest text-zinc-400 sm:block">
                Open Cinema · Zero Ads
              </span>
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {[
              { id: 'home', label: 'Discover', icon: Compass },
              { id: 'search', label: 'Search', icon: Search },
              { id: 'library', label: 'Library', icon: Bookmark },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id as TabId)}
                className={`accent-ring inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  tab === id
                    ? 'accent-soft accent-text'
                    : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {lib.user ? (
              <button
                type="button"
                onClick={() => setTab('settings')}
                className="accent-ring flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pl-1 pr-3 text-xs font-medium text-zinc-100 ring-1 ring-white/10 hover:bg-white/[0.12]"
              >
                {lib.user.photoURL ? (
                  <img src={lib.user.photoURL} alt="" className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <span className="accent-bg flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-zinc-950">
                    {(lib.user.displayName || 'U')[0]}
                  </span>
                )}
                <span className="hidden max-w-[120px] truncate sm:inline">
                  {lib.user.displayName || 'Account'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={lib.signIn}
                className="accent-ring inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/[0.14]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 pb-28 pt-6 sm:px-6 lg:px-8">
        {lib.authError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
              {lib.authError}
            </span>
            {lib.needsExternalSignIn ? (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-amber-300 underline"
              >
                Open in Browser to Sign In <ExternalLink className="h-3 w-3" />
              </a>
            ) : null}
          </div>
        ) : null}

        {tab === 'home' ? (
          <div className="space-y-10">
            {discoverLoading ? (
              <div className="space-y-6">
                <div className="skeleton-shimmer h-[340px] w-full rounded-3xl" />
                <div className="flex gap-4 overflow-hidden">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="skeleton-shimmer h-[270px] w-[192px] shrink-0 rounded-xl" />
                  ))}
                </div>
              </div>
            ) : discoverError ? (
              <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
                <p className="text-sm font-medium text-red-200">{discoverError}</p>
              </div>
            ) : (
              <>
                {spotlight ? (
                  <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111116]">
                    {spotlight.backdropUrl ? (
                      <img
                        src={spotlight.backdropUrl}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover opacity-45"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#070709] via-[#070709]/85 to-transparent" />
                    <div className="relative flex min-h-[300px] flex-col justify-end gap-4 p-6 sm:min-h-[360px] sm:max-w-2xl sm:p-10">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-400/35">
                          <Play className="h-3 w-3 fill-current" /> Watch Free Spotlight
                        </span>
                        {spotlight.year ? (
                          <span className="rounded-full bg-white/10 px-2.5 py-1 font-mono-tech text-[11px] text-zinc-200">
                            {spotlight.year}
                          </span>
                        ) : null}
                      </div>
                      <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                        {spotlight.title}
                      </h1>
                      <p className="line-clamp-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                        {spotlight.overview}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => playMovieDirect(spotlight)}
                          className="accent-bg inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-110"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          Play Free Now
                        </button>
                        <button
                          type="button"
                          onClick={() => openDetails(spotlight)}
                          className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/[0.18]"
                        >
                          Details &amp; Mirrors
                        </button>
                      </div>
                    </div>
                  </section>
                ) : null}

                {continueAsCards.length > 0 ? (
                  <MovieCarousel
                    id="continue-watching"
                    title="Continue Watching"
                    subtitle="Pick up right where you left off"
                    items={continueAsCards}
                    onSelect={openDetails}
                    onPlay={playMovieDirect}
                    progressMap={progressMap}
                  />
                ) : null}

                {discover?.decades?.length ? (
                  <section aria-label="Browse by decade" className="space-y-3">
                    <h2 className="font-display text-sm font-bold uppercase tracking-wider text-zinc-400">
                      Browse by Decade
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {discover.decades.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => jumpToDecade(d)}
                          className="accent-ring rounded-xl bg-white/[0.05] px-4 py-2 font-mono-tech text-xs font-semibold text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/[0.12] hover:text-white"
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </section>
                ) : null}

                {discover?.rows.map((row) => (
                  <MovieCarousel
                    key={row.id}
                    id={row.id}
                    title={row.title}
                    subtitle={row.subtitle}
                    badge={row.badge}
                    items={row.items}
                    onSelect={openDetails}
                    onPlay={playMovieDirect}
                    progressMap={progressMap}
                  />
                ))}
              </>
            )}
          </div>
        ) : null}

        {tab === 'search' ? (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search free classics or any movie for info & where to watch (e.g. Iron Man 3, Nosferatu)..."
                  className="accent-ring w-full rounded-2xl border border-white/10 bg-[#111116] py-3.5 pl-12 pr-4 text-sm text-white placeholder-zinc-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {SEARCH_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSearchFilter(f.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      searchFilter === f.id
                        ? 'accent-bg text-zinc-950'
                        : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
                <select
                  value={selectedGenre}
                  onChange={(e) => setSelectedGenre(e.target.value)}
                  aria-label="Filter by genre"
                  className="rounded-full border border-white/10 bg-[#18181f] px-3 py-1.5 text-xs text-zinc-200"
                >
                  <option value="">All Genres</option>
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedDecade}
                  onChange={(e) => setSelectedDecade(e.target.value)}
                  aria-label="Filter by decade"
                  className="rounded-full border border-white/10 bg-[#18181f] px-3 py-1.5 font-mono-tech text-xs text-zinc-200"
                >
                  <option value="">All Decades</option>
                  {(discover?.decades ?? ['1920s', '1930s', '1940s', '1950s', '1960s', '1970s', '2000s', '2010s']).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {searchLoading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="skeleton-shimmer aspect-[2/3] rounded-xl" />
                ))}
              </div>
            ) : searchData ? (
              searchData.results.length > 0 || (searchData.infoResults?.length ?? 0) > 0 ? (
                <div className="space-y-8">
                  {searchData.results.length > 0 ? (
                    <section className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-lg font-bold text-white">
                          Watch Free Now ({searchData.results.length})
                        </h2>
                        <p className="text-xs text-zinc-400">
                          {searchData.sources.archive} Archive.org · {searchData.sources.wikimedia} Wikimedia Commons
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {searchData.results.map((movie) => (
                          <MovieCard
                            key={movie.id}
                            movie={movie}
                            onSelect={openDetails}
                            onPlay={playMovieDirect}
                            progressPercent={progressMap[movie.id]}
                          />
                        ))}
                      </div>
                    </section>
                  ) : null}

                  {(searchData.infoResults?.length ?? 0) > 0 ? (
                    <section className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-display text-lg font-bold text-white">
                            Movie Info &amp; Where to Watch ({searchData.infoResults.length})
                          </h2>
                          <p className="text-xs text-zinc-400">
                            {searchData.omdbConfigured
                              ? 'Plot, ratings (OMDb) & official legal watch links — not free streams'
                              : 'Plot (Wikipedia/Wikidata) & official legal watch links — add OMDB_API_KEY on Vercel for IMDb/RT ratings'}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {searchData.infoResults.map((movie) => (
                          <MovieCard key={movie.id} movie={movie} onSelect={openDetails} />
                        ))}
                      </div>
                    </section>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-2xl border border-white/[0.08] bg-[#111116] p-10 text-center text-sm text-zinc-400">
                  No titles matched your filters. Try clearing genre/decade or searching a movie title.
                </div>
              )
            ) : null}
          </div>
        ) : null}

        {tab === 'library' ? (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-white">Your Library</h1>
                <p className="text-xs text-zinc-400">
                  {lib.user
                    ? `Synced via Firebase for ${lib.user.email || lib.user.displayName}`
                    : 'Sign in with Google to sync Watchlist, Collections, and History across Web & Android.'}
                </p>
              </div>
              {!lib.user ? (
                <button
                  type="button"
                  onClick={lib.signIn}
                  className="accent-bg inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-zinc-950"
                >
                  <LogIn className="h-4 w-4" /> Sign In to Sync
                </button>
              ) : null}
            </div>

            {lib.syncError ? (
              <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100">
                {lib.syncError}
              </div>
            ) : null}

            <section className="space-y-3">
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-white">
                <Bookmark className="accent-text h-4 w-4" /> Watchlist ({lib.watchlist.length})
              </h2>
              {lib.watchlist.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {lib.watchlist.map((w) => (
                    <MovieCard
                      key={w.movieId}
                      movie={{
                        id: w.movieId,
                        source: w.source,
                        sourceId: w.movieId.split(':')[1] || w.movieId,
                        availability: w.availability,
                        title: w.title,
                        year: w.year,
                        genres: w.genres,
                        overview: '',
                        posterUrl: w.posterUrl,
                        backdropUrl: w.posterUrl,
                      }}
                      onSelect={openDetails}
                      onPlay={playMovieDirect}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-white/[0.06] bg-[#111116] p-6 text-sm text-zinc-400">
                  Your watchlist is empty. Open any movie and click Watchlist to save it.
                </p>
              )}
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-white">
                  <FolderPlus className="accent-text h-4 w-4" /> Collections ({lib.collections.length})
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newColName.trim()) {
                      lib.createCollection(newColName);
                      setNewColName('');
                    }
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={newColName}
                    onChange={(e) => setNewColName(e.target.value)}
                    placeholder="New collection name"
                    className="rounded-lg border border-white/10 bg-[#18181f] px-3 py-1.5 text-xs text-white placeholder-zinc-500"
                  />
                  <button
                    type="submit"
                    className="accent-bg rounded-lg px-3 py-1.5 text-xs font-bold text-zinc-950"
                  >
                    Create
                  </button>
                </form>
              </div>
              {lib.collections.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {lib.collections.map((c) => (
                    <div key={c.id} className="rounded-xl border border-white/[0.07] bg-[#111116] p-4">
                      <h3 className="font-display text-sm font-bold text-white">{c.name}</h3>
                      <p className="mt-1 text-xs text-zinc-400">{c.movieIds.length} saved title(s)</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-white/[0.06] bg-[#111116] p-6 text-sm text-zinc-400">
                  Organize your favorite classics, sci-fi marathons, or weekend watches into folders.
                </p>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-white">
                <History className="accent-text h-4 w-4" /> Watch History ({lib.history.length})
              </h2>
              {lib.history.length > 0 ? (
                <div className="space-y-2">
                  {lib.history.map((h) => (
                    <div
                      key={h.movieId}
                      className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-[#111116] px-4 py-3 text-sm"
                    >
                      <span className="truncate font-medium text-zinc-100">{h.title}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono-tech text-xs text-zinc-400">
                        <Clock className="h-3.5 w-3.5" /> {h.completedPercent}%
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-white/[0.06] bg-[#111116] p-6 text-sm text-zinc-400">
                  Films you watch will appear here automatically.
                </p>
              )}
            </section>
          </div>
        ) : null}

        {tab === 'settings' ? (
          <div className="mx-auto max-w-2xl space-y-6">
            <h1 className="font-display text-2xl font-extrabold text-white">Settings</h1>

            <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111116] p-5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-zinc-400">
                Account &amp; Sync
              </h2>
              {lib.user ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {lib.user.photoURL ? (
                      <img src={lib.user.photoURL} alt="" className="h-10 w-10 rounded-full" />
                    ) : null}
                    <div>
                      <p className="text-sm font-semibold text-white">{lib.user.displayName}</p>
                      <p className="text-xs text-zinc-400">{lib.user.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={lib.signOutUser}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.08] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.14]"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={lib.signIn}
                  className="accent-bg inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-zinc-950"
                >
                  <LogIn className="h-4 w-4" /> Sign in with Google
                </button>
              )}
            </div>

            <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111116] p-5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-zinc-400">
                Playback &amp; Appearance
              </h2>

              <label className="flex items-center justify-between gap-4 text-sm">
                <span>Subtitle Size</span>
                <select
                  value={lib.prefs.subtitleSize}
                  onChange={(e) =>
                    lib.setPrefs({ ...lib.prefs, subtitleSize: e.target.value as UserPreferences['subtitleSize'] })
                  }
                  className="rounded-lg border border-white/10 bg-[#18181f] px-3 py-1.5 text-xs"
                >
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </label>

              <label className="flex items-center justify-between gap-4 text-sm">
                <span>Default Quality</span>
                <select
                  value={lib.prefs.defaultQuality}
                  onChange={(e) =>
                    lib.setPrefs({ ...lib.prefs, defaultQuality: e.target.value as UserPreferences['defaultQuality'] })
                  }
                  className="rounded-lg border border-white/10 bg-[#18181f] px-3 py-1.5 text-xs"
                >
                  <option value="auto">Auto (Best MP4)</option>
                  <option value="720p">720p HD</option>
                  <option value="480p">480p Saver</option>
                </select>
              </label>

              <div className="flex items-center justify-between gap-4 text-sm">
                <span>Theme Accent</span>
                <div className="flex items-center gap-2">
                  {(['amber', 'crimson', 'emerald', 'cyan'] as const).map((accent) => (
                    <button
                      key={accent}
                      type="button"
                      onClick={() => lib.setPrefs({ ...lib.prefs, accent })}
                      aria-label={`Set ${accent} accent`}
                      className={`h-7 w-7 rounded-full ring-2 transition ${
                        lib.prefs.accent === accent ? 'scale-110 ring-white' : 'ring-transparent opacity-70 hover:opacity-100'
                      } ${
                        accent === 'amber'
                          ? 'bg-amber-500'
                          : accent === 'crimson'
                            ? 'bg-rose-500'
                            : accent === 'emerald'
                              ? 'bg-emerald-500'
                              : 'bg-cyan-500'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="border-t border-white/[0.06] pt-4">
                <button
                  type="button"
                  onClick={lib.clearLocalCache}
                  className="inline-flex items-center gap-2 rounded-lg bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.12]"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear local resume cache
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-[#111116] p-5 text-xs leading-relaxed text-zinc-400">
              <strong className="text-zinc-200">Open, Legal &amp; Key-Free:</strong> Streams come directly from the
              Internet Archive, Wikimedia Commons, and Blender Open Movies. Metadata is enriched via Wikipedia &amp;
              Wikidata with optional IMDb/RT ratings when <code>OMDB_API_KEY</code> is configured server-side.
            </div>
          </div>
        ) : null}
      </main>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/[0.08] bg-[#070709]/92 px-2 py-2 backdrop-blur-xl md:hidden"
      >
        {[
          { id: 'home', label: 'Discover', icon: Compass },
          { id: 'search', label: 'Search', icon: Search },
          { id: 'library', label: 'Library', icon: Bookmark },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id as TabId)}
            className={`flex min-w-[60px] flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium ${
              tab === id ? 'accent-text' : 'text-zinc-400'
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>

      <MovieDetailsModal
        movie={activeDetails}
        loading={detailsLoading}
        error={detailsError}
        inWatchlist={activeDetails ? lib.isInWatchlist(activeDetails.id) : false}
        resumePositionSec={activeDetails ? lib.getResumePosition(activeDetails.id) : 0}
        collections={lib.collections}
        onClose={() => {
          setActiveDetails(null);
          setDetailsError(null);
          setDetailsLoading(false);
        }}
        onPlay={() => {
          if (!activeDetails) return;
          setPlayerMovie(activeDetails);
          setActiveDetails(null);
        }}
        onToggleWatchlist={() => activeDetails && lib.toggleWatchlist(activeDetails)}
        onAddToCollection={(colId) => activeDetails && lib.addMovieToCollection(colId, activeDetails.id)}
        onSelectRelated={openDetails}
      />

      <VideoPlayerModal
        movie={playerMovie}
        initialPositionSec={playerMovie ? lib.getResumePosition(playerMovie.id) : 0}
        subtitleSize={lib.prefs.subtitleSize}
        onProgress={(pos, dur) => {
          if (playerMovie) lib.saveProgress(playerMovie, pos, dur);
        }}
        onClose={() => setPlayerMovie(null)}
      />
    </div>
  );
}
