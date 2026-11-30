import React from "react";
import { NavLink } from "react-router-dom";
import { FaCompass, FaHome, FaListUl, FaSearch, FaUser } from "react-icons/fa";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import NowPlayingPanel from "./NowPlayingPanel";
import Player from "./Player";
import ShortcutsModal from "./ShortcutsModal";
import CreatePlaylistModal from "./CreatePlaylistModal";
import { SongData } from "../context/Song";

const Layout = ({ children }) => {
  const { nowPlayingExpanded, song } = SongData();

  const navLinkClass = ({ isActive }) =>
    `flex flex-col items-center gap-0.5 text-[11px] py-1.5 px-2 transition ${
      isActive ? "text-[#1ed760] font-semibold" : "text-gray-400 hover:text-white"
    }`;

  return (
    <div className="h-screen flex flex-col bg-black text-white overflow-hidden">
      {/* FULL-WIDTH TOP BAR */}
      <Navbar />

      {/* 3-COLUMN WORKSPACE */}
      <div className="flex-1 min-h-0 flex gap-2 px-2 pb-1">
        <Sidebar />

        {nowPlayingExpanded && song ? (
          <NowPlayingPanel expanded />
        ) : (
          <main className="flex-1 min-w-0 rounded-xl bg-gradient-to-b from-[#1e293b]/35 via-[#121212] via-25% to-[#121212] border border-white/5 text-white overflow-y-auto px-4 md:px-6 pt-4 pb-8">
            {children}
          </main>
        )}

        <NowPlayingPanel />
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="lg:hidden shrink-0 grid grid-cols-5 bg-[#0d0d0d] border-t border-white/10 px-1 py-1">
        <NavLink to="/" end className={navLinkClass}>
          <FaHome size={16} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/search" className={navLinkClass}>
          <FaSearch size={16} />
          <span>Search</span>
        </NavLink>
        <NavLink to="/discover" className={navLinkClass}>
          <FaCompass size={16} />
          <span>Discover</span>
        </NavLink>
        <NavLink to="/my-playlists" className={navLinkClass}>
          <FaListUl size={16} />
          <span>Library</span>
        </NavLink>
        <NavLink to="/profile" className={navLinkClass}>
          <FaUser size={16} />
          <span>Profile</span>
        </NavLink>
      </nav>

      <Player />
      <ShortcutsModal />
      <CreatePlaylistModal />
    </div>
  );
};

export default Layout;
