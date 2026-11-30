import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import AlbumItem from "../components/AlbumItem";
import Footer from "../components/Footer";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import { extractDominantColor } from "../utils/color";
import { formatDuration, shuffleArray } from "../utils/media";
import {
  FaCheckCircle,
  FaPause,
  FaPlay,
  FaPlusCircle,
  FaRandom,
} from "react-icons/fa";
import { MdVerified } from "react-icons/md";

const Artist = () => {
  const { name } = useParams();
  const decodedName = decodeURIComponent(name || "");

  const { selectedSong, isPlaying, playTrack } = SongData();
  const { user, isAuth, toggleLike, toggleFollowArtist, isArtistFollowed } =
    UserData();

  const [artistState, setArtistState] = useState({
    key: "",
    localData: null,
    audiusArtist: null,
  });
  const [heroColor, setHeroColor] = useState("#1e3a5f");

  useEffect(() => {
    if (!decodedName) return;
    let active = true;
    Promise.all([
      axios
        .get(`/api/song/artist/${encodeURIComponent(decodedName)}`)
        .catch(() => ({ data: null })),
      axios
        .get("/api/discover/artist", { params: { name: decodedName } })
        .catch(() => ({ data: { artist: null } })),
    ]).then(([dbRes, audiusRes]) => {
      if (!active) return;
      setArtistState({
        key: decodedName,
        localData: dbRes.data,
        audiusArtist: audiusRes.data?.artist || null,
      });
    });
    return () => {
      active = false;
    };
  }, [decodedName]);

  const loading = Boolean(decodedName) && artistState.key !== decodedName;
  const localData = artistState.key === decodedName ? artistState.localData : null;
  const audiusArtist = artistState.key === decodedName ? artistState.audiusArtist : null;

  const avatarUrl =
    audiusArtist?.avatar || localData?.thumbnail?.url || "";
  const artistTitle = localData?.name || audiusArtist?.name || decodedName;
  const followed = isArtistFollowed(artistTitle);

  useEffect(() => {
    extractDominantColor(avatarUrl, artistTitle).then(setHeroColor);
  }, [avatarUrl, artistTitle]);

  const localTracks = localData?.tracks || [];
  const liveTracks = audiusArtist?.tracks || [];
  const combinedQueue = localTracks.length ? localTracks : liveTracks;

  const isArtistPlaying =
    isPlaying &&
    combinedQueue.some(
      (t) => t._id === selectedSong || `audius-${t.audiusId}` === selectedSong
    );

  return (
    <Layout>
      {loading ? (
        <div className="py-10 text-gray-400">Loading artist profile...</div>
      ) : (
        <div className="-mx-4 md:-mx-6 -mt-4 pb-8">
          {/* HERO BANNER */}
          <div
            className="px-4 md:px-6 pt-10 pb-6 flex flex-col md:flex-row md:items-end gap-6"
            style={{
              background: `linear-gradient(180deg, ${heroColor} 0%, rgba(18,18,18,0.75) 100%)`,
            }}
          >
            <CoverImage
              src={avatarUrl}
              mirrors={localData?.thumbnail?.mirrors || audiusArtist?.avatarMirrors || []}
              alt={artistTitle}
              className="w-40 h-40 md:w-48 md:h-48 rounded-full object-cover shadow-2xl border-2 border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white/90 mb-1">
                <MdVerified className="text-[#3b82f6]" size={18} />
                <span>Verified Artist</span>
              </div>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold truncate">
                {artistTitle}
              </h1>
              <p className="text-xs text-gray-200 mt-3">
                {localData?.genre || "Independent"} •{" "}
                {localData?.totalPlays || audiusArtist?.followerCount || 0}{" "}
                {localData?.totalPlays ? "catalog plays" : "Audius followers"}
              </p>
            </div>
          </div>

          {/* ACTION BAR */}
          <div className="px-4 md:px-6 py-5 flex flex-wrap items-center gap-4">
            <button
              onClick={() =>
                combinedQueue.length && playTrack(combinedQueue[0], combinedQueue)
              }
              disabled={!combinedQueue.length}
              aria-label="Play artist"
              className="w-14 h-14 rounded-full bg-[#1ed760] text-black flex items-center justify-center hover:scale-105 transition shadow-xl disabled:opacity-40"
            >
              {isArtistPlaying ? (
                <FaPause size={18} />
              ) : (
                <FaPlay size={18} className="ml-0.5" />
              )}
            </button>

            <button
              onClick={() => {
                if (!combinedQueue.length) return;
                const s = shuffleArray(combinedQueue);
                playTrack(s[0], s);
              }}
              disabled={!combinedQueue.length}
              title="Shuffle"
              className="p-3 rounded-full text-gray-300 hover:text-white hover:bg-white/10 transition disabled:opacity-40"
            >
              <FaRandom size={18} />
            </button>

            {isAuth && (
              <button
                onClick={() =>
                  toggleFollowArtist({
                    name: artistTitle,
                    image: avatarUrl,
                    genre: localData?.genre || "Music",
                    audiusId: audiusArtist?.audiusUserId || "",
                  })
                }
                className={`px-5 py-2 rounded-full text-xs font-bold border transition ${
                  followed
                    ? "border-[#1ed760] text-[#1ed760] bg-[#1ed760]/10"
                    : "border-white/30 text-white hover:border-white"
                }`}
              >
                {followed ? "Following" : "Follow"}
              </button>
            )}
          </div>

          <div className="px-4 md:px-6">
            {/* POPULAR TRACKS */}
            <section className="mb-8">
              <h2 className="text-xl font-bold mb-3">Popular</h2>
              {combinedQueue.length === 0 ? (
                <p className="text-sm text-gray-400">
                  No tracks available for this artist right now.
                </p>
              ) : (
                <div className="flex flex-col gap-1">
                  {combinedQueue.slice(0, 10).map((track, idx) => {
                    const tid = track._id || `audius-${track.audiusId}`;
                    const active = selectedSong === tid && isPlaying;
                    const liked = Boolean(user?.likedSongs?.includes(tid));
                    return (
                      <div
                        key={tid}
                        onClick={() => playTrack(track, combinedQueue)}
                        className="flex items-center justify-between gap-4 px-3 py-2 rounded-lg hover:bg-white/10 cursor-pointer transition group"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-5 text-center text-xs text-gray-400 group-hover:hidden">
                            {idx + 1}
                          </span>
                          <span className="w-5 text-center hidden group-hover:inline-flex items-center justify-center text-white">
                            {active ? <FaPause size={11} /> : <FaPlay size={11} />}
                          </span>
                          <CoverImage
                            src={track.thumbnail?.url}
                            mirrors={track.thumbnail?.mirrors}
                            alt={track.title}
                            className="w-10 h-10 rounded object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold truncate ${
                                active ? "text-[#1ed760]" : "text-white"
                              }`}
                            >
                              {track.title}
                            </p>
                            <p className="text-xs text-gray-400 truncate">
                              {track.genre}
                            </p>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-3 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isAuth && (
                            <button
                              onClick={() => toggleLike(tid)}
                              className={`p-1 ${
                                liked
                                  ? "text-[#1ed760]"
                                  : "text-gray-400 opacity-0 group-hover:opacity-100 hover:text-white"
                              }`}
                            >
                              {liked ? (
                                <FaCheckCircle size={14} />
                              ) : (
                                <FaPlusCircle size={14} />
                              )}
                            </button>
                          )}
                          <span className="text-xs text-gray-400 tabular-nums w-10 text-right">
                            {formatDuration(track.duration)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* DISCOGRAPHY */}
            {localData?.albums?.length > 0 && (
              <section className="mb-8">
                <h2 className="text-xl font-bold mb-3">Discography</h2>
                <div className="flex gap-4 overflow-x-auto no-scrollbar">
                  {localData.albums.map((alb) => (
                    <AlbumItem
                      key={alb._id}
                      id={alb._id}
                      image={alb.thumbnail?.url}
                      mirrors={alb.thumbnail?.mirrors}
                      name={alb.title}
                      artist={alb.artist}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* ABOUT */}
            {audiusArtist?.bio && (
              <section className="mb-6 bg-[#181818] p-5 rounded-xl border border-white/5 max-w-2xl">
                <h2 className="text-lg font-bold mb-2">About</h2>
                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                  {audiusArtist.bio}
                </p>
              </section>
            )}

            <Footer />
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Artist;
