"use client";

import { CircleCheck, Star } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import Modal from "@/components/ui/Modal";
import { Button, SafeImage, Spinner } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";
import { formatRange, locationLabel, money, plural } from "@/lib/format";
import type { Booking, Timeline } from "@/lib/types";

import ReviewModal from "./ReviewModal";

const TABS: { key: "upcoming" | "past" | "cancelled"; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
];

const inTab = (tab: string, t: Timeline) =>
  tab === "upcoming" ? t === "upcoming" || t === "current" : tab === t;

/** "My Trips": the guest's bookings, with cancel and review actions. */
export default function Trips() {
  const { user, ready, openLogin } = useAuth();
  const toast = useToast();
  const params = useSearchParams();
  const confirmedId = Number(params.get("confirmed")) || null;

  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [tab, setTab] = useState<"upcoming" | "past" | "cancelled">("upcoming");
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [reviewing, setReviewing] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.myBookings().then(setBookings).catch((e: Error) => toast.error(e.message));
  }, [toast]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const confirmed = useMemo(() => bookings?.find((b) => b.id === confirmedId), [bookings, confirmedId]);
  const visible = useMemo(() => (bookings ?? []).filter((b) => inTab(tab, b.timeline)), [bookings, tab]);
  const sorted = tab === "upcoming" ? [...visible].sort((a, b) => a.check_in.localeCompare(b.check_in)) : visible;

  const cancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try {
      await api.cancelBooking(cancelling.id);
      toast.success("Your reservation was cancelled. The dates are free again.");
      setCancelling(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't cancel this trip.");
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <Centered><Spinner /></Centered>;
  if (!user) {
    return (
      <Page>
        <h1 className="mb-8 text-[32px] font-extrabold">Trips</h1>
        <div className="border-y border-line py-10">
          <h2 className="text-[22px] font-extrabold">Log in to view your trips</h2>
          <p className="mt-2 text-muted">You can create, view or edit trips once you&apos;ve logged in.</p>
          <Button className="mt-6" variant="primary" onClick={openLogin}>Log in</Button>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <h1 className="mb-8 text-[32px] font-extrabold">Trips</h1>

      {confirmed && (
        <div className="mb-10 flex flex-col gap-6 rounded-2xl border border-line bg-elevated p-4 shadow-card sm:p-6 md:flex-row md:items-center">
          <SafeImage src={confirmed.listing.image} alt={confirmed.listing.title} className="h-32 w-full rounded-xl md:w-48" />
          <div className="flex-1">
            <p className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400"><CircleCheck size={18} /> Reservation confirmed</p>
            <h2 className="mt-1 text-[22px] font-extrabold">You&apos;re going to {confirmed.listing.city}!</h2>
            <p className="text-muted">
              {formatRange(confirmed.check_in, confirmed.check_out, true)} · {plural(confirmed.guests, "guest")} · Paid{" "}
              {money(confirmed.total_price)}
            </p>
            <p className="mt-1 text-xs text-muted">Confirmation code {confirmed.payment_reference}</p>
          </div>
          <Link href={`/rooms/${confirmed.listing.id}`} className="rounded-lg border border-ink px-5 py-3 text-center font-bold hover:bg-soft">
            View listing
          </Link>
        </div>
      )}

      <div className="no-scrollbar mb-8 flex gap-2 overflow-x-auto border-b border-line">
        {TABS.map((t) => {
          const n = (bookings ?? []).filter((b) => inTab(t.key, b.timeline)).length;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`-mb-px border-b-2 px-3 pb-3 font-semibold transition ${
                tab === t.key ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t.label} {bookings && <span className="text-muted">({n})</span>}
            </button>
          );
        })}
      </div>

      {!bookings ? (
        <Centered><Spinner /></Centered>
      ) : sorted.length === 0 ? (
        <div className="border-b border-line pb-10">
          <h2 className="text-[22px] font-extrabold">
            {tab === "upcoming" ? "No trips booked... yet!" : tab === "past" ? "No past trips" : "No cancelled trips"}
          </h2>
          <p className="mt-2 text-muted">Time to dust off your bags and start planning your next adventure.</p>
          <Link href="/" className="mt-6 inline-block rounded-lg border border-ink px-6 py-3 font-bold hover:bg-soft">
            Start searching
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((b) => (
            <article key={b.id} className={`overflow-hidden rounded-2xl border border-line bg-elevated ${b.id === confirmedId ? "ring-2 ring-ink" : ""}`}>
              <Link href={`/rooms/${b.listing.id}`} className="block">
                <SafeImage src={b.listing.image} alt={b.listing.title} className="aspect-[16/10] w-full" />
              </Link>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-extrabold">{locationLabel(b.listing)}</h3>
                    <p className="truncate text-sm text-muted">{b.listing.title} · Hosted by {b.listing.host_name}</p>
                  </div>
                  <StatusPill timeline={b.timeline} />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                  <div>
                    <p className="text-muted">Dates</p>
                    <p className="font-semibold">{formatRange(b.check_in, b.check_out, true)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Guests · Total</p>
                    <p className="font-semibold">{b.guests} · {money(b.total_price)}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {b.timeline === "upcoming" && (
                    <button onClick={() => setCancelling(b)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:border-ink">
                      Cancel trip
                    </button>
                  )}
                  {b.can_review && (
                    <button onClick={() => setReviewing(b)} className="flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink">
                      <Star size={14} /> Write a review
                    </button>
                  )}
                  {b.has_review && <span className="rounded-lg bg-soft px-4 py-2 text-sm text-muted">Reviewed ✓</span>}
                  <Link href={`/rooms/${b.listing.id}`} className="rounded-lg px-4 py-2 text-sm font-semibold underline hover:bg-soft">
                    {b.timeline === "past" ? "Book again" : "View listing"}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title="Cancel your trip?"
        size="sm"
        footer={
          <div className="flex justify-between">
            <button className="font-bold underline" onClick={() => setCancelling(null)}>Keep trip</button>
            <Button onClick={cancel} loading={busy}>Cancel reservation</Button>
          </div>
        }
      >
        {cancelling && (
          <p>
            Your stay at <b>{cancelling.listing.title}</b> ({formatRange(cancelling.check_in, cancelling.check_out, true)}) will be
            cancelled and you&apos;ll get a full refund of {money(cancelling.total_price)}. This can&apos;t be undone.
          </p>
        )}
      </Modal>

      <ReviewModal
        booking={reviewing}
        onClose={() => setReviewing(null)}
        onDone={() => {
          setReviewing(null);
          load();
        }}
      />
    </Page>
  );
}

function StatusPill({ timeline }: { timeline: Timeline }) {
  const styles: Record<Timeline, string> = {
    upcoming: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    current: "bg-brand/10 text-brand-dark dark:bg-brand/20 dark:text-rose-300",
    past: "bg-soft text-muted",
    cancelled: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
  };
  const label = { upcoming: "Confirmed", current: "Happening now", past: "Completed", cancelled: "Cancelled" }[timeline];
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${styles[timeline]}`}>{label}</span>;
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 md:py-14 xl:px-10">{children}</div>;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-[40vh] items-center justify-center">{children}</div>;
}
