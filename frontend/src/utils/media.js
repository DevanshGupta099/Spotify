export const DEFAULT_COVER = "/default-cover.svg";

export const RECENT_SEARCHES_KEY = "spotify_recent_searches";

export const DEFAULT_USER_SETTINGS = {
  compactLibrary: false,
  showNowPlayingOnPlay: true,
  keyboardShortcuts: true,
  streamingQuality: "auto",
  normalizeVolume: false,
  eqPreset: "Flat",
  eqBands: [0, 0, 0, 0, 0, 0],
  language: "English (United Kingdom)",
  expandedViewOnVideo: false,
  showActivity: true,
  publicPlaylists: true,
};

export const loadRecentSearchEntries = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) =>
      typeof item === "string"
        ? {
            id: `q-${item}`,
            title: item,
            subtitle: "Search query",
            type: "query",
            query: item,
          }
        : item
    );
  } catch {
    return [];
  }
};

export const saveRecentSearchEntry = (entry) => {
  if (!entry?.title?.trim()) return [];
  const prev = loadRecentSearchEntries();
  const next = [
    entry,
    ...prev.filter((item) => item.id !== entry.id && item.title !== entry.title),
  ].slice(0, 7);
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("spotify:recent-searches-updated"));
  return next;
};

export const getCoverUrl = (url) => {
  if (!url || typeof url !== "string") return DEFAULT_COVER;
  return url;
};

export const formatDuration = (seconds) => {
  const total = Number(seconds);
  if (!Number.isFinite(total) || total <= 0) return "0:00";
  const mins = Math.floor(total / 60);
  const secs = Math.floor(total % 60)
    .toString()
    .padStart(2, "0");
  return `${mins}:${secs}`;
};

export const formatTotalDuration = (tracks = []) => {
  const totalSecs = tracks.reduce((sum, t) => sum + (Number(t?.duration) || 0), 0);
  if (totalSecs <= 0) return "";
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = Math.floor(totalSecs % 60);
  if (hrs > 0) return `about ${hrs} hr ${mins} min`;
  if (mins > 0) return `${mins} min ${secs} sec`;
  return `${secs} sec`;
};

export const formatRelativeDate = (dateInput) => {
  if (!dateInput) return "Recently";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "Recently";

  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  const weeks = Math.floor(diffDays / 7);
  if (weeks < 5) return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const formatDateGroupLabel = (dateInput) => {
  if (!dateInput) return "Earlier";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "Earlier";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today - target) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};

/**
 * Return a uniformly shuffled copy of an array using Fisher-Yates.
 */
export const shuffleArray = (items) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/**
 * Sync active track metadata and transport handlers to browser Media Session API.
 */
export const syncMediaSession = (song, { onPlay, onPause, onPrev, onNext }) => {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !song) {
    return;
  }

  const session = navigator.mediaSession;
  if (typeof window !== "undefined" && "MediaMetadata" in window) {
    session.metadata = new window.MediaMetadata({
      title: song.title || "Unknown Track",
      artist: song.singer || "Unknown Artist",
      album: song.album?.title || "Spotify",
      artwork: [
        {
          src: getCoverUrl(song.thumbnail?.url),
          sizes: "480x480",
          type: "image/jpeg",
        },
      ],
    });
  }

  session.setActionHandler("play", onPlay);
  session.setActionHandler("pause", onPause);
  session.setActionHandler("previoustrack", onPrev);
  session.setActionHandler("nexttrack", onNext);
};
