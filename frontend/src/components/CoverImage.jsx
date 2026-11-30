import React, { useState } from "react";
import { DEFAULT_COVER } from "../utils/media";

/**
 * Image component with automatic mirror fallback chain and clean loading backdrop.
 */
const CoverImage = ({ src, mirrors = [], alt = "", className = "" }) => {
  const candidates = [];
  const seen = new Set();

  for (const candidate of [src, ...(Array.isArray(mirrors) ? mirrors : []), DEFAULT_COVER]) {
    if (candidate && typeof candidate === "string" && !seen.has(candidate)) {
      seen.add(candidate);
      candidates.push(candidate);
    }
  }

  const key = candidates.join("|");
  const [fallbackState, setFallbackState] = useState({ key, index: 0 });
  const activeIndex = fallbackState.key === key ? fallbackState.index : 0;
  const activeSrc = candidates[activeIndex] || DEFAULT_COVER;

  const handleError = () => {
    if (activeIndex < candidates.length - 1) {
      setFallbackState({ key, index: activeIndex + 1 });
    }
  };

  return (
    <img
      src={activeSrc}
      onError={handleError}
      alt={alt}
      loading="lazy"
      className={`bg-[#222] ${className}`}
    />
  );
};

export default CoverImage;
