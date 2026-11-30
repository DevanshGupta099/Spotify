const LRCLIB_BASE = "https://lrclib.net/api";
const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_SIZE = 200;

const lyricsCache = new Map();

const cleanTrackTitle = (raw = "") =>
  raw
    .replace(/\s*\([^)]*(?:feat|ft|official|video|audio|lyric|remix|live|remaster)[^)]*\)/gi, "")
    .replace(/\s*\[[^\]]*\]/g, "")
    .replace(/\s*-\s*(?:remaster|live|radio edit|single version).*$/i, "")
    .trim();

const cleanArtistName = (raw = "") =>
  raw
    .split(/,|&|\bfeat\.?\b|\bft\.?\b/i)[0]
    .trim();

/**
 * Parse standard LRC timestamp lines ([mm:ss.xx] text) into sorted entries.
 */
export const parseLrc = (lrcText = "") => {
  if (!lrcText || typeof lrcText !== "string") return [];
  const lines = [];
  const pattern = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;

  for (const rawLine of lrcText.split(/\r?\n/)) {
    const match = rawLine.match(pattern);
    if (!match) continue;
    const minutes = Number(match[1]);
    const seconds = Number(match[2]);
    const millisRaw = (match[3] || "0").padEnd(3, "0").slice(0, 3);
    const millis = Number(millisRaw);
    const time = minutes * 60 + seconds + millis / 1000;
    const text = (match[4] || "").trim();
    if (text) {
      lines.push({ time: Number(time.toFixed(2)), text });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
};

const readFromCache = (key) => {
  const entry = lyricsCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    lyricsCache.delete(key);
    return null;
  }
  return entry.data;
};

const writeToCache = (key, data) => {
  if (lyricsCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = lyricsCache.keys().next().value;
    lyricsCache.delete(oldestKey);
  }
  lyricsCache.set(key, { ts: Date.now(), data });
};

const fetchLrclibJson = async (path, params) => {
  const url = new URL(`${LRCLIB_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "User-Agent": "SpotifyWebPlayer/1.0",
    },
    signal: AbortSignal.timeout(6500),
  });
  if (!res.ok) return null;
  return res.json();
};

const formatLyricsResponse = (record) => {
  if (!record) return null;
  const syncedLines = parseLrc(record.syncedLyrics || "");
  const plainLines = (record.plainLyrics || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!syncedLines.length && !plainLines.length && !record.instrumental) {
    return null;
  }

  return {
    found: true,
    instrumental: Boolean(record.instrumental),
    trackName: record.trackName || "",
    artistName: record.artistName || "",
    albumName: record.albumName || "",
    duration: Number(record.duration) || 0,
    synced: syncedLines.length > 0,
    syncedLines,
    plainLyrics: record.plainLyrics || "",
    lines: syncedLines.length
      ? syncedLines.map((l) => l.text)
      : plainLines,
    source: "lrclib",
  };
};

/**
 * Fetch synchronized or plain lyrics for a track using the open-source LRCLIB API.
 */
export const fetchTrackLyrics = async ({ title = "", artist = "" } = {}) => {
  const cleanTitle = cleanTrackTitle(title);
  const cleanArtist = cleanArtistName(artist);
  if (!cleanTitle) {
    return { found: false, synced: false, syncedLines: [], lines: [], plainLyrics: "" };
  }

  const cacheKey = `${cleanTitle.toLowerCase()}::${cleanArtist.toLowerCase()}`;
  const cached = readFromCache(cacheKey);
  if (cached) return cached;

  let formatted = null;

  try {
    if (cleanArtist) {
      const exact = await fetchLrclibJson("/get", {
        track_name: cleanTitle,
        artist_name: cleanArtist,
      });
      formatted = formatLyricsResponse(exact);
    }

    if (!formatted) {
      const q = cleanArtist ? `${cleanTitle} ${cleanArtist}` : cleanTitle;
      const results = await fetchLrclibJson("/search", { q });
      if (Array.isArray(results) && results.length > 0) {
        const best =
          results.find((r) => r.syncedLyrics) ||
          results.find((r) => r.plainLyrics) ||
          results[0];
        formatted = formatLyricsResponse(best);
      }
    }

    if (!formatted && cleanTitle !== title.trim()) {
      const fallbackResults = await fetchLrclibJson("/search", { q: cleanTitle });
      if (Array.isArray(fallbackResults) && fallbackResults.length > 0) {
        const best =
          fallbackResults.find((r) => r.syncedLyrics) || fallbackResults[0];
        formatted = formatLyricsResponse(best);
      }
    }
  } catch {
    formatted = null;
  }

  const output = formatted || {
    found: false,
    synced: false,
    syncedLines: [],
    lines: [],
    plainLyrics: "",
    source: "lrclib",
  };

  writeToCache(cacheKey, output);
  return output;
};
