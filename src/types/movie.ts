export type ContentSource = 'archive' | 'wikimedia' | 'youtube' | 'sample' | 'info' | 'omdb';

export type AvailabilityType = 'watch_free' | 'info_only';

export interface WhereToWatchLink {
  id: string;
  label: string;
  url: string;
}

export interface PlayableStream {
  id: string;
  label: string;
  url: string;
  format: 'mp4' | 'webm' | 'ogv' | 'hls' | 'dash';
  width?: number;
  height?: number;
  sizeBytes?: number;
  durationSec?: number;
  mirrorRank: number;
}

export interface SubtitleTrack {
  id: string;
  label: string;
  lang: string;
  url: string;
  format: 'vtt' | 'srt';
}

export interface CastMember {
  id: string;
  name: string;
  character?: string;
  role?: string;
  profileUrl?: string | null;
}

export interface RatingsBundle {
  imdb?: string | null;
  rottenTomatoes?: string | null;
  metascore?: string | null;
}

export interface MovieSummary {
  id: string;
  source: ContentSource;
  sourceId: string;
  availability: AvailabilityType;
  title: string;
  year?: number | null;
  decade?: string | null;
  runtimeSec?: number | null;
  rating?: number | null;
  genres: string[];
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  license?: string | null;
  archiveId?: string | null;
  downloadsCount?: number | null;
}

export interface MovieDetails extends MovieSummary {
  director?: string | null;
  cast: CastMember[];
  language?: string | null;
  country?: string | null;
  streams: PlayableStream[];
  subtitles: SubtitleTrack[];
  externalUrl?: string | null;
  wikipediaUrl?: string | null;
  wikidataId?: string | null;
  imdbId?: string | null;
  ratings?: RatingsBundle | null;
  whereToWatch?: WhereToWatchLink[];
  related: MovieSummary[];
  attribution?: string | null;
}

export interface DiscoverRow {
  id: string;
  title: string;
  subtitle?: string;
  badge?: 'Watch Free' | 'Open License';
  items: MovieSummary[];
}

export interface DiscoverResponse {
  spotlight: MovieSummary | null;
  rows: DiscoverRow[];
  decades: string[];
  omdbConfigured: boolean;
  generatedAt: string;
}

export interface SearchResponse {
  query: string;
  filter: string;
  results: MovieSummary[];
  infoResults: MovieSummary[];
  omdbConfigured: boolean;
  sources: {
    archive: number;
    wikimedia: number;
    info: number;
  };
}

export interface ArchiveStreamResponse {
  archiveId: string;
  title: string;
  description: string;
  year?: number | null;
  license?: string | null;
  creator?: string | null;
  posterUrl: string | null;
  streams: PlayableStream[];
  subtitles: SubtitleTrack[];
  externalUrl: string;
}

export interface ContinueWatchingItem {
  movieId: string;
  title: string;
  year?: number | null;
  posterUrl: string | null;
  source: ContentSource;
  availability: AvailabilityType;
  positionSec: number;
  durationSec: number;
  updatedAt: number;
}

export interface WatchlistItem {
  movieId: string;
  title: string;
  year?: number | null;
  posterUrl: string | null;
  source: ContentSource;
  availability: AvailabilityType;
  genres: string[];
  addedAt: number;
}

export interface MovieCollection {
  id: string;
  name: string;
  description: string;
  movieIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface WatchHistoryItem {
  movieId: string;
  title: string;
  year?: number | null;
  posterUrl: string | null;
  source: ContentSource;
  availability: AvailabilityType;
  watchedAt: number;
  completedPercent: number;
}

export interface UserPreferences {
  subtitleSize: 'sm' | 'md' | 'lg';
  defaultQuality: 'auto' | '720p' | '480p';
  autoplayNext: boolean;
  accent: 'amber' | 'crimson' | 'emerald' | 'cyan';
}
