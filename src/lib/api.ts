import type {
  ArchiveStreamResponse,
  DiscoverResponse,
  MovieDetails,
  SearchResponse,
} from '../types/movie.ts';

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function fetchDiscover(signal?: AbortSignal): Promise<DiscoverResponse> {
  return getJson<DiscoverResponse>('/api/discover', signal);
}

export function fetchSearch(
  params: { q?: string; filter?: string; decade?: string; genre?: string },
  signal?: AbortSignal
): Promise<SearchResponse> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.filter) qs.set('filter', params.filter);
  if (params.decade) qs.set('decade', params.decade);
  if (params.genre) qs.set('genre', params.genre);
  return getJson<SearchResponse>(`/api/search?${qs.toString()}`, signal);
}

export function fetchMovieDetails(id: string, signal?: AbortSignal): Promise<MovieDetails> {
  return getJson<MovieDetails>(`/api/movie/${encodeURIComponent(id)}`, signal);
}

export function fetchArchiveStream(archiveId: string, signal?: AbortSignal): Promise<ArchiveStreamResponse> {
  return getJson<ArchiveStreamResponse>(`/api/stream/archive/${encodeURIComponent(archiveId)}`, signal);
}

export function subtitleVttUrl(rawUrl: string): string {
  return `/api/subtitle/vtt?url=${encodeURIComponent(rawUrl)}`;
}
