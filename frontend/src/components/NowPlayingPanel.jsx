import React from "react";
import { useNavigate } from "react-router-dom";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import CoverImage from "./CoverImage";
import AudioVisualizer from "./AudioVisualizer";
import { formatDuration } from "../utils/media";
import {
  FaCheckCircle,
  FaCompressAlt,
  FaExpandAlt,
  FaMicrophoneAlt,
  FaPlay,
  FaPlusCircle,
  FaTimes,
  FaVideo,
} from "react-icons/fa";

const NowPlayingPanel = ({ expanded = false }) => {
  const navigate = useNavigate();
  const {
    song,
    songs,
    queue,
    playTrack,
    isPlaying,
    nowPlayingOpen,
    setNowPlayingOpen,
    nowPlayingExpanded,
    setNowPlayingExpanded,
    visualizerMode,
    setVisualizerMode,
    lyrics,
    lyricsLoading,
    progress,
  } = SongData();

  const { user, settings, isAuth, toggleLike, toggleFollowArtist, isArtistFollowed } =
    UserData();

  const toggleVisualizer = () => {
    setVisualizerMode((prev) => {
      const next = !prev;
      if (next && settings?.expandedViewOnVideo) {
        setNowPlayingExpanded(true);
      }
      return next;
    });
  };

  if (!song) return null;
  if (!expanded && (!nowPlayingOpen || nowPlayingExpanded)) return null;

  const resolvedDbId =
    song.externalId && songs?.length
      ? songs.find((s) => s.externalId === song.externalId)?._id || song._id
      : song._id;

  const isLiked = Boolean(
    user?.likedSongs?.includes(resolvedDbId) || user?.likedSongs?.includes(song._id)
  );
  const artistFollowed = isArtistFollowed(song.singer);

  const currentIdx = queue.findIndex((item) => item._id === song._id);
  const nextTrack =
    currentIdx !== -1 && queue.length > 1
      ? queue[(currentIdx + 1) % queue.length]
      : queue.find((item) => item._id !== song._id) || null;

  // Pick active synced lyric line or preview lines
  let activeLineIdx = -1;
  if (lyrics?.syncedLines?.length) {
    for (let i = 0; i < lyrics.syncedLines.length; i++) {
      if (lyrics.syncedLines[i].time <= progress + 0.35) {
        activeLineIdx = i;
      } else {
        break;
      }
    }
  }

  const previewLines = lyrics?.syncedLines?.length
    ? lyrics.syncedLines
        .slice(Math.max(0, activeLineIdx), Math.max(0, activeLineIdx) + 3)
        .map((l, idx) => ({ text: l.text, isActive: idx === 0 && activeLineIdx >= 0 }))
    : (lyrics?.lines || []).slice(0, 3).map((text, idx) => ({
        text,
        isActive: idx === 0,
      }));

  const relatedTracks = (songs || [])
    .filter(
      (s) =>
        s._id !== song._id &&
        (s.genre === song.genre || s.singer === song.singer)
    )
    .slice(0, 6);

  if (expanded) {
    return (
      <div className="flex-1 min-w-0 rounded-xl bg-gradient-to-b from-[#3f2014] via-[#1a1412] to-[#121212] border border-white/5 text-white overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => {
              if (song.album?._id) {
                setNowPlayingExpanded(false);
                navigate(`/album/${song.album._id}`);
              }
            }}
            className="text-base font-bold hover:underline"
          >
            {song.album?.title || "Now Playing"}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleVisualizer}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                visualizerMode
                  ? "bg-[#1ed760] text-black"
                  : "bg-black/40 hover:bg-black/60 text-white border border-white/10"
              }`}
            >
              <FaVideo size={12} />
              <span>{visualizerMode ? "Switch to cover" : "Switch to video"}</span>
            </button>

            <button
              onClick={() => setNowPlayingExpanded(false)}
              title="Minimize Now Playing view"
              aria-label="Minimize Now Playing view"
              className="p-2 rounded-full bg-black/35 hover:bg-black/60 text-gray-200 transition"
            >
              <FaCompressAlt size={13} />
            </button>
          </div>
        </div>

        <div className="max-w-xl mx-auto flex flex-col items-center">
          {visualizerMode ? (
            <AudioVisualizer
              song={song}
              isPlaying={isPlaying}
              className="w-full max-w-[440px] aspect-square rounded-2xl shadow-2xl mb-6"
            />
          ) : (
            <CoverImage
              src={song.thumbnail?.url}
              mirrors={song.thumbnail?.mirrors}
              alt={song.title}
              className="w-full max-w-[440px] aspect-square rounded-2xl object-cover shadow-2xl mb-6"
            />
          )}

          <div className="w-full max-w-[440px] flex items-center justify-between gap-4 mb-6">
            <div className="min-w-0">
              <h2 className="text-2xl font-extrabold truncate">{song.title}</h2>
              <button
                onClick={() => {
                  if (song.singer) {
                    setNowPlayingExpanded(false);
                    navigate(`/artist/${encodeURIComponent(song.singer)}`);
                  }
                }}
                className="text-sm text-gray-300 hover:underline truncate"
              >
                {song.singer || "Independent Artist"}
              </button>
            </div>

            {isAuth && !song.isPodcast && (
              <button
                onClick={() => toggleLike(resolvedDbId)}
                className={`p-2 transition ${
                  isLiked ? "text-[#1ed760]" : "text-gray-300 hover:text-white"
                }`}
                aria-label={isLiked ? "Unlike" : "Like"}
              >
                {isLiked ? <FaCheckCircle size={22} /> : <FaPlusCircle size={22} />}
              </button>
            )}
          </div>
        </div>

        {relatedTracks.length > 0 && (
          <section className="mt-6">
            <h3 className="text-lg font-bold mb-3">Related tracks & mixes</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {relatedTracks.map((rel) => (
                <button
                  key={rel._id}
                  onClick={() => playTrack(rel, relatedTracks)}
                  className="bg-[#181818]/90 hover:bg-[#242424] p-3 rounded-xl text-left transition group"
                >
                  <div className="relative mb-2">
                    <CoverImage
                      src={rel.thumbnail?.url}
                      mirrors={rel.thumbnail?.mirrors}
                      alt={rel.title}
                      className="w-full aspect-square rounded-lg object-cover"
                    />
                    <span className="absolute bottom-2 right-2 w-9 h-9 rounded-full bg-[#1ed760] text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-lg">
                      <FaPlay size={11} className="ml-0.5" />
                    </span>
                  </div>
                  <p className="text-xs font-semibold truncate text-white">
                    {rel.title}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    {rel.singer}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <aside className="w-[295px] xl:w-[330px] shrink-0 h-full bg-[#121212] rounded-xl hidden xl:flex flex-col overflow-hidden border border-white/5">
      {/* HEADER */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-white/5 shrink-0">
        <button
          onClick={() => {
            if (song.album?._id) navigate(`/album/${song.album._id}`);
          }}
          className="font-bold text-sm truncate hover:underline text-left"
        >
          {song.album?.title || "Now Playing"}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setNowPlayingExpanded(true)}
            aria-label="Expand Now Playing view"
            title="Expand Now Playing view"
            className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
          >
            <FaExpandAlt size={12} />
          </button>
          <button
            onClick={() => setNowPlayingOpen(false)}
            aria-label="Close Now Playing view"
            className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
          >
            <FaTimes size={13} />
          </button>
        </div>
      </div>

      {/* SCROLLABLE BODY */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        <div className="relative group">
          {visualizerMode ? (
            <AudioVisualizer song={song} isPlaying={isPlaying} />
          ) : (
            <CoverImage
              src={song.thumbnail?.url}
              mirrors={song.thumbnail?.mirrors}
              alt={song.title}
              className="w-full aspect-square rounded-xl object-cover shadow-2xl"
            />
          )}

          <button
            onClick={toggleVisualizer}
            className={`mt-2.5 w-full flex items-center justify-center gap-2 py-2 px-3 rounded-full text-xs font-semibold transition ${
              visualizerMode
                ? "bg-[#1ed760] text-black"
                : "bg-[#242424] hover:bg-[#303030] text-white"
            }`}
          >
            <FaVideo size={11} />
            <span>{visualizerMode ? "Switch to artwork" : "Switch to video"}</span>
          </button>
        </div>

        {/* TRACK TITLE & LIKE */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              onClick={() => song.album?._id && navigate(`/album/${song.album._id}`)}
              className="text-lg font-bold leading-snug truncate hover:underline cursor-pointer"
            >
              {song.title}
            </h3>
            <button
              onClick={() =>
                song.singer && navigate(`/artist/${encodeURIComponent(song.singer)}`)
              }
              className="text-sm text-gray-400 hover:text-white hover:underline truncate mt-0.5 block text-left"
            >
              {song.singer || "Independent Artist"}
            </button>
          </div>
          {isAuth && !song.isPodcast && (
            <button
              onClick={() => toggleLike(resolvedDbId)}
              aria-label={isLiked ? "Remove from Liked Songs" : "Add to Liked Songs"}
              className={`p-1.5 rounded-full transition shrink-0 ${
                isLiked ? "text-[#1ed760]" : "text-gray-400 hover:text-white"
              }`}
            >
              {isLiked ? <FaCheckCircle size={18} /> : <FaPlusCircle size={18} />}
            </button>
          )}
        </div>

        {/* LYRICS PREVIEW CARD (matches Spotify web player) */}
        {!song.isPodcast && (
          <div className="rounded-xl p-4 bg-gradient-to-br from-[#6d2828] to-[#3f1616] border border-white/10 shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <FaMicrophoneAlt size={11} />
                Lyrics preview
              </span>
              <button
                onClick={() => navigate("/lyrics")}
                className="px-2.5 py-1 rounded-full bg-black/30 hover:bg-black/50 text-[11px] font-bold text-white transition"
              >
                Show lyrics
              </button>
            </div>

            {lyricsLoading ? (
              <p className="text-xs text-white/70">Looking up lyrics...</p>
            ) : previewLines.length > 0 ? (
              <div className="flex flex-col gap-1">
                {previewLines.map((line, i) => (
                  <p
                    key={`${line.text}-${i}`}
                    className={`text-sm font-bold leading-snug ${
                      line.isActive ? "text-white" : "text-white/65"
                    }`}
                  >
                    {line.text}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/75 leading-relaxed">
                {lyrics?.instrumental
                  ? "Instrumental track — enjoy the music."
                  : "Lyrics preview unavailable for this track. Open lyrics view for details."}
              </p>
            )}
          </div>
        )}

        {/* ABOUT THE ARTIST */}
        <div className="bg-[#1e1e1e] rounded-xl overflow-hidden border border-white/5">
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-300">
                About the artist
              </p>
              {isAuth && song.singer && !song.isPodcast && (
                <button
                  onClick={() =>
                    toggleFollowArtist({
                      name: song.singer,
                      image: song.thumbnail?.url || "",
                      genre: song.genre || "Music",
                    })
                  }
                  className={`px-3 py-1 rounded-full text-xs font-bold border transition ${
                    artistFollowed
                      ? "border-[#1ed760] text-[#1ed760] bg-[#1ed760]/10"
                      : "border-white/30 text-white hover:border-white hover:scale-105"
                  }`}
                >
                  {artistFollowed ? "Following" : "Follow"}
                </button>
              )}
            </div>

            <button
              onClick={() =>
                song.singer && navigate(`/artist/${encodeURIComponent(song.singer)}`)
              }
              className="text-sm font-bold text-white hover:underline block mb-1"
            >
              {song.singer || "Independent Artist"}
            </button>
            <p className="text-xs text-gray-400 line-clamp-3 leading-relaxed">
              {song.description || "Streaming free via Audius Open Audio API."}
            </p>
          </div>
        </div>

        {/* CREDITS */}
        <div className="bg-[#1e1e1e] rounded-xl p-4 border border-white/5">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-300 mb-2.5">
            Credits
          </p>
          <div className="flex flex-col gap-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Artist</span>
              <span className="font-semibold text-white truncate">
                {song.singer || "Independent"}
              </span>
            </div>
            {song.genre && (
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Genre</span>
                <span className="font-semibold text-white">{song.genre}</span>
              </div>
            )}
            {Number(song.duration) > 0 && (
              <div className="flex justify-between gap-2">
                <span className="text-gray-400">Duration</span>
                <span className="font-semibold text-white tabular-nums">
                  {formatDuration(song.duration)}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Source</span>
              <span className="font-semibold text-[#1ed760] capitalize">
                {song.source || "library"}
              </span>
            </div>
          </div>
        </div>

        {/* NEXT IN QUEUE */}
        {nextTrack && (
          <div className="bg-[#1e1e1e] rounded-xl p-4 border border-white/5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-300">
                Next in queue
              </p>
            </div>
            <button
              onClick={() => playTrack(nextTrack)}
              className="w-full flex items-center gap-3 p-2 -m-2 rounded-lg hover:bg-white/10 transition text-left group"
            >
              <div className="relative w-11 h-11 shrink-0">
                <CoverImage
                  src={nextTrack.thumbnail?.url}
                  mirrors={nextTrack.thumbnail?.mirrors}
                  alt={nextTrack.title}
                  className="w-11 h-11 rounded-md object-cover"
                />
                <div className="absolute inset-0 bg-black/50 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                  <FaPlay size={11} className="text-white" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">
                  {nextTrack.title}
                </p>
                <p className="text-xs text-gray-400 truncate">
                  {nextTrack.singer}
                </p>
              </div>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default NowPlayingPanel;
