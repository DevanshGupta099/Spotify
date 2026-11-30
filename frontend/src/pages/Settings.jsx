import React from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import Footer from "../components/Footer";
import { UserData } from "../context/User";
import { FaSlidersH, FaUndo } from "react-icons/fa";

const EQ_FREQS = ["60Hz", "150Hz", "400Hz", "1kHz", "2.4kHz", "15kHz"];
const LANGUAGES = [
  "English (United Kingdom)",
  "English (United States)",
  "Español",
  "Français",
  "Deutsch",
  "हिन्दी",
];
const EQ_PRESETS = {
  Flat: [0, 0, 0, 0, 0, 0],
  "Bass Boost": [6, 4, 1, 0, 1, 2],
  Electronic: [4, 3, 0, 2, 4, 5],
  Pop: [2, 3, 1, -1, 3, 4],
  Rock: [4, 2, -1, 2, 3, 4],
  Vocal: [-2, -1, 3, 5, 4, 1],
};

const EqualizerCurve = ({ bands }) => {
  const safeBands = Array.isArray(bands) && bands.length === 6 ? bands : [0, 0, 0, 0, 0, 0];
  const width = 600;
  const height = 140;
  const padX = 48;
  const padY = 18;
  const stepX = (width - padX * 2) / 5;
  const midY = height / 2;
  const maxOffset = height / 2 - padY;

  const pts = safeBands.map((db, idx) => {
    const clamped = Math.max(-12, Math.min(12, Number(db) || 0));
    const x = padX + idx * stepX;
    const y = midY - (clamped / 12) * maxOffset;
    return { x, y, db: clamped };
  });

  // Build smooth SVG quadratic spline path
  let pathD = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const cx = (pts[i].x + pts[i + 1].x) / 2;
    const cy = (pts[i].y + pts[i + 1].y) / 2;
    pathD += ` Q ${pts[i].x} ${pts[i].y}, ${cx} ${cy}`;
  }
  const last = pts[pts.length - 1];
  pathD += ` T ${last.x} ${last.y}`;
  const areaD = `${pathD} L ${last.x} ${height - 6} L ${pts[0].x} ${height - 6} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-36 mb-4 overflow-visible select-none"
      aria-label="Equalizer frequency curve"
    >
      <defs>
        <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1ed760" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#1ed760" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Horizontal reference lines (+12dB, 0dB, -12dB) */}
      <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="rgba(255,255,255,0.08)" />
      <line
        x1={padX}
        y1={midY}
        x2={width - padX}
        y2={midY}
        stroke="rgba(255,255,255,0.22)"
        strokeDasharray="4 4"
      />
      <line
        x1={padX}
        y1={height - padY}
        x2={width - padX}
        y2={height - padY}
        stroke="rgba(255,255,255,0.08)"
      />

      <text x={8} y={padY + 4} fill="#9ca3af" fontSize="10">
        +12dB
      </text>
      <text x={14} y={midY + 4} fill="#9ca3af" fontSize="10">
        0dB
      </text>
      <text x={10} y={height - padY + 4} fill="#9ca3af" fontSize="10">
        -12dB
      </text>

      {/* Vertical guide lines per band */}
      {pts.map((p, i) => (
        <line
          key={EQ_FREQS[i]}
          x1={p.x}
          y1={padY}
          x2={p.x}
          y2={height - padY}
          stroke="rgba(255,255,255,0.08)"
        />
      ))}

      {/* Gradient area + smooth curve */}
      <path d={areaD} fill="url(#eqFill)" />
      <path d={pathD} fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />

      {/* Control nodes */}
      {pts.map((p, i) => (
        <g key={EQ_FREQS[i]}>
          <circle cx={p.x} cy={p.y} r="5.5" fill="#1ed760" stroke="#ffffff" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
};

const Toggle = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div>
      <p className="text-sm font-medium text-white">{label}</p>
      {description && (
        <p className="text-xs text-gray-400 mt-0.5">{description}</p>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full transition relative shrink-0 ${
        checked ? "bg-[#1ed760]" : "bg-[#3e3e3e]"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  </div>
);

const Settings = () => {
  const navigate = useNavigate();
  const { user, settings, updateSettings } = UserData();

  const handleBandChange = (idx, val) => {
    const next = [...(settings.eqBands || [0, 0, 0, 0, 0, 0])];
    next[idx] = Number(val);
    updateSettings({ eqPreset: "Custom", eqBands: next }, true);
  };

  return (
    <Layout>
      <div className="max-w-3xl mx-auto py-4">
        <div className="flex items-center gap-3 mb-8">
          <FaSlidersH className="text-[#1ed760]" size={22} />
          <h1 className="text-3xl font-extrabold">Settings</h1>
        </div>

        {/* ACCOUNT */}
        <section className="mb-8 pb-6 border-b border-white/10">
          <h2 className="text-base font-bold mb-3">Account</h2>
          <div className="flex items-center justify-between gap-4 bg-[#181818] p-4 rounded-xl border border-white/5">
            <div>
              <p className="text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-gray-400">
                {user?.email} •{" "}
                <span className="capitalize text-[#1ed760]">
                  {user?.plan || "free"} plan
                </span>
              </p>
            </div>
            <button
              onClick={() => navigate("/profile")}
              className="px-4 py-1.5 rounded-full border border-white/25 hover:border-white text-xs font-bold transition"
            >
              Edit profile
            </button>
          </div>
        </section>

        {/* LANGUAGE */}
        <section className="mb-8 pb-6 border-b border-white/10">
          <h2 className="text-base font-bold mb-3">Language</h2>
          <div className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-medium">Choose language</p>
              <p className="text-xs text-gray-400">
                Preferred interface &amp; player locale
              </p>
            </div>
            <select
              value={settings.language || "English (United Kingdom)"}
              onChange={(e) => updateSettings({ language: e.target.value })}
              aria-label="Language"
              className="bg-[#242424] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* AUDIO QUALITY */}
        <section className="mb-8 pb-6 border-b border-white/10">
          <h2 className="text-base font-bold mb-3">Audio quality</h2>
          <div className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-medium">Streaming quality</p>
              <p className="text-xs text-gray-400">
                Adjust preferred audio bitrate for streaming
              </p>
            </div>
            <select
              value={settings.streamingQuality}
              onChange={(e) =>
                updateSettings({ streamingQuality: e.target.value })
              }
              className="bg-[#242424] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none"
            >
              <option value="auto">Automatic</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="very_high">Very High</option>
            </select>
          </div>

          <Toggle
            checked={settings.normalizeVolume}
            onChange={(val) => updateSettings({ normalizeVolume: val })}
            label="Normalise volume"
            description="Set the same volume level for all songs and podcasts"
          />
        </section>

        {/* YOUR LIBRARY & DISPLAY */}
        <section className="mb-8 pb-6 border-b border-white/10">
          <h2 className="text-base font-bold mb-2">Your Library &amp; Display</h2>
          <Toggle
            checked={settings.compactLibrary}
            onChange={(val) => updateSettings({ compactLibrary: val })}
            label="Use compact library layout"
            description="Show more playlists and albums at once in the left sidebar"
          />
          <Toggle
            checked={settings.showNowPlayingOnPlay}
            onChange={(val) => updateSettings({ showNowPlayingOnPlay: val })}
            label="Show the now-playing panel on click of play"
            description="Keep the right-side track details & lyrics preview visible"
          />
          <Toggle
            checked={settings.expandedViewOnVideo}
            onChange={(val) => updateSettings({ expandedViewOnVideo: val })}
            label="Open canvas / visualizer in an expanded playing view"
            description="Automatically expand the Canvas Visualizer stage when video mode is toggled"
          />
          <Toggle
            checked={settings.keyboardShortcuts}
            onChange={(val) => updateSettings({ keyboardShortcuts: val })}
            label="Enable keyboard shortcuts"
            description="Use Space, arrows, M, S, R, L, and ? to control playback"
          />
        </section>

        {/* 6-BAND EQUALIZER */}
        <section className="mb-8 pb-6 border-b border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold">Playback Equalizer</h2>
              <p className="text-xs text-gray-400">
                Fine-tune frequency bands or select an audio preset
              </p>
            </div>
            <button
              onClick={() =>
                updateSettings({
                  eqPreset: "Flat",
                  eqBands: EQ_PRESETS.Flat,
                })
              }
              className="flex items-center gap-1.5 text-xs text-gray-300 hover:text-white px-3 py-1.5 rounded-full bg-white/10 transition"
            >
              <FaUndo size={10} />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-5">
            {Object.keys(EQ_PRESETS).map((preset) => (
              <button
                key={preset}
                onClick={() =>
                  updateSettings({
                    eqPreset: preset,
                    eqBands: EQ_PRESETS[preset],
                  })
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  settings.eqPreset === preset
                    ? "bg-[#1ed760] text-black"
                    : "bg-[#232323] text-gray-300 hover:bg-[#303030]"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="bg-[#181818] border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between text-[11px] text-gray-400 mb-2">
              <span>6-Band Frequency Curve</span>
              <span className="text-[#1ed760] font-semibold">
                Preset: {settings.eqPreset}
              </span>
            </div>
            <EqualizerCurve bands={settings.eqBands} />
            <div className="grid grid-cols-6 gap-3 py-1">
              {EQ_FREQS.map((freq, idx) => (
                <div key={freq} className="flex flex-col items-center gap-2">
                  <span className="text-[11px] text-gray-300 tabular-nums">
                    {(settings.eqBands?.[idx] ?? 0) > 0 ? "+" : ""}
                    {settings.eqBands?.[idx] ?? 0}dB
                  </span>
                  <div className="h-28 flex items-center justify-center">
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      value={settings.eqBands?.[idx] ?? 0}
                      onChange={(e) => handleBandChange(idx, e.target.value)}
                      aria-label={`${freq} band`}
                      className="w-24 -rotate-90 accent-[#1ed760] cursor-pointer"
                    />
                  </div>
                  <span className="text-xs text-gray-400 font-medium">{freq}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SOCIAL & PRIVACY */}
        <section className="mb-4">
          <h2 className="text-base font-bold mb-2">Social &amp; Privacy</h2>
          <Toggle
            checked={settings.showActivity}
            onChange={(val) => updateSettings({ showActivity: val })}
            label="Listening activity"
            description="Show your recent listening activity in the top navigation feed"
          />
          <Toggle
            checked={settings.publicPlaylists}
            onChange={(val) => updateSettings({ publicPlaylists: val })}
            label="Show public playlists on profile"
            description="Display your curated playlists on your profile page"
          />
        </section>

        <Footer />
      </div>
    </Layout>
  );
};

export default Settings;
