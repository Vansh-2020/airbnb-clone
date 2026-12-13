"use client";

import { format } from "date-fns";
import { Search, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

import { useToast } from "@/context/ToastContext";
import { toDate } from "@/lib/format";
import { getCurrentPosition, roundCoord } from "@/lib/geolocation";
import { type SearchState, EMPTY_SEARCH, isNearby, totalGuests, useSearchState } from "@/lib/useSearchState";

import DateRangeCalendar from "./DateRangeCalendar";
import { type Destination, SUGGESTED_DESTINATIONS } from "./destinations";
import GuestPicker from "./GuestPicker";

type Step = "where" | "when" | "who";

/** Full-screen, step-by-step search used on phones. */
export default function MobileSearch({ onClose }: { onClose: () => void }) {
  const { search, submit } = useSearchState();
  const [draft, setDraft] = useState<SearchState>(search);
  const [step, setStep] = useState<Step>("where");
  const [locating, setLocating] = useState(false);
  const toast = useToast();

  const pick = async (d: Destination) => {
    if (!d.nearby) {
      setDraft({ ...draft, location: d.query, nearLat: null, nearLng: null });
      setStep("when");
      return;
    }
    setLocating(true);
    try {
      const { lat, lng } = await getCurrentPosition();
      setDraft({ ...draft, location: "", nearLat: roundCoord(lat), nearLng: roundCoord(lng) });
      setStep("when");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't get your location.");
    } finally {
      setLocating(false);
    }
  };

  const guests = totalGuests(draft);
  const dates =
    draft.checkIn && draft.checkOut
      ? `${format(toDate(draft.checkIn), "MMM d")} – ${format(toDate(draft.checkOut), "MMM d")}`
      : "Add dates";

  const go = () => {
    submit(draft);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex animate-fade-in flex-col bg-soft">
      <div className="flex items-center px-6 pt-4">
        <button onClick={onClose} className="rounded-full border border-line bg-elevated p-2" aria-label="Close search">
          <X size={16} />
        </button>
        <span className="flex-1 text-center font-bold">Homes</span>
        <span className="w-8" />
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3 pt-5">
        <Card active={step === "where"} label="Where" value={isNearby(draft) ? "Nearby" : draft.location || "I'm flexible"} onOpen={() => setStep("where")}>
          <h2 className="mb-4 text-2xl font-extrabold">Where to?</h2>
          <div className="flex items-center gap-3 rounded-xl border border-line-strong px-4 py-3.5">
            <Search size={16} strokeWidth={3} />
            <input
              autoFocus
              value={draft.location}
              onChange={(e) => setDraft({ ...draft, location: e.target.value, nearLat: null, nearLng: null })}
              onKeyDown={(e) => e.key === "Enter" && setStep("when")}
              placeholder={isNearby(draft) ? "📍 Nearby" : "Search destinations"}
              className="w-full bg-transparent text-sm font-semibold outline-none placeholder:font-normal"
            />
          </div>
          <div className="mt-4 space-y-1">
            {SUGGESTED_DESTINATIONS.slice(0, 6).map((d) => (
              <button
                key={d.name}
                onClick={() => pick(d)}
                disabled={d.nearby && locating}
                className="flex w-full items-center gap-4 rounded-xl py-2 text-left disabled:opacity-60"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-soft text-xl">{d.emoji}</span>
                <span>
                  <span className="block text-sm font-semibold">{d.name}</span>
                  <span className="block text-xs text-muted">{d.nearby && locating ? "Finding your location…" : d.blurb}</span>
                </span>
              </button>
            ))}
          </div>
        </Card>

        <Card active={step === "when"} label="When" value={dates} onOpen={() => setStep("when")}>
          <h2 className="mb-4 text-2xl font-extrabold">When&apos;s your trip?</h2>
          <DateRangeCalendar
            months={1}
            checkIn={draft.checkIn}
            checkOut={draft.checkOut}
            onChange={(checkIn, checkOut) => setDraft({ ...draft, checkIn, checkOut })}
          />
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <button className="font-bold underline" onClick={() => setDraft({ ...draft, checkIn: null, checkOut: null })}>
              Reset
            </button>
            <button className="rounded-lg bg-ink px-6 py-3 font-bold text-on-ink" onClick={() => setStep("who")}>
              Next
            </button>
          </div>
        </Card>

        <Card active={step === "who"} label="Who" value={guests ? `${guests} guests` : "Add guests"} onOpen={() => setStep("who")}>
          <h2 className="mb-2 text-2xl font-extrabold">Who&apos;s coming?</h2>
          <GuestPicker value={draft} onChange={(g) => setDraft({ ...draft, ...g })} />
        </Card>
      </div>

      <div className="flex items-center justify-between border-t border-line bg-elevated px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button className="font-bold underline" onClick={() => setDraft(EMPTY_SEARCH)}>
          Clear all
        </button>
        <button onClick={go} className="bg-brand-gradient flex items-center gap-2 rounded-lg px-6 py-3.5 font-bold text-white">
          <Search size={16} strokeWidth={3} /> Search
        </button>
      </div>
    </div>,
    document.body,
  );
}

function Card({ active, label, value, onOpen, children }: {
  active: boolean; label: string; value: string; onOpen: () => void; children: React.ReactNode;
}) {
  if (!active) {
    return (
      <button onClick={onOpen} className="flex w-full items-center justify-between rounded-2xl bg-elevated px-5 py-5 text-sm shadow-float">
        <span className="text-muted">{label}</span>
        <span className="font-semibold">{value}</span>
      </button>
    );
  }
  return <div className="rounded-3xl bg-elevated p-4 shadow-card md:p-6">{children}</div>;
}
