import React, { useEffect, useRef, useState } from "react";
import { assets } from "../assets/assets";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { UserData } from "../context/User";
import { SongData } from "../context/Song";
import CoverImage from "./CoverImage";
import {
  FaBell,
  FaChevronLeft,
  FaChevronRight,
  FaCompass,
  FaCrown,
  FaHistory,
  FaHome,
  FaKeyboard,
  FaSearch,
  FaShieldAlt,
  FaSignOutAlt,
  FaSlidersH,
  FaTimes,
  FaUser,
  FaUsers,
} from "react-icons/fa";
import {
  RECENT_SEARCHES_KEY,
  loadRecentSearchEntries,
  saveRecentSearchEntry,
} from "../utils/media";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, isAuth, logoutUser, settings } = UserData();
  const { songs, playTrack, setShortcutsOpen } = SongData();

  const [draftQuery, setDraftQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState(loadRecentSearchEntries);

  const searchBoxRef = useRef(null);
  const searchInputRef = useRef(null);
  const activityRef = useRef(null);
  const profileRef = useRef(null);

  const isSearchPage = location.pathname === "/search";
  const query = isSearchPage ? searchParams.get("q") || "" : draftQuery;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (activityRef.current && !activityRef.current.contains(e.target)) {
        setActivityOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const syncRecent = () => setRecentSearches(loadRecentSearchEntries());
    window.addEventListener("spotify:recent-searches-updated", syncRecent);
    return () =>
      window.removeEventListener("spotify:recent-searches-updated", syncRecent);
  }, []);

  // Global search keyboard shortcut (Ctrl+K or Ctrl+Shift+L)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === "k" ||
          (e.shiftKey && e.key.toLowerCase() === "l"))
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const persistRecentEntry = (entry) => {
    setRecentSearches(saveRecentSearchEntry(entry));
  };

  const removeRecentEntry = (id) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item.id !== id);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setDraftQuery(value);
    const trimmed = value.trimStart();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`, {
        replace: isSearchPage,
      });
    } else if (isSearchPage) {
      navigate("/search", { replace: true });
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const clean = query.trim();
    if (clean) {
      const matchingTrack = (songs || []).find(
        (s) =>
          s.title?.toLowerCase().includes(clean.toLowerCase()) ||
          s.singer?.toLowerCase().includes(clean.toLowerCase())
      );
      persistRecentEntry(
        matchingTrack
          ? {
              id: `song-${matchingTrack._id}`,
              title: matchingTrack.title,
              subtitle: `Song • ${matchingTrack.singer}`,
              type: "song",
              image: matchingTrack.thumbnail?.url || "",
              query: clean,
            }
          : {
              id: `q-${clean}`,
              title: clean,
              subtitle: "Search",
              type: "query",
              query: clean,
            }
      );
      navigate(`/search?q=${encodeURIComponent(clean)}`);
    } else {
      navigate("/search");
    }
    setSearchOpen(false);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  const userInitial = (user?.name?.trim()?.[0] || "U").toUpperCase();

  const recentFeed = (user?.recentlyPlayed || [])
    .map((entry) => ({
      playedAt: entry.playedAt,
      song:
        typeof entry.song === "object" && entry.song?._id
          ? entry.song
          : (songs || []).find((s) => s._id === entry.song),
    }))
    .filter((item) => item.song)
    .slice(0, 5);

  return (
    <header className="shrink-0 h-15 px-3 md:px-4 flex items-center justify-between gap-3 bg-black text-white select-none relative z-40">
      {/* LEFT: LOGO + NAVIGATION ARROWS */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => navigate("/")}
          className="p-1.5 rounded-full hover:scale-105 transition"
          aria-label="Spotify Home"
        >
          <img src={assets.spotify_logo} alt="Spotify" className="w-8 h-8" />
        </button>

        <div className="hidden md:flex items-center gap-1 ml-1">
          <button
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="w-8 h-8 rounded-full bg-[#181818] hover:bg-[#282828] flex items-center justify-center text-gray-300 hover:text-white transition"
          >
            <FaChevronLeft size={12} />
          </button>
          <button
            onClick={() => navigate(1)}
            aria-label="Go forward"
            className="w-8 h-8 rounded-full bg-[#181818] hover:bg-[#282828] flex items-center justify-center text-gray-300 hover:text-white transition"
          >
            <FaChevronRight size={12} />
          </button>
        </div>
      </div>

      {/* CENTER: HOME + SEARCH BAR WITH RECENT POPOVER */}
      <div
        ref={searchBoxRef}
        className="flex items-center gap-2 flex-1 max-w-xl justify-center relative"
      >
        <button
          onClick={() => {
            setDraftQuery("");
            navigate("/");
          }}
          aria-label="Home"
          title="Home"
          className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition ${
            location.pathname === "/"
              ? "bg-[#282828] text-white"
              : "bg-[#1f1f1f] text-gray-300 hover:bg-[#2a2a2a] hover:text-white hover:scale-105"
          }`}
        >
          <FaHome size={19} />
        </button>

        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center bg-[#1f1f1f] hover:bg-[#2a2a2a] focus-within:bg-[#2a2a2a] focus-within:ring-2 focus-within:ring-white/80 rounded-full px-3.5 h-11 flex-1 transition"
        >
          <FaSearch className="text-gray-400 mr-2.5 shrink-0" size={15} />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="What do you want to play?"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={handleSearchChange}
            className="bg-transparent outline-none text-sm w-full text-white placeholder-gray-400"
          />

          {!query && (
            <span className="hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 text-[10px] text-gray-400 font-medium mr-1.5 shrink-0">
              Ctrl K
            </span>
          )}

          {query && (
            <button
              type="button"
              onClick={() => {
                setDraftQuery("");
                if (isSearchPage) navigate("/search", { replace: true });
              }}
              aria-label="Clear search"
              className="text-gray-400 hover:text-white px-1.5"
            >
              <FaTimes size={13} />
            </button>
          )}

          <div className="h-5 w-px bg-white/15 mx-2 hidden sm:block" />

          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              navigate("/search");
            }}
            title="Browse categories"
            aria-label="Browse categories"
            className={`hidden sm:flex items-center justify-center transition ${
              location.pathname === "/search" && !query
                ? "text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <FaCompass size={17} />
          </button>
        </form>

        {/* RECENT SEARCHES POPOVER */}
        {searchOpen && !query && recentSearches.length > 0 && (
          <div className="absolute top-13 left-13 right-0 bg-[#242424] border border-white/10 rounded-xl shadow-2xl p-3 z-50">
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-sm font-bold text-white">
                Recent searches
              </span>
              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-xs text-gray-400 hover:text-white font-semibold"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {recentSearches.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-white/10 transition group"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/search?q=${encodeURIComponent(entry.query || entry.title)}`);
                    }}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    {entry.image ? (
                      <CoverImage
                        src={entry.image}
                        alt={entry.title}
                        className="w-10 h-10 rounded object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded bg-[#181818] flex items-center justify-center shrink-0">
                        <FaHistory className="text-gray-400" size={13} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {entry.title}
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {entry.subtitle || "Recent search"}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRecentEntry(entry.id)}
                    aria-label={`Remove ${entry.title}`}
                    className="p-1.5 text-gray-400 hover:text-white opacity-70 group-hover:opacity-100"
                  >
                    <FaTimes size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: PREMIUM + WHAT'S NEW + ACTIVITY + USER DROPDOWN */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => navigate("/premium")}
          className={`hidden md:block px-4 py-1.5 rounded-full text-xs font-bold transition ${
            user?.plan === "premium"
              ? "bg-[#1ed760]/15 text-[#1ed760] border border-[#1ed760]/40"
              : "bg-white text-black hover:scale-105"
          }`}
        >
          {user?.plan === "premium" ? "Premium" : "Explore Premium"}
        </button>

        {/* WHAT'S NEW BELL */}
        <button
          onClick={() => navigate("/whats-new")}
          title="What's New"
          aria-label="What's New"
          className={`relative w-9 h-9 rounded-full flex items-center justify-center transition ${
            location.pathname === "/whats-new"
              ? "bg-white text-black"
              : "text-gray-300 hover:text-white hover:bg-[#1f1f1f]"
          }`}
        >
          <FaBell size={15} />
          <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#3b82f6]" />
        </button>

        {/* LISTENING ACTIVITY POPOVER */}
        {isAuth && (
          <div ref={activityRef} className="relative hidden sm:block">
            <button
              onClick={() => setActivityOpen((p) => !p)}
              title="Listening Activity"
              aria-label="Listening Activity"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                activityOpen
                  ? "bg-white text-black"
                  : "text-gray-300 hover:text-white hover:bg-[#1f1f1f]"
              }`}
            >
              <FaUsers size={15} />
            </button>

            {activityOpen && (
              <div className="absolute right-0 top-11 w-72 bg-[#242424] border border-white/10 rounded-xl shadow-2xl p-4 z-50">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold">Listening Activity</h3>
                  <button
                    onClick={() => {
                      setActivityOpen(false);
                      navigate("/recents");
                    }}
                    className="text-xs text-[#1ed760] hover:underline font-semibold"
                  >
                    Full history
                  </button>
                </div>

                {!settings.showActivity ? (
                  <p className="text-xs text-gray-400">
                    Listening activity sharing is paused in{" "}
                    <button
                      onClick={() => {
                        setActivityOpen(false);
                        navigate("/settings");
                      }}
                      className="text-white underline"
                    >
                      Settings
                    </button>
                    .
                  </p>
                ) : recentFeed.length === 0 ? (
                  <p className="text-xs text-gray-400">
                    Start playing tracks to populate your live listening activity.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {recentFeed.map(({ song: s }) => (
                      <button
                        key={s._id}
                        onClick={() => {
                          playTrack(s);
                          setActivityOpen(false);
                        }}
                        className="flex items-center gap-2.5 text-left hover:bg-white/10 p-1.5 -m-1.5 rounded-lg transition"
                      >
                        <CoverImage
                          src={s.thumbnail?.url}
                          mirrors={s.thumbnail?.mirrors}
                          alt={s.title}
                          className="w-9 h-9 rounded object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate text-white">
                            {s.title}
                          </p>
                          <p className="text-[11px] text-gray-400 truncate">
                            {s.singer}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* USER AVATAR DROPDOWN MENU */}
        {isAuth ? (
          <div ref={profileRef} className="relative">
            <button
              onClick={() => setProfileOpen((p) => !p)}
              title={user?.name || "Account"}
              aria-label="Open account menu"
              className="w-9 h-9 rounded-full bg-[#1ed760] text-black font-bold text-sm flex items-center justify-center hover:scale-105 transition ring-4 ring-[#1f1f1f]"
            >
              {userInitial}
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-12 w-52 bg-[#282828] border border-white/10 rounded-xl shadow-2xl py-1.5 z-50 text-sm">
                <div className="px-3.5 py-2 border-b border-white/10">
                  <p className="font-bold text-white truncate">{user?.name}</p>
                  <p className="text-[11px] text-gray-400 truncate">
                    {user?.email}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/premium");
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 text-left"
                >
                  <span>Account & Plan</span>
                  <FaCrown className="text-[#1ed760]" size={12} />
                </button>

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/profile");
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 text-left"
                >
                  <span>Profile</span>
                  <FaUser className="text-gray-400" size={12} />
                </button>

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/recents");
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 text-left"
                >
                  <span>Recents</span>
                  <FaHistory className="text-gray-400" size={12} />
                </button>

                {user?.role === "admin" && (
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      navigate("/admin");
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 text-left text-[#1ed760]"
                  >
                    <span>Admin Dashboard</span>
                    <FaShieldAlt size={12} />
                  </button>
                )}

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    setShortcutsOpen(true);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 text-left"
                >
                  <span>Keyboard Shortcuts</span>
                  <FaKeyboard className="text-gray-400" size={12} />
                </button>

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/settings");
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 text-left"
                >
                  <span>Settings</span>
                  <FaSlidersH className="text-gray-400" size={12} />
                </button>

                <div className="my-1 border-t border-white/10" />

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    logoutUser(navigate);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 text-left text-red-300"
                >
                  <span>Log out</span>
                  <FaSignOutAlt size={12} />
                </button>

                <div className="my-1 border-t border-white/10" />

                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/whats-new");
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-white/5 transition"
                >
                  <p className="text-[11px] font-bold text-white">Your Updates</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Explore new releases &amp; podcasts
                  </p>
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => navigate("/login")}
            className="bg-white text-black px-4 py-1.5 rounded-full text-xs font-bold hover:scale-105 transition"
          >
            Log in
          </button>
        )}
      </div>
    </header>
  );
};

export default Navbar;
