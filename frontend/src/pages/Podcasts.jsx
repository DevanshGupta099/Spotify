import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import Footer from "../components/Footer";
import { SongData } from "../context/Song";
import { formatDuration } from "../utils/media";
import { FaArrowLeft, FaPause, FaPlay, FaPodcast, FaSearch } from "react-icons/fa";
import { MdQueueMusic } from "react-icons/md";

const CATEGORIES = ["All", "Music", "Technology", "Comedy", "Business", "Science"];

const Podcasts = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedSong, isPlaying, playTrack, addToQueue } = SongData();

  const initialFeed = searchParams.get("feedUrl") || "";
  const initialTitle = searchParams.get("title") || "";
  const initialArtwork = searchParams.get("artwork") || "";

  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  const [showState, setShowState] = useState({ key: "", items: [] });
  const [epState, setEpState] = useState({ feedUrl: "", items: [] });
  const [selectedShow, setSelectedShow] = useState(
    initialFeed
      ? { feedUrl: initialFeed, title: initialTitle, artwork: initialArtwork }
      : null
  );

  const activeSearchKey = `${category}::${submittedQuery}`;

  useEffect(() => {
    let active = true;
    axios
      .get("/api/discover/podcasts", {
        params: { q: submittedQuery, category: category.toLowerCase(), limit: 18 },
      })
      .then(({ data }) => {
        if (active) setShowState({ key: activeSearchKey, items: data.podcasts || [] });
      })
      .catch(() => {
        if (active) {
          toast.error("Could not load podcast directory");
          setShowState({ key: activeSearchKey, items: [] });
        }
      });
    return () => {
      active = false;
    };
  }, [activeSearchKey, category, submittedQuery]);

  const podcasts = showState.key === activeSearchKey ? showState.items : [];
  const loadingShows = showState.key !== activeSearchKey;

  const activeFeedUrl = selectedShow?.feedUrl || initialFeed;
  const activeShowTitle = selectedShow?.title || initialTitle;
  const activeShowArtwork = selectedShow?.artwork || initialArtwork;

  useEffect(() => {
    if (!activeFeedUrl) return;
    let active = true;
    axios
      .get("/api/discover/podcasts/episodes", {
        params: {
          feedUrl: activeFeedUrl,
          title: activeShowTitle,
          artwork: activeShowArtwork,
          limit: 20,
        },
      })
      .then(({ data }) => {
        if (active) setEpState({ feedUrl: activeFeedUrl, items: data.episodes || [] });
      })
      .catch((err) => {
        if (active) {
          toast.error(err?.response?.data?.message || "Failed to load podcast episodes");
          setEpState({ feedUrl: activeFeedUrl, items: [] });
        }
      });
    return () => {
      active = false;
    };
  }, [activeFeedUrl, activeShowTitle, activeShowArtwork]);

  const episodes =
    activeFeedUrl && epState.feedUrl === activeFeedUrl ? epState.items : [];
  const loadingEpisodes = Boolean(activeFeedUrl) && epState.feedUrl !== activeFeedUrl;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSelectedShow(null);
    setSearchParams({});
    setSubmittedQuery(query.trim());
  };

  return (
    <Layout>
      <div className="pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 text-[#1ed760] text-xs font-semibold uppercase tracking-wider mb-1">
              <FaPodcast />
              <span>Open iTunes &amp; RSS Podcast Feeds</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold">
              Podcasts &amp; Shows
            </h1>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center bg-[#242424] rounded-full px-4 py-2 gap-2 w-full sm:w-72"
          >
            <FaSearch className="text-gray-400 shrink-0" size={13} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search podcasts..."
              className="bg-transparent outline-none text-sm text-white w-full placeholder-gray-400"
            />
          </form>
        </div>

        {/* CATEGORY CHIPS */}
        {!selectedShow && !initialFeed && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-4 mb-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setCategory(cat);
                  setQuery("");
                  setSubmittedQuery("");
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  category === cat
                    ? "bg-white text-black"
                    : "bg-[#232323] text-gray-200 hover:bg-[#303030]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {activeFeedUrl ? (
          <section>
            <button
              onClick={() => {
                setSelectedShow(null);
                setSearchParams({});
              }}
              className="flex items-center gap-2 text-xs text-gray-300 hover:text-white mb-5 font-semibold"
            >
              <FaArrowLeft />
              <span>All Podcasts</span>
            </button>

            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5 bg-gradient-to-b from-teal-950/70 to-[#181818] p-5 rounded-2xl mb-6 border border-white/10">
              <CoverImage
                src={activeShowArtwork}
                alt={activeShowTitle}
                className="w-36 h-36 rounded-xl object-cover shadow-2xl shrink-0"
              />
              <div>
                <p className="text-xs uppercase tracking-wider text-gray-300 font-semibold">
                  Podcast Show
                </p>
                <h2 className="text-2xl md:text-4xl font-extrabold mt-1">
                  {activeShowTitle || "Podcast"}
                </h2>
                {selectedShow?.author && (
                  <p className="text-sm text-gray-300 mt-1">{selectedShow.author}</p>
                )}
              </div>
            </div>

            {loadingEpisodes ? (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-24 rounded-xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : episodes.length === 0 ? (
              <p className="text-sm text-gray-400">
                No playable audio episodes found in this RSS feed.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {episodes.map((ep) => {
                  const active = selectedSong === ep._id && isPlaying;
                  return (
                    <div
                      key={ep._id}
                      className="p-4 rounded-xl bg-[#181818] hover:bg-[#222] border border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <CoverImage
                          src={ep.thumbnail?.url}
                          alt={ep.title}
                          className="w-14 h-14 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <h3
                            className={`font-bold text-sm md:text-base ${
                              active ? "text-[#1ed760]" : "text-white"
                            }`}
                          >
                            {ep.title}
                          </h3>
                          <p className="text-xs text-gray-400 line-clamp-2 mt-1">
                            {ep.description}
                          </p>
                          <p className="text-[11px] text-gray-500 mt-1.5 tabular-nums">
                            {ep.duration > 0 ? formatDuration(ep.duration) : "Episode"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => addToQueue(ep)}
                          title="Add to queue"
                          className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10"
                        >
                          <MdQueueMusic size={18} />
                        </button>
                        <button
                          onClick={() => playTrack(ep, episodes)}
                          className="w-10 h-10 rounded-full bg-[#1ed760] text-black flex items-center justify-center hover:scale-105 transition"
                        >
                          {active ? (
                            <FaPause size={13} />
                          ) : (
                            <FaPlay size={13} className="ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : loadingShows ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-52 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {podcasts.map((pod) => (
              <button
                key={pod.collectionId}
                onClick={() => {
                  setSearchParams({
                    feedUrl: pod.feedUrl,
                    title: pod.title,
                    artwork: pod.artwork,
                  });
                  setSelectedShow(pod);
                }}
                className="bg-[#181818] hover:bg-[#242424] p-3 rounded-xl text-left transition group"
              >
                <CoverImage
                  src={pod.artwork}
                  alt={pod.title}
                  className="w-full aspect-square rounded-lg object-cover mb-2.5 group-hover:scale-105 transition"
                />
                <p className="text-sm font-semibold truncate">{pod.title}</p>
                <p className="text-xs text-gray-400 truncate mt-0.5">
                  {pod.author}
                </p>
              </button>
            ))}
          </div>
        )}

        <Footer />
      </div>
    </Layout>
  );
};

export default Podcasts;
