"use client";

import { ChevronDown, ChevronUp, Flag } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import DateRangeCalendar from "@/components/search/DateRangeCalendar";
import GuestPicker from "@/components/search/GuestPicker";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";
import { money, plural, shortDate } from "@/lib/format";
import type { DateRange, ListingDetail, Quote } from "@/lib/types";
import type { SearchState } from "@/lib/useSearchState";

type Guests = Pick<SearchState, "adults" | "children" | "infants" | "pets">;

interface Props {
  listing: ListingDetail;
  checkIn: string | null;
  checkOut: string | null;
  guests: Guests;
  blocked: DateRange[];
  isOwner: boolean;
  onDates: (checkIn: string | null, checkOut: string | null) => void;
  onGuests: (g: Guests) => void;
  onReserve: () => void;
}

/** Sticky reservation card: dates, guests, live price quote from the API, Reserve. */
export default function BookingCard({ listing, checkIn, checkOut, guests, blocked, isOwner, onDates, onGuests, onReserve }: Props) {
  const [panel, setPanel] = useState<"dates" | "guests" | null>(null);
  const [result, setResult] = useState<{ key: string; quote: Quote | null; error: string | null } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const guestCount = Math.max(1, guests.adults + guests.children);

  useEffect(() => {
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setPanel(null);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Ask the API for a price breakdown (it also re-checks availability).
  // Results are tagged with the dates they belong to, so stale ones are ignored.
  const quoteKey = checkIn && checkOut ? `${checkIn}|${checkOut}|${guestCount}` : null;
  useEffect(() => {
    if (!quoteKey || !checkIn || !checkOut) return;
    let cancelled = false;
    api
      .quote(listing.id, { check_in: checkIn, check_out: checkOut, guests: guestCount })
      .then((q) => !cancelled && setResult({ key: quoteKey, quote: q, error: q.available ? null : "Those dates are not available." }))
      .catch((e: Error) => !cancelled && setResult({ key: quoteKey, quote: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [listing.id, checkIn, checkOut, guestCount, quoteKey]);
  const current = result && result.key === quoteKey ? result : null;
  const quote = current?.quote ?? null;
  const quoteError = current?.error ?? null;

  const nightly = Number(listing.price_per_night);
  const ready = Boolean(checkIn && checkOut && quote?.available);

  const handleReserve = () => {
    if (!checkIn || !checkOut) {
      setPanel("dates");
      return;
    }
    if (quoteError) {
      toast.error(quoteError);
      return;
    }
    onReserve();
  };

  return (
    <div ref={ref} className="relative">
      <div className="rounded-xl border border-line bg-elevated p-6 shadow-card">
        <div className="mb-6 flex items-baseline gap-1">
          {quote && quote.available ? (
            <>
              <span className="text-[22px] font-extrabold underline">{money(quote.subtotal)}</span>
              <span>for {plural(quote.nights, "night")}</span>
            </>
          ) : (
            <>
              <span className="text-[22px] font-extrabold">{money(nightly)}</span>
              <span>night</span>
            </>
          )}
        </div>

        <div className="rounded-lg border border-line-strong">
          <button
            type="button"
            onClick={() => setPanel(panel === "dates" ? null : "dates")}
            className="grid w-full grid-cols-2 text-left"
          >
            <span className="border-r border-line-strong px-3 py-2.5">
              <span className="block text-[10px] font-extrabold uppercase">Check-in</span>
              <span className={`block text-sm ${checkIn ? "" : "text-muted"}`}>{checkIn ? shortDate(checkIn) : "Add date"}</span>
            </span>
            <span className="px-3 py-2.5">
              <span className="block text-[10px] font-extrabold uppercase">Checkout</span>
              <span className={`block text-sm ${checkOut ? "" : "text-muted"}`}>{checkOut ? shortDate(checkOut) : "Add date"}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setPanel(panel === "guests" ? null : "guests")}
            className="flex w-full items-center justify-between border-t border-line-strong px-3 py-2.5 text-left"
          >
            <span>
              <span className="block text-[10px] font-extrabold uppercase">Guests</span>
              <span className="block text-sm">
                {plural(guestCount, "guest")}
                {guests.infants ? `, ${plural(guests.infants, "infant")}` : ""}
                {guests.pets ? `, ${plural(guests.pets, "pet")}` : ""}
              </span>
            </span>
            {panel === "guests" ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>

        {isOwner ? (
          <Link
            href={`/host/listings/${listing.id}/edit`}
            className="mt-4 flex w-full items-center justify-center rounded-lg bg-ink py-3.5 font-bold text-on-ink hover:bg-black dark:hover:bg-[#e4e4e7]"
          >
            Edit your listing
          </Link>
        ) : (
          <Button variant="primary" className="mt-4 w-full" onClick={handleReserve}>
            {checkIn && checkOut ? "Reserve" : "Check availability"}
          </Button>
        )}

        {quoteError && <p className="mt-3 text-center text-sm font-semibold text-brand-dark">{quoteError}</p>}

        {ready && quote && (
          <>
            <p className="mt-3 text-center text-sm text-muted">You won&apos;t be charged yet</p>
            <div className="mt-5 space-y-3 text-[15px]">
              <Row label={`${money(quote.nightly_price)} x ${plural(quote.nights, "night")}`} value={money(quote.subtotal)} />
              {quote.cleaning_fee > 0 && <Row label="Cleaning fee" value={money(quote.cleaning_fee)} />}
              <Row label="Wanderstay service fee" value={money(quote.service_fee)} />
              {quote.taxes > 0 && <Row label="Taxes" value={money(quote.taxes)} />}
            </div>
            <div className="mt-5 flex justify-between border-t border-line pt-5 font-extrabold">
              <span>Total</span>
              <span>{money(quote.total_price)}</span>
            </div>
          </>
        )}
      </div>

      <p className="mt-6 flex items-center justify-center gap-3 text-sm text-muted">
        <Flag size={14} />
        <button className="underline" onClick={() => toast.show("Thanks — reporting listings is coming soon.")}>Report this listing</button>
      </p>

      {panel === "dates" && (
        <div className="absolute right-0 top-24 z-30 w-max animate-fade-in rounded-2xl bg-elevated p-8 shadow-panel">
          <div className="mb-6 flex items-start justify-between gap-6">
            <div>
              <h3 className="text-[22px] font-extrabold">
                {checkIn && checkOut ? plural(quote?.nights ?? 0, "night") : checkIn ? "Select checkout date" : "Select dates"}
              </h3>
              <p className="text-sm text-muted">
                {checkIn && checkOut ? `${shortDate(checkIn)} – ${shortDate(checkOut)}` : "Add your travel dates for exact pricing"}
              </p>
            </div>
          </div>
          <DateRangeCalendar
            checkIn={checkIn}
            checkOut={checkOut}
            blocked={blocked}
            onChange={(a, b) => {
              onDates(a, b);
            }}
          />
          <div className="mt-6 flex items-center justify-end gap-4">
            <button className="text-sm font-bold underline" onClick={() => onDates(null, null)}>Clear dates</button>
            <button className="rounded-lg bg-ink px-5 py-2.5 text-sm font-bold text-on-ink" onClick={() => setPanel(null)}>Close</button>
          </div>
        </div>
      )}

      {panel === "guests" && (
        <div className="absolute inset-x-6 top-[170px] z-30 animate-fade-in rounded-xl bg-elevated px-4 py-2 shadow-panel">
          <GuestPicker value={guests} onChange={onGuests} maxGuests={listing.max_guests} />
          <p className="pb-3 text-sm text-muted">
            This place has a maximum of {plural(listing.max_guests, "guest")}, not including infants.
          </p>
          <div className="flex justify-end pb-3">
            <button className="font-bold underline" onClick={() => setPanel(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="underline decoration-line-strong">{label}</span>
      <span>{value}</span>
    </div>
  );
}
