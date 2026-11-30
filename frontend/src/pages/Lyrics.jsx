import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import { SongData } from "../context/Song";
import { getSeedColor } from "../utils/color";
import { FaMicrophoneAlt, FaMusic } from "react-icons/fa";

const Lyrics = () => {
  const navigate = useNavigate();
  const { song, lyrics, lyricsLoading, progress, seekTo } = SongData();
  const activeLineRef = useRef(null);

  let activeIdx = -1;
  if (lyrics?.syncedLines?.length) {
    for (let i = 0; i < lyrics.syncedLines.length; i++) {
      if (lyrics.syncedLines[i].time <= progress + 0.35) {
        activeIdx = i;
      } else {
        break;
      }
    }
  }

  useEffect(() => {
    activeLineRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [activeIdx]);

  const bg = getSeedColor(song?.title || "lyrics");

  return (
    <Layout>
      {!song ? (
        <div className="py-16 text-center text-gray-400">
          Play a track to view synchronized lyrics.
        </div>
      ) : (
        <div
          className="-mx-4 md:-mx-6 -mt-4 min-h-full p-6 md:p-10 transition-colors duration-700"
          style={{
            background: `linear-gradient(180deg, ${bg} 0%, #121212 90%)`,
          }}
        >
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-4 mb-8 pb-5 border-b border-white/15">
              <CoverImage
                src={song.thumbnail?.url}
                mirrors={song.thumbnail?.mirrors}
                alt={song.title}
                className="w-16 h-16 rounded-xl object-cover shadow-xl"
              />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-widest text-white/75 font-bold flex items-center gap-1.5">
                  <FaMicrophoneAlt />
                  <span>Synced Lyrics via LRCLIB</span>
                </p>
                <h1 className="text-2xl md:text-3xl font-extrabold truncate">
                  {song.title}
                </h1>
                <button
                  onClick={() =>
                    song.singer &&
                    navigate(`/artist/${encodeURIComponent(song.singer)}`)
                  }
                  className="text-sm text-white/80 hover:underline truncate"
                >
                  {song.singer}
                </button>
              </div>
            </div>

            {lyricsLoading ? (
              <div className="py-12 text-center text-white/75 text-sm">
                Fetching synchronized lyrics...
              </div>
            ) : lyrics?.instrumental ? (
              <div className="py-14 text-center">
                <FaMusic className="mx-auto text-4xl text-white/70 mb-3" />
                <p className="text-xl font-bold">This track is instrumental.</p>
              </div>
            ) : lyrics?.syncedLines?.length > 0 ? (
              <div className="flex flex-col gap-3 pb-16">
                {lyrics.syncedLines.map((line, i) => {
                  const isCurrent = i === activeIdx;
                  const isPast = i < activeIdx;
                  return (
                    <button
                      key={`${line.time}-${i}`}
                      ref={isCurrent ? activeLineRef : null}
                      onClick={() => seekTo(line.time)}
                      className={`text-left text-xl sm:text-2xl md:text-3xl font-extrabold leading-snug transition-all duration-200 ${
                        isCurrent
                          ? "text-white scale-[1.01] origin-left"
                          : isPast
                            ? "text-white/45 hover:text-white/80"
                            : "text-white/65 hover:text-white"
                      }`}
                    >
                      {line.text}
                    </button>
                  );
                })}
              </div>
            ) : lyrics?.lines?.length > 0 ? (
              <div className="flex flex-col gap-3 pb-16">
                {lyrics.lines.map((line, i) => (
                  <p
                    key={i}
                    className="text-lg sm:text-2xl font-bold text-white/90 leading-relaxed"
                  >
                    {line}
                  </p>
                ))}
              </div>
            ) : (
              <div className="py-14 text-center bg-black/25 rounded-2xl p-6 border border-white/10">
                <FaMicrophoneAlt className="mx-auto text-3xl text-white/60 mb-3" />
                <p className="text-lg font-bold mb-1">
                  Lyrics aren&apos;t indexed for this track yet
                </p>
                <p className="text-xs text-white/70">
                  Independent Audius tracks may not yet have community-submitted LRC lyrics on LRCLIB.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Lyrics;
