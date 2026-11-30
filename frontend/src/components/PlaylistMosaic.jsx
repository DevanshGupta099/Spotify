import React from "react";
import { FaMusic } from "react-icons/fa";
import CoverImage from "./CoverImage";

/**
 * Render a 2x2 artwork mosaic when a playlist has 4+ unique covers, or a single cover otherwise.
 */
const PlaylistMosaic = ({
  tracks = [],
  className = "w-11 h-11 rounded-md",
  iconSize = 14,
}) => {
  const uniqueCovers = [];
  const seen = new Set();

  for (const t of tracks) {
    const url = t?.thumbnail?.url;
    if (url && !seen.has(url)) {
      seen.add(url);
      uniqueCovers.push({ url, mirrors: t.thumbnail?.mirrors || [], title: t.title });
    }
    if (uniqueCovers.length === 4) break;
  }

  if (uniqueCovers.length >= 4) {
    return (
      <div className={`grid grid-cols-2 grid-rows-2 overflow-hidden bg-[#282828] shrink-0 ${className}`}>
        {uniqueCovers.map((c, idx) => (
          <CoverImage
            key={`${c.url}-${idx}`}
            src={c.url}
            mirrors={c.mirrors}
            alt={c.title || "Playlist cover"}
            className="w-full h-full object-cover"
          />
        ))}
      </div>
    );
  }

  if (uniqueCovers.length > 0) {
    return (
      <CoverImage
        src={uniqueCovers[0].url}
        mirrors={uniqueCovers[0].mirrors}
        alt={uniqueCovers[0].title || "Playlist cover"}
        className={`object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <div className={`bg-[#282828] flex items-center justify-center shrink-0 ${className}`}>
      <FaMusic className="text-gray-400" size={iconSize} />
    </div>
  );
};

export default PlaylistMosaic;
