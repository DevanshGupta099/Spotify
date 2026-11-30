import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import CoverImage from "./CoverImage";
import AudioVisualizer from "./AudioVisualizer";
import { GrChapterNext, GrChapterPrevious } from "react-icons/gr";
import {
  FaCheckCircle,
  FaClock,
  FaCompress,
  FaExpand,
  FaLaptop,
  FaMicrophoneAlt,
  FaPause,
  FaPlay,
  FaPlusCircle,
  FaRandom,
  FaRedo,
  FaSlidersH,
  FaTimes,
  FaTrash,
  FaVolumeMute,
  FaVolumeUp,
  FaWindowRestore,
} from "react-icons/fa";
import { MdDevices, MdQueueMusic, MdViewSidebar } from "react-icons/md";
import { formatDuration, syncMediaSession } from "../utils/media";

const VOLUME_KEY = "spotify_volume";
const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];
const SLEEP_OPTIONS = [0, 15, 30, 60];

const EQ_FREQS = ["60Hz", "150Hz", "400Hz", "1kHz", "2.4kHz", "15kHz"];
const EQ_PRESETS = {
  Flat: [0, 0, 0, 0, 0, 0],
  "Bass Boost": [6, 4, 1, 0, 1, 2],
  Electronic: [4, 3, 0, 2, 4, 5],
  Pop: [2, 3, 1, -1, 3, 4],
  Vocal: [-2, -1, 3, 5, 4, 1],
};

const Player = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    song,
    songs,
    queue,
    selectedSong,
    fetchSingleSong,
    isPlaying,
    setIsPlaying,
    playTrack,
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
    fullscreenPlayer,
    setFullscreenPlayer,
    miniPlayer,
    setMiniPlayer,
    setShortcutsOpen,
    progress,
    setProgress,
    duration,
    setDuration,
    audioRef,
    lyrics,
    visualizerMode,
    setVisualizerMode,
  } = SongData();

  const {
    user,
    isAuth,
    settings,
    updateSettings,
    toggleLike,
    addSongToPlaylist,
    recordRecentlyPlayed,
  } = UserData();

  const lastRecordedIdRef = useRef(null);
  const lastOpenedForIdRef = useRef(null);
  const eqRef = useRef(null);
  const plMenuRef = useRef(null);
  const deviceRef = useRef(null);

  const [volume, setVolume] = useState(() => {
    const saved = Number(localStorage.getItem(VOLUME_KEY));
    return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.85;
  });
  const [prevVolume, setPrevVolume] = useState(0.85);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [showQueue, setShowQueue] = useState(false);
  const [showEq, setShowEq] = useState(false);
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);
  const [showAddPlaylist, setShowAddPlaylist] = useState(false);

  const effectiveVolume = settings?.normalizeVolume ? volume * 0.82 : volume;

  useEffect(() => {
    const onOutside = (e) => {
      if (eqRef.current && !eqRef.current.contains(e.target)) setShowEq(false);
      if (deviceRef.current && !deviceRef.current.contains(e.target)) {
        setShowDeviceMenu(false);
      }
      if (plMenuRef.current && !plMenuRef.current.contains(e.target)) {
        setShowAddPlaylist(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useEffect(() => {
    if (!sleepMinutes) return;
    const timer = setTimeout(() => {
      setIsPlaying(false);
      setSleepMinutes(0);
      toast("Sleep timer ended — playback paused");
    }, sleepMinutes * 60 * 1000);
    return () => clearTimeout(timer);
  }, [sleepMinutes, setIsPlaying]);

  useEffect(() => {
    if (selectedSong && (!song || song._id !== selectedSong)) {
      fetchSingleSong(selectedSong);
    }
  }, [selectedSong, song, fetchSingleSong]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song?.audio?.url) return;

    audio.volume = effectiveVolume;
    audio.playbackRate = playbackRate;

    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [song?.audio?.url, isPlaying, effectiveVolume, playbackRate, audioRef]);

  useEffect(() => {
    if (!isPlaying || !song?._id) return;
    if (settings?.showNowPlayingOnPlay && lastOpenedForIdRef.current !== song._id) {
      lastOpenedForIdRef.current = song._id;
      setNowPlayingOpen(true);
    }
  }, [isPlaying, song?._id, settings?.showNowPlayingOnPlay, setNowPlayingOpen]);

  useEffect(() => {
    if (!isPlaying || !song?._id) return;
    if (String(song._id).startsWith("podcast-")) return;
    if (lastRecordedIdRef.current === song._id) return;

    lastRecordedIdRef.current = song._id;
    if (isAuth) {
      recordRecentlyPlayed(song._id);
    } else if (!String(song._id).startsWith("audius-")) {
      axios.post(`/api/song/${song._id}/play`).catch(() => {});
    }
  }, [isPlaying, song?._id, isAuth, recordRecentlyPlayed]);

  useEffect(() => {
    syncMediaSession(song, {
      onPlay: () => setIsPlaying(true),
      onPause: () => setIsPlaying(false),
      onPrev: prevMusic,
      onNext: nextMusic,
    });
  }, [song, setIsPlaying, prevMusic, nextMusic]);

  const resolvedDbId =
    song?.externalId && songs?.length
      ? songs.find((s) => s.externalId === song.externalId)?._id || song._id
      : song?._id;

  const toggleMute = () => {
    const nextVol = volume > 0 ? 0 : prevVolume || 0.8;
    if (volume > 0) setPrevVolume(volume);
    setVolume(nextVol);
    localStorage.setItem(VOLUME_KEY, String(nextVol));
    if (audioRef.current) {
      audioRef.current.volume = settings?.normalizeVolume ? nextVol * 0.82 : nextVol;
    }
  };

  const toggleMuteRef = useRef(toggleMute);
  useEffect(() => {
    toggleMuteRef.current = toggleMute;
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      if (settings?.keyboardShortcuts === false) return;
      const tag = e.target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        e.target?.isContentEditable
      ) {
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (!song) return;

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.key === "ArrowRight" && audioRef.current) {
        audioRef.current.currentTime = Math.min(
          duration || audioRef.current.duration || 0,
          audioRef.current.currentTime + 5
        );
      } else if (e.key === "ArrowLeft" && audioRef.current) {
        audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 5);
      } else if (e.shiftKey && e.key.toLowerCase() === "n") {
        nextMusic();
      } else if (e.shiftKey && e.key.toLowerCase() === "p") {
        prevMusic();
      } else if (e.key.toLowerCase() === "m") {
        toggleMuteRef.current();
      } else if (e.key.toLowerCase() === "s") {
        toggleShuffle();
      } else if (e.key.toLowerCase() === "r") {
        cycleRepeat();
      } else if (e.key.toLowerCase() === "l" && isAuth && !song.isPodcast) {
        toggleLike(resolvedDbId);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    song,
    resolvedDbId,
    duration,
    settings?.keyboardShortcuts,
    setIsPlaying,
    setShortcutsOpen,
    nextMusic,
    prevMusic,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    isAuth,
    audioRef,
  ]);

  const handlePlayPause = () => {
    if (!audioRef.current || !song?.audio?.url) return;
    setIsPlaying((prev) => !prev);
  };

  const handleVolumeChange = (e) => {
    const newVol = Number(e.target.value);
    setVolume(newVol);
    localStorage.setItem(VOLUME_KEY, String(newVol));
    if (newVol > 0) setPrevVolume(newVol);
    if (audioRef.current) {
      audioRef.current.volume = settings?.normalizeVolume ? newVol * 0.82 : newVol;
    }
  };

  const handleProgressChange = (e) => {
    const targetDur = duration || song?.duration || 0;
    if (!targetDur || !audioRef.current) return;
    const newTime = (Number(e.target.value) / 100) * targetDur;
    audioRef.current.currentTime = newTime;
    setProgress(newTime);
  };

  const handleEnded = () => {
    if (repeat === "one" && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }

    if (repeat === "off" && queue.length > 0) {
      const idx = queue.findIndex((item) => item._id === song?._id);
      if (idx === queue.length - 1 && !shuffle) {
        setIsPlaying(false);
        return;
      }
    }

    nextMusic();
  };

  if (!song) return null;

  const isLiked = Boolean(
    user?.likedSongs?.includes(resolvedDbId) || user?.likedSongs?.includes(song._id)
  );
  const displayDuration = duration || song.duration || 0;
  const percent = displayDuration ? Math.min(100, (progress / displayDuration) * 100) : 0;

  const currentIdx = queue.findIndex((item) => item._id === song._id);
  const upNextQueue =
    currentIdx !== -1 ? queue.slice(currentIdx + 1) : queue.filter((q) => q._id !== song._id);

  let activeLyricLine = "";
  if (lyrics?.syncedLines?.length) {
    for (const line of lyrics.syncedLines) {
      if (line.time <= progress + 0.35) activeLyricLine = line.text;
    }
  } else if (lyrics?.lines?.length) {
    activeLyricLine = lyrics.lines[0];
  }

  return (
    <>
      {/* FLOATING MINIPLAYER */}
      {miniPlayer && !fullscreenPlayer && (
        <div className="fixed bottom-24 right-4 z-[60] w-64 bg-[#181818]/95 backdrop-blur-md border border-white/15 rounded-2xl shadow-2xl p-3 flex items-center gap-3">
          <CoverImage
            src={song.thumbnail?.url}
            mirrors={song.thumbnail?.mirrors}
            alt={song.title}
            className="w-12 h-12 rounded-lg object-cover shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold truncate text-white">{song.title}</p>
            <p className="text-[11px] text-gray-400 truncate">{song.singer}</p>
          </div>
          <button
            onClick={handlePlayPause}
            aria-label={isPlaying ? "Pause miniplayer" : "Play miniplayer"}
            className="w-8 h-8 rounded-full bg-[#1ed760] text-black flex items-center justify-center shrink-0"
          >
            {isPlaying ? <FaPause size={11} /> : <FaPlay size={11} className="ml-0.5" />}
          </button>
          <button
            onClick={() => setMiniPlayer(false)}
            aria-label="Close miniplayer"
            className="text-gray-400 hover:text-white p-1"
          >
            <FaTimes size={11} />
          </button>
        </div>
      )}

      {/* FULLSCREEN IMMERSIVE PLAYER */}
      {fullscreenPlayer && (
        <div className="fixed inset-0 z-[75] bg-gradient-to-br from-[#281515] via-[#121212] to-black text-white flex flex-col justify-between p-6 md:p-10">
          <div className="flex items-center justify-between">
            <div className="text-xs uppercase tracking-widest text-gray-300 font-semibold">
              Playing from {song.album?.title || "Library"}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setVisualizerMode((v) => !v)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  visualizerMode ? "bg-[#1ed760] text-black" : "bg-white/10 hover:bg-white/20"
                }`}
              >
                {visualizerMode ? "Artwork" : "Canvas Visualizer"}
              </button>
              <button
                onClick={() => setFullscreenPlayer(false)}
                aria-label="Exit fullscreen player"
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition"
              >
                <FaCompress size={15} />
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-14 max-w-5xl mx-auto w-full my-auto">
            {visualizerMode ? (
              <AudioVisualizer
                song={song}
                isPlaying={isPlaying}
                className="w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 rounded-2xl shadow-2xl shrink-0"
              />
            ) : (
              <CoverImage
                src={song.thumbnail?.url}
                mirrors={song.thumbnail?.mirrors}
                alt={song.title}
                className="w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 rounded-2xl object-cover shadow-2xl shrink-0"
              />
            )}

            <div className="max-w-md w-full text-center md:text-left">
              <h1 className="text-3xl md:text-4xl font-extrabold mb-2">{song.title}</h1>
              <p className="text-lg text-gray-300 mb-6">{song.singer}</p>

              {activeLyricLine && (
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-[11px] uppercase tracking-wider text-[#1ed760] font-bold mb-1">
                    Live Lyrics
                  </p>
                  <p className="text-lg font-bold text-white leading-snug">
                    {activeLyricLine}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="max-w-3xl w-full mx-auto flex flex-col gap-3">
            <div className="flex items-center gap-3 text-xs text-gray-300">
              <span className="w-10 text-right tabular-nums">
                {formatDuration(progress)}
              </span>
              <input
                type="range"
                min="0"
                max="100"
                step="0.2"
                value={percent}
                onChange={handleProgressChange}
                className="spotify-range w-full h-1 rounded-full"
                style={{
                  background: `linear-gradient(to right, #1ed760 ${percent}%, rgba(255,255,255,0.25) ${percent}%)`,
                }}
              />
              <span className="w-10 tabular-nums">
                {formatDuration(displayDuration)}
              </span>
            </div>

            <div className="flex items-center justify-center gap-6">
              <button
                onClick={toggleShuffle}
                className={shuffle ? "text-[#1ed760]" : "text-gray-400 hover:text-white"}
              >
                <FaRandom size={18} />
              </button>
              <button onClick={prevMusic} className="text-white hover:scale-110 transition">
                <GrChapterPrevious size={20} />
              </button>
              <button
                onClick={handlePlayPause}
                className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition"
              >
                {isPlaying ? <FaPause size={18} /> : <FaPlay size={18} className="ml-0.5" />}
              </button>
              <button onClick={nextMusic} className="text-white hover:scale-110 transition">
                <GrChapterNext size={20} />
              </button>
              <button
                onClick={cycleRepeat}
                className={repeat !== "off" ? "text-[#1ed760]" : "text-gray-400 hover:text-white"}
              >
                <FaRedo size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="shrink-0 relative bg-black text-white px-3 md:px-4 py-2.5 border-t border-white/5 z-30">
        {song.audio?.url && (
          <audio
            ref={audioRef}
            src={song.audio.url}
            preload="metadata"
            onLoadStart={() => {
              setProgress(0);
              setDuration(song.duration || 0);
            }}
            onLoadedMetadata={(e) =>
              setDuration(e.currentTarget.duration || song.duration || 0)
            }
            onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime || 0)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={handleEnded}
          />
        )}

        {/* QUEUE DRAWER */}
        {showQueue && (
          <div className="absolute bottom-full right-3 md:right-4 mb-2 w-84 max-w-[calc(100vw-1.5rem)] max-h-[420px] bg-[#1e1e1e] border border-white/10 rounded-xl shadow-2xl z-50 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <h3 className="font-bold text-sm">Queue</h3>
              <div className="flex items-center gap-3">
                {queue.length > 1 && (
                  <button
                    onClick={clearQueue}
                    className="text-xs text-gray-400 hover:text-white transition"
                  >
                    Clear queue
                  </button>
                )}
                <button
                  onClick={() => setShowQueue(false)}
                  aria-label="Close queue"
                  className="text-gray-400 hover:text-white transition"
                >
                  <FaTimes />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-2 flex flex-col gap-2">
              <p className="px-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Now playing
              </p>
              <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-[#1ed760]/10">
                <CoverImage
                  src={song.thumbnail?.url}
                  mirrors={song.thumbnail?.mirrors}
                  alt={song.title}
                  className="w-9 h-9 rounded object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#1ed760]">
                    {song.title}
                  </p>
                  <p className="truncate text-[11px] text-gray-400">{song.singer}</p>
                </div>
              </div>

              <p className="px-2 pt-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Next up ({upNextQueue.length})
              </p>
              {upNextQueue.length === 0 ? (
                <p className="px-2 pb-3 text-xs text-gray-400">No upcoming tracks.</p>
              ) : (
                upNextQueue.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5"
                  >
                    <button
                      onClick={() => playTrack(item)}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                    >
                      <CoverImage
                        src={item.thumbnail?.url}
                        mirrors={item.thumbnail?.mirrors}
                        alt={item.title}
                        className="w-9 h-9 rounded object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-gray-400">
                          {item.singer}
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => removeFromQueue(item._id)}
                      aria-label={`Remove ${item.title} from queue`}
                      className="text-gray-500 hover:text-red-400 p-1"
                    >
                      <FaTrash size={11} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* QUICK EQUALIZER POPOVER */}
        {showEq && (
          <div
            ref={eqRef}
            className="absolute bottom-full right-3 md:right-12 mb-2 w-80 bg-[#1e1e1e] border border-white/10 rounded-xl shadow-2xl p-4 z-50"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">Equalizer & Audio</h3>
              <button
                onClick={() => navigate("/settings")}
                className="text-xs text-[#1ed760] hover:underline font-semibold"
              >
                All Settings
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {Object.keys(EQ_PRESETS).map((preset) => (
                <button
                  key={preset}
                  onClick={() =>
                    updateSettings(
                      { eqPreset: preset, eqBands: EQ_PRESETS[preset] },
                      true
                    )
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                    settings.eqPreset === preset
                      ? "bg-[#1ed760] text-black"
                      : "bg-white/10 text-gray-300 hover:bg-white/20"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-2 pt-2">
              {EQ_FREQS.map((freq, idx) => (
                <div key={freq} className="flex flex-col items-center gap-1">
                  <div className="h-20 flex items-center">
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      value={settings.eqBands?.[idx] ?? 0}
                      onChange={(e) => {
                        const next = [...(settings.eqBands || [0, 0, 0, 0, 0, 0])];
                        next[idx] = Number(e.target.value);
                        updateSettings({ eqPreset: "Custom", eqBands: next }, true);
                      }}
                      className="w-16 -rotate-90 accent-[#1ed760] cursor-pointer"
                    />
                  </div>
                  <span className="text-[10px] text-gray-400">{freq}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          {/* LEFT SONG INFO */}
          <div className="flex items-center gap-3 w-[30%] min-w-0">
            <CoverImage
              src={song.thumbnail?.url}
              mirrors={song.thumbnail?.mirrors}
              className="w-13 h-13 rounded-md shadow-lg object-cover shrink-0 cursor-pointer"
              alt={song.title}
            />
            <div className="min-w-0 hidden sm:block">
              <p
                onClick={() =>
                  song.album?._id
                    ? navigate(`/album/${song.album._id}`)
                    : toggleNowPlaying()
                }
                className="font-semibold text-sm truncate hover:underline cursor-pointer"
              >
                {song.title}
              </p>
              <button
                onClick={() =>
                  song.singer && navigate(`/artist/${encodeURIComponent(song.singer)}`)
                }
                className="text-xs text-gray-400 hover:text-white hover:underline truncate block text-left max-w-full"
              >
                {song.singer || song.description}
              </button>
            </div>

            {isAuth && !song.isPodcast && (
              <div className="flex items-center gap-1 shrink-0 relative" ref={plMenuRef}>
                <button
                  onClick={() => toggleLike(resolvedDbId)}
                  aria-label={isLiked ? "Unlike song" : "Like song"}
                  className={`p-1 transition ${
                    isLiked ? "text-[#1ed760]" : "text-gray-400 hover:text-white"
                  }`}
                >
                  {isLiked ? <FaCheckCircle size={15} /> : <FaPlusCircle size={15} />}
                </button>

                {user?.playlists?.length > 0 && (
                  <button
                    onClick={() => setShowAddPlaylist((p) => !p)}
                    title="Add to playlist"
                    className="hidden md:inline-flex text-gray-400 hover:text-white text-xs px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10"
                  >
                    + Playlist
                  </button>
                )}

                {showAddPlaylist && (
                  <div className="absolute bottom-9 left-0 bg-[#282828] border border-white/10 rounded-lg shadow-2xl w-44 z-50 overflow-hidden">
                    <p className="px-3 py-1.5 text-[11px] text-gray-400 border-b border-white/10">
                      Add to playlist
                    </p>
                    {user?.playlists?.map((pl) => (
                      <button
                        key={pl._id}
                        onClick={() => {
                          addSongToPlaylist(pl._id, resolvedDbId);
                          setShowAddPlaylist(false);
                        }}
                        className="block w-full text-left px-3 py-2 text-xs hover:bg-white/10 truncate"
                      >
                        {pl.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CENTER CONTROLS */}
          <div className="flex flex-col items-center gap-1.5 w-[44%] max-w-xl">
            <div className="flex items-center gap-4 md:gap-5">
              <button
                onClick={toggleShuffle}
                aria-label="Toggle shuffle"
                title={shuffle ? "Shuffle On" : "Shuffle Off"}
                className={`text-sm transition ${
                  shuffle ? "text-[#1ed760]" : "text-gray-400 hover:text-white"
                }`}
              >
                <FaRandom />
              </button>

              <button
                onClick={prevMusic}
                aria-label="Previous track"
                className="text-gray-300 hover:text-white hover:scale-110 transition cursor-pointer"
              >
                <GrChapterPrevious />
              </button>

              <button
                onClick={handlePlayPause}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="bg-white text-black rounded-full w-8 h-8 flex items-center justify-center transition hover:scale-105"
              >
                {isPlaying ? <FaPause size={13} /> : <FaPlay size={13} className="ml-0.5" />}
              </button>

              <button
                onClick={nextMusic}
                aria-label="Next track"
                className="text-gray-300 hover:text-white hover:scale-110 transition cursor-pointer"
              >
                <GrChapterNext />
              </button>

              <button
                onClick={cycleRepeat}
                aria-label={`Repeat mode: ${repeat}`}
                title={`Repeat: ${repeat}`}
                className={`relative text-sm transition ${
                  repeat !== "off"
                    ? "text-[#1ed760]"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <FaRedo />
                {repeat === "one" && (
                  <span className="absolute -top-1.5 -right-2 text-[9px] font-bold bg-[#1ed760] text-black rounded-full w-3.5 h-3.5 flex items-center justify-center">
                    1
                  </span>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 w-full text-[11px] text-gray-400 group/progress">
              <span className="w-9 text-right tabular-nums">
                {formatDuration(progress)}
              </span>
              <input
                type="range"
                min="0"
                max="100"
                step="0.2"
                value={percent}
                onChange={handleProgressChange}
                aria-label="Playback progress"
                className="spotify-range w-full h-1 rounded-full"
                style={{
                  background: `linear-gradient(to right, #1ed760 ${percent}%, rgba(255,255,255,0.22) ${percent}%)`,
                }}
              />
              <span className="w-9 tabular-nums">
                {formatDuration(displayDuration)}
              </span>
            </div>
          </div>

          {/* RIGHT CONTROLS */}
          <div className="flex items-center gap-2 md:gap-2.5 w-[26%] justify-end">
            <div className="hidden 2xl:flex items-end gap-[2px] h-4 mr-1">
              {[1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className={`w-[3px] bg-[#1ed760] rounded-full transition-all ${
                    isPlaying ? "animate-eq" : "h-1.5 opacity-40"
                  }`}
                  style={{ animationDelay: `${bar * 0.12}s` }}
                />
              ))}
            </div>

            <button
              onClick={toggleNowPlaying}
              aria-label="Toggle Now Playing sidebar"
              title="Now Playing View"
              className={`hidden xl:block text-lg transition ${
                nowPlayingOpen ? "text-[#1ed760]" : "text-gray-400 hover:text-white"
              }`}
            >
              <MdViewSidebar />
            </button>

            {!song.isPodcast && (
              <button
                onClick={() =>
                  navigate(location.pathname === "/lyrics" ? -1 : "/lyrics")
                }
                aria-label="Lyrics"
                title="Lyrics"
                className={`text-sm transition ${
                  location.pathname === "/lyrics"
                    ? "text-[#1ed760]"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <FaMicrophoneAlt />
              </button>
            )}

            <button
              onClick={() => setShowQueue((prev) => !prev)}
              aria-label="Toggle queue"
              title="Queue"
              className={`text-lg transition ${
                showQueue ? "text-[#1ed760]" : "text-gray-400 hover:text-white"
              }`}
            >
              <MdQueueMusic />
            </button>

            <button
              onClick={() => setShowEq((prev) => !prev)}
              aria-label="Equalizer"
              title="Equalizer"
              className={`hidden md:block text-sm transition ${
                showEq ? "text-[#1ed760]" : "text-gray-400 hover:text-white"
              }`}
            >
              <FaSlidersH />
            </button>

            <div ref={deviceRef} className="relative hidden md:flex items-center">
              <button
                onClick={() => setShowDeviceMenu((prev) => !prev)}
                aria-label="Playback device, speed & sleep timer"
                title="Devices, Speed & Sleep Timer"
                className={`text-base transition relative ${
                  showDeviceMenu || playbackRate !== 1 || sleepMinutes > 0
                    ? "text-[#1ed760]"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <MdDevices />
                {(playbackRate !== 1 || sleepMinutes > 0) && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#1ed760]" />
                )}
              </button>

              {showDeviceMenu && (
                <div className="absolute bottom-9 right-0 w-64 bg-[#1e1e1e] border border-white/10 rounded-xl shadow-2xl p-3.5 z-50 text-xs">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-white/10 mb-3">
                    <div className="w-8 h-8 rounded-lg bg-[#1ed760]/15 text-[#1ed760] flex items-center justify-center shrink-0">
                      <FaLaptop size={14} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-[#1ed760]">Current device</p>
                      <p className="text-[11px] text-gray-300 truncate">
                        This Web Browser ({settings?.streamingQuality || "auto"})
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                    Playback speed
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {SPEED_OPTIONS.map((rate) => (
                      <button
                        key={rate}
                        onClick={() => setPlaybackRate(rate)}
                        className={`px-2.5 py-1 rounded-full font-semibold transition ${
                          playbackRate === rate
                            ? "bg-[#1ed760] text-black"
                            : "bg-white/10 text-gray-200 hover:bg-white/20"
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>

                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                    <FaClock size={10} />
                    <span>Sleep timer</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SLEEP_OPTIONS.map((mins) => (
                      <button
                        key={mins}
                        onClick={() => {
                          setSleepMinutes(mins);
                          toast.success(
                            mins === 0 ? "Sleep timer cancelled" : `Sleep timer set for ${mins}m`
                          );
                        }}
                        className={`px-2.5 py-1 rounded-full font-semibold transition ${
                          sleepMinutes === mins
                            ? "bg-[#1ed760] text-black"
                            : "bg-white/10 text-gray-200 hover:bg-white/20"
                        }`}
                      >
                        {mins === 0 ? "Off" : `${mins}m`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={toggleMute}
              aria-label={volume === 0 ? "Unmute" : "Mute"}
              className="text-gray-300 hover:text-white transition"
            >
              {volume === 0 ? <FaVolumeMute /> : <FaVolumeUp />}
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={handleVolumeChange}
              aria-label="Volume"
              className="spotify-range hidden sm:block w-20 h-1 rounded-full"
              style={{
                background: `linear-gradient(to right, #ffffff ${volume * 100}%, rgba(255,255,255,0.22) ${volume * 100}%)`,
              }}
            />

            <button
              onClick={() => setMiniPlayer((prev) => !prev)}
              aria-label="Toggle miniplayer"
              title="Miniplayer"
              className={`hidden lg:block text-xs transition ${
                miniPlayer ? "text-[#1ed760]" : "text-gray-400 hover:text-white"
              }`}
            >
              <FaWindowRestore />
            </button>

            <button
              onClick={() => setFullscreenPlayer(true)}
              aria-label="Open fullscreen player"
              title="Fullscreen"
              className="hidden lg:block text-xs text-gray-400 hover:text-white transition"
            >
              <FaExpand />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
};

export default Player;
