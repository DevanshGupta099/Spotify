import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

/**
 * Spotify-style horizontal card shelf with hidden scrollbar and hover chevron navigation.
 */
const HorizontalShelf = ({ title, subtitle, onShowAll, children }) => {
  const scrollerRef = useRef(null);
  const [scrollState, setScrollState] = useState({ left: false, right: false });

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const canLeft = el.scrollLeft > 4;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setScrollState((prev) =>
      prev.left === canLeft && prev.right === canRight
        ? prev
        : { left: canLeft, right: canRight }
    );
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const rafId = requestAnimationFrame(updateArrows);
    const observer = new ResizeObserver(updateArrows);
    observer.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [updateArrows, children]);

  const scrollByPage = (direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.78, 280);
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <section className="mb-8 group/shelf">
      <div className="flex items-end justify-between gap-4 mb-3">
        <div>
          {subtitle && (
            <p className="text-xs text-gray-400 font-medium mb-0.5">{subtitle}</p>
          )}
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
            {title}
          </h2>
        </div>

        {onShowAll && (
          <button
            onClick={onShowAll}
            className="text-xs font-bold text-gray-400 hover:text-white hover:underline transition shrink-0"
          >
            Show all
          </button>
        )}
      </div>

      <div className="relative">
        {/* LEFT CHEVRON */}
        {scrollState.left && (
          <button
            onClick={() => scrollByPage(-1)}
            aria-label={`Scroll ${title} left`}
            className="hidden md:flex items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/85 border border-white/10 text-white shadow-xl opacity-0 group-hover/shelf:opacity-100 hover:scale-105 transition"
          >
            <FaChevronLeft size={13} />
          </button>
        )}

        {/* RIGHT CHEVRON */}
        {scrollState.right && (
          <button
            onClick={() => scrollByPage(1)}
            aria-label={`Scroll ${title} right`}
            className="hidden md:flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/85 border border-white/10 text-white shadow-xl opacity-0 group-hover/shelf:opacity-100 hover:scale-105 transition"
          >
            <FaChevronRight size={13} />
          </button>
        )}

        {/* SCROLLABLE ROW (HIDDEN SCROLLBAR) */}
        <div
          ref={scrollerRef}
          onScroll={updateArrows}
          className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-1"
        >
          {children}
        </div>
      </div>
    </section>
  );
};

export default HorizontalShelf;
