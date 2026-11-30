import React, { useState } from "react";
import { assets } from "../assets/assets";
import { useLocation, useNavigate } from "react-router-dom";
import PlayListCard from "./PlayListCard";
import CoverImage from "./CoverImage";
import { UserData } from "../context/User";
import { SongData } from "../context/Song";
import {
  FaChevronLeft,
  FaChevronRight,
  FaCompass,
  FaHistory,
  FaPlus,
  FaSearch,
  FaShieldAlt,
  FaSortAmountDown,
  FaTimes,
  FaUser,
  FaVolumeUp,
} from "react-icons/fa";

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, settings } = UserData();
  const {
    albums,
    songs,
    selectedSong,
    isPlaying,
    setCreatePlaylistOpen,
  } = SongData();

  const [tab, setTab] = useState("all"); // "all" | "playlists" | "artists" | "albums"
  const [collapsed, setCollapsed] = useState(false);
  const [libSearchOpen, setLibSearchOpen] = useState(false);
  const [libSearch, setLibSearch] = useState("");
  const [sortBy, setSortBy] = useState("recents"); // "recents" | "alpha"

  const compact = Boolean(settings?.compactLibrary);
  const q = libSearch.trim().toLowerCase();

  let filteredAlbums = [...(albums || [])];
  if (q) {
    filteredAlbums = filteredAlbums.filter(
      (a) =>
        a.title?.toLowerCase().includes(q) ||
        a.artist?.toLowerCase().includes(q)
    );
  }
  if (sortBy === "alpha") {
    filteredAlbums.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  }

  let followedArtists = [...(user?.followedArtists || [])];
  if (q) {
    followedArtists = followedArtists.filter((a) =>
      a.name?.toLowerCase().includes(q)
    );
  }
  if (sortBy === "alpha") {
    followedArtists.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }

  return (
    <aside
      className={`${
        collapsed ? "w-[76px]" : "w-[270px] xl:w-[300px]"
      } shrink-0 h-full text-white hidden lg:flex flex-col transition-all duration-200`}
    >
      <div className="bg-[#121212] rounded-xl flex-1 flex flex-col overflow-hidden border border-white/5">
        {/* HEADER */}
        <div
          className={`p-3.5 pb-2.5 flex items-center ${
            collapsed ? "flex-col gap-2.5" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setCollapsed((prev) => !prev)}
              title={collapsed ? "Expand Your Library" : "Collapse Your Library"}
              aria-label={collapsed ? "Expand Your Library" : "Collapse Your Library"}
              className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition shrink-0"
            >
              <img src={assets.stack_icon} alt="" className="w-5 opacity-85" />
            </button>

            {!collapsed && (
              <button
                onClick={() => navigate("/my-playlists")}
                className="font-bold text-sm text-gray-200 hover:text-white transition truncate flex items-center gap-1.5"
              >
                <span>Your Library</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCreatePlaylistOpen(true)}
              title="Create playlist"
              aria-label="Create playlist"
              className={`flex items-center gap-1.5 ${
                collapsed ? "w-9 h-9 justify-center" : "px-3 py-1.5"
              } rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] text-xs font-semibold text-gray-200 transition`}
            >
              <FaPlus size={11} />
              {!collapsed && <span>Create</span>}
            </button>

            {!collapsed && (
              <button
                onClick={() => setCollapsed(true)}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
              >
                <FaChevronLeft size={11} />
              </button>
            )}
            {collapsed && (
              <button
                onClick={() => setCollapsed(false)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
              >
                <FaChevronRight size={11} />
              </button>
            )}
          </div>
        </div>

        {/* FILTER CHIPS */}
        {!collapsed && (
          <div className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {tab !== "all" && (
              <button
                onClick={() => setTab("all")}
                aria-label="Reset library filter"
                className="w-7 h-7 rounded-full bg-[#232323] hover:bg-[#323232] text-gray-200 flex items-center justify-center shrink-0 transition"
              >
                <FaTimes size={11} />
              </button>
            )}
            {[
              { id: "playlists", label: "Playlists" },
              { id: "artists", label: "Artists" },
              { id: "albums", label: "Albums" },
            ].map((chip) => {
              const active = tab === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setTab(active ? "all" : chip.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? "bg-white text-black"
                      : "bg-[#232323] text-gray-200 hover:bg-[#2f2f2f]"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        )}

        {/* INLINE SEARCH & SORT BAR */}
        {!collapsed && (
          <div className="px-3 pb-2 flex items-center justify-between gap-2 border-b border-white/5">
            {libSearchOpen ? (
              <div className="flex items-center bg-[#232323] rounded-md px-2 py-1 flex-1 gap-1.5">
                <FaSearch className="text-gray-400 shrink-0" size={11} />
                <input
                  type="text"
                  autoFocus
                  value={libSearch}
                  onChange={(e) => setLibSearch(e.target.value)}
                  placeholder="Search in Your Library"
                  className="bg-transparent outline-none text-xs text-white w-full placeholder-gray-400"
                />
                <button
                  onClick={() => {
                    setLibSearch("");
                    setLibSearchOpen(false);
                  }}
                  aria-label="Close library search"
                  className="text-gray-400 hover:text-white"
                >
                  <FaTimes size={10} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setLibSearchOpen(true)}
                aria-label="Search in Your Library"
                className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
              >
                <FaSearch size={12} />
              </button>
            )}

            <button
              onClick={() =>
                setSortBy((prev) => (prev === "recents" ? "alpha" : "recents"))
              }
              title="Toggle library sort order"
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition shrink-0"
            >
              <span>{sortBy === "recents" ? "Recents" : "Alphabetical"}</span>
              <FaSortAmountDown size={11} />
            </button>
          </div>
        )}

        {/* SCROLLABLE LIBRARY LIST */}
        <div className="flex-1 overflow-y-auto pt-2">
          {(tab === "all" || tab === "playlists") && (
            <PlayListCard
              searchQuery={libSearch}
              sortBy={sortBy}
              collapsed={collapsed}
              compact={compact}
            />
          )}

          {/* FOLLOWED ARTISTS */}
          {(tab === "all" || tab === "artists") && (
            <div className="px-1.5 pb-2 flex flex-col gap-0.5">
              {followedArtists.map((artist) => {
                const isArtistPlaying =
                  isPlaying &&
                  songs.some(
                    (s) =>
                      s._id === selectedSong &&
                      s.singer?.toLowerCase() === artist.name?.toLowerCase()
                  );
                return (
                  <div
                    key={artist.name}
                    onClick={() =>
                      navigate(`/artist/${encodeURIComponent(artist.name)}`)
                    }
                    title={collapsed ? artist.name : undefined}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-white/10 transition ${
                      collapsed ? "justify-center" : ""
                    }`}
                  >
                    {artist.image ? (
                      <CoverImage
                        src={artist.image}
                        alt={artist.name}
                        className={`${
                          compact ? "w-9 h-9" : "w-11 h-11"
                        } rounded-full object-cover shrink-0`}
                      />
                    ) : (
                      <div
                        className={`${
                          compact ? "w-9 h-9" : "w-11 h-11"
                        } rounded-full bg-[#282828] flex items-center justify-center shrink-0`}
                      >
                        <FaUser className="text-gray-400" size={14} />
                      </div>
                    )}
                    {!collapsed && (
                      <>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-semibold truncate ${
                              isArtistPlaying ? "text-[#1ed760]" : "text-white"
                            }`}
                          >
                            {artist.name}
                          </p>
                          {!compact && (
                            <p className="text-xs text-gray-400 truncate">
                              Artist
                            </p>
                          )}
                        </div>
                        {isArtistPlaying && (
                          <FaVolumeUp className="text-[#1ed760] shrink-0" size={13} />
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              {tab === "artists" && followedArtists.length === 0 && !collapsed && (
                <div className="p-3 m-1.5 bg-[#1c1c1c] rounded-xl text-xs text-gray-400 border border-white/5">
                  Follow artists from any track or artist page to see them here.
                </div>
              )}
            </div>
          )}

          {/* ALBUMS */}
          {(tab === "all" || tab === "albums") && filteredAlbums.length > 0 && (
            <div className="px-1.5 pb-3 flex flex-col gap-0.5">
              {filteredAlbums.map((alb) => {
                const isActiveRoute = location.pathname === `/album/${alb._id}`;
                const isAlbumPlaying =
                  isPlaying &&
                  songs.some(
                    (s) =>
                      s._id === selectedSong &&
                      (s.album?._id || s.album) === alb._id
                  );

                return (
                  <div
                    key={alb._id}
                    onClick={() => navigate(`/album/${alb._id}`)}
                    title={collapsed ? `${alb.title} • ${alb.artist || "Album"}` : undefined}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition ${
                      isActiveRoute ? "bg-white/15" : "hover:bg-white/10"
                    } ${collapsed ? "justify-center" : ""}`}
                  >
                    <CoverImage
                      src={alb.thumbnail?.url}
                      mirrors={alb.thumbnail?.mirrors}
                      alt={alb.title}
                      className={`${
                        compact ? "w-9 h-9" : "w-11 h-11"
                      } rounded-md object-cover shrink-0`}
                    />
                    {!collapsed && (
                      <>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-semibold truncate ${
                              isAlbumPlaying ? "text-[#1ed760]" : "text-white"
                            }`}
                          >
                            {alb.title}
                          </p>
                          {!compact && (
                            <p className="text-xs text-gray-400 truncate">
                              Album • {alb.artist || "Audius"}
                            </p>
                          )}
                        </div>
                        {isAlbumPlaying && (
                          <FaVolumeUp className="text-[#1ed760] shrink-0" size={13} />
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* QUICK ACTIONS FOOTER CARDS */}
          {!collapsed && (
            <div className="p-3 m-2 bg-[#1c1c1c] rounded-xl flex flex-col gap-2 text-sm border border-white/5">
              <div className="flex items-center gap-2 font-semibold text-xs">
                <FaCompass className="text-[#1ed760]" />
                <span>Discover Free Music</span>
              </div>
              <p className="text-gray-400 text-[11px] leading-relaxed">
                Stream live indie music, synced lyrics & open podcasts.
              </p>
              <div className="flex flex-wrap gap-2 mt-0.5">
                <button
                  onClick={() => navigate("/discover")}
                  className="px-3 py-1.5 bg-white text-black text-xs font-bold rounded-full hover:scale-105 transition"
                >
                  Explore Audius
                </button>
                <button
                  onClick={() => navigate("/recents")}
                  className="px-3 py-1.5 bg-white/10 text-white text-xs font-semibold rounded-full hover:bg-white/20 transition flex items-center gap-1"
                >
                  <FaHistory size={10} />
                  <span>Recents</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ADMIN FOOTER */}
        {user?.role === "admin" && !collapsed && (
          <div className="p-3 border-t border-white/5">
            <button
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#1ed760] text-black font-bold text-xs rounded-full hover:bg-[#3be477] transition"
              onClick={() => navigate("/admin")}
            >
              <FaShieldAlt />
              <span>Admin Dashboard</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
