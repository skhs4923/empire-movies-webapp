// server/vercelEntry.ts
import express from "express";

// server/catalog.ts
var CURATED_PUBLIC_DOMAIN = [
  {
    id: "archive:Night.Of.The.Living.Dead_1080p",
    source: "archive",
    sourceId: "Night.Of.The.Living.Dead_1080p",
    archiveId: "Night.Of.The.Living.Dead_1080p",
    availability: "watch_free",
    title: "Night of the Living Dead",
    year: 1968,
    decade: "1960s",
    runtimeSec: 5760,
    rating: 7.8,
    genres: ["Horror", "Classic", "Thriller"],
    overview: "Strangers trapped in a rural Pennsylvania farmhouse fight to survive through the night as the dead inexplicably return to life.",
    posterUrl: "https://archive.org/services/img/Night.Of.The.Living.Dead_1080p",
    backdropUrl: "https://archive.org/services/img/Night.Of.The.Living.Dead_1080p",
    license: "Public Domain"
  },
  {
    id: "archive:house_on_haunted_hill_ipod",
    source: "archive",
    sourceId: "house_on_haunted_hill_ipod",
    archiveId: "house_on_haunted_hill_ipod",
    availability: "watch_free",
    title: "House on Haunted Hill",
    year: 1959,
    decade: "1950s",
    runtimeSec: 4500,
    rating: 6.8,
    genres: ["Horror", "Mystery", "Classic"],
    overview: "An eccentric millionaire offers five strangers $10,000 each if they survive one night locked inside a sprawling haunted mansion.",
    posterUrl: "https://archive.org/services/img/house_on_haunted_hill_ipod",
    backdropUrl: "https://archive.org/services/img/house_on_haunted_hill_ipod",
    license: "Public Domain"
  },
  {
    id: "archive:his_girl_friday",
    source: "archive",
    sourceId: "his_girl_friday",
    archiveId: "his_girl_friday",
    availability: "watch_free",
    title: "His Girl Friday",
    year: 1940,
    decade: "1940s",
    runtimeSec: 5520,
    rating: 7.9,
    genres: ["Comedy", "Romance", "Classic"],
    overview: "Fast-talking newspaper editor Walter Burns pulls out every trick in the book to keep his star reporter and ex-wife Hildy Johnson from leaving for a quiet life.",
    posterUrl: "https://archive.org/services/img/his_girl_friday",
    backdropUrl: "https://archive.org/services/img/his_girl_friday",
    license: "Public Domain"
  },
  {
    id: "archive:CarnivalofSouls",
    source: "archive",
    sourceId: "CarnivalofSouls",
    archiveId: "CarnivalofSouls",
    availability: "watch_free",
    title: "Carnival of Souls",
    year: 1962,
    decade: "1960s",
    runtimeSec: 4680,
    rating: 7.1,
    genres: ["Horror", "Mystery", "Classic"],
    overview: "After surviving a freak car accident, a church organist takes a job in Utah and finds herself drawn to an abandoned lakeside pavilion.",
    posterUrl: "https://archive.org/services/img/CarnivalofSouls",
    backdropUrl: "https://archive.org/services/img/CarnivalofSouls",
    license: "Public Domain"
  },
  {
    id: "archive:The_General_Buster_Keaton",
    source: "archive",
    sourceId: "The_General_Buster_Keaton",
    archiveId: "The_General_Buster_Keaton",
    availability: "watch_free",
    title: "The General",
    year: 1926,
    decade: "1920s",
    runtimeSec: 4560,
    rating: 8.1,
    genres: ["Silent", "Comedy", "Action"],
    overview: "Buster Keaton\u2019s breathtaking railway epic follows an engineer who risks everything to recover his stolen locomotive and his beloved.",
    posterUrl: "https://archive.org/services/img/The_General_Buster_Keaton",
    backdropUrl: "https://archive.org/services/img/The_General_Buster_Keaton",
    license: "Public Domain"
  },
  {
    id: "archive:doa_1949",
    source: "archive",
    sourceId: "doa_1949",
    archiveId: "doa_1949",
    availability: "watch_free",
    title: "D.O.A.",
    year: 1949,
    decade: "1940s",
    runtimeSec: 4980,
    rating: 7.2,
    genres: ["Noir", "Mystery", "Thriller"],
    overview: "A small-town accountant stumbles into a police station to report his own murder \u2014 poisoned with only hours left to find the killer.",
    posterUrl: "https://archive.org/services/img/doa_1949",
    backdropUrl: "https://archive.org/services/img/doa_1949",
    license: "Public Domain"
  },
  {
    id: "archive:detour_1945",
    source: "archive",
    sourceId: "detour_1945",
    archiveId: "detour_1945",
    availability: "watch_free",
    title: "Detour",
    year: 1945,
    decade: "1940s",
    runtimeSec: 4080,
    rating: 7.3,
    genres: ["Noir", "Thriller", "Classic"],
    overview: "A hitchhiking pianist\u2019s cross-country trip to Hollywood turns into a razor-sharp nightmare of fate and identity.",
    posterUrl: "https://archive.org/services/img/detour_1945",
    backdropUrl: "https://archive.org/services/img/detour_1945",
    license: "Public Domain"
  },
  {
    id: "archive:DasKabinettdesDoktorCaligariTheCabinetofDrCaligari",
    source: "archive",
    sourceId: "DasKabinettdesDoktorCaligariTheCabinetofDrCaligari",
    archiveId: "DasKabinettdesDoktorCaligariTheCabinetofDrCaligari",
    availability: "watch_free",
    title: "The Cabinet of Dr. Caligari",
    year: 1920,
    decade: "1920s",
    runtimeSec: 4560,
    rating: 8,
    genres: ["Silent", "Horror", "Classic"],
    overview: "A landmark German Expressionist mystery about a hypnotist who exhibits a somnambulist predicting dark fates at a mountain fair.",
    posterUrl: "https://archive.org/services/img/DasKabinettdesDoktorCaligariTheCabinetofDrCaligari",
    backdropUrl: "https://archive.org/services/img/DasKabinettdesDoktorCaligariTheCabinetofDrCaligari",
    license: "Public Domain"
  },
  {
    id: "archive:Metropolis1927EnglishVersion",
    source: "archive",
    sourceId: "Metropolis1927EnglishVersion",
    archiveId: "Metropolis1927EnglishVersion",
    availability: "watch_free",
    title: "Metropolis",
    year: 1927,
    decade: "1920s",
    runtimeSec: 8880,
    rating: 8.3,
    genres: ["Sci-Fi", "Silent", "Classic"],
    overview: "Fritz Lang\u2019s monumental dystopian vision of a towering futuristic city sharply divided between planners and underground workers.",
    posterUrl: "https://archive.org/services/img/Metropolis1927EnglishVersion",
    backdropUrl: "https://archive.org/services/img/Metropolis1927EnglishVersion",
    license: "Public Domain"
  },
  {
    id: "archive:nosferatu_1922",
    source: "archive",
    sourceId: "nosferatu_1922",
    archiveId: "nosferatu_1922",
    availability: "watch_free",
    title: "Nosferatu",
    year: 1922,
    decade: "1920s",
    runtimeSec: 4860,
    rating: 7.9,
    genres: ["Silent", "Horror", "Classic"],
    overview: "F.W. Murnau\u2019s German Expressionist masterpiece introduces Count Orlok, a vampire whose shadow haunts a quiet port town.",
    posterUrl: "https://archive.org/services/img/nosferatu_1922",
    backdropUrl: "https://archive.org/services/img/nosferatu_1922",
    license: "Public Domain"
  },
  {
    id: "archive:Little_ShopOf_Horrors.avi",
    source: "archive",
    sourceId: "Little_ShopOf_Horrors.avi",
    archiveId: "Little_ShopOf_Horrors.avi",
    availability: "watch_free",
    title: "The Little Shop of Horrors",
    year: 1960,
    decade: "1960s",
    runtimeSec: 4320,
    rating: 6.3,
    genres: ["Comedy", "Horror", "Classic"],
    overview: "A clumsy florist apprentice raises a rare plant that brings fame to the shop \u2014 until it develops an insatiable appetite.",
    posterUrl: "https://archive.org/services/img/Little_ShopOf_Horrors.avi",
    backdropUrl: "https://archive.org/services/img/Little_ShopOf_Horrors.avi",
    license: "Public Domain"
  },
  {
    id: "archive:plan.-9.-from.-outer.-space.-1957",
    source: "archive",
    sourceId: "plan.-9.-from.-outer.-space.-1957",
    archiveId: "plan.-9.-from.-outer.-space.-1957",
    availability: "watch_free",
    title: "Plan 9 from Outer Space",
    year: 1957,
    decade: "1950s",
    runtimeSec: 4740,
    rating: 4,
    genres: ["Sci-Fi", "Horror", "Classic"],
    overview: "Extraterrestrials implement Plan 9 \u2014 resurrecting Earth\u2019s dead \u2014 to stop humanity from creating a weapon that could destroy the universe.",
    posterUrl: "https://archive.org/services/img/plan.-9.-from.-outer.-space.-1957",
    backdropUrl: "https://archive.org/services/img/plan.-9.-from.-outer.-space.-1957",
    license: "Public Domain"
  },
  {
    id: "archive:steamboat-willie-mickey",
    source: "archive",
    sourceId: "steamboat-willie-mickey",
    archiveId: "steamboat-willie-mickey",
    availability: "watch_free",
    title: "Steamboat Willie",
    year: 1928,
    decade: "1920s",
    runtimeSec: 450,
    rating: 7.5,
    genres: ["Animation", "Silent", "Comedy"],
    overview: "The landmark 1928 synchronized-sound animated short featuring a mischievous deckhand aboard a riverboat.",
    posterUrl: "https://archive.org/services/img/steamboat-willie-mickey",
    backdropUrl: "https://archive.org/services/img/steamboat-willie-mickey",
    license: "Public Domain"
  },
  {
    id: "sample:big-buck-bunny",
    source: "sample",
    sourceId: "big-buck-bunny",
    availability: "watch_free",
    title: "Big Buck Bunny",
    year: 2008,
    decade: "2000s",
    runtimeSec: 596,
    rating: 6.4,
    genres: ["Animation", "Comedy", "Short"],
    overview: "Blender Foundation\u2019s iconic Creative Commons animated short about a gentle giant rabbit who stands up to three woodland bullies.",
    posterUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/640px-Big_buck_bunny_poster_big.jpg",
    backdropUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/1024px-Big_buck_bunny_poster_big.jpg",
    license: "CC BY 3.0 (Blender Foundation)",
    directStreams: [
      {
        id: "bbb-mp4",
        label: "HD 720p MP4",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        format: "mp4",
        width: 1280,
        height: 720,
        durationSec: 596,
        mirrorRank: 1
      }
    ]
  },
  {
    id: "sample:sintel",
    source: "sample",
    sourceId: "sintel",
    availability: "watch_free",
    title: "Sintel",
    year: 2010,
    decade: "2010s",
    runtimeSec: 888,
    rating: 7.5,
    genres: ["Animation", "Fantasy", "Short"],
    overview: "A lonely young woman travels across harsh lands searching for the baby dragon she once rescued and named Scales.",
    posterUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Sintel_poster.jpg/640px-Sintel_poster.jpg",
    backdropUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Sintel_poster.jpg/1024px-Sintel_poster.jpg",
    license: "CC BY 3.0 (Blender Foundation)",
    directStreams: [
      {
        id: "sintel-mp4",
        label: "HD MP4",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
        format: "mp4",
        width: 1280,
        height: 544,
        durationSec: 888,
        mirrorRank: 1
      }
    ]
  },
  {
    id: "sample:tears-of-steel",
    source: "sample",
    sourceId: "tears-of-steel",
    availability: "watch_free",
    title: "Tears of Steel",
    year: 2012,
    decade: "2010s",
    runtimeSec: 734,
    rating: 6.1,
    genres: ["Sci-Fi", "Action", "Short"],
    overview: "In a futuristic Amsterdam, warriors and scientists recreate a crucial memory from the past to stop destructive robots.",
    posterUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Tears_of_Steel_poster.jpg/640px-Tears_of_Steel_poster.jpg",
    backdropUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Tears_of_Steel_poster.jpg/1024px-Tears_of_Steel_poster.jpg",
    license: "CC BY 3.0 (Blender Foundation)",
    directStreams: [
      {
        id: "tos-mp4",
        label: "HD MP4",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
        format: "mp4",
        width: 1280,
        height: 534,
        durationSec: 734,
        mirrorRank: 1
      }
    ]
  }
];
var DECADES = ["1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "2000s", "2010s"];

// server/movieApi.ts
var FETCH_TIMEOUT_MS = 9e3;
var cache = /* @__PURE__ */ new Map();
var rateBuckets = /* @__PURE__ */ new Map();
function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}
function setCached(key, value, ttlMs) {
  if (cache.size > 500) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}
function checkRateLimit(req, maxPerMinute = 100) {
  const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 6e4 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= maxPerMinute;
}
async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "EmpireMovies/1.0 (+https://github.com/skhs4923/empire-movies-web)",
      Accept: "application/json",
      ...headers
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
  });
  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status} for ${new URL(url).hostname}`);
  }
  return await res.json();
}
function getOmdbKey() {
  return (process.env.OMDB_API_KEY || "").trim();
}
function toDecade(year) {
  if (!year || year < 1890 || year > 2035) return null;
  return `${Math.floor(year / 10) * 10}s`;
}
function parseYear(raw) {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const y = Math.floor(raw);
    return y >= 1888 && y <= 2035 ? y : null;
  }
  if (typeof raw === "string") {
    const m = raw.match(/\b(18[89]\d|19\d\d|20[0-3]\d)\b/);
    return m ? Number(m[1]) : null;
  }
  return null;
}
function stripHtml(raw) {
  if (!raw) return "";
  return raw.replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/\s+/g, " ").trim();
}
function safeId(raw) {
  return raw.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 128);
}
function mapArchiveDoc(doc) {
  if (!doc.identifier) return null;
  const title = Array.isArray(doc.title) ? doc.title[0] : doc.title;
  if (!title) return null;
  const descRaw = Array.isArray(doc.description) ? doc.description[0] : doc.description;
  const year = parseYear(doc.year ?? doc.date);
  const subjects = Array.isArray(doc.subject) ? doc.subject : doc.subject ? doc.subject.split(/[,;]+/) : [];
  const genres = subjects.map((s) => s.trim()).filter((s) => s.length >= 3 && s.length <= 24).slice(0, 4);
  return {
    id: `archive:${doc.identifier}`,
    source: "archive",
    sourceId: doc.identifier,
    archiveId: doc.identifier,
    availability: "watch_free",
    title: stripHtml(title).slice(0, 160),
    year,
    decade: toDecade(year),
    rating: null,
    genres: genres.length ? genres : ["Classic", "Public Domain"],
    overview: stripHtml(descRaw).slice(0, 600) || "Public domain film hosted on the Internet Archive.",
    posterUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
    backdropUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
    license: doc.licenseurl?.includes("creativecommons") ? "Creative Commons" : "Public Domain",
    downloadsCount: typeof doc.downloads === "number" ? doc.downloads : null
  };
}
var STOP_WORDS = /* @__PURE__ */ new Set(["the", "and", "for", "with", "from", "of", "in", "on", "at", "to", "a", "an"]);
function tokenizeTitle(raw) {
  return raw.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t.length >= 1 && !STOP_WORDS.has(t));
}
function titleRelevanceScore(title, query) {
  const tNorm = title.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const qNorm = query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!qNorm) return 1;
  if (tNorm === qNorm) return 100;
  if (tNorm.includes(qNorm)) return 80;
  const tokens = tokenizeTitle(qNorm);
  if (!tokens.length) return 0;
  const tWords = new Set(tNorm.split(" "));
  let matched = 0;
  for (const tok of tokens) {
    if (tWords.has(tok) || tNorm.includes(tok)) matched += 1;
  }
  const ratio = matched / tokens.length;
  return ratio >= 0.75 ? Math.round(ratio * 60) : 0;
}
async function searchArchive(query, rows = 18) {
  const key = `ia:search:v2:${query}:${rows}`;
  const hit = getCached(key);
  if (hit) return hit;
  const q = query.replace(/["':()\[\]\\]/g, " ").replace(/\s+/g, " ").trim();
  const tokens = tokenizeTitle(q).slice(0, 6);
  let clause = "";
  if (q && tokens.length > 0) {
    const andTitle = tokens.map((t) => `title:(${t})`).join(" AND ");
    clause = `AND (title:("${q}") OR (${andTitle}))`;
  } else if (q) {
    clause = `AND title:("${q}")`;
  }
  const lucene = `mediatype:(movies) AND collection:(feature_films OR sci_fi_horror OR film_noir OR silent_films OR animationandcartoons OR prelinger) ${clause}`.trim();
  const params = new URLSearchParams({
    q: lucene,
    output: "json",
    rows: String(Math.min(rows, 30)),
    "sort[]": "downloads desc"
  });
  for (const field of ["identifier", "title", "description", "year", "date", "subject", "downloads", "licenseurl"]) {
    params.append("fl[]", field);
  }
  const url = `https://archive.org/advancedsearch.php?${params.toString()}`;
  const data = await fetchJson(url);
  const mapped = (data.response?.docs ?? []).map(mapArchiveDoc).filter((m) => Boolean(m));
  const ranked = q ? mapped.map((m) => ({ item: m, score: titleRelevanceScore(m.title, q) })).filter((x) => x.score > 0).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.item.downloadsCount ?? 0) - (a.item.downloadsCount ?? 0);
  }).map((x) => x.item) : mapped;
  return setCached(key, ranked, 15 * 6e4);
}
async function fetchArchiveRow(queryExpr, rows = 12) {
  const key = `ia:row:${queryExpr}:${rows}`;
  const hit = getCached(key);
  if (hit) return hit;
  const params = new URLSearchParams({
    q: queryExpr,
    output: "json",
    rows: String(rows),
    "sort[]": "downloads desc"
  });
  for (const field of ["identifier", "title", "description", "year", "date", "subject", "downloads", "licenseurl"]) {
    params.append("fl[]", field);
  }
  const data = await fetchJson(
    `https://archive.org/advancedsearch.php?${params.toString()}`
  );
  const mapped = (data.response?.docs ?? []).map(mapArchiveDoc).filter((m) => Boolean(m));
  return setCached(key, mapped, 30 * 6e4);
}
function parseDurationSec(val) {
  if (val == null) return void 0;
  if (typeof val === "number") return Number.isFinite(val) ? Math.round(val) : void 0;
  const s = val.trim();
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(Number(s));
  const parts = s.split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n))) return void 0;
  if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
  return void 0;
}
async function resolveArchiveStreams(rawId) {
  const archiveId = safeId(rawId);
  if (!archiveId) throw new Error("Invalid archive identifier");
  const key = `ia:meta:${archiveId}`;
  const hit = getCached(key);
  if (hit) return hit;
  const data = await fetchJson(
    `https://archive.org/metadata/${encodeURIComponent(archiveId)}`
  );
  const meta = data.metadata ?? {};
  const files = Array.isArray(data.files) ? data.files : [];
  const streams = [];
  const subtitles = [];
  for (const f of files) {
    if (!f.name || f.source === "metadata") continue;
    const lower = f.name.toLowerCase();
    const encodedName = f.name.split("/").map((seg) => encodeURIComponent(seg)).join("/");
    const url = `https://archive.org/download/${encodeURIComponent(archiveId)}/${encodedName}`;
    const sizeBytes = f.size != null ? Number(f.size) : void 0;
    const width = f.width != null ? Number(f.width) : void 0;
    const height = f.height != null ? Number(f.height) : void 0;
    const durationSec = parseDurationSec(f.length);
    if (lower.endsWith(".mp4") || lower.endsWith(".m4v")) {
      const isH264 = (f.format || "").toLowerCase().includes("h.264") || lower.endsWith(".mp4");
      const isSample = lower.includes("sample") || sizeBytes !== void 0 && sizeBytes < 2e6;
      if (isSample) continue;
      streams.push({
        id: `mp4-${streams.length}`,
        label: height ? `${height}p MP4${isH264 ? "" : " (Alt)"}` : `MP4 Mirror ${streams.length + 1}`,
        url,
        format: "mp4",
        width: Number.isFinite(width) ? width : void 0,
        height: Number.isFinite(height) ? height : void 0,
        sizeBytes: Number.isFinite(sizeBytes) ? sizeBytes : void 0,
        durationSec,
        mirrorRank: (isH264 ? 10 : 30) + (lower.endsWith("_512kb.mp4") ? 15 : 0)
      });
    } else if (lower.endsWith(".webm")) {
      streams.push({
        id: `webm-${streams.length}`,
        label: height ? `${height}p WebM` : `WebM Mirror ${streams.length + 1}`,
        url,
        format: "webm",
        width: Number.isFinite(width) ? width : void 0,
        height: Number.isFinite(height) ? height : void 0,
        sizeBytes: Number.isFinite(sizeBytes) ? sizeBytes : void 0,
        durationSec,
        mirrorRank: 45
      });
    } else if (lower.endsWith(".ogv")) {
      streams.push({
        id: `ogv-${streams.length}`,
        label: height ? `${height}p OGV` : `OGV Mirror ${streams.length + 1}`,
        url,
        format: "ogv",
        width: Number.isFinite(width) ? width : void 0,
        height: Number.isFinite(height) ? height : void 0,
        sizeBytes: Number.isFinite(sizeBytes) ? sizeBytes : void 0,
        durationSec,
        mirrorRank: 70
      });
    } else if (lower.endsWith(".vtt") || lower.endsWith(".srt")) {
      const format = lower.endsWith(".vtt") ? "vtt" : "srt";
      const baseName = f.name.split("/").pop() ?? f.name;
      const langMatch = baseName.match(/[._-](en|eng|hi|es|fr|de|it|pt|ja)[._-]/i);
      const lang = langMatch ? langMatch[1].toLowerCase().slice(0, 2) : "en";
      subtitles.push({
        id: `sub-${subtitles.length}`,
        label: lang.toUpperCase() === "EN" ? "English" : lang.toUpperCase(),
        lang,
        url,
        format
      });
    }
  }
  streams.sort((a, b) => {
    if (a.mirrorRank !== b.mirrorRank) return a.mirrorRank - b.mirrorRank;
    return (b.height ?? 0) - (a.height ?? 0);
  });
  const title = Array.isArray(meta.title) ? meta.title[0] : meta.title || archiveId;
  const description = Array.isArray(meta.description) ? meta.description[0] : meta.description || "";
  const creator = Array.isArray(meta.creator) ? meta.creator[0] : meta.creator ?? null;
  const year = parseYear(meta.year ?? meta.date);
  const result = {
    archiveId,
    title: stripHtml(title),
    description: stripHtml(description).slice(0, 1200),
    year,
    license: meta.licenseurl?.includes("creativecommons") ? "Creative Commons" : "Public Domain",
    creator: creator ? stripHtml(creator) : null,
    posterUrl: `https://archive.org/services/img/${encodeURIComponent(archiveId)}`,
    streams: streams.slice(0, 8),
    subtitles: subtitles.sort((a, b) => (a.format === "vtt" ? -1 : 1) - (b.format === "vtt" ? -1 : 1)),
    externalUrl: `https://archive.org/details/${encodeURIComponent(archiveId)}`
  };
  return setCached(key, result, 20 * 6e4);
}
async function searchWikimedia(query, limit = 10) {
  const key = `wiki:search:${query}:${limit}`;
  const hit = getCached(key);
  if (hit) return hit;
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: String(limit),
    gsrsearch: `${query} filetype:video`,
    prop: "imageinfo",
    iiprop: "url|mime|size|dimensions|extmetadata",
    iiurlwidth: "640",
    origin: "*"
  });
  const data = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`
  );
  const pages = Object.values(data.query?.pages ?? {});
  const items = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info?.url || !info.mime?.startsWith("video/")) continue;
    const cleanTitle = p.title.replace(/^File:/i, "").replace(/\.(webm|ogv|ogg|mp4)$/i, "").replace(/_/g, " ");
    const year = parseYear(info.extmetadata?.DateTimeOriginal?.value);
    const license = stripHtml(info.extmetadata?.LicenseShortName?.value) || "Open License";
    items.push({
      id: `wikimedia:${encodeURIComponent(p.title)}`,
      source: "wikimedia",
      sourceId: p.title,
      availability: "watch_free",
      title: cleanTitle.slice(0, 140),
      year,
      decade: toDecade(year),
      runtimeSec: info.duration ? Math.round(info.duration) : null,
      rating: null,
      genres: ["Open License", "Wikimedia"],
      overview: stripHtml(info.extmetadata?.ImageDescription?.value).slice(0, 500) || "Open-license film from Wikimedia Commons.",
      posterUrl: info.thumburl ?? null,
      backdropUrl: info.thumburl ?? null,
      license
    });
  }
  return setCached(key, items, 20 * 6e4);
}
async function resolveWikimediaDetails(rawTitle) {
  const fileTitle = decodeURIComponent(rawTitle);
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    titles: fileTitle,
    prop: "imageinfo",
    iiprop: "url|mime|size|dimensions|extmetadata",
    iiurlwidth: "800",
    origin: "*"
  });
  const data = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`
  );
  const page = Object.values(data.query?.pages ?? {})[0];
  const info = page?.imageinfo?.[0];
  if (!page || !info?.url) throw new Error("Wikimedia file not found");
  const cleanTitle = page.title.replace(/^File:/i, "").replace(/\.(webm|ogv|ogg|mp4)$/i, "").replace(/_/g, " ");
  const year = parseYear(info.extmetadata?.DateTimeOriginal?.value);
  const format = info.url.toLowerCase().endsWith(".mp4") ? "mp4" : info.url.toLowerCase().endsWith(".webm") ? "webm" : "ogv";
  return {
    id: `wikimedia:${encodeURIComponent(page.title)}`,
    source: "wikimedia",
    sourceId: page.title,
    availability: "watch_free",
    title: cleanTitle,
    year,
    decade: toDecade(year),
    runtimeSec: info.duration ? Math.round(info.duration) : null,
    rating: null,
    genres: ["Open License", "Wikimedia"],
    overview: stripHtml(info.extmetadata?.ImageDescription?.value) || "Open-license video hosted on Wikimedia Commons.",
    posterUrl: info.thumburl ?? null,
    backdropUrl: info.thumburl ?? null,
    license: stripHtml(info.extmetadata?.LicenseShortName?.value) || "Open License",
    cast: [],
    director: null,
    streams: [
      {
        id: "wiki-primary",
        label: info.height ? `${info.height}p ${format.toUpperCase()}` : format.toUpperCase(),
        url: info.url,
        format,
        width: info.width,
        height: info.height,
        sizeBytes: info.size,
        durationSec: info.duration ? Math.round(info.duration) : void 0,
        mirrorRank: 1
      }
    ],
    subtitles: [],
    externalUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
    related: CURATED_PUBLIC_DOMAIN.slice(0, 6),
    attribution: "Hosted by Wikimedia Commons under an open license."
  };
}
async function fetchWikidataLabels(ids) {
  const unique = Array.from(new Set(ids.filter((id) => /^Q\d+$/.test(id)))).slice(0, 25);
  if (!unique.length) return {};
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${unique.join("|")}&props=labels&languages=en&format=json&origin=*`;
  const data = await fetchJson(url);
  const out = {};
  for (const id of unique) {
    const label = data.entities?.[id]?.labels?.en?.value;
    if (label) out[id] = label;
  }
  return out;
}
function claimEntityIds(claims, prop) {
  const arr = claims?.[prop] ?? [];
  const ids = [];
  for (const c of arr) {
    const id = c?.mainsnak?.datavalue?.value?.id;
    if (typeof id === "string") ids.push(id);
  }
  return ids;
}
async function enrichFromWikipediaAndWikidata(title, year) {
  const cleanTitle = title.replace(/\(\d{4}\).*$/, "").replace(/\[[^\]]+\]/g, "").trim();
  const key = `wp:${cleanTitle.toLowerCase()}:${year ?? ""}`;
  const hit = getCached(key);
  if (hit) return hit;
  const empty = { cast: [], genres: [] };
  if (!cleanTitle) return empty;
  try {
    const searchQuery = year ? `${cleanTitle} ${year} film` : `${cleanTitle} film`;
    const searchParams = new URLSearchParams({
      action: "query",
      list: "search",
      srsearch: searchQuery,
      srlimit: "3",
      format: "json",
      origin: "*"
    });
    const searchData = await fetchJson(
      `https://en.wikipedia.org/w/api.php?${searchParams.toString()}`
    );
    const candidates = searchData.query?.search ?? [];
    const best = candidates.find((c) => /film|movie|short/i.test(c.title + " " + (c.snippet || ""))) || candidates[0];
    if (!best) return setCached(key, empty, 60 * 6e4);
    const [summaryRes, pagePropsRes] = await Promise.allSettled([
      fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(best.title.replace(/ /g, "_"))}`),
      fetchJson(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(best.title)}&prop=pageprops&ppprop=wikibase_item&format=json&origin=*`
      )
    ]);
    const sum = summaryRes.status === "fulfilled" ? summaryRes.value : null;
    const wikibaseFromProps = pagePropsRes.status === "fulfilled" ? Object.values(pagePropsRes.value.query?.pages ?? {})[0]?.pageprops?.wikibase_item : void 0;
    const wikidataId = sum?.wikibase_item || wikibaseFromProps || null;
    const result = {
      summary: sum?.extract ?? null,
      wikipediaUrl: sum?.content_urls?.desktop?.page ?? null,
      wikidataId,
      posterUrl: sum?.thumbnail?.source ?? sum?.originalimage?.source ?? null,
      cast: [],
      genres: []
    };
    if (wikidataId && /^Q\d+$/.test(wikidataId)) {
      const wd = await fetchJson(
        `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${wikidataId}&props=claims&format=json&origin=*`
      ).catch(() => null);
      const claims = wd?.entities?.[wikidataId]?.claims;
      if (claims) {
        const directorIds = claimEntityIds(claims, "P57").slice(0, 2);
        const castIds = claimEntityIds(claims, "P161").slice(0, 10);
        const genreIds = claimEntityIds(claims, "P136").slice(0, 4);
        const countryIds = claimEntityIds(claims, "P495").slice(0, 1);
        const langIds = claimEntityIds(claims, "P364").slice(0, 1);
        const durMin = Number(claims.P2047?.[0]?.mainsnak?.datavalue?.value?.amount);
        if (Number.isFinite(durMin) && durMin > 1 && durMin < 600) {
          result.runtimeSec = Math.round(durMin * 60);
        }
        const pubDate = claims.P577?.[0]?.mainsnak?.datavalue?.value?.time;
        if (typeof pubDate === "string") {
          const yMatch = pubDate.match(/(\d{4})/);
          if (yMatch) result.year = Number(yMatch[1]);
        }
        const labels = await fetchWikidataLabels([
          ...directorIds,
          ...castIds,
          ...genreIds,
          ...countryIds,
          ...langIds
        ]).catch(() => ({}));
        result.director = directorIds.map((id) => labels[id]).filter(Boolean).join(", ") || null;
        result.cast = castIds.filter((id) => labels[id]).map((id) => ({ id, name: labels[id], role: "Cast" }));
        result.genres = genreIds.map((id) => labels[id]).filter(Boolean);
        result.country = countryIds[0] ? labels[countryIds[0]] ?? null : null;
        result.language = langIds[0] ? labels[langIds[0]] ?? null : null;
      }
    }
    return setCached(key, result, 6 * 60 * 6e4);
  } catch {
    return setCached(key, empty, 10 * 6e4);
  }
}
function buildWhereToWatchLinks(title, year, imdbId) {
  const q = year ? `${title} ${year}` : title;
  const links = [
    {
      id: "justwatch-in",
      label: "JustWatch India",
      url: `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`
    },
    {
      id: "youtube-trailer",
      label: "Official Trailer (YouTube)",
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${q} official trailer`)}`
    },
    {
      id: "google-watch",
      label: "Where to Watch (Google)",
      url: `https://www.google.com/search?q=${encodeURIComponent(`where to watch ${q} India`)}`
    },
    {
      id: "imdb",
      label: "IMDb",
      url: imdbId && /^tt\d+$/.test(imdbId) ? `https://www.imdb.com/title/${imdbId}/` : `https://www.imdb.com/find/?q=${encodeURIComponent(title)}`
    }
  ];
  return links;
}
function mapOmdbPayload(data) {
  const rt = data.Ratings?.find((r) => /Rotten Tomatoes/i.test(r.Source))?.Value ?? null;
  const imdb = data.imdbRating && data.imdbRating !== "N/A" ? `${data.imdbRating}/10` : null;
  const meta = data.Metascore && data.Metascore !== "N/A" ? `${data.Metascore}/100` : null;
  const parsedNum = data.imdbRating && data.imdbRating !== "N/A" ? Number(data.imdbRating) : null;
  const poster = data.Poster && data.Poster !== "N/A" && data.Poster.startsWith("https://") ? data.Poster : null;
  const runMatch = data.Runtime?.match(/(\d+)\s*min/i);
  const actors = data.Actors && data.Actors !== "N/A" ? data.Actors.split(",").map((a) => a.trim()).filter(Boolean) : [];
  const genres = data.Genre && data.Genre !== "N/A" ? data.Genre.split(",").map((g) => g.trim()).filter(Boolean) : [];
  return {
    title: data.Title,
    year: parseYear(data.Year),
    ratings: { imdb, rottenTomatoes: rt, metascore: meta },
    posterUrl: poster,
    ratingNum: parsedNum && Number.isFinite(parsedNum) ? parsedNum : null,
    imdbId: data.imdbID && /^tt\d+$/.test(data.imdbID) ? data.imdbID : null,
    plot: data.Plot && data.Plot !== "N/A" ? data.Plot : null,
    director: data.Director && data.Director !== "N/A" ? data.Director : null,
    actors,
    genres,
    runtimeSec: runMatch ? Number(runMatch[1]) * 60 : null,
    country: data.Country && data.Country !== "N/A" ? data.Country : null,
    language: data.Language && data.Language !== "N/A" ? data.Language : null
  };
}
async function fetchOptionalOmdb(title, year) {
  const apiKey = getOmdbKey();
  if (!apiKey) return null;
  const cleanTitle = title.replace(/\(\d{4}\).*$/, "").replace(/\[[^\]]+\]/g, "").trim();
  const key = `omdb:${cleanTitle.toLowerCase()}:${year ?? ""}`;
  const hit = getCached(key);
  if (hit !== null) return hit;
  try {
    const params = new URLSearchParams({ apikey: apiKey, t: cleanTitle, type: "movie", plot: "full" });
    if (year) params.set("y", String(year));
    const data = await fetchJson(`https://www.omdbapi.com/?${params.toString()}`);
    if (data.Response !== "True") return setCached(key, null, 60 * 6e4);
    return setCached(key, mapOmdbPayload(data), 12 * 60 * 6e4);
  } catch {
    return null;
  }
}
async function fetchOmdbById(imdbId) {
  const apiKey = getOmdbKey();
  if (!apiKey || !/^tt\d+$/.test(imdbId)) return null;
  const key = `omdb:id:${imdbId}`;
  const hit = getCached(key);
  if (hit !== null) return hit;
  try {
    const params = new URLSearchParams({ apikey: apiKey, i: imdbId, plot: "full" });
    const data = await fetchJson(`https://www.omdbapi.com/?${params.toString()}`);
    if (data.Response !== "True") return setCached(key, null, 60 * 6e4);
    return setCached(key, mapOmdbPayload(data), 12 * 60 * 6e4);
  } catch {
    return null;
  }
}
async function searchOmdbTitles(query) {
  const apiKey = getOmdbKey();
  if (!apiKey || query.trim().length < 2) return [];
  const key = `omdb:search:${query.toLowerCase().trim()}`;
  const hit = getCached(key);
  if (hit) return hit;
  try {
    const params = new URLSearchParams({ apikey: apiKey, s: query.trim(), type: "movie" });
    const data = await fetchJson(`https://www.omdbapi.com/?${params.toString()}`);
    if (data.Response !== "True" || !Array.isArray(data.Search)) return [];
    const items = data.Search.slice(0, 8).filter((s) => s.imdbID && /^tt\d+$/.test(s.imdbID)).map((s) => {
      const year = parseYear(s.Year);
      const poster = s.Poster && s.Poster !== "N/A" && s.Poster.startsWith("https://") ? s.Poster : null;
      return {
        id: `omdb:${s.imdbID}`,
        source: "omdb",
        sourceId: s.imdbID,
        availability: "info_only",
        title: s.Title,
        year,
        decade: toDecade(year),
        rating: null,
        genres: ["Info & OTT"],
        overview: "Movie info, ratings & official legal watch links (not a free public-domain stream).",
        posterUrl: poster,
        backdropUrl: poster
      };
    });
    return setCached(key, items, 30 * 6e4);
  } catch {
    return [];
  }
}
async function searchWikipediaFilms(query) {
  const q = query.trim();
  if (q.length < 2) return [];
  const key = `wp:searchfilms:${q.toLowerCase()}`;
  const hit = getCached(key);
  if (hit) return hit;
  try {
    const params = new URLSearchParams({
      action: "query",
      list: "search",
      srsearch: `${q} film`,
      srlimit: "5",
      format: "json",
      origin: "*"
    });
    const data = await fetchJson(`https://en.wikipedia.org/w/api.php?${params.toString()}`);
    const candidates = (data.query?.search ?? []).filter((c) => {
      if (/\((?:soundtrack|album|video game|novel|comic|disambiguation|ep|song)\)/i.test(c.title)) {
        return false;
      }
      const text = `${c.title} ${c.snippet ?? ""}`;
      return /film|movie|directed by/i.test(text);
    });
    const items = candidates.slice(0, 4).map((c) => {
      const year = parseYear(c.title) ?? parseYear(stripHtml(c.snippet));
      const cleanTitle = c.title.replace(/\s*\((?:\d{4}\s+)?film\)\s*$/i, "").trim();
      return {
        id: `info:${encodeURIComponent(c.title)}`,
        source: "info",
        sourceId: c.title,
        availability: "info_only",
        title: cleanTitle,
        year,
        decade: toDecade(year),
        rating: null,
        genres: ["Info & OTT"],
        overview: stripHtml(c.snippet) || "Movie info & official legal watch links.",
        posterUrl: null,
        backdropUrl: null
      };
    });
    return setCached(key, items, 30 * 6e4);
  } catch {
    return [];
  }
}
function registerMovieApiRoutes(app2) {
  app2.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: "Rate limit exceeded. Please wait a moment and try again." });
      return;
    }
    next();
  });
  app2.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "empire-movies-api",
      mode: "zero-key-open-catalog",
      sources: ["internet-archive", "wikimedia-commons", "wikipedia", "wikidata"],
      omdbConfigured: Boolean(getOmdbKey()),
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app2.get("/api/discover", async (_req, res) => {
    const omdbConfigured = Boolean(getOmdbKey());
    const cacheKey = `discover:open:${omdbConfigured ? "omdb" : "nokey"}`;
    const hit = getCached(cacheKey);
    if (hit) {
      res.setHeader("Cache-Control", "public, max-age=180");
      res.json(hit);
      return;
    }
    const rows = [
      {
        id: "watch-free-now",
        title: "Watch Free Now",
        subtitle: "Verified public-domain & Creative Commons classics \u2014 zero ads, zero DRM",
        badge: "Watch Free",
        items: CURATED_PUBLIC_DOMAIN.filter((m) => m.source === "archive")
      },
      {
        id: "open-shorts",
        title: "Blender Open Movies",
        subtitle: "Creative Commons HD animated & sci-fi showcase films",
        badge: "Watch Free",
        items: CURATED_PUBLIC_DOMAIN.filter((m) => m.source === "sample")
      }
    ];
    const [iaSciFi, iaNoir, iaSilent, iaAnim, wikiRes] = await Promise.allSettled([
      fetchArchiveRow("mediatype:(movies) AND collection:(sci_fi_horror)", 12),
      fetchArchiveRow("mediatype:(movies) AND collection:(film_noir)", 12),
      fetchArchiveRow("mediatype:(movies) AND collection:(silent_films)", 12),
      fetchArchiveRow("mediatype:(movies) AND collection:(animationandcartoons)", 12),
      searchWikimedia("public domain film", 10)
    ]);
    const extraRows = [
      [iaSciFi, { id: "classic-scifi-horror", title: "Classic Sci-Fi & Horror", subtitle: "Mid-century thrills from the Internet Archive", badge: "Watch Free" }],
      [iaNoir, { id: "classic-noir", title: "Film Noir Vault", subtitle: "Shadows, rain, and razor-sharp mysteries", badge: "Watch Free" }],
      [iaSilent, { id: "silent-cinema", title: "Silent Cinema", subtitle: "Early masterpieces from the 1910s\u20131930s", badge: "Watch Free" }],
      [iaAnim, { id: "classic-animation", title: "Vintage Animation", subtitle: "Golden-age cartoons and animated shorts", badge: "Watch Free" }],
      [wikiRes, { id: "wikimedia-open", title: "Wikimedia Commons Shorts", subtitle: "Open-license films & historical footage", badge: "Open License" }]
    ];
    for (const [settled, meta] of extraRows) {
      if (settled.status === "fulfilled" && settled.value.length > 0) {
        rows.push({ ...meta, items: settled.value });
      }
    }
    const response = {
      spotlight: CURATED_PUBLIC_DOMAIN[0],
      // Night of the Living Dead (1968, 1080p MP4 verified)
      rows,
      decades: DECADES,
      omdbConfigured,
      generatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    setCached(cacheKey, response, 10 * 6e4);
    res.setHeader("Cache-Control", "public, max-age=180");
    res.json(response);
  });
  app2.get("/api/search", async (req, res) => {
    const query = String(req.query.q || "").trim().slice(0, 120);
    const filter = String(req.query.filter || "all").toLowerCase();
    const decade = String(req.query.decade || "").trim();
    const genre = String(req.query.genre || "").trim().toLowerCase();
    const results = [];
    const infoResults = [];
    const seen = /* @__PURE__ */ new Set();
    const infoSeen = /* @__PURE__ */ new Set();
    const qLower = query.toLowerCase();
    const omdbConfigured = Boolean(getOmdbKey());
    if (filter !== "info") {
      for (const item of CURATED_PUBLIC_DOMAIN) {
        const matchesQ = !qLower || item.title.toLowerCase().includes(qLower) || item.overview.toLowerCase().includes(qLower) || item.genres.some((g) => g.toLowerCase().includes(qLower));
        const matchesDecade = !decade || item.decade === decade;
        const matchesGenre = !genre || item.genres.some((g) => g.toLowerCase().includes(genre));
        const matchesSource = filter === "all" || filter === "free" || filter === "archive" && item.source === "archive" || filter === "shorts" && item.source === "sample";
        if (matchesQ && matchesDecade && matchesGenre && matchesSource) {
          results.push(item);
          seen.add(item.id);
        }
      }
    }
    let archiveCount = results.filter((r) => r.source === "archive").length;
    let wikimediaCount = 0;
    const tasks = [];
    if ((filter === "all" || filter === "free" || filter === "archive") && (query || decade || genre)) {
      const qParts = [query, genre, decade ? decade.slice(0, 4) : ""].filter(Boolean).join(" ");
      tasks.push(
        searchArchive(qParts, 20).then((items) => {
          for (const m of items) {
            if (decade && m.decade && m.decade !== decade) continue;
            if (!seen.has(m.id)) {
              results.push(m);
              seen.add(m.id);
              archiveCount += 1;
            }
          }
        }).catch(() => {
        })
      );
    }
    if ((filter === "all" || filter === "free" || filter === "wikimedia") && query) {
      tasks.push(
        searchWikimedia(query, 8).then((items) => {
          for (const m of items) {
            if (!seen.has(m.id)) {
              results.push(m);
              seen.add(m.id);
              wikimediaCount += 1;
            }
          }
        }).catch(() => {
        })
      );
    }
    if ((filter === "all" || filter === "info") && query) {
      if (omdbConfigured) {
        tasks.push(
          searchOmdbTitles(query).then((items) => {
            for (const m of items) {
              const key = `${m.title.toLowerCase()}|${m.year ?? ""}`;
              if (!infoSeen.has(key)) {
                infoResults.push(m);
                infoSeen.add(key);
              }
            }
          }).catch(() => {
          })
        );
      }
      tasks.push(
        searchWikipediaFilms(query).then((items) => {
          for (const m of items) {
            const key = `${m.title.toLowerCase()}|${m.year ?? ""}`;
            if (!infoSeen.has(key) && infoResults.length < 10) {
              infoResults.push(m);
              infoSeen.add(key);
            }
          }
        }).catch(() => {
        })
      );
    }
    await Promise.all(tasks);
    const payload = {
      query,
      filter,
      results: results.slice(0, 60),
      infoResults: infoResults.slice(0, 12),
      omdbConfigured,
      sources: { archive: archiveCount, wikimedia: wikimediaCount, info: infoResults.length }
    };
    res.json(payload);
  });
  app2.get("/api/subtitle/vtt", async (req, res) => {
    const raw = String(req.query.url || "");
    try {
      const parsed = new URL(raw);
      const allowedHosts = /* @__PURE__ */ new Set(["archive.org", "commons.wikimedia.org", "upload.wikimedia.org"]);
      const isArchiveSub = parsed.hostname.endsWith(".archive.org");
      if (parsed.protocol !== "https:" || !allowedHosts.has(parsed.hostname) && !isArchiveSub) {
        res.status(400).json({ error: "Subtitle host is not allowlisted." });
        return;
      }
      const upstream = await fetch(parsed.toString(), {
        headers: { "User-Agent": "EmpireMovies/1.0" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
      });
      if (!upstream.ok) {
        res.status(upstream.status).send("Subtitle unavailable");
        return;
      }
      const text = await upstream.text();
      const vtt = text.trimStart().startsWith("WEBVTT") ? text : `WEBVTT

${text.replace(/\r\n/g, "\n").replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")}`;
      res.setHeader("Content-Type", "text/vtt; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.send(vtt);
    } catch {
      res.status(400).send("Invalid subtitle URL");
    }
  });
  app2.get("/api/stream/archive/:id", async (req, res) => {
    try {
      const payload = await resolveArchiveStreams(req.params.id);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json(payload);
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : "Unable to resolve Internet Archive streams."
      });
    }
  });
  app2.get("/api/movie/:id", async (req, res) => {
    const rawId = String(req.params.id || "");
    try {
      if (rawId.startsWith("omdb:")) {
        const imdbId = rawId.slice("omdb:".length);
        const omdb2 = await fetchOmdbById(imdbId);
        if (!omdb2 || !omdb2.title) {
          res.status(404).json({ error: "Movie metadata not found via OMDb." });
          return;
        }
        const wp2 = await enrichFromWikipediaAndWikidata(omdb2.title, omdb2.year);
        const castList = omdb2.actors?.length ? omdb2.actors.map((name, idx) => ({ id: `omdb-cast-${idx}`, name, role: "Cast" })) : wp2.cast;
        const details2 = {
          id: `omdb:${imdbId}`,
          source: "omdb",
          sourceId: imdbId,
          availability: "info_only",
          title: omdb2.title,
          year: omdb2.year ?? null,
          decade: toDecade(omdb2.year),
          runtimeSec: omdb2.runtimeSec ?? wp2.runtimeSec ?? null,
          rating: omdb2.ratingNum ?? null,
          genres: omdb2.genres?.length ? omdb2.genres : wp2.genres,
          overview: omdb2.plot || wp2.summary || "Movie metadata and official watch links.",
          posterUrl: omdb2.posterUrl || wp2.posterUrl || null,
          backdropUrl: omdb2.posterUrl || wp2.posterUrl || null,
          director: omdb2.director || wp2.director || null,
          cast: castList,
          country: omdb2.country || wp2.country || null,
          language: omdb2.language || wp2.language || null,
          wikipediaUrl: wp2.wikipediaUrl ?? null,
          wikidataId: wp2.wikidataId ?? null,
          imdbId,
          ratings: omdb2.ratings,
          whereToWatch: buildWhereToWatchLinks(omdb2.title, omdb2.year, imdbId),
          streams: [],
          subtitles: [],
          externalUrl: `https://www.imdb.com/title/${imdbId}/`,
          related: CURATED_PUBLIC_DOMAIN.slice(0, 6),
          attribution: "Movie info & ratings from OMDb, Wikipedia & Wikidata. Links point to legal watch providers."
        };
        res.setHeader("Cache-Control", "public, max-age=600");
        res.json(details2);
        return;
      }
      if (rawId.startsWith("info:")) {
        const wikiTitle = decodeURIComponent(rawId.slice("info:".length));
        const cleanTitle = wikiTitle.replace(/\s*\((?:\d{4}\s+)?film\)\s*$/i, "").trim();
        const yearGuess = parseYear(wikiTitle);
        const [wp2, omdb2] = await Promise.all([
          enrichFromWikipediaAndWikidata(wikiTitle, yearGuess),
          fetchOptionalOmdb(cleanTitle, yearGuess)
        ]);
        const finalTitle = omdb2?.title || cleanTitle;
        const finalYear = omdb2?.year ?? yearGuess ?? wp2.year ?? null;
        const details2 = {
          id: rawId,
          source: "info",
          sourceId: wikiTitle,
          availability: "info_only",
          title: finalTitle,
          year: finalYear,
          decade: toDecade(finalYear),
          runtimeSec: omdb2?.runtimeSec ?? wp2.runtimeSec ?? null,
          rating: omdb2?.ratingNum ?? null,
          genres: omdb2?.genres?.length ? omdb2.genres : wp2.genres.length ? wp2.genres : ["Info & OTT"],
          overview: wp2.summary || omdb2?.plot || "Movie metadata and official watch links.",
          posterUrl: omdb2?.posterUrl || wp2.posterUrl || null,
          backdropUrl: omdb2?.posterUrl || wp2.posterUrl || null,
          director: omdb2?.director || wp2.director || null,
          cast: omdb2?.actors?.length ? omdb2.actors.map((name, idx) => ({ id: `omdb-cast-${idx}`, name, role: "Cast" })) : wp2.cast,
          country: omdb2?.country || wp2.country || null,
          language: omdb2?.language || wp2.language || null,
          wikipediaUrl: wp2.wikipediaUrl ?? null,
          wikidataId: wp2.wikidataId ?? null,
          imdbId: omdb2?.imdbId ?? null,
          ratings: omdb2?.ratings ?? null,
          whereToWatch: buildWhereToWatchLinks(finalTitle, finalYear, omdb2?.imdbId),
          streams: [],
          subtitles: [],
          externalUrl: wp2.wikipediaUrl ?? null,
          related: CURATED_PUBLIC_DOMAIN.slice(0, 6),
          attribution: "Movie info from Wikipedia & Wikidata (plus OMDb ratings when configured). Links point to legal watch providers."
        };
        res.setHeader("Cache-Control", "public, max-age=600");
        res.json(details2);
        return;
      }
      const seed = CURATED_PUBLIC_DOMAIN.find((m) => m.id === rawId || m.sourceId === rawId);
      if (seed && seed.directStreams) {
        const [wp2, omdb2] = await Promise.all([
          enrichFromWikipediaAndWikidata(seed.title, seed.year),
          fetchOptionalOmdb(seed.title, seed.year)
        ]);
        const details2 = {
          ...seed,
          overview: wp2.summary || seed.overview,
          cast: wp2.cast,
          director: wp2.director || "Blender Institute",
          genres: wp2.genres.length ? wp2.genres : seed.genres,
          country: wp2.country ?? null,
          language: wp2.language ?? null,
          wikipediaUrl: wp2.wikipediaUrl ?? null,
          wikidataId: wp2.wikidataId ?? null,
          ratings: omdb2?.ratings ?? null,
          rating: omdb2?.ratingNum ?? seed.rating,
          streams: seed.directStreams,
          subtitles: [],
          externalUrl: "https://studio.blender.org/films/",
          related: CURATED_PUBLIC_DOMAIN.filter((m) => m.id !== seed.id).slice(0, 8),
          attribution: "Creative Commons film by Blender Foundation. Metadata enriched via Wikipedia/Wikidata."
        };
        res.json(details2);
        return;
      }
      if (rawId.startsWith("wikimedia:")) {
        const base = await resolveWikimediaDetails(rawId.slice("wikimedia:".length));
        const wp2 = await enrichFromWikipediaAndWikidata(base.title, base.year);
        res.json({
          ...base,
          overview: wp2.summary || base.overview,
          director: wp2.director || base.director,
          cast: wp2.cast,
          wikipediaUrl: wp2.wikipediaUrl ?? null,
          wikidataId: wp2.wikidataId ?? null
        });
        return;
      }
      const archiveId = rawId.startsWith("archive:") ? rawId.slice("archive:".length) : rawId;
      const resolved = await resolveArchiveStreams(archiveId);
      const titleForLookup = seed?.title || resolved.title;
      const yearForLookup = seed?.year ?? resolved.year;
      const [wp, omdb] = await Promise.all([
        enrichFromWikipediaAndWikidata(titleForLookup, yearForLookup),
        fetchOptionalOmdb(titleForLookup, yearForLookup)
      ]);
      const details = {
        id: `archive:${resolved.archiveId}`,
        source: "archive",
        sourceId: resolved.archiveId,
        archiveId: resolved.archiveId,
        availability: "watch_free",
        title: titleForLookup,
        year: yearForLookup,
        decade: seed?.decade ?? toDecade(yearForLookup),
        runtimeSec: seed?.runtimeSec ?? wp.runtimeSec ?? resolved.streams[0]?.durationSec ?? null,
        rating: omdb?.ratingNum ?? seed?.rating ?? null,
        genres: wp.genres.length ? wp.genres : seed?.genres ?? ["Classic", "Public Domain"],
        overview: wp.summary || resolved.description || seed?.overview || "Public domain film hosted on the Internet Archive.",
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
        attribution: "Streamed legitimately from the Internet Archive. Metadata enriched via Wikipedia & Wikidata."
      };
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json(details);
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : "Movie not found."
      });
    }
  });
}

// server/vercelEntry.ts
var app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));
registerMovieApiRoutes(app);
var vercelEntry_default = app;
export {
  vercelEntry_default as default
};
