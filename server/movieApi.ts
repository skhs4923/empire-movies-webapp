import type { Express, Request, Response } from 'express';
import type {
  ArchiveStreamResponse,
  CastMember,
  DiscoverResponse,
  DiscoverRow,
  MovieDetails,
  MovieSummary,
  PlayableStream,
  RatingsBundle,
  SearchResponse,
  SubtitleTrack,
  WhereToWatchLink,
} from '../src/types/movie.ts';
import { CURATED_PUBLIC_DOMAIN, DECADES } from './catalog.ts';

const FETCH_TIMEOUT_MS = 9000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): T {
  if (cache.size > 500) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

function checkRateLimit(req: Request, maxPerMinute = 100): boolean {
  const ip =
    (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= maxPerMinute;
}

async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'EmpireMovies/1.0 (+https://github.com/skhs4923/empire-movies-web)',
      Accept: 'application/json',
      ...headers,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status} for ${new URL(url).hostname}`);
  }
  return (await res.json()) as T;
}

function getOmdbKey(): string {
  return (process.env.OMDB_API_KEY || '').trim();
}

function toDecade(year: number | null | undefined): string | null {
  if (!year || year < 1890 || year > 2035) return null;
  return `${Math.floor(year / 10) * 10}s`;
}

function parseYear(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const y = Math.floor(raw);
    return y >= 1888 && y <= 2035 ? y : null;
  }
  if (typeof raw === 'string') {
    const m = raw.match(/\b(18[89]\d|19\d\d|20[0-3]\d)\b/);
    return m ? Number(m[1]) : null;
  }
  return null;
}

function stripHtml(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 128);
}

// ---------------------------------------------------------------------------
// Internet Archive APIs (no API key required)
// ---------------------------------------------------------------------------
interface ArchiveSearchDoc {
  identifier: string;
  title?: string | string[];
  description?: string | string[];
  year?: string | number;
  date?: string;
  subject?: string | string[];
  downloads?: number;
  licenseurl?: string;
}

function mapArchiveDoc(doc: ArchiveSearchDoc): MovieSummary | null {
  if (!doc.identifier) return null;
  const title = Array.isArray(doc.title) ? doc.title[0] : doc.title;
  if (!title) return null;
  const descRaw = Array.isArray(doc.description) ? doc.description[0] : doc.description;
  const year = parseYear(doc.year ?? doc.date);
  const subjects = Array.isArray(doc.subject)
    ? doc.subject
    : doc.subject
      ? doc.subject.split(/[,;]+/)
      : [];
  const genres = subjects
    .map((s) => s.trim())
    .filter((s) => s.length >= 3 && s.length <= 24)
    .slice(0, 4);

  return {
    id: `archive:${doc.identifier}`,
    source: 'archive',
    sourceId: doc.identifier,
    archiveId: doc.identifier,
    availability: 'watch_free',
    title: stripHtml(title).slice(0, 160),
    year,
    decade: toDecade(year),
    rating: null,
    genres: genres.length ? genres : ['Classic', 'Public Domain'],
    overview: stripHtml(descRaw).slice(0, 600) || 'Public domain film hosted on the Internet Archive.',
    posterUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
    backdropUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
    license: doc.licenseurl?.includes('creativecommons') ? 'Creative Commons' : 'Public Domain',
    downloadsCount: typeof doc.downloads === 'number' ? doc.downloads : null,
  };
}

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'from', 'of', 'in', 'on', 'at', 'to', 'a', 'an']);

function tokenizeTitle(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 1 && !STOP_WORDS.has(t));
}

function titleRelevanceScore(title: string, query: string): number {
  const tNorm = title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const qNorm = query.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!qNorm) return 1;
  if (tNorm === qNorm) return 100;
  if (tNorm.includes(qNorm)) return 80;
  const tokens = tokenizeTitle(qNorm);
  if (!tokens.length) return 0;
  const tWords = new Set(tNorm.split(' '));
  let matched = 0;
  for (const tok of tokens) {
    if (tWords.has(tok) || tNorm.includes(tok)) matched += 1;
  }
  const ratio = matched / tokens.length;
  // Require strong title token match so unrelated classics don't pollute searches
  return ratio >= 0.75 ? Math.round(ratio * 60) : 0;
}

async function searchArchive(query: string, rows = 18): Promise<MovieSummary[]> {
  const key = `ia:search:v2:${query}:${rows}`;
  const hit = getCached<MovieSummary[]>(key);
  if (hit) return hit;

  const q = query.replace(/["':()\[\]\\]/g, ' ').replace(/\s+/g, ' ').trim();
  const tokens = tokenizeTitle(q).slice(0, 6);
  let clause = '';
  if (q && tokens.length > 0) {
    const andTitle = tokens.map((t) => `title:(${t})`).join(' AND ');
    clause = `AND (title:("${q}") OR (${andTitle}))`;
  } else if (q) {
    clause = `AND title:("${q}")`;
  }

  const lucene = `mediatype:(movies) AND collection:(feature_films OR sci_fi_horror OR film_noir OR silent_films OR animationandcartoons OR prelinger) ${clause}`.trim();
  const params = new URLSearchParams({
    q: lucene,
    output: 'json',
    rows: String(Math.min(rows, 30)),
    'sort[]': 'downloads desc',
  });
  for (const field of ['identifier', 'title', 'description', 'year', 'date', 'subject', 'downloads', 'licenseurl']) {
    params.append('fl[]', field);
  }
  const url = `https://archive.org/advancedsearch.php?${params.toString()}`;
  const data = await fetchJson<{ response?: { docs?: ArchiveSearchDoc[] } }>(url);
  const mapped = (data.response?.docs ?? [])
    .map(mapArchiveDoc)
    .filter((m): m is MovieSummary => Boolean(m));

  const ranked = q
    ? mapped
        .map((m) => ({ item: m, score: titleRelevanceScore(m.title, q) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          return (b.item.downloadsCount ?? 0) - (a.item.downloadsCount ?? 0);
        })
        .map((x) => x.item)
    : mapped;

  return setCached(key, ranked, 15 * 60_000);
}

async function fetchArchiveRow(queryExpr: string, rows = 12): Promise<MovieSummary[]> {
  const key = `ia:row:${queryExpr}:${rows}`;
  const hit = getCached<MovieSummary[]>(key);
  if (hit) return hit;

  const params = new URLSearchParams({
    q: queryExpr,
    output: 'json',
    rows: String(rows),
    'sort[]': 'downloads desc',
  });
  for (const field of ['identifier', 'title', 'description', 'year', 'date', 'subject', 'downloads', 'licenseurl']) {
    params.append('fl[]', field);
  }
  const data = await fetchJson<{ response?: { docs?: ArchiveSearchDoc[] } }>(
    `https://archive.org/advancedsearch.php?${params.toString()}`
  );
  const mapped = (data.response?.docs ?? [])
    .map(mapArchiveDoc)
    .filter((m): m is MovieSummary => Boolean(m));
  return setCached(key, mapped, 30 * 60_000);
}

interface ArchiveFile {
  name: string;
  format?: string;
  size?: string | number;
  width?: string | number;
  height?: string | number;
  length?: string | number;
  source?: string;
}

interface ArchiveMetadataPayload {
  metadata?: {
    identifier?: string;
    title?: string | string[];
    description?: string | string[];
    year?: string | number;
    date?: string;
    creator?: string | string[];
    director?: string | string[];
    subject?: string | string[];
    licenseurl?: string;
  };
  files?: ArchiveFile[];
}

function parseDurationSec(val: string | number | undefined): number | undefined {
  if (val == null) return undefined;
  if (typeof val === 'number') return Number.isFinite(val) ? Math.round(val) : undefined;
  const s = val.trim();
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(Number(s));
  const parts = s.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return undefined;
  if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
  return undefined;
}

async function resolveArchiveStreams(rawId: string): Promise<ArchiveStreamResponse> {
  const archiveId = safeId(rawId);
  if (!archiveId) throw new Error('Invalid archive identifier');

  const key = `ia:meta:${archiveId}`;
  const hit = getCached<ArchiveStreamResponse>(key);
  if (hit) return hit;

  const data = await fetchJson<ArchiveMetadataPayload>(
    `https://archive.org/metadata/${encodeURIComponent(archiveId)}`
  );
  const meta = data.metadata ?? {};
  const files = Array.isArray(data.files) ? data.files : [];

  const streams: PlayableStream[] = [];
  const subtitles: SubtitleTrack[] = [];

  for (const f of files) {
    if (!f.name || f.source === 'metadata') continue;
    const lower = f.name.toLowerCase();
    const encodedName = f.name
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const url = `https://archive.org/download/${encodeURIComponent(archiveId)}/${encodedName}`;
    const sizeBytes = f.size != null ? Number(f.size) : undefined;
    const width = f.width != null ? Number(f.width) : undefined;
    const height = f.height != null ? Number(f.height) : undefined;
    const durationSec = parseDurationSec(f.length);

    if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) {
      const isH264 = (f.format || '').toLowerCase().includes('h.264') || lower.endsWith('.mp4');
      const isSample = lower.includes('sample') || (sizeBytes !== undefined && sizeBytes < 2_000_000);
      if (isSample) continue;
      streams.push({
        id: `mp4-${streams.length}`,
        label: height ? `${height}p MP4${isH264 ? '' : ' (Alt)'}` : `MP4 Mirror ${streams.length + 1}`,
        url,
        format: 'mp4',
        width: Number.isFinite(width) ? width : undefined,
        height: Number.isFinite(height) ? height : undefined,
        sizeBytes: Number.isFinite(sizeBytes) ? sizeBytes : undefined,
        durationSec,
        mirrorRank: (isH264 ? 10 : 30) + (lower.endsWith('_512kb.mp4') ? 15 : 0),
      });
    } else if (lower.endsWith('.webm')) {
      streams.push({
        id: `webm-${streams.length}`,
        label: height ? `${height}p WebM` : `WebM Mirror ${streams.length + 1}`,
        url,
        format: 'webm',
        width: Number.isFinite(width) ? width : undefined,
        height: Number.isFinite(height) ? height : undefined,
        sizeBytes: Number.isFinite(sizeBytes) ? sizeBytes : undefined,
        durationSec,
        mirrorRank: 45,
      });
    } else if (lower.endsWith('.ogv')) {
      streams.push({
        id: `ogv-${streams.length}`,
        label: height ? `${height}p OGV` : `OGV Mirror ${streams.length + 1}`,
        url,
        format: 'ogv',
        width: Number.isFinite(width) ? width : undefined,
        height: Number.isFinite(height) ? height : undefined,
        sizeBytes: Number.isFinite(sizeBytes) ? sizeBytes : undefined,
        durationSec,
        mirrorRank: 70,
      });
    } else if (lower.endsWith('.vtt') || lower.endsWith('.srt')) {
      const format = lower.endsWith('.vtt') ? 'vtt' : 'srt';
      const baseName = f.name.split('/').pop() ?? f.name;
      const langMatch = baseName.match(/[._-](en|eng|hi|es|fr|de|it|pt|ja)[._-]/i);
      const lang = langMatch ? langMatch[1].toLowerCase().slice(0, 2) : 'en';
      subtitles.push({
        id: `sub-${subtitles.length}`,
        label: lang.toUpperCase() === 'EN' ? 'English' : lang.toUpperCase(),
        lang,
        url,
        format,
      });
    }
  }

  streams.sort((a, b) => {
    if (a.mirrorRank !== b.mirrorRank) return a.mirrorRank - b.mirrorRank;
    return (b.height ?? 0) - (a.height ?? 0);
  });

  const title = Array.isArray(meta.title) ? meta.title[0] : meta.title || archiveId;
  const description = Array.isArray(meta.description) ? meta.description[0] : meta.description || '';
  const creator = Array.isArray(meta.creator) ? meta.creator[0] : meta.creator ?? null;
  const year = parseYear(meta.year ?? meta.date);

  const result: ArchiveStreamResponse = {
    archiveId,
    title: stripHtml(title),
    description: stripHtml(description).slice(0, 1200),
    year,
    license: meta.licenseurl?.includes('creativecommons') ? 'Creative Commons' : 'Public Domain',
    creator: creator ? stripHtml(creator) : null,
    posterUrl: `https://archive.org/services/img/${encodeURIComponent(archiveId)}`,
    streams: streams.slice(0, 8),
    subtitles: subtitles.sort((a, b) => (a.format === 'vtt' ? -1 : 1) - (b.format === 'vtt' ? -1 : 1)),
    externalUrl: `https://archive.org/details/${encodeURIComponent(archiveId)}`,
  };
  return setCached(key, result, 20 * 60_000);
}

// ---------------------------------------------------------------------------
// Wikimedia Commons MediaWiki API (no API key required)
// ---------------------------------------------------------------------------
interface WikiPage {
  pageid: number;
  title: string;
  imageinfo?: Array<{
    url?: string;
    mime?: string;
    duration?: number;
    width?: number;
    height?: number;
    size?: number;
    thumburl?: string;
    extmetadata?: {
      ImageDescription?: { value?: string };
      LicenseShortName?: { value?: string };
      DateTimeOriginal?: { value?: string };
    };
  }>;
}

async function searchWikimedia(query: string, limit = 10): Promise<MovieSummary[]> {
  const key = `wiki:search:${query}:${limit}`;
  const hit = getCached<MovieSummary[]>(key);
  if (hit) return hit;

  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: String(limit),
    gsrsearch: `${query} filetype:video`,
    prop: 'imageinfo',
    iiprop: 'url|mime|size|dimensions|extmetadata',
    iiurlwidth: '640',
    origin: '*',
  });
  const data = await fetchJson<{ query?: { pages?: Record<string, WikiPage> } }>(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`
  );
  const pages = Object.values(data.query?.pages ?? {});
  const items: MovieSummary[] = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info?.url || !info.mime?.startsWith('video/')) continue;
    const cleanTitle = p.title.replace(/^File:/i, '').replace(/\.(webm|ogv|ogg|mp4)$/i, '').replace(/_/g, ' ');
    const year = parseYear(info.extmetadata?.DateTimeOriginal?.value);
    const license = stripHtml(info.extmetadata?.LicenseShortName?.value) || 'Open License';
    items.push({
      id: `wikimedia:${encodeURIComponent(p.title)}`,
      source: 'wikimedia',
      sourceId: p.title,
      availability: 'watch_free',
      title: cleanTitle.slice(0, 140),
      year,
      decade: toDecade(year),
      runtimeSec: info.duration ? Math.round(info.duration) : null,
      rating: null,
      genres: ['Open License', 'Wikimedia'],
      overview: stripHtml(info.extmetadata?.ImageDescription?.value).slice(0, 500) || 'Open-license film from Wikimedia Commons.',
      posterUrl: info.thumburl ?? null,
      backdropUrl: info.thumburl ?? null,
      license,
    });
  }
  return setCached(key, items, 20 * 60_000);
}

async function resolveWikimediaDetails(rawTitle: string): Promise<MovieDetails> {
  const fileTitle = decodeURIComponent(rawTitle);
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: fileTitle,
    prop: 'imageinfo',
    iiprop: 'url|mime|size|dimensions|extmetadata',
    iiurlwidth: '800',
    origin: '*',
  });
  const data = await fetchJson<{ query?: { pages?: Record<string, WikiPage> } }>(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`
  );
  const page = Object.values(data.query?.pages ?? {})[0];
  const info = page?.imageinfo?.[0];
  if (!page || !info?.url) throw new Error('Wikimedia file not found');

  const cleanTitle = page.title.replace(/^File:/i, '').replace(/\.(webm|ogv|ogg|mp4)$/i, '').replace(/_/g, ' ');
  const year = parseYear(info.extmetadata?.DateTimeOriginal?.value);
  const format = info.url.toLowerCase().endsWith('.mp4')
    ? 'mp4'
    : info.url.toLowerCase().endsWith('.webm')
      ? 'webm'
      : 'ogv';

  return {
    id: `wikimedia:${encodeURIComponent(page.title)}`,
    source: 'wikimedia',
    sourceId: page.title,
    availability: 'watch_free',
    title: cleanTitle,
    year,
    decade: toDecade(year),
    runtimeSec: info.duration ? Math.round(info.duration) : null,
    rating: null,
    genres: ['Open License', 'Wikimedia'],
    overview: stripHtml(info.extmetadata?.ImageDescription?.value) || 'Open-license video hosted on Wikimedia Commons.',
    posterUrl: info.thumburl ?? null,
    backdropUrl: info.thumburl ?? null,
    license: stripHtml(info.extmetadata?.LicenseShortName?.value) || 'Open License',
    cast: [],
    director: null,
    streams: [
      {
        id: 'wiki-primary',
        label: info.height ? `${info.height}p ${format.toUpperCase()}` : format.toUpperCase(),
        url: info.url,
        format,
        width: info.width,
        height: info.height,
        sizeBytes: info.size,
        durationSec: info.duration ? Math.round(info.duration) : undefined,
        mirrorRank: 1,
      },
    ],
    subtitles: [],
    externalUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    related: CURATED_PUBLIC_DOMAIN.slice(0, 6),
    attribution: 'Hosted by Wikimedia Commons under an open license.',
  };
}

// ---------------------------------------------------------------------------
// Wikipedia & Wikidata Enrichment (ZERO API keys required)
// ---------------------------------------------------------------------------
interface WikiEnrichment {
  summary?: string | null;
  wikipediaUrl?: string | null;
  wikidataId?: string | null;
  posterUrl?: string | null;
  director?: string | null;
  cast: CastMember[];
  genres: string[];
  runtimeSec?: number | null;
  year?: number | null;
  country?: string | null;
  language?: string | null;
}

async function fetchWikidataLabels(ids: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(ids.filter((id) => /^Q\d+$/.test(id)))).slice(0, 25);
  if (!unique.length) return {};
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${unique.join('|')}&props=labels&languages=en&format=json&origin=*`;
  const data = await fetchJson<{ entities?: Record<string, { labels?: { en?: { value?: string } } }> }>(url);
  const out: Record<string, string> = {};
  for (const id of unique) {
    const label = data.entities?.[id]?.labels?.en?.value;
    if (label) out[id] = label;
  }
  return out;
}

function claimEntityIds(claims: Record<string, any[]> | undefined, prop: string): string[] {
  const arr = claims?.[prop] ?? [];
  const ids: string[] = [];
  for (const c of arr) {
    const id = c?.mainsnak?.datavalue?.value?.id;
    if (typeof id === 'string') ids.push(id);
  }
  return ids;
}

async function enrichFromWikipediaAndWikidata(title: string, year?: number | null): Promise<WikiEnrichment> {
  const cleanTitle = title.replace(/\(\d{4}\).*$/, '').replace(/\[[^\]]+\]/g, '').trim();
  const key = `wp:${cleanTitle.toLowerCase()}:${year ?? ''}`;
  const hit = getCached<WikiEnrichment>(key);
  if (hit) return hit;

  const empty: WikiEnrichment = { cast: [], genres: [] };
  if (!cleanTitle) return empty;

  try {
    const searchQuery = year ? `${cleanTitle} ${year} film` : `${cleanTitle} film`;
    const searchParams = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: searchQuery,
      srlimit: '3',
      format: 'json',
      origin: '*',
    });
    const searchData = await fetchJson<{ query?: { search?: Array<{ title: string; snippet?: string }> } }>(
      `https://en.wikipedia.org/w/api.php?${searchParams.toString()}`
    );
    const candidates = searchData.query?.search ?? [];
    const best =
      candidates.find((c) => /film|movie|short/i.test(c.title + ' ' + (c.snippet || ''))) ||
      candidates[0];
    if (!best) return setCached(key, empty, 60 * 60_000);

    // Fetch Wikipedia REST summary + Wikidata Q-ID in parallel
    const [summaryRes, pagePropsRes] = await Promise.allSettled([
      fetchJson<{
        extract?: string;
        content_urls?: { desktop?: { page?: string } };
        originalimage?: { source?: string };
        thumbnail?: { source?: string };
        wikibase_item?: string;
      }>(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(best.title.replace(/ /g, '_'))}`),
      fetchJson<{
        query?: { pages?: Record<string, { pageprops?: { wikibase_item?: string } }> };
      }>(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(best.title)}&prop=pageprops&ppprop=wikibase_item&format=json&origin=*`
      ),
    ]);

    const sum = summaryRes.status === 'fulfilled' ? summaryRes.value : null;
    const wikibaseFromProps =
      pagePropsRes.status === 'fulfilled'
        ? Object.values(pagePropsRes.value.query?.pages ?? {})[0]?.pageprops?.wikibase_item
        : undefined;
    const wikidataId = sum?.wikibase_item || wikibaseFromProps || null;

    const result: WikiEnrichment = {
      summary: sum?.extract ?? null,
      wikipediaUrl: sum?.content_urls?.desktop?.page ?? null,
      wikidataId,
      posterUrl: sum?.thumbnail?.source ?? sum?.originalimage?.source ?? null,
      cast: [],
      genres: [],
    };

    if (wikidataId && /^Q\d+$/.test(wikidataId)) {
      const wd = await fetchJson<{ entities?: Record<string, { claims?: Record<string, any[]> }> }>(
        `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${wikidataId}&props=claims&format=json&origin=*`
      ).catch(() => null);
      const claims = wd?.entities?.[wikidataId]?.claims;
      if (claims) {
        const directorIds = claimEntityIds(claims, 'P57').slice(0, 2);
        const castIds = claimEntityIds(claims, 'P161').slice(0, 10);
        const genreIds = claimEntityIds(claims, 'P136').slice(0, 4);
        const countryIds = claimEntityIds(claims, 'P495').slice(0, 1);
        const langIds = claimEntityIds(claims, 'P364').slice(0, 1);
        const durMin = Number(claims.P2047?.[0]?.mainsnak?.datavalue?.value?.amount);
        if (Number.isFinite(durMin) && durMin > 1 && durMin < 600) {
          result.runtimeSec = Math.round(durMin * 60);
        }
        const pubDate = claims.P577?.[0]?.mainsnak?.datavalue?.value?.time;
        if (typeof pubDate === 'string') {
          const yMatch = pubDate.match(/(\d{4})/);
          if (yMatch) result.year = Number(yMatch[1]);
        }

        const labels = await fetchWikidataLabels([
          ...directorIds,
          ...castIds,
          ...genreIds,
          ...countryIds,
          ...langIds,
        ]).catch(() => ({} as Record<string, string>));

        result.director = directorIds.map((id) => labels[id]).filter(Boolean).join(', ') || null;
        result.cast = castIds
          .filter((id) => labels[id])
          .map((id) => ({ id, name: labels[id], role: 'Cast' }));
        result.genres = genreIds.map((id) => labels[id]).filter(Boolean);
        result.country = countryIds[0] ? labels[countryIds[0]] ?? null : null;
        result.language = langIds[0] ? labels[langIds[0]] ?? null : null;
      }
    }

    return setCached(key, result, 6 * 60 * 60_000);
  } catch {
    return setCached(key, empty, 10 * 60_000);
  }
}

// ---------------------------------------------------------------------------
// Legal "Where to Watch" links (India default, zero piracy)
// ---------------------------------------------------------------------------
function buildWhereToWatchLinks(title: string, year?: number | null, imdbId?: string | null): WhereToWatchLink[] {
  const q = year ? `${title} ${year}` : title;
  const links: WhereToWatchLink[] = [
    {
      id: 'justwatch-in',
      label: 'JustWatch India',
      url: `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`,
    },
    {
      id: 'youtube-trailer',
      label: 'Official Trailer (YouTube)',
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${q} official trailer`)}`,
    },
    {
      id: 'google-watch',
      label: 'Where to Watch (Google)',
      url: `https://www.google.com/search?q=${encodeURIComponent(`where to watch ${q} India`)}`,
    },
    {
      id: 'imdb',
      label: 'IMDb',
      url: imdbId && /^tt\d+$/.test(imdbId)
        ? `https://www.imdb.com/title/${imdbId}/`
        : `https://www.imdb.com/find/?q=${encodeURIComponent(title)}`,
    },
  ];
  return links;
}

// ---------------------------------------------------------------------------
// Optional OMDb API (100% optional, email-only key; never required)
// ---------------------------------------------------------------------------
interface OmdbEnrichment {
  ratings: RatingsBundle;
  posterUrl?: string | null;
  ratingNum?: number | null;
  imdbId?: string | null;
  plot?: string | null;
  director?: string | null;
  actors?: string[];
  genres?: string[];
  runtimeSec?: number | null;
  country?: string | null;
  language?: string | null;
  title?: string;
  year?: number | null;
}

interface OmdbDetailPayload {
  Response?: string;
  Title?: string;
  Year?: string;
  Runtime?: string;
  Genre?: string;
  Director?: string;
  Actors?: string;
  Plot?: string;
  Language?: string;
  Country?: string;
  Poster?: string;
  imdbID?: string;
  imdbRating?: string;
  Metascore?: string;
  Type?: string;
  Ratings?: Array<{ Source: string; Value: string }>;
}

function mapOmdbPayload(data: OmdbDetailPayload): OmdbEnrichment {
  const rt = data.Ratings?.find((r) => /Rotten Tomatoes/i.test(r.Source))?.Value ?? null;
  const imdb = data.imdbRating && data.imdbRating !== 'N/A' ? `${data.imdbRating}/10` : null;
  const meta = data.Metascore && data.Metascore !== 'N/A' ? `${data.Metascore}/100` : null;
  const parsedNum = data.imdbRating && data.imdbRating !== 'N/A' ? Number(data.imdbRating) : null;
  const poster =
    data.Poster && data.Poster !== 'N/A' && data.Poster.startsWith('https://') ? data.Poster : null;
  const runMatch = data.Runtime?.match(/(\d+)\s*min/i);
  const actors =
    data.Actors && data.Actors !== 'N/A'
      ? data.Actors.split(',').map((a) => a.trim()).filter(Boolean)
      : [];
  const genres =
    data.Genre && data.Genre !== 'N/A'
      ? data.Genre.split(',').map((g) => g.trim()).filter(Boolean)
      : [];
  return {
    title: data.Title,
    year: parseYear(data.Year),
    ratings: { imdb, rottenTomatoes: rt, metascore: meta },
    posterUrl: poster,
    ratingNum: parsedNum && Number.isFinite(parsedNum) ? parsedNum : null,
    imdbId: data.imdbID && /^tt\d+$/.test(data.imdbID) ? data.imdbID : null,
    plot: data.Plot && data.Plot !== 'N/A' ? data.Plot : null,
    director: data.Director && data.Director !== 'N/A' ? data.Director : null,
    actors,
    genres,
    runtimeSec: runMatch ? Number(runMatch[1]) * 60 : null,
    country: data.Country && data.Country !== 'N/A' ? data.Country : null,
    language: data.Language && data.Language !== 'N/A' ? data.Language : null,
  };
}

async function fetchOptionalOmdb(title: string, year?: number | null): Promise<OmdbEnrichment | null> {
  const apiKey = getOmdbKey();
  if (!apiKey) return null;
  const cleanTitle = title.replace(/\(\d{4}\).*$/, '').replace(/\[[^\]]+\]/g, '').trim();
  const key = `omdb:${cleanTitle.toLowerCase()}:${year ?? ''}`;
  const hit = getCached<OmdbEnrichment | null>(key);
  if (hit !== null) return hit;

  try {
    const params = new URLSearchParams({ apikey: apiKey, t: cleanTitle, type: 'movie', plot: 'full' });
    if (year) params.set('y', String(year));
    const data = await fetchJson<OmdbDetailPayload>(`https://www.omdbapi.com/?${params.toString()}`);
    if (data.Response !== 'True') return setCached(key, null, 60 * 60_000);
    return setCached(key, mapOmdbPayload(data), 12 * 60 * 60_000);
  } catch {
    return null;
  }
}

async function fetchOmdbById(imdbId: string): Promise<OmdbEnrichment | null> {
  const apiKey = getOmdbKey();
  if (!apiKey || !/^tt\d+$/.test(imdbId)) return null;
  const key = `omdb:id:${imdbId}`;
  const hit = getCached<OmdbEnrichment | null>(key);
  if (hit !== null) return hit;
  try {
    const params = new URLSearchParams({ apikey: apiKey, i: imdbId, plot: 'full' });
    const data = await fetchJson<OmdbDetailPayload>(`https://www.omdbapi.com/?${params.toString()}`);
    if (data.Response !== 'True') return setCached(key, null, 60 * 60_000);
    return setCached(key, mapOmdbPayload(data), 12 * 60 * 60_000);
  } catch {
    return null;
  }
}

async function searchOmdbTitles(query: string): Promise<MovieSummary[]> {
  const apiKey = getOmdbKey();
  if (!apiKey || query.trim().length < 2) return [];
  const key = `omdb:search:${query.toLowerCase().trim()}`;
  const hit = getCached<MovieSummary[]>(key);
  if (hit) return hit;
  try {
    const params = new URLSearchParams({ apikey: apiKey, s: query.trim(), type: 'movie' });
    const data = await fetchJson<{
      Response?: string;
      Search?: Array<{ Title: string; Year: string; imdbID: string; Poster: string }>;
    }>(`https://www.omdbapi.com/?${params.toString()}`);
    if (data.Response !== 'True' || !Array.isArray(data.Search)) return [];
    const items: MovieSummary[] = data.Search.slice(0, 8)
      .filter((s) => s.imdbID && /^tt\d+$/.test(s.imdbID))
      .map((s) => {
        const year = parseYear(s.Year);
        const poster = s.Poster && s.Poster !== 'N/A' && s.Poster.startsWith('https://') ? s.Poster : null;
        return {
          id: `omdb:${s.imdbID}`,
          source: 'omdb',
          sourceId: s.imdbID,
          availability: 'info_only',
          title: s.Title,
          year,
          decade: toDecade(year),
          rating: null,
          genres: ['Info & OTT'],
          overview: 'Movie info, ratings & official legal watch links (not a free public-domain stream).',
          posterUrl: poster,
          backdropUrl: poster,
        };
      });
    return setCached(key, items, 30 * 60_000);
  } catch {
    return [];
  }
}

async function searchWikipediaFilms(query: string): Promise<MovieSummary[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const key = `wp:searchfilms:${q.toLowerCase()}`;
  const hit = getCached<MovieSummary[]>(key);
  if (hit) return hit;
  try {
    const params = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: `${q} film`,
      srlimit: '5',
      format: 'json',
      origin: '*',
    });
    const data = await fetchJson<{
      query?: { search?: Array<{ title: string; snippet?: string }> };
    }>(`https://en.wikipedia.org/w/api.php?${params.toString()}`);
    const candidates = (data.query?.search ?? []).filter((c) => {
      if (/\((?:soundtrack|album|video game|novel|comic|disambiguation|ep|song)\)/i.test(c.title)) {
        return false;
      }
      const text = `${c.title} ${c.snippet ?? ''}`;
      return /film|movie|directed by/i.test(text);
    });
    const items: MovieSummary[] = candidates.slice(0, 4).map((c) => {
      const year = parseYear(c.title) ?? parseYear(stripHtml(c.snippet));
      const cleanTitle = c.title.replace(/\s*\((?:\d{4}\s+)?film\)\s*$/i, '').trim();
      return {
        id: `info:${encodeURIComponent(c.title)}`,
        source: 'info',
        sourceId: c.title,
        availability: 'info_only',
        title: cleanTitle,
        year,
        decade: toDecade(year),
        rating: null,
        genres: ['Info & OTT'],
        overview: stripHtml(c.snippet) || 'Movie info & official legal watch links.',
        posterUrl: null,
        backdropUrl: null,
      };
    });
    return setCached(key, items, 30 * 60_000);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Register Express Routes
// ---------------------------------------------------------------------------
export function registerMovieApiRoutes(app: Express): void {
  app.use('/api', (req: Request, res: Response, next) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and try again.' });
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'empire-movies-api',
      mode: 'zero-key-open-catalog',
      sources: ['internet-archive', 'wikimedia-commons', 'wikipedia', 'wikidata'],
      omdbConfigured: Boolean(getOmdbKey()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/discover', async (_req: Request, res: Response) => {
    const omdbConfigured = Boolean(getOmdbKey());
    const cacheKey = `discover:open:${omdbConfigured ? 'omdb' : 'nokey'}`;
    const hit = getCached<DiscoverResponse>(cacheKey);
    if (hit) {
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.json(hit);
      return;
    }

    const rows: DiscoverRow[] = [
      {
        id: 'watch-free-now',
        title: 'Watch Free Now',
        subtitle: 'Verified public-domain & Creative Commons classics — zero ads, zero DRM',
        badge: 'Watch Free',
        items: CURATED_PUBLIC_DOMAIN.filter((m) => m.source === 'archive'),
      },
      {
        id: 'open-shorts',
        title: 'Blender Open Movies',
        subtitle: 'Creative Commons HD animated & sci-fi showcase films',
        badge: 'Watch Free',
        items: CURATED_PUBLIC_DOMAIN.filter((m) => m.source === 'sample'),
      },
    ];

    // Live Internet Archive genre rows + Wikimedia Commons row
    const [iaSciFi, iaNoir, iaSilent, iaAnim, wikiRes] = await Promise.allSettled([
      fetchArchiveRow('mediatype:(movies) AND collection:(sci_fi_horror)', 12),
      fetchArchiveRow('mediatype:(movies) AND collection:(film_noir)', 12),
      fetchArchiveRow('mediatype:(movies) AND collection:(silent_films)', 12),
      fetchArchiveRow('mediatype:(movies) AND collection:(animationandcartoons)', 12),
      searchWikimedia('public domain film', 10),
    ]);

    const extraRows: Array<[PromiseSettledResult<MovieSummary[]>, Omit<DiscoverRow, 'items'>]> = [
      [iaSciFi, { id: 'classic-scifi-horror', title: 'Classic Sci-Fi & Horror', subtitle: 'Mid-century thrills from the Internet Archive', badge: 'Watch Free' }],
      [iaNoir, { id: 'classic-noir', title: 'Film Noir Vault', subtitle: 'Shadows, rain, and razor-sharp mysteries', badge: 'Watch Free' }],
      [iaSilent, { id: 'silent-cinema', title: 'Silent Cinema', subtitle: 'Early masterpieces from the 1910s–1930s', badge: 'Watch Free' }],
      [iaAnim, { id: 'classic-animation', title: 'Vintage Animation', subtitle: 'Golden-age cartoons and animated shorts', badge: 'Watch Free' }],
      [wikiRes, { id: 'wikimedia-open', title: 'Wikimedia Commons Shorts', subtitle: 'Open-license films & historical footage', badge: 'Open License' }],
    ];

    for (const [settled, meta] of extraRows) {
      if (settled.status === 'fulfilled' && settled.value.length > 0) {
        rows.push({ ...meta, items: settled.value });
      }
    }

    const response: DiscoverResponse = {
      spotlight: CURATED_PUBLIC_DOMAIN[0], // Night of the Living Dead (1968, 1080p MP4 verified)
      rows,
      decades: DECADES,
      omdbConfigured,
      generatedAt: new Date().toISOString(),
    };
    setCached(cacheKey, response, 10 * 60_000);
    res.setHeader('Cache-Control', 'public, max-age=180');
    res.json(response);
  });

  app.get('/api/search', async (req: Request, res: Response) => {
    const query = String(req.query.q || '').trim().slice(0, 120);
    const filter = String(req.query.filter || 'all').toLowerCase();
    const decade = String(req.query.decade || '').trim();
    const genre = String(req.query.genre || '').trim().toLowerCase();

    const results: MovieSummary[] = [];
    const infoResults: MovieSummary[] = [];
    const seen = new Set<string>();
    const infoSeen = new Set<string>();
    const qLower = query.toLowerCase();
    const omdbConfigured = Boolean(getOmdbKey());

    // Instant matches from verified curated catalog
    if (filter !== 'info') {
      for (const item of CURATED_PUBLIC_DOMAIN) {
        const matchesQ =
          !qLower ||
          item.title.toLowerCase().includes(qLower) ||
          item.overview.toLowerCase().includes(qLower) ||
          item.genres.some((g) => g.toLowerCase().includes(qLower));
        const matchesDecade = !decade || item.decade === decade;
        const matchesGenre = !genre || item.genres.some((g) => g.toLowerCase().includes(genre));
        const matchesSource =
          filter === 'all' ||
          filter === 'free' ||
          (filter === 'archive' && item.source === 'archive') ||
          (filter === 'shorts' && item.source === 'sample');
        if (matchesQ && matchesDecade && matchesGenre && matchesSource) {
          results.push(item);
          seen.add(item.id);
        }
      }
    }

    let archiveCount = results.filter((r) => r.source === 'archive').length;
    let wikimediaCount = 0;

    const tasks: Promise<void>[] = [];
    if ((filter === 'all' || filter === 'free' || filter === 'archive') && (query || decade || genre)) {
      const qParts = [query, genre, decade ? decade.slice(0, 4) : ''].filter(Boolean).join(' ');
      tasks.push(
        searchArchive(qParts, 20)
          .then((items) => {
            for (const m of items) {
              if (decade && m.decade && m.decade !== decade) continue;
              if (!seen.has(m.id)) {
                results.push(m);
                seen.add(m.id);
                archiveCount += 1;
              }
            }
          })
          .catch(() => {})
      );
    }

    if ((filter === 'all' || filter === 'free' || filter === 'wikimedia') && query) {
      tasks.push(
        searchWikimedia(query, 8)
          .then((items) => {
            for (const m of items) {
              if (!seen.has(m.id)) {
                results.push(m);
                seen.add(m.id);
                wikimediaCount += 1;
              }
            }
          })
          .catch(() => {})
      );
    }

    // Legal "Movie Info & Where to Watch" search (OMDb when configured + Wikipedia film fallback)
    if ((filter === 'all' || filter === 'info') && query) {
      if (omdbConfigured) {
        tasks.push(
          searchOmdbTitles(query)
            .then((items) => {
              for (const m of items) {
                const key = `${m.title.toLowerCase()}|${m.year ?? ''}`;
                if (!infoSeen.has(key)) {
                  infoResults.push(m);
                  infoSeen.add(key);
                }
              }
            })
            .catch(() => {})
        );
      }
      tasks.push(
        searchWikipediaFilms(query)
          .then((items) => {
            for (const m of items) {
              const key = `${m.title.toLowerCase()}|${m.year ?? ''}`;
              if (!infoSeen.has(key) && infoResults.length < 10) {
                infoResults.push(m);
                infoSeen.add(key);
              }
            }
          })
          .catch(() => {})
      );
    }

    await Promise.all(tasks);

    const payload: SearchResponse = {
      query,
      filter,
      results: results.slice(0, 60),
      infoResults: infoResults.slice(0, 12),
      omdbConfigured,
      sources: { archive: archiveCount, wikimedia: wikimediaCount, info: infoResults.length },
    };
    res.json(payload);
  });

  app.get('/api/subtitle/vtt', async (req: Request, res: Response) => {
    const raw = String(req.query.url || '');
    try {
      const parsed = new URL(raw);
      const allowedHosts = new Set(['archive.org', 'commons.wikimedia.org', 'upload.wikimedia.org']);
      const isArchiveSub = parsed.hostname.endsWith('.archive.org');
      if (parsed.protocol !== 'https:' || (!allowedHosts.has(parsed.hostname) && !isArchiveSub)) {
        res.status(400).json({ error: 'Subtitle host is not allowlisted.' });
        return;
      }
      const upstream = await fetch(parsed.toString(), {
        headers: { 'User-Agent': 'EmpireMovies/1.0' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!upstream.ok) {
        res.status(upstream.status).send('Subtitle unavailable');
        return;
      }
      const text = await upstream.text();
      const vtt = text.trimStart().startsWith('WEBVTT')
        ? text
        : `WEBVTT\n\n${text.replace(/\r\n/g, '\n').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')}`;
      res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(vtt);
    } catch {
      res.status(400).send('Invalid subtitle URL');
    }
  });

  app.get('/api/stream/archive/:id', async (req: Request, res: Response) => {
    try {
      const payload = await resolveArchiveStreams(req.params.id);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(payload);
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Unable to resolve Internet Archive streams.',
      });
    }
  });

  app.get('/api/movie/:id', async (req: Request, res: Response) => {
    const rawId = String(req.params.id || '');

    try {
      // OMDb Info & Where to Watch card (never a pirated stream)
      if (rawId.startsWith('omdb:')) {
        const imdbId = rawId.slice('omdb:'.length);
        const omdb = await fetchOmdbById(imdbId);
        if (!omdb || !omdb.title) {
          res.status(404).json({ error: 'Movie metadata not found via OMDb.' });
          return;
        }
        const wp = await enrichFromWikipediaAndWikidata(omdb.title, omdb.year);
        const castList: CastMember[] = omdb.actors?.length
          ? omdb.actors.map((name, idx) => ({ id: `omdb-cast-${idx}`, name, role: 'Cast' }))
          : wp.cast;
        const details: MovieDetails = {
          id: `omdb:${imdbId}`,
          source: 'omdb',
          sourceId: imdbId,
          availability: 'info_only',
          title: omdb.title,
          year: omdb.year ?? null,
          decade: toDecade(omdb.year),
          runtimeSec: omdb.runtimeSec ?? wp.runtimeSec ?? null,
          rating: omdb.ratingNum ?? null,
          genres: omdb.genres?.length ? omdb.genres : wp.genres,
          overview: omdb.plot || wp.summary || 'Movie metadata and official watch links.',
          posterUrl: omdb.posterUrl || wp.posterUrl || null,
          backdropUrl: omdb.posterUrl || wp.posterUrl || null,
          director: omdb.director || wp.director || null,
          cast: castList,
          country: omdb.country || wp.country || null,
          language: omdb.language || wp.language || null,
          wikipediaUrl: wp.wikipediaUrl ?? null,
          wikidataId: wp.wikidataId ?? null,
          imdbId,
          ratings: omdb.ratings,
          whereToWatch: buildWhereToWatchLinks(omdb.title, omdb.year, imdbId),
          streams: [],
          subtitles: [],
          externalUrl: `https://www.imdb.com/title/${imdbId}/`,
          related: CURATED_PUBLIC_DOMAIN.slice(0, 6),
          attribution: 'Movie info & ratings from OMDb, Wikipedia & Wikidata. Links point to legal watch providers.',
        };
        res.setHeader('Cache-Control', 'public, max-age=600');
        res.json(details);
        return;
      }

      // Wikipedia Info & Where to Watch card (works with zero API keys!)
      if (rawId.startsWith('info:')) {
        const wikiTitle = decodeURIComponent(rawId.slice('info:'.length));
        const cleanTitle = wikiTitle.replace(/\s*\((?:\d{4}\s+)?film\)\s*$/i, '').trim();
        const yearGuess = parseYear(wikiTitle);
        const [wp, omdb] = await Promise.all([
          enrichFromWikipediaAndWikidata(wikiTitle, yearGuess),
          fetchOptionalOmdb(cleanTitle, yearGuess),
        ]);
        const finalTitle = omdb?.title || cleanTitle;
        const finalYear = omdb?.year ?? yearGuess ?? wp.year ?? null;
        const details: MovieDetails = {
          id: rawId,
          source: 'info',
          sourceId: wikiTitle,
          availability: 'info_only',
          title: finalTitle,
          year: finalYear,
          decade: toDecade(finalYear),
          runtimeSec: omdb?.runtimeSec ?? wp.runtimeSec ?? null,
          rating: omdb?.ratingNum ?? null,
          genres: omdb?.genres?.length ? omdb.genres : wp.genres.length ? wp.genres : ['Info & OTT'],
          overview: wp.summary || omdb?.plot || 'Movie metadata and official watch links.',
          posterUrl: omdb?.posterUrl || wp.posterUrl || null,
          backdropUrl: omdb?.posterUrl || wp.posterUrl || null,
          director: omdb?.director || wp.director || null,
          cast: omdb?.actors?.length
            ? omdb.actors.map((name, idx) => ({ id: `omdb-cast-${idx}`, name, role: 'Cast' }))
            : wp.cast,
          country: omdb?.country || wp.country || null,
          language: omdb?.language || wp.language || null,
          wikipediaUrl: wp.wikipediaUrl ?? null,
          wikidataId: wp.wikidataId ?? null,
          imdbId: omdb?.imdbId ?? null,
          ratings: omdb?.ratings ?? null,
          whereToWatch: buildWhereToWatchLinks(finalTitle, finalYear, omdb?.imdbId),
          streams: [],
          subtitles: [],
          externalUrl: wp.wikipediaUrl ?? null,
          related: CURATED_PUBLIC_DOMAIN.slice(0, 6),
          attribution: 'Movie info from Wikipedia & Wikidata (plus OMDb ratings when configured). Links point to legal watch providers.',
        };
        res.setHeader('Cache-Control', 'public, max-age=600');
        res.json(details);
        return;
      }

      const seed = CURATED_PUBLIC_DOMAIN.find((m) => m.id === rawId || m.sourceId === rawId);

      // Blender Open Movies
      if (seed && seed.directStreams) {
        const [wp, omdb] = await Promise.all([
          enrichFromWikipediaAndWikidata(seed.title, seed.year),
          fetchOptionalOmdb(seed.title, seed.year),
        ]);
        const details: MovieDetails = {
          ...seed,
          overview: wp.summary || seed.overview,
          cast: wp.cast,
          director: wp.director || 'Blender Institute',
          genres: wp.genres.length ? wp.genres : seed.genres,
          country: wp.country ?? null,
          language: wp.language ?? null,
          wikipediaUrl: wp.wikipediaUrl ?? null,
          wikidataId: wp.wikidataId ?? null,
          ratings: omdb?.ratings ?? null,
          rating: omdb?.ratingNum ?? seed.rating,
          streams: seed.directStreams,
          subtitles: [],
          externalUrl: 'https://studio.blender.org/films/',
          related: CURATED_PUBLIC_DOMAIN.filter((m) => m.id !== seed.id).slice(0, 8),
          attribution: 'Creative Commons film by Blender Foundation. Metadata enriched via Wikipedia/Wikidata.',
        };
        res.json(details);
        return;
      }

      // Wikimedia Commons open-license videos
      if (rawId.startsWith('wikimedia:')) {
        const base = await resolveWikimediaDetails(rawId.slice('wikimedia:'.length));
        const wp = await enrichFromWikipediaAndWikidata(base.title, base.year);
        res.json({
          ...base,
          overview: wp.summary || base.overview,
          director: wp.director || base.director,
          cast: wp.cast,
          wikipediaUrl: wp.wikipediaUrl ?? null,
          wikidataId: wp.wikidataId ?? null,
        });
        return;
      }

      // Internet Archive primary catalog + Wikipedia/Wikidata enrichment + optional OMDb ratings
      const archiveId = rawId.startsWith('archive:') ? rawId.slice('archive:'.length) : rawId;
      const resolved = await resolveArchiveStreams(archiveId);
      const titleForLookup = seed?.title || resolved.title;
      const yearForLookup = seed?.year ?? resolved.year;

      const [wp, omdb] = await Promise.all([
        enrichFromWikipediaAndWikidata(titleForLookup, yearForLookup),
        fetchOptionalOmdb(titleForLookup, yearForLookup),
      ]);

      const details: MovieDetails = {
        id: `archive:${resolved.archiveId}`,
        source: 'archive',
        sourceId: resolved.archiveId,
        archiveId: resolved.archiveId,
        availability: 'watch_free',
        title: titleForLookup,
        year: yearForLookup,
        decade: seed?.decade ?? toDecade(yearForLookup),
        runtimeSec: seed?.runtimeSec ?? wp.runtimeSec ?? resolved.streams[0]?.durationSec ?? null,
        rating: omdb?.ratingNum ?? seed?.rating ?? null,
        genres: wp.genres.length ? wp.genres : seed?.genres ?? ['Classic', 'Public Domain'],
        overview: wp.summary || resolved.description || seed?.overview || 'Public domain film hosted on the Internet Archive.',
        posterUrl: resolved.posterUrl || omdb?.posterUrl || wp.posterUrl || null,
        backdropUrl: resolved.posterUrl || wp.posterUrl || null,
        license: seed?.license ?? resolved.license,
        director: wp.director || resolved.creator,
        cast: wp.cast,
        country: wp.country ?? null,
        language: wp.language ?? null,
        wikipediaUrl: wp.wikipediaUrl ?? null,
        wikidataId: wp.wikidataId ?? null,
        ratings: omdb?.ratings ?? null,
        streams: resolved.streams,
        subtitles: resolved.subtitles,
        externalUrl: resolved.externalUrl,
        related: CURATED_PUBLIC_DOMAIN.filter((m) => m.archiveId !== resolved.archiveId).slice(0, 8),
        attribution: 'Streamed legitimately from the Internet Archive. Metadata enriched via Wikipedia & Wikidata.',
      };
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(details);
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Movie not found.',
      });
    }
  });
}
