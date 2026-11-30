import axios from "axios";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";

const SongContext = createContext();

export const SongProvider = ({ children }) => {
  const [songs, setSongs] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(false);
  const [songLoading, setSongLoading] = useState(true);

  const [queue, setQueue] = useState([]);
  const [selectedSong, setSelectedSong] = useState(null);
  const [song, setSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("off"); // "off" | "all" | "one"

  // Shared player UI & live telemetry state
  const [nowPlayingOpen, setNowPlayingOpen] = useState(true);
  const [nowPlayingExpanded, setNowPlayingExpanded] = useState(false);
  const [visualizerMode, setVisualizerMode] = useState(false);
  const [fullscreenPlayer, setFullscreenPlayer] = useState(false);
  const [miniPlayer, setMiniPlayer] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);

  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  const [lyricsState, setLyricsState] = useState({
    key: "",
    data: {
      found: false,
      synced: false,
      syncedLines: [],
      lines: [],
      plainLyrics: "",
    },
    done: true,
  });

  const toggleNowPlaying = useCallback(() => {
    setNowPlayingOpen((prev) => !prev);
  }, []);

  const [albumSong, setAlbumSong] = useState([]);
  const [albumData, setAlbumData] = useState(null);
  const [albumLoading, setAlbumLoading] = useState(false);

  const fetchSongs = useCallback(async (params = {}) => {
    try {
      const { data } = await axios.get("/api/song/all", { params });
      if (!params.search && !params.genre && !params.album) {
        setSongs(data);
        setQueue((prev) => (prev.length === 0 ? data : prev));
        setSelectedSong((prev) => prev || (data[0]?._id ?? null));
        setSong((prev) => prev || (data[0] ?? null));
      }
      return data;
    } catch (error) {
      console.error("Failed to fetch songs:", error);
      return [];
    } finally {
      setSongLoading(false);
    }
  }, []);

  const fetchAlbums = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/song/album/all");
      setAlbums(data);
      return data;
    } catch (error) {
      console.error("Failed to fetch albums:", error);
      return [];
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [songsRes, albumsRes] = await Promise.all([
          axios.get("/api/song/all"),
          axios.get("/api/song/album/all"),
        ]);
        if (!active) return;

        const fetchedSongs = songsRes.data || [];
        setSongs(fetchedSongs);
        setAlbums(albumsRes.data || []);
        setQueue((prev) => (prev.length === 0 ? fetchedSongs : prev));
        if (fetchedSongs.length > 0) {
          setSelectedSong((prev) => prev || fetchedSongs[0]._id);
          setSong((prev) => prev || fetchedSongs[0]);
        }
      } catch (error) {
        console.error("Initial catalog load failed:", error);
      } finally {
        if (active) setSongLoading(false);
      }
    })();

    const onCatalogUpdated = () => {
      fetchSongs();
      fetchAlbums();
    };
    window.addEventListener("spotify:catalog-updated", onCatalogUpdated);

    return () => {
      active = false;
      window.removeEventListener("spotify:catalog-updated", onCatalogUpdated);
    };
  }, [fetchSongs, fetchAlbums]);

  const lyricsKey =
    song?.title && !song?.isPodcast
      ? `${song.title}::${song.singer || ""}`
      : "";

  // Auto-fetch real lyrics via LRCLIB whenever the active track changes
  useEffect(() => {
    if (!lyricsKey || !song?.title) return;

    let active = true;
    axios
      .get("/api/discover/lyrics", {
        params: { title: song.title, artist: song.singer || "" },
      })
      .then(({ data }) => {
        if (active) {
          setLyricsState({
            key: lyricsKey,
            data: data || { found: false, syncedLines: [], lines: [] },
            done: true,
          });
        }
      })
      .catch(() => {
        if (active) {
          setLyricsState({
            key: lyricsKey,
            data: { found: false, syncedLines: [], lines: [] },
            done: true,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [lyricsKey, song?.title, song?.singer]);

  const lyrics =
    lyricsKey && lyricsState.key === lyricsKey
      ? lyricsState.data
      : { found: false, synced: false, syncedLines: [], lines: [], plainLyrics: "" };
  const lyricsLoading = Boolean(lyricsKey) && lyricsState.key !== lyricsKey;

  const seekTo = useCallback((seconds) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Number(seconds) || 0);
    audio.currentTime = clamped;
    setProgress(clamped);
  }, []);

  const fetchSingleSong = useCallback(
    async (idOverride) => {
      const targetId = idOverride || selectedSong;
      if (!targetId) return null;

      const localMatch =
        queue.find((s) => s._id === targetId) ||
        songs.find((s) => s._id === targetId);
      if (localMatch) {
        setSong(localMatch);
        return localMatch;
      }

      if (
        String(targetId).startsWith("audius-") ||
        String(targetId).startsWith("podcast-")
      ) {
        return null;
      }

      try {
        const { data } = await axios.get(`/api/song/single/${targetId}`);
        setSong(data);
        return data;
      } catch (error) {
        console.error("Failed to fetch song:", error);
        return null;
      }
    },
    [selectedSong, queue, songs]
  );

  const playTrack = useCallback(
    (trackOrId, trackList = null) => {
      let targetTrack = null;

      if (typeof trackOrId === "string") {
        targetTrack =
          trackList?.find((t) => t._id === trackOrId) ||
          queue.find((t) => t._id === trackOrId) ||
          songs.find((t) => t._id === trackOrId);
      } else if (trackOrId && typeof trackOrId === "object") {
        targetTrack = trackOrId;
      }

      if (!targetTrack) {
        if (typeof trackOrId === "string") {
          setSelectedSong(trackOrId);
          setIsPlaying(true);
        }
        return;
      }

      const trackId = targetTrack._id || `audius-${targetTrack.audiusId}`;
      const normalized = { ...targetTrack, _id: trackId };

      if (Array.isArray(trackList) && trackList.length > 0) {
        setQueue(
          trackList.map((t) => ({
            ...t,
            _id: t._id || `audius-${t.audiusId}`,
          }))
        );
      } else if (!queue.some((q) => q._id === trackId)) {
        setQueue((prev) => [normalized, ...prev]);
      }

      if (selectedSong === trackId) {
        setIsPlaying((prev) => !prev);
      } else {
        setSelectedSong(trackId);
        setSong(normalized);
        setIsPlaying(true);
      }
    },
    [queue, songs, selectedSong]
  );

  const addToQueue = useCallback((track) => {
    if (!track) return;
    const trackId = track._id || `audius-${track.audiusId}`;
    const normalized = { ...track, _id: trackId };

    setQueue((prev) => {
      if (prev.some((q) => q._id === trackId)) {
        toast("Already in queue");
        return prev;
      }
      toast.success(`Added "${normalized.title}" to queue`);
      return [...prev, normalized];
    });
  }, []);

  const removeFromQueue = useCallback((id) => {
    setQueue((prev) => prev.filter((item) => item._id !== id));
  }, []);

  const clearQueue = useCallback(() => {
    setQueue((prev) => (song ? prev.filter((item) => item._id === song._id) : []));
  }, [song]);

  const activeList = queue.length > 0 ? queue : songs;

  const index = useMemo(() => {
    if (!selectedSong || !activeList.length) return 0;
    const found = activeList.findIndex((s) => s._id === selectedSong);
    return found !== -1 ? found : 0;
  }, [selectedSong, activeList]);

  const nextMusic = useCallback(() => {
    if (!activeList.length) return;

    let nextIdx;
    if (shuffle && activeList.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * activeList.length);
      } while (nextIdx === index);
    } else {
      nextIdx = index === activeList.length - 1 ? 0 : index + 1;
    }

    const nextTrack = activeList[nextIdx];
    setSelectedSong(nextTrack._id);
    setSong(nextTrack);
    setIsPlaying(true);
  }, [activeList, index, shuffle]);

  const prevMusic = useCallback(() => {
    if (!activeList.length) return;

    const prevIdx = index === 0 ? activeList.length - 1 : index - 1;
    const prevTrack = activeList[prevIdx];
    setSelectedSong(prevTrack._id);
    setSong(prevTrack);
    setIsPlaying(true);
  }, [activeList, index]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === "off" ? "all" : prev === "all" ? "one" : "off"));
  }, []);

  const fetchAlbumSong = useCallback(async (id) => {
    setAlbumLoading(true);
    try {
      const { data } = await axios.get(`/api/song/album/${id}`);
      setAlbumSong(data.songs || []);
      setAlbumData(data.album || null);
      return data;
    } catch (error) {
      setAlbumSong([]);
      setAlbumData(null);
      console.error("Failed to fetch album:", error);
      return null;
    } finally {
      setAlbumLoading(false);
    }
  }, []);

  async function addAlbum(formData) {
    setLoading(true);
    try {
      const { data } = await axios.post("/api/song/album/new", formData);
      toast.success(data.message);
      await fetchAlbums();
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Album upload failed");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function updateAlbum(id, formDataOrPayload) {
    setLoading(true);
    try {
      const { data } = await axios.put(`/api/song/album/${id}`, formDataOrPayload);
      toast.success(data.message);
      await Promise.all([fetchAlbums(), fetchSongs()]);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Album update failed");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function deleteAlbum(id) {
    setLoading(true);
    try {
      const { data } = await axios.delete(`/api/song/album/${id}`);
      toast.success(data.message);
      await Promise.all([fetchAlbums(), fetchSongs()]);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Album delete failed");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function addSong(formData) {
    setLoading(true);
    try {
      const { data } = await axios.post("/api/song/new", formData);
      toast.success(data.message);
      await fetchSongs();
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Song upload failed");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function updateSong(id, payload) {
    setLoading(true);
    try {
      const { data } = await axios.put(`/api/song/${id}`, payload);
      toast.success(data.message);
      await fetchSongs();
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Song update failed");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function addThumbnail(id, formData) {
    setLoading(true);
    try {
      const { data } = await axios.post(`/api/song/${id}`, formData);
      toast.success(data.message);
      await fetchSongs();
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Thumbnail upload failed");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function deleteSong(id) {
    try {
      const { data } = await axios.delete(`/api/song/${id}`);
      toast.success(data.message);
      setQueue((prev) => prev.filter((item) => item._id !== id));
      await fetchSongs();
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
      return false;
    }
  }

  async function syncAudiusCatalog(options = {}) {
    setLoading(true);
    try {
      const { data } = await axios.post("/api/discover/sync", options);
      toast.success(data.message);
      await Promise.all([fetchAlbums(), fetchSongs()]);
      return data;
    } catch (error) {
      toast.error(error.response?.data?.message || "Audius sync failed");
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function importAudiusTrack(audiusId, albumId = null) {
    try {
      const { data } = await axios.post("/api/discover/import", {
        audiusId,
        albumId,
      });
      toast.success(data.message);
      await Promise.all([fetchAlbums(), fetchSongs()]);
      return data.song;
    } catch (error) {
      toast.error(error.response?.data?.message || "Import failed");
      return null;
    }
  }

  return (
    <SongContext.Provider
      value={{
        songs,
        albums,
        queue,
        fetchSongs,
        fetchAlbums,
        addAlbum,
        updateAlbum,
        deleteAlbum,
        addSong,
        updateSong,
        addThumbnail,
        deleteSong,
        syncAudiusCatalog,
        importAudiusTrack,
        loading,
        songLoading,
        selectedSong,
        setSelectedSong,
        fetchSingleSong,
        song,
        setSong,
        isPlaying,
        setIsPlaying,
        playTrack,
        addToQueue,
        removeFromQueue,
        clearQueue,
        nextMusic,
        prevMusic,
        shuffle,
        toggleShuffle,
        repeat,
        cycleRepeat,
        nowPlayingOpen,
        setNowPlayingOpen,
        toggleNowPlaying,
        nowPlayingExpanded,
        setNowPlayingExpanded,
        visualizerMode,
        setVisualizerMode,
        fullscreenPlayer,
        setFullscreenPlayer,
        miniPlayer,
        setMiniPlayer,
        shortcutsOpen,
        setShortcutsOpen,
        createPlaylistOpen,
        setCreatePlaylistOpen,
        progress,
        setProgress,
        duration,
        setDuration,
        seekTo,
        audioRef,
        lyrics,
        lyricsLoading,
        fetchAlbumSong,
        albumSong,
        albumData,
        albumLoading,
      }}
    >
      {children}
    </SongContext.Provider>
  );
};

export const SongData = () => useContext(SongContext);
