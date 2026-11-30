import React from "react";
import { FaKeyboard, FaTimes } from "react-icons/fa";
import { SongData } from "../context/Song";

const SHORTCUTS = [
  { keys: ["Space"], action: "Play / Pause active track" },
  { keys: ["Ctrl", "K"], action: "Focus global search bar" },
  { keys: ["←", "→"], action: "Seek backward / forward 5 seconds" },
  { keys: ["Shift", "N"], action: "Play next track in queue" },
  { keys: ["Shift", "P"], action: "Play previous track in queue" },
  { keys: ["M"], action: "Mute / unmute audio" },
  { keys: ["S"], action: "Toggle shuffle playback" },
  { keys: ["R"], action: "Cycle repeat mode (Off / All / One)" },
  { keys: ["L"], action: "Like / unlike active song" },
  { keys: ["?"], action: "Open or close keyboard shortcuts" },
];

const ShortcutsModal = () => {
  const { shortcutsOpen, setShortcutsOpen } = SongData();
  if (!shortcutsOpen) return null;

  return (
    <div
      onClick={() => setShortcutsOpen(false)}
      className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#242424] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-white"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <FaKeyboard className="text-[#1ed760]" size={18} />
            <h2 className="text-lg font-bold">Keyboard Shortcuts</h2>
          </div>
          <button
            onClick={() => setShortcutsOpen(false)}
            aria-label="Close shortcuts modal"
            className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
          >
            <FaTimes />
          </button>
        </div>

        <div className="p-5 max-h-[68vh] overflow-y-auto divide-y divide-white/5">
          {SHORTCUTS.map((item) => (
            <div
              key={item.action}
              className="flex items-center justify-between py-2.5 gap-4 text-sm"
            >
              <span className="text-gray-200">{item.action}</span>
              <div className="flex items-center gap-1 shrink-0">
                {item.keys.map((key) => (
                  <kbd
                    key={key}
                    className="px-2 py-0.5 text-xs font-semibold rounded bg-[#121212] border border-white/15 text-gray-200 shadow-inner"
                  >
                    {key}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ShortcutsModal;
