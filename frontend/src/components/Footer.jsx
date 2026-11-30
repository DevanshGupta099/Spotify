import React from "react";
import { Link } from "react-router-dom";
import { FaGithub, FaHeadphones, FaPodcast } from "react-icons/fa";

const Footer = () => {
  return (
    <footer className="mt-14 pt-10 pb-6 border-t border-white/10 text-sm text-gray-400">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-8 mb-10">
        <div>
          <h4 className="text-white font-bold mb-3 text-sm">Platform</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link to="/" className="hover:text-white hover:underline">
                Home Feed
              </Link>
            </li>
            <li>
              <Link to="/discover" className="hover:text-white hover:underline">
                Discover Audius
              </Link>
            </li>
            <li>
              <Link to="/podcasts" className="hover:text-white hover:underline">
                Podcasts & Shows
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold mb-3 text-sm">Library</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link to="/playlist" className="hover:text-white hover:underline">
                Liked Songs
              </Link>
            </li>
            <li>
              <Link to="/my-playlists" className="hover:text-white hover:underline">
                Your Playlists
              </Link>
            </li>
            <li>
              <Link to="/recents" className="hover:text-white hover:underline">
                Listening History
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold mb-3 text-sm">Useful links</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link to="/whats-new" className="hover:text-white hover:underline">
                What&apos;s New
              </Link>
            </li>
            <li>
              <Link to="/lyrics" className="hover:text-white hover:underline">
                Synced Lyrics
              </Link>
            </li>
            <li>
              <Link to="/settings" className="hover:text-white hover:underline">
                Settings & Equalizer
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold mb-3 text-sm">Plans</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link to="/premium" className="hover:text-white hover:underline">
                Premium Standard
              </Link>
            </li>
            <li>
              <Link to="/premium" className="hover:text-white hover:underline">
                Free Streaming
              </Link>
            </li>
            <li>
              <Link to="/profile" className="hover:text-white hover:underline">
                Your Profile
              </Link>
            </li>
          </ul>
        </div>

        <div className="col-span-2 sm:col-span-4 lg:col-span-1 flex lg:justify-end items-start gap-3">
          <Link
            to="/discover"
            aria-label="Audio Discovery"
            className="w-10 h-10 rounded-full bg-[#242424] hover:bg-[#333] text-white flex items-center justify-center transition"
          >
            <FaHeadphones size={15} />
          </Link>
          <Link
            to="/podcasts"
            aria-label="Podcasts"
            className="w-10 h-10 rounded-full bg-[#242424] hover:bg-[#333] text-white flex items-center justify-center transition"
          >
            <FaPodcast size={15} />
          </Link>
          <a
            href="https://github.com/DevanshGupta099/Spotify"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub Repository"
            className="w-10 h-10 rounded-full bg-[#242424] hover:bg-[#333] text-white flex items-center justify-center transition"
          >
            <FaGithub size={16} />
          </a>
        </div>
      </div>

      <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-500">
        <div className="flex flex-wrap gap-4">
          <span>Powered by Audius Open Audio</span>
          <span>•</span>
          <span>Synced Lyrics via LRCLIB</span>
          <span>•</span>
          <span>Podcasts via iTunes RSS</span>
        </div>
        <span>© {new Date().getFullYear()} Spotify Web Player</span>
      </div>
    </footer>
  );
};

export default Footer;
