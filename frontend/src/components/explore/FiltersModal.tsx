"use client";

import { Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import Modal from "@/components/ui/Modal";
import { DynamicIcon } from "@/components/ui/icons";
import { Divider } from "@/components/ui/primitives";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { Amenity, PriceStats } from "@/lib/types";

import { EMPTY_FILTERS, type Filters, PROPERTY_TYPES, writeFilters } from "./filters";

interface Props {
  open: boolean;
  onClose: () => void;
  value: Filters;
  /** Current search params without filters (location, dates, guests, category) — used for live counts. */
  baseParams: URLSearchParams;
  amenities: Amenity[];
  onApply: (f: Filters) => void;
}

export default function FiltersModal({ open, onClose, value, baseParams, amenities, onApply }: Props) {
  const [draft, setDraft] = useState<Filters>(value);
  const [stats, setStats] = useState<PriceStats | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  // Reset the draft each time the modal opens.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(value);
  }

  const baseQuery = baseParams.toString();
  useEffect(() => {
    if (!open) return;
    api.priceStats(Object.fromEntries(new URLSearchParams(baseQuery))).then(setStats).catch(() => {});
  }, [open, baseQuery]);

  // Live "Show N places" count, debounced.
  useEffect(() => {
    if (!open) return;
    const params = new URLSearchParams(baseQuery);
    writeFilters(params, draft);
    params.set("page_size", "1");
    const t = setTimeout(() => {
      api.listings(Object.fromEntries(params)).then((r) => setCount(r.count)).catch(() => setCount(null));
    }, 250);
    return () => clearTimeout(t);
  }, [open, baseQuery, draft]);

  const set = (patch: Partial<Filters>) => setDraft((d) => ({ ...d, ...patch }));
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  const groupedAmenities = useMemo(() => {
    const groups: Record<string, Amenity[]> = {};
    amenities.filter((a) => a.group !== "safety").forEach((a) => (groups[a.group] ??= []).push(a));
    return groups;
  }, [amenities]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Filters"
      size="lg"
      footer={
        <div className="flex items-center justify-between">
          <button className="rounded-lg px-2 py-2 font-bold underline hover:bg-soft" onClick={() => setDraft(EMPTY_FILTERS)}>
            Clear all
          </button>
          <button
            className="rounded-lg bg-ink px-6 py-3.5 font-bold text-on-ink hover:bg-black disabled:opacity-40 dark:hover:bg-[#e4e4e7]"
            onClick={() => onApply(draft)}
            disabled={count === 0}
          >
            {count === null ? "Show places" : count === 0 ? "No exact matches" : `Show ${count} place${count === 1 ? "" : "s"}`}
          </button>
        </div>
      }
    >
      <section className="pb-8">
        <h3 className="mb-1 text-[22px] font-extrabold">Type of place</h3>
        <div className="mt-4 grid grid-cols-3 rounded-xl border border-line p-1 text-sm font-semibold">
          {([
            ["", "Any type"],
            ["entire", "Entire home"],
            ["private", "Room"],
          ] as const).map(([v, label]) => (
            <button
              key={v}
              onClick={() => set({ room_type: v })}
              className={`rounded-lg py-4 transition ${draft.room_type === v ? "bg-soft ring-2 ring-ink" : "hover:bg-soft"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
      <Divider />

      <section className="py-8">
        <h3 className="text-[22px] font-extrabold">Price range</h3>
        <p className="text-sm text-muted">Nightly prices before fees and taxes</p>
        {stats && stats.max > 0 ? (
          <PriceRange
            stats={stats}
            min={draft.min_price ?? stats.min}
            max={draft.max_price ?? stats.max}
            onChange={(lo, hi) =>
              set({ min_price: lo <= stats.min ? null : lo, max_price: hi >= stats.max ? null : hi })
            }
          />
        ) : (
          <div className="mt-6 h-40 animate-pulse rounded-xl bg-soft" />
        )}
      </section>
      <Divider />

      <section className="py-8">
        <h3 className="mb-4 text-[22px] font-extrabold">Rooms and beds</h3>
        {(["bedrooms", "beds", "bathrooms"] as const).map((key) => (
          <div key={key} className="mb-6">
            <p className="mb-3 capitalize">{key}</p>
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button
                  key={n}
                  onClick={() => set({ [key]: n } as Partial<Filters>)}
                  className={`h-10 min-w-16 shrink-0 rounded-full border px-5 text-sm font-semibold transition ${
                    draft[key] === n ? "border-ink bg-ink text-on-ink" : "border-line hover:border-ink"
                  }`}
                >
                  {n === 0 ? "Any" : n === 8 ? "8+" : n}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
      <Divider />

      <section className="py-8">
        <h3 className="mb-4 text-[22px] font-extrabold">Property type</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PROPERTY_TYPES.map((t) => {
            const on = draft.property_type.includes(t.value);
            return (
              <button
                key={t.value}
                onClick={() => set({ property_type: toggle(draft.property_type, t.value) })}
                className={`flex h-28 flex-col justify-between rounded-xl border p-4 text-left transition ${
                  on ? "border-ink bg-soft ring-1 ring-ink" : "border-line hover:border-ink"
                }`}
              >
                <DynamicIcon name={t.icon} size={30} />
                <span className="font-semibold">{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>
      <Divider />

      <section className="py-8">
        <h3 className="mb-4 text-[22px] font-extrabold">Amenities</h3>
        {Object.entries(groupedAmenities)
          .slice(0, showAllAmenities ? undefined : 1)
          .map(([group, items]) => (
            <div key={group} className="mb-6">
              <p className="mb-3 font-semibold capitalize">{group}</p>
              <div className="flex flex-wrap gap-2">
                {items.map((a) => {
                  const on = draft.amenities.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      onClick={() => set({ amenities: toggle(draft.amenities, a.id) })}
                      className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm transition ${
                        on ? "border-ink bg-soft ring-1 ring-ink" : "border-line hover:border-ink"
                      }`}
                    >
                      <DynamicIcon name={a.icon} size={18} /> {a.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        <button className="font-bold underline" onClick={() => setShowAllAmenities((s) => !s)}>
          {showAllAmenities ? "Show less" : "Show more"}
        </button>
      </section>
      <Divider />

      <section className="pt-8">
        <h3 className="mb-4 text-[22px] font-extrabold">Booking options</h3>
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block font-semibold">Superhost</span>
            <span className="block text-sm text-muted">Stay with recognised hosts</span>
          </span>
          <button
            role="switch"
            aria-checked={draft.superhost}
            onClick={() => set({ superhost: !draft.superhost })}
            className={`relative h-8 w-12 shrink-0 rounded-full transition ${draft.superhost ? "bg-ink" : "bg-line-strong"}`}
          >
            <span
              className={`absolute top-1 flex h-6 w-6 items-center justify-center rounded-full bg-surface transition-all ${
                draft.superhost ? "left-5" : "left-1"
              }`}
            >
              {draft.superhost && <Check size={12} strokeWidth={4} className="text-ink" />}
            </span>
          </button>
        </label>
      </section>
    </Modal>
  );
}

/** Histogram + dual-thumb slider + min/max inputs. */
function PriceRange({ stats, min, max, onChange }: {
  stats: PriceStats; min: number; max: number; onChange: (lo: number, hi: number) => void;
}) {
  const span = Math.max(1, stats.max - stats.min);
  const peak = Math.max(1, ...stats.histogram);
  const step = Math.max(100, Math.round(span / 100 / 100) * 100);
  const pct = (v: number) => ((v - stats.min) / span) * 100;

  return (
    <div className="mt-6 px-2">
      <div className="flex h-20 items-end gap-[2px]">
        {stats.histogram.map((n, i) => {
          const bucketStart = stats.min + (span / stats.histogram.length) * i;
          const inside = bucketStart >= min - span / stats.histogram.length && bucketStart <= max;
          return (
            <div
              key={i}
              className={`flex-1 rounded-t-sm ${inside ? "bg-brand" : "bg-soft-2"}`}
              style={{ height: `${(n / peak) * 100}%`, minHeight: n ? 4 : 0 }}
            />
          );
        })}
      </div>
      <div className="relative h-8">
        <div className="absolute top-1/2 h-0.5 w-full -translate-y-1/2 bg-line" />
        <div
          className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink"
          style={{ left: `${pct(min)}%`, right: `${100 - pct(max)}%` }}
        />
        <input
          type="range" min={stats.min} max={stats.max} step={step} value={min}
          onChange={(e) => onChange(Math.min(Number(e.target.value), max - step), max)}
          className="range-thumb absolute inset-0 -mx-4 h-8 w-[calc(100%+2rem)]"
          aria-label="Minimum price"
        />
        <input
          type="range" min={stats.min} max={stats.max} step={step} value={max}
          onChange={(e) => onChange(min, Math.max(Number(e.target.value), min + step))}
          className="range-thumb absolute inset-0 -mx-4 h-8 w-[calc(100%+2rem)]"
          aria-label="Maximum price"
        />
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <PriceBox label="Minimum" value={min} onCommit={(v) => onChange(Math.max(stats.min, Math.min(v, max)), max)} />
        <PriceBox label="Maximum" value={max} onCommit={(v) => onChange(min, Math.min(stats.max, Math.max(v, min)))} suffix={max >= stats.max ? "+" : ""} />
      </div>
    </div>
  );
}

function PriceBox({ label, value, onCommit, suffix = "" }: { label: string; value: number; onCommit: (v: number) => void; suffix?: string }) {
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    setText(String(value));
  }
  return (
    <label className="flex-1 rounded-full border border-line-strong px-5 py-2 text-center">
      <span className="block text-xs text-muted">{label}</span>
      <span className="flex items-center justify-center">
        <span className="font-semibold">₹</span>
        <input
          value={text}
          inputMode="numeric"
          onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ""))}
          onBlur={() => onCommit(Number(text) || 0)}
          onKeyDown={(e) => e.key === "Enter" && onCommit(Number(text) || 0)}
          className="w-24 bg-transparent text-center font-semibold outline-none"
          aria-label={`${label} price in rupees`}
        />
        <span className="font-semibold">{suffix}</span>
      </span>
      <span className="sr-only">{money(value)}</span>
    </label>
  );
}
