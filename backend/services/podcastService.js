import net from "net";

const ITUNES_SEARCH_URL = "https://itunes.apple.com/search";

const DEFAULT_PODCAST_TOPICS = {
  all: "music technology design",
  music: "music production songwriting",
  technology: "software engineering technology",
  comedy: "comedy culture",
  business: "startups entrepreneurship",
  science: "science astronomy",
};

const decodeEntities = (str = "") =>
  str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const parseDurationString = (raw = "") => {
  const trimmed = String(raw).trim();
  if (!trimmed) return 0;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const parts = trimmed.split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
};

const isPublicHttpUrl = (rawUrl) => {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (!["http:", "https:"].includes(parsed.protocol)) return false;

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }

  if (net.isIP(host)) {
    if (
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
  }

  return true;
};

/**
 * Search public podcasts via the open iTunes Search API.
 */
export const searchPodcasts = async ({
  query = "",
  category = "all",
  limit = 16,
} = {}) => {
  const term =
    query.trim() ||
    DEFAULT_PODCAST_TOPICS[category.toLowerCase()] ||
    DEFAULT_PODCAST_TOPICS.all;

  const url = new URL(ITUNES_SEARCH_URL);
  url.searchParams.set("media", "podcast");
  url.searchParams.set("entity", "podcast");
  url.searchParams.set("term", term);
  url.searchParams.set("limit", String(Math.min(Math.max(Number(limit) || 16, 1), 30)));

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Podcast catalog returned HTTP ${res.status}`);
  }

  const payload = await res.json();
  const items = Array.isArray(payload?.results) ? payload.results : [];

  return items
    .filter((item) => item.collectionId && item.feedUrl)
    .map((item) => ({
      collectionId: String(item.collectionId),
      title: item.collectionName || item.trackName || "Untitled Show",
      author: item.artistName || "Podcast Creator",
      artwork: item.artworkUrl600 || item.artworkUrl100 || "",
      feedUrl: item.feedUrl,
      genre: item.primaryGenreName || "Podcast",
      episodeCount: Number(item.trackCount) || 0,
      releaseDate: item.releaseDate || "",
    }));
};

const extractTag = (block, tagName) => {
  const escaped = tagName.replace(":", "\\:");
  const match = block.match(
    new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, "i")
  );
  return match ? decodeEntities(match[1]) : "";
};

const extractAttr = (block, tagName, attrName) => {
  const escaped = tagName.replace(":", "\\:");
  const match = block.match(
    new RegExp(`<${escaped}[^>]*\\b${attrName}=["']([^"']+)["'][^>]*>`, "i")
  );
  return match ? match[1].trim() : "";
};

/**
 * Fetch and parse playable audio episodes from a podcast RSS feed URL.
 */
export const fetchPodcastEpisodes = async ({
  feedUrl,
  showTitle = "Podcast",
  showArtwork = "",
  limit = 20,
} = {}) => {
  if (!feedUrl || !isPublicHttpUrl(feedUrl)) {
    throw new Error("A valid public http/https RSS feedUrl is required");
  }

  const res = await fetch(feedUrl, {
    headers: {
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      "User-Agent": "SpotifyWebPlayer/1.0",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`RSS feed responded with HTTP ${res.status}`);
  }

  const xml = await res.text();
  const channelTitle = extractTag(xml.split("<item")[0] || "", "title") || showTitle;
  const channelDesc = extractTag(xml.split("<item")[0] || "", "description");
  const channelImg =
    extractAttr(xml.split("<item")[0] || "", "itunes:image", "href") || showArtwork;

  const itemBlocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const episodes = [];

  for (const block of itemBlocks) {
    if (episodes.length >= limit) break;
    const audioUrl = extractAttr(block, "enclosure", "url");
    if (!audioUrl || !isPublicHttpUrl(audioUrl)) continue;

    const title = extractTag(block, "title") || `Episode ${episodes.length + 1}`;
    const description =
      extractTag(block, "itunes:summary") ||
      extractTag(block, "description") ||
      channelDesc;
    const duration = parseDurationString(extractTag(block, "itunes:duration"));
    const pubDate = extractTag(block, "pubDate");
    const epArtwork =
      extractAttr(block, "itunes:image", "href") || channelImg || showArtwork;
    const guid = extractTag(block, "guid") || audioUrl;

    episodes.push({
      _id: `podcast-${Buffer.from(guid).toString("base64url").slice(0, 20)}`,
      title,
      singer: channelTitle,
      description,
      genre: "Podcast",
      duration,
      pubDate,
      isPodcast: true,
      thumbnail: { id: "", url: epArtwork, mirrors: [] },
      audio: { id: "", url: audioUrl },
      source: "podcast",
    });
  }

  return {
    show: {
      title: channelTitle,
      description: channelDesc,
      artwork: channelImg,
    },
    episodes,
  };
};
