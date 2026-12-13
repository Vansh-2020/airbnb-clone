"use client";

import { format } from "date-fns";
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useToast } from "@/context/ToastContext";
import { toDate } from "@/lib/format";
import { getCurrentPosition, roundCoord } from "@/lib/geolocation";
import { isNearby, type SearchState, totalGuests, useSearchState } from "@/lib/useSearchState";

import DateRangeCalendar from "./DateRangeCalendar";
import { type Destination, SUGGESTED_DESTINATIONS } from "./destinations";
import GuestPicker from "./GuestPicker";

export type Panel = "where" | "checkin" | "checkout" | "who" | null;

/** The large, segmented desktop search bar (Where · Check in · Check out · Who). */
export default function SearchBar({ initialPanel = null, onDone }: { initialPanel?: Panel; onDone?: () => void }) {
  const { search, submit } = useSearchState();
  const [draft, setDraft] = useState<SearchState>(search);
  const [panel, setPanel] = useState<Panel>(initialPanel);
  const [locating, setLocating] = useState(false);
  const toast = useToast();
  const rootRef = useRef<HTMLDivElement>(null);
  const whereRef = useRef<HTMLInputElement>(null);

  // Re-sync the draft when the URL changes (e.g. back button), during render.
  const [syncedSearch, setSyncedSearch] = useState(search);
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    setDraft(search);
  }

  useEffect(() => {
    if (panel === "where") whereRef.current?.focus();
  }, [panel]);

  // Close the open panel when clicking outside the bar.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setPanel(null);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  /** Pick a suggested destination; "Nearby" asks the browser for the visitor's location. */
  const pickDestination = async (d: Destination) => {
    if (!d.nearby) {
      setDraft({ ...draft, location: d.query, nearLat: null, nearLng: null });
      setPanel("checkin");
      return;
    }
    setLocating(true);
    try {
      const { lat, lng } = await getCurrentPosition();
      setDraft({ ...draft, location: "", nearLat: roundCoord(lat), nearLng: roundCoord(lng) });
      setPanel("checkin");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't get your location.");
    } finally {
      setLocating(false);
    }
  };

  const go = () => {
    setPanel(null);
    submit(draft);
    onDone?.();
  };

  const guests = totalGuests(draft);
  const guestText = guests
    ? `${guests} guest${guests > 1 ? "s" : ""}${draft.infants ? `, ${draft.infants} infant${draft.infants > 1 ? "s" : ""}` : ""}${draft.pets ? `, ${draft.pets} pet${draft.pets > 1 ? "s" : ""}` : ""}`
    : "";
  const dateText = (d: string | null) => (d ? format(toDate(d), "MMM d") : "");

  const segment = (key: Exclude<Panel, null>) =>
    `relative flex h-full cursor-pointer flex-col justify-center rounded-full px-8 text-left transition ${
      panel === key ? "bg-elevated shadow-card" : panel ? "hover:bg-soft-2" : "hover:bg-soft"
    }`;

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-[850px]">
      <div
        className={`grid h-[66px] grid-cols-[1.3fr_1fr_1fr_1.3fr] items-center rounded-full border border-line shadow-float transition ${
          panel ? "bg-soft-2" : "bg-elevated"
        }`}
      >
        <label className={segment("where")} onClick={() => setPanel("where")}>
          <span className="text-xs font-bold">Where</span>
          <input
            ref={whereRef}
            value={draft.location}
            onChange={(e) => setDraft({ ...draft, location: e.target.value, nearLat: null, nearLng: null })}
            onKeyDown={(e) => e.key === "Enter" && go()}
            placeholder={isNearby(draft) ? "📍 Nearby" : "Search destinations"}
            className={`w-full truncate bg-transparent text-sm text-ink outline-none ${
              isNearby(draft) ? "placeholder:font-semibold placeholder:text-ink" : "placeholder:text-muted"
            }`}
          />
          {panel === "where" && (draft.location || isNearby(draft)) && (
            <ClearButton onClick={() => setDraft({ ...draft, location: "", nearLat: null, nearLng: null })} />
          )}
        </label>

        <button type="button" className={segment("checkin")} onClick={() => setPanel("checkin")}>
          <span className="text-xs font-bold">Check in</span>
          <span className={`text-sm ${draft.checkIn ? "text-ink font-semibold" : "text-muted"}`}>
            {dateText(draft.checkIn) || "Add dates"}
          </span>
        </button>

        <button type="button" className={segment("checkout")} onClick={() => setPanel(draft.checkIn ? "checkout" : "checkin")}>
          <span className="text-xs font-bold">Check out</span>
          <span className={`text-sm ${draft.checkOut ? "text-ink font-semibold" : "text-muted"}`}>
            {dateText(draft.checkOut) || "Add dates"}
          </span>
        </button>

        <div className={`${segment("who")} pr-2`} onClick={() => setPanel("who")}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-xs font-bold">Who</span>
              <span className={`block truncate text-sm ${guests ? "text-ink font-semibold" : "text-muted"}`}>
                {guestText || "Add guests"}
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go();
              }}
              className={`bg-brand-gradient flex h-12 shrink-0 items-center justify-center gap-2 rounded-full font-bold text-white transition-all ${
                panel ? "px-4" : "w-12"
              }`}
              aria-label="Search"
            >
              <Search size={16} strokeWidth={3} />
              {panel && <span>Search</span>}
            </button>
          </div>
        </div>
      </div>

      {panel === "where" && (
        <div className="absolute left-0 top-[78px] z-50 w-[425px] animate-fade-in rounded-[32px] bg-elevated py-6 shadow-panel">
          <p className="px-8 pb-2 text-xs font-semibold text-ink">Suggested destinations</p>
          {SUGGESTED_DESTINATIONS.filter((d) =>
            !draft.location || d.name.toLowerCase().includes(draft.location.toLowerCase()),
          ).map((d) => (
            <button
              key={d.name}
              type="button"
              onClick={() => pickDestination(d)}
              disabled={d.nearby && locating}
              className="flex w-full items-center gap-4 px-8 py-2 text-left hover:bg-soft disabled:opacity-60"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-soft text-2xl">{d.emoji}</span>
              <span>
                <span className="block font-semibold">{d.name}</span>
                <span className="block text-sm text-muted">{d.nearby && locating ? "Finding your location…" : d.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {(panel === "checkin" || panel === "checkout") && (
        <div className="absolute left-1/2 top-[78px] z-50 -translate-x-1/2 animate-fade-in rounded-[32px] bg-elevated px-8 pb-6 pt-8 shadow-panel">
          <DateRangeCalendar
            checkIn={draft.checkIn}
            checkOut={draft.checkOut}
            onChange={(checkIn, checkOut) => {
              setDraft({ ...draft, checkIn, checkOut });
              if (checkIn && !checkOut) setPanel("checkout");
              if (checkIn && checkOut) setPanel("who");
            }}
          />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              className="text-sm font-bold underline"
              onClick={() => setDraft({ ...draft, checkIn: null, checkOut: null })}
            >
              Clear dates
            </button>
          </div>
        </div>
      )}

      {panel === "who" && (
        <div className="absolute right-0 top-[78px] z-50 w-[425px] animate-fade-in rounded-[32px] bg-elevated px-8 py-4 shadow-panel">
          <GuestPicker value={draft} onChange={(g) => setDraft({ ...draft, ...g })} />
        </div>
      )}
    </div>
  );
}

function ClearButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        onClick();
      }}
      className="absolute right-4 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-soft-2 hover:bg-line"
      aria-label="Clear"
    >
      <X size={12} strokeWidth={3} />
    </button>
  );
}
