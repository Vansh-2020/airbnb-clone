"use client";

import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { DynamicIcon } from "@/components/ui/icons";
import type { Category } from "@/lib/types";

interface Props {
  categories: Category[];
  active: string | null;
  onSelect: (slug: string | null) => void;
  filterCount: number;
  onOpenFilters: () => void;
  /** Extra button shown before Filters (the "Near me" toggle). */
  extra?: React.ReactNode;
}

/** Horizontally scrolling icon row with arrows, plus the Filters button. */
export default function CategoryBar({ categories, active, onSelect, filterCount, onOpenFilters, extra }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: true });

  const updateEdges = () => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [categories.length]);

  const scrollBy = (dir: number) => scroller.current?.scrollBy({ left: dir * 400, behavior: "smooth" });

  return (
    <div className="flex items-center gap-3 md:gap-6">
      <div className="relative min-w-0 flex-1">
        {edges.left && (
          <div className="absolute left-0 top-0 z-10 hidden h-full items-center bg-gradient-to-r from-surface from-60% pr-6 md:flex">
            <ArrowButton onClick={() => scrollBy(-1)} label="Previous categories"><ChevronLeft size={14} strokeWidth={3} /></ArrowButton>
          </div>
        )}
        <div ref={scroller} onScroll={updateEdges} className="no-scrollbar flex gap-6 overflow-x-auto scroll-smooth md:gap-10">
          {categories.map((c) => {
            const selected = active === c.slug;
            return (
              <button
                key={c.slug}
                onClick={() => onSelect(selected ? null : c.slug)}
                className={`group flex shrink-0 flex-col items-center gap-2 border-b-2 pb-3 pt-1 text-xs font-semibold transition ${
                  selected ? "border-ink text-ink" : "border-transparent text-muted hover:border-line hover:text-ink"
                }`}
                aria-pressed={selected}
              >
                <DynamicIcon name={c.icon} size={24} strokeWidth={selected ? 2 : 1.5} />
                <span className="whitespace-nowrap">{c.name}</span>
              </button>
            );
          })}
        </div>
        {edges.right && (
          <div className="absolute right-0 top-0 z-10 hidden h-full items-center bg-gradient-to-l from-surface from-60% pl-6 md:flex">
            <ArrowButton onClick={() => scrollBy(1)} label="More categories"><ChevronRight size={14} strokeWidth={3} /></ArrowButton>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
      {extra}
      <button
        onClick={onOpenFilters}
        className={`relative flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition hover:border-ink hover:bg-soft md:px-4 md:py-3 ${
          filterCount ? "border-ink bg-soft" : "border-line"
        }`}
      >
        <SlidersHorizontal size={16} />
        <span className="hidden sm:inline">Filters</span>
        {filterCount > 0 && (
          <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-on-ink">
            {filterCount}
          </span>
        )}
      </button>
      </div>
    </div>
  );
}

function ArrowButton({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="flex h-7 w-7 items-center justify-center rounded-full border border-line-strong bg-elevated text-ink transition hover:scale-105 hover:shadow-float"
    >
      {children}
    </button>
  );
}
