"use client";

import { format } from "date-fns";
import { ChevronLeft, CreditCard, Smartphone, Star, Wallet } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import DateRangeCalendar from "@/components/search/DateRangeCalendar";
import GuestPicker from "@/components/search/GuestPicker";
import Modal from "@/components/ui/Modal";
import { Button, Divider, SafeImage, Spinner } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";
import { formatRange, money, plural, rating, toDate } from "@/lib/format";
import type { DateRange, ListingDetail, Quote } from "@/lib/types";

const PAYMENT_OPTIONS = [
  { id: "card", label: "Credit or debit card", icon: CreditCard },
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "later", label: "Pay at check-in", icon: Wallet },
];

/** "Confirm and pay" — review the trip, pick a (mock) payment method, create the booking. */
export default function Checkout() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { user, ready, openLogin } = useAuth();
  const toast = useToast();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [blocked, setBlocked] = useState<DateRange[]>([]);
  const [result, setResult] = useState<{ key: string; quote: Quote | null; error: string | null } | null>(null);
  const [checkIn, setCheckIn] = useState(params.get("check_in"));
  const [checkOut, setCheckOut] = useState(params.get("check_out"));
  const [guests, setGuests] = useState({
    adults: Math.max(1, Number(params.get("adults")) || 1),
    children: Number(params.get("children")) || 0,
    infants: Number(params.get("infants")) || 0,
    pets: Number(params.get("pets")) || 0,
  });
  const [editing, setEditing] = useState<"dates" | "guests" | null>(null);
  const [payment, setPayment] = useState("card");
  const [submitting, setSubmitting] = useState(false);
  const guestCount = guests.adults + guests.children;

  useEffect(() => {
    Promise.all([api.listing(id), api.availability(id)])
      .then(([l, a]) => {
        setListing(l);
        setBlocked(a.booked);
      })
      .catch((e: Error) => toast.error(e.message));
  }, [id, toast]);

  // Price + availability check for the chosen dates (tagged so stale responses are ignored).
  const quoteKey = checkIn && checkOut ? `${checkIn}|${checkOut}|${guestCount}` : null;
  useEffect(() => {
    if (!quoteKey || !checkIn || !checkOut) return;
    let cancelled = false;
    api
      .quote(id, { check_in: checkIn, check_out: checkOut, guests: Math.max(1, guestCount) })
      .then((q) =>
        !cancelled &&
        setResult({ key: quoteKey, quote: q, error: q.available ? null : "Those dates are no longer available. Choose different dates." }),
      )
      .catch((e: Error) => !cancelled && setResult({ key: quoteKey, quote: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [id, checkIn, checkOut, guestCount, quoteKey]);
  const current = result && result.key === quoteKey ? result : null;
  const quote = current?.quote ?? null;
  const quoteError = current?.error ?? null;

  const confirm = async () => {
    if (!user) {
      openLogin();
      return;
    }
    if (!checkIn || !checkOut) {
      setEditing("dates");
      return;
    }
    setSubmitting(true);
    try {
      const booking = await api.createBooking({ listing_id: Number(id), check_in: checkIn, check_out: checkOut, guests: guestCount });
      toast.success("Reservation confirmed!", { image: listing?.images[0]?.url });
      router.push(`/trips?confirmed=${booking.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't complete your booking.");
      api.availability(id).then((a) => setBlocked(a.booked)).catch(() => {});
      setSubmitting(false);
    }
  };

  if (!listing) {
    return <div className="flex min-h-[60vh] items-center justify-center"><Spinner /></div>;
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 pb-16 pt-6 sm:px-6 md:px-10 md:pt-14 xl:px-0">
      <div className="mb-8 flex items-center gap-3 md:-ml-14">
        <button onClick={() => router.back()} className="rounded-full p-3 hover:bg-soft" aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-[26px] font-extrabold md:text-[32px]">Confirm and pay</h1>
      </div>

      <div className="grid gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-24">
        <div className="order-2 md:order-1">
          <section className="pb-8">
            <h2 className="mb-6 text-[22px] font-extrabold">Your trip</h2>
            <TripRow
              label="Dates"
              value={checkIn && checkOut ? formatRange(checkIn, checkOut, true) : "Add dates"}
              onEdit={() => setEditing("dates")}
            />
            <TripRow
              label="Guests"
              value={`${plural(Math.max(1, guestCount), "guest")}${guests.infants ? `, ${plural(guests.infants, "infant")}` : ""}${guests.pets ? `, ${plural(guests.pets, "pet")}` : ""}`}
              onEdit={() => setEditing("guests")}
            />
            {quoteError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-brand-dark dark:bg-red-950/60 dark:text-red-300">{quoteError}</p>}
          </section>
          <Divider />

          <section className="py-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[22px] font-extrabold">Pay with</h2>
              <span className="text-xs text-muted">Demo — no real payment</span>
            </div>
            <div className="overflow-hidden rounded-xl border border-line-strong">
              {PAYMENT_OPTIONS.map((opt) => (
                <label key={opt.id} className="flex cursor-pointer items-center gap-4 border-b border-line px-4 py-4 last:border-b-0 hover:bg-soft">
                  <opt.icon size={22} strokeWidth={1.5} />
                  <span className="flex-1 font-semibold">{opt.label}</span>
                  <input
                    type="radio"
                    name="payment"
                    checked={payment === opt.id}
                    onChange={() => setPayment(opt.id)}
                    className="h-5 w-5 accent-ink"
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">
              Payments are simulated for this demo. Confirming creates a real reservation and blocks the dates, but no money
              is charged and no card details are collected.
            </p>
          </section>
          <Divider />

          <section className="py-8">
            <h2 className="mb-3 text-[22px] font-extrabold">Cancellation policy</h2>
            <p>
              <b>Free cancellation before {checkIn ? format(toDate(checkIn), "d MMM") : "check-in"}.</b> Cancel from
              your Trips page and the dates open up for other guests straight away.
            </p>
          </section>
          <Divider />

          <section className="py-8">
            <h2 className="mb-3 text-[22px] font-extrabold">Ground rules</h2>
            <p className="mb-3">We ask every guest to remember a few simple things about what makes a great guest.</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Follow the house rules</li>
              <li>Treat your host&apos;s home like your own</li>
            </ul>
          </section>
          <Divider />

          <p className="py-6 text-xs text-muted">
            By selecting the button below, I agree to the host&apos;s house rules and the demo terms. This is a mocked checkout
            built for an assignment.
          </p>
          <Button
            variant="primary"
            className="w-full md:w-auto md:px-10"
            onClick={confirm}
            loading={submitting}
            disabled={!ready || Boolean(quoteError) || !quote}
          >
            {user ? "Confirm and pay" : "Log in to book"}
          </Button>
        </div>

        <aside className="order-1 md:order-2">
          <div className="sticky top-8 rounded-xl border border-line bg-elevated p-4 sm:p-6">
            <div className="flex gap-4 border-b border-line pb-6">
              <SafeImage src={listing.images[0]?.url} alt={listing.title} className="h-24 w-28 shrink-0 rounded-lg" width={320} />
              <div className="min-w-0">
                <Link href={`/rooms/${listing.id}`} className="line-clamp-2 font-bold hover:underline">{listing.title}</Link>
                <p className="text-sm text-muted">{listing.room_type_label} · {listing.property_type_label}</p>
                <p className="mt-1 flex items-center gap-1 text-xs">
                  <Star size={11} className="fill-ink" /> <b>{rating(listing.avg_rating)}</b>
                  <span className="text-muted">({listing.review_count})</span>
                  {listing.host.is_superhost && <span className="text-muted">· Superhost</span>}
                </p>
              </div>
            </div>

            <h3 className="py-6 text-[22px] font-extrabold">Price details</h3>
            {quote && quote.available ? (
              <div className="space-y-3 text-[15px]">
                <Line label={`${money(quote.nightly_price)} x ${plural(quote.nights, "night")}`} value={money(quote.subtotal)} />
                {quote.cleaning_fee > 0 && <Line label="Cleaning fee" value={money(quote.cleaning_fee)} />}
                <Line label="Wanderstay service fee" value={money(quote.service_fee)} />
                {quote.taxes > 0 && <Line label="Taxes" value={money(quote.taxes)} />}
                <div className="flex justify-between border-t border-line pt-5 font-extrabold">
                  <span>Total (INR)</span>
                  <span>{money(quote.total_price)}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">Choose available dates to see the price.</p>
            )}
          </div>
        </aside>
      </div>

      <Modal open={editing === "dates"} onClose={() => setEditing(null)} title="Change dates" size="lg"
        footer={
          <div className="flex justify-between">
            <button className="font-bold underline" onClick={() => { setCheckIn(null); setCheckOut(null); }}>Clear dates</button>
            <button className="rounded-lg bg-ink px-6 py-3 font-bold text-on-ink disabled:opacity-40" disabled={!checkIn || !checkOut} onClick={() => setEditing(null)}>
              Save
            </button>
          </div>
        }
      >
        <div className="flex justify-center">
          <DateRangeCalendar checkIn={checkIn} checkOut={checkOut} blocked={blocked} onChange={(a, b) => { setCheckIn(a); setCheckOut(b); }} />
        </div>
      </Modal>

      <Modal open={editing === "guests"} onClose={() => setEditing(null)} title="Guests" size="sm"
        footer={<div className="flex justify-end"><button className="rounded-lg bg-ink px-6 py-3 font-bold text-on-ink" onClick={() => setEditing(null)}>Save</button></div>}
      >
        <GuestPicker value={guests} onChange={(g) => setGuests({ ...g, adults: Math.max(1, g.adults) })} maxGuests={listing.max_guests} />
        <p className="text-sm text-muted">This place has a maximum of {plural(listing.max_guests, "guest")}, not including infants.</p>
      </Modal>
    </div>
  );
}

function TripRow({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <div className="flex items-start justify-between py-3">
      <div>
        <p className="font-bold">{label}</p>
        <p>{value}</p>
      </div>
      <button onClick={onEdit} className="font-bold underline">Edit</button>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
