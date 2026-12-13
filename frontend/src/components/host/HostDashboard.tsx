"use client";

import { Eye, EyeOff, Pencil, Plus, ShieldCheck, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import Modal from "@/components/ui/Modal";
import { Avatar, Button, SafeImage, Spinner } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";
import { formatRange, locationLabel, money, plural, rating } from "@/lib/format";
import type { Booking, HostListing, Timeline } from "@/lib/types";

type Tab = "reservations" | "listings";
type ResFilter = "upcoming" | "current" | "past" | "cancelled";

const RES_FILTERS: { key: ResFilter; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "current", label: "Currently hosting" },
  { key: "past", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

export default function HostDashboard() {
  const { user, ready, openLogin, becomeHost } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("listings");
  const [listings, setListings] = useState<HostListing[] | null>(null);
  const [reservations, setReservations] = useState<Booking[] | null>(null);
  const [resFilter, setResFilter] = useState<ResFilter>("upcoming");
  const [deleting, setDeleting] = useState<HostListing | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [listingFilter, setListingFilter] = useState<number | "">("");

  const load = useCallback(() => {
    api.hostListings().then(setListings).catch((e: Error) => toast.error(e.message));
    api.hostReservations().then(setReservations).catch((e: Error) => toast.error(e.message));
  }, [toast]);

  useEffect(() => {
    if (user?.is_host) load();
  }, [user, load]);

  const stats = useMemo(() => {
    const active = listings?.filter((l) => l.is_active).length ?? 0;
    const upcoming = reservations?.filter((r) => r.timeline === "upcoming").length ?? 0;
    const earnings = (reservations ?? [])
      .filter((r) => r.status === "confirmed")
      .reduce((sum, r) => sum + Number(r.subtotal) + Number(r.cleaning_fee), 0);
    const rated = (listings ?? []).filter((l) => l.avg_rating);
    const avg = rated.length ? rated.reduce((s, l) => s + (l.avg_rating ?? 0), 0) / rated.length : null;
    return { active, upcoming, earnings, avg };
  }, [listings, reservations]);

  const shownReservations = (reservations ?? [])
    .filter((r) => r.timeline === resFilter)
    .filter((r) => listingFilter === "" || r.listing.id === listingFilter)
    .sort((a, b) => (resFilter === "past" ? b.check_in.localeCompare(a.check_in) : a.check_in.localeCompare(b.check_in)));

  const togglePause = async (l: HostListing) => {
    try {
      await api.updateListing(l.id, { is_active: !l.is_active });
      toast.success(l.is_active ? "Listing paused — hidden from search" : "Listing is live again");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the listing.");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.deleteListing(deleting.id);
      toast.success("Listing deleted");
      setDeleting(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't delete the listing.");
    } finally {
      setBusy(false);
    }
  };

  const confirmCancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try {
      await api.cancelBooking(cancelling.id);
      toast.success("Reservation cancelled. The guest gets a full refund.");
      setCancelling(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't cancel the reservation.");
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <Centered><Spinner /></Centered>;

  if (!user) {
    return (
      <Page>
        <h1 className="text-[32px] font-extrabold">Hosting</h1>
        <p className="mt-2 text-muted">Log in with a host account to manage your listings.</p>
        <Button className="mt-6" variant="primary" onClick={openLogin}>Log in</Button>
      </Page>
    );
  }

  if (!user.is_host) {
    return (
      <Page>
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <h1 className="text-[32px] font-extrabold leading-tight sm:text-[40px] md:text-[56px]">
              Your home could make <span className="text-brand">{money(45000)}</span> a month
            </h1>
            <p className="mt-4 text-lg text-muted">Share your space, set your own price and welcome guests from around the world.</p>
            <Button
              variant="primary"
              className="mt-8"
              onClick={async () => {
                try {
                  await becomeHost();
                  toast.success("You're now a host! Create your first listing.");
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Something went wrong.");
                }
              }}
            >
              Become a host
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {["Set up your listing in minutes", "Choose your own prices", "Approve every booking", "Get paid securely"].map((t, i) => (
              <div key={t} className="rounded-2xl bg-soft p-5 md:p-6">
                <span className="text-3xl">{["🏡", "💸", "✅", "🔒"][i]}</span>
                <p className="mt-6 font-bold">{t}</p>
              </div>
            ))}
          </div>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted">Host dashboard</p>
          <h1 className="text-[32px] font-extrabold">Welcome back, {user.name}</h1>
        </div>
        <Link href="/host/listings/new" className="flex items-center gap-2 rounded-lg bg-ink px-5 py-3 font-bold text-on-ink hover:bg-black dark:hover:bg-[#e4e4e7]">
          <Plus size={18} /> Create listing
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:gap-4 lg:grid-cols-4">
        <StatCard label="Active listings" value={String(stats.active)} />
        <StatCard label="Upcoming reservations" value={String(stats.upcoming)} />
        <StatCard label="Total earnings" value={money(stats.earnings)} />
        <StatCard label="Average rating" value={stats.avg ? `${stats.avg.toFixed(2)} ★` : "–"} sub={user.is_superhost ? "Superhost" : undefined} />
      </div>

      <div className="no-scrollbar mt-10 flex gap-6 overflow-x-auto border-b border-line">
        {(["listings", "reservations"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 pb-3 font-bold capitalize ${tab === t ? "border-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t === "listings" ? `Listings (${listings?.length ?? 0})` : `Reservations (${reservations?.length ?? 0})`}
          </button>
        ))}
      </div>

      {tab === "listings" && (
        <div className="mt-8">
          {!listings ? (
            <Centered><Spinner /></Centered>
          ) : listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center md:p-10">
              <h2 className="text-[22px] font-extrabold">You don&apos;t have any listings yet</h2>
              <p className="mt-2 text-muted">Create your first listing to start welcoming guests.</p>
              <Link href="/host/listings/new" className="mt-6 inline-block rounded-lg bg-brand-gradient px-6 py-3 font-bold text-white">
                Create a listing
              </Link>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-elevated">
              <div className="hidden grid-cols-[minmax(0,2.4fr)_1fr_1fr_1fr_1fr_auto] gap-4 border-b border-line bg-soft px-5 py-3 text-xs font-bold uppercase text-muted lg:grid">
                <span>Listing</span><span>Status</span><span>Price</span><span>Bookings</span><span>Earnings</span><span className="w-32 text-right">Actions</span>
              </div>
              {listings.map((l) => (
                <div key={l.id} className="grid grid-cols-1 items-center gap-4 border-b border-line px-5 py-4 last:border-b-0 lg:grid-cols-[minmax(0,2.4fr)_1fr_1fr_1fr_1fr_auto]">
                  <Link href={`/rooms/${l.id}`} className="flex min-w-0 items-center gap-4">
                    <SafeImage src={l.images[0]} alt={l.title} className="h-16 w-20 shrink-0 rounded-lg" width={320} />
                    <span className="min-w-0">
                      <span className="block truncate font-bold hover:underline">{l.title}</span>
                      <span className="flex items-center gap-1 text-sm text-muted">
                        {locationLabel(l)} · <Star size={11} className="fill-ink text-ink" /> {rating(l.avg_rating)}
                      </span>
                    </span>
                  </Link>
                  <span>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${l.is_active ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" : "bg-soft-2 text-muted"}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${l.is_active ? "bg-emerald-600" : "bg-muted"}`} />
                      {l.is_active ? "Listed" : "Paused"}
                    </span>
                  </span>
                  <span className="text-sm"><b>{money(l.price_per_night)}</b> <span className="text-muted">/ night</span></span>
                  <span className="text-sm">{l.upcoming_bookings} upcoming <span className="text-muted">· {l.total_bookings} total</span></span>
                  <span className="text-sm font-semibold">{money(l.earnings)}</span>
                  <span className="flex flex-wrap gap-1 lg:w-32 lg:justify-end">
                    <IconAction href={`/host/listings/${l.id}/edit`} label="Edit"><Pencil size={16} /></IconAction>
                    <IconAction onClick={() => togglePause(l)} label={l.is_active ? "Pause" : "Unpause"}>
                      {l.is_active ? <EyeOff size={16} /> : <Eye size={16} />}
                    </IconAction>
                    <IconAction onClick={() => setDeleting(l)} label="Delete" danger><Trash2 size={16} /></IconAction>
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-10 flex items-start gap-4 rounded-2xl bg-soft p-6">
            <ShieldCheck className="shrink-0 text-brand" />
            <div>
              <p className="font-bold">Identity verification · Coming soon</p>
              <p className="text-sm text-muted">Verified hosts get a badge on their profile and listings.</p>
            </div>
          </div>
        </div>
      )}

      {tab === "reservations" && (
        <div className="mt-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {RES_FILTERS.map((f) => {
                const n = (reservations ?? []).filter((r) => r.timeline === f.key && (listingFilter === "" || r.listing.id === listingFilter)).length;
                return (
                  <button
                    key={f.key}
                    onClick={() => setResFilter(f.key)}
                    className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${resFilter === f.key ? "border-ink bg-ink text-on-ink" : "border-line hover:border-ink"}`}
                  >
                    {f.label} ({n})
                  </button>
                );
              })}
            </div>
            <select
              value={listingFilter}
              onChange={(e) => setListingFilter(e.target.value ? Number(e.target.value) : "")}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink sm:w-auto"
              aria-label="Filter by listing"
            >
              <option value="" className="bg-surface text-ink">All listings</option>
              {listings?.map((l) => <option key={l.id} value={l.id} className="bg-surface text-ink">{l.title}</option>)}
            </select>
          </div>

          {!reservations ? (
            <Centered><Spinner /></Centered>
          ) : shownReservations.length === 0 ? (
            <div className="rounded-2xl bg-soft p-10 text-center">
              <p className="text-lg font-bold">You don&apos;t have any {RES_FILTERS.find((f) => f.key === resFilter)?.label.toLowerCase()} reservations</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-elevated">
              {shownReservations.map((r) => (
                <div key={r.id} className="flex flex-col gap-4 border-b border-line px-5 py-4 last:border-b-0 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <Avatar name={r.guest.name} size={44} />
                    <div className="min-w-0">
                      <p className="font-bold">{r.guest.name} <span className="font-normal text-muted">· {plural(r.guests, "guest")}</span></p>
                      <p className="truncate text-sm text-muted">{r.listing.title}</p>
                    </div>
                  </div>
                  <div className="text-sm md:w-48">
                    <p className="font-semibold">{formatRange(r.check_in, r.check_out, true)}</p>
                    <p className="text-muted">{plural(r.nights, "night")}</p>
                  </div>
                  <div className="text-sm md:w-36">
                    <p className="font-semibold">{money(Number(r.subtotal) + Number(r.cleaning_fee))}</p>
                    <p className="text-muted">Your payout</p>
                  </div>
                  <div className="flex items-center gap-2 md:w-40 md:justify-end">
                    <ResStatus timeline={r.timeline} />
                    {r.timeline === "upcoming" && (
                      <button onClick={() => setCancelling(r)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold hover:border-ink">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete listing?"
        size="sm"
        footer={
          <div className="flex justify-between">
            <button className="font-bold underline" onClick={() => setDeleting(null)}>Cancel</button>
            <Button onClick={confirmDelete} loading={busy} className="bg-red-600! text-white! hover:bg-red-700!">Delete</Button>
          </div>
        }
      >
        {deleting && (
          <p>
            <b>{deleting.title}</b> and its photos, reviews and past reservations will be permanently removed. Listings with
            upcoming reservations can&apos;t be deleted — pause them instead.
          </p>
        )}
      </Modal>

      <Modal
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title="Cancel reservation?"
        size="sm"
        footer={
          <div className="flex justify-between">
            <button className="font-bold underline" onClick={() => setCancelling(null)}>Keep reservation</button>
            <Button onClick={confirmCancel} loading={busy}>Cancel reservation</Button>
          </div>
        }
      >
        {cancelling && (
          <p>
            {cancelling.guest.name}&apos;s stay ({formatRange(cancelling.check_in, cancelling.check_out, true)}) will be cancelled
            and they&apos;ll receive a full refund. The dates will open up again.
          </p>
        )}
      </Modal>
    </Page>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-elevated p-4 md:p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 truncate text-xl font-extrabold md:text-2xl">{value}</p>
      {sub && <p className="mt-1 text-xs font-bold text-brand">{sub}</p>}
    </div>
  );
}

function ResStatus({ timeline }: { timeline: Timeline }) {
  const map: Record<Timeline, [string, string]> = {
    upcoming: ["Confirmed", "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"],
    current: ["Checked in", "bg-brand/10 text-brand-dark dark:bg-brand/20 dark:text-rose-300"],
    past: ["Completed", "bg-soft text-muted"],
    cancelled: ["Cancelled", "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"],
  };
  const [label, cls] = map[timeline];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{label}</span>;
}

function IconAction({ children, label, href, onClick, danger }: {
  children: React.ReactNode; label: string; href?: string; onClick?: () => void; danger?: boolean;
}) {
  const cls = `flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold hover:bg-soft ${danger ? "text-red-600 dark:text-red-400" : ""}`;
  if (href) return <Link href={href} className={cls} title={label}>{children}<span className="lg:sr-only">{label}</span></Link>;
  return <button onClick={onClick} className={cls} title={label}>{children}<span className="lg:sr-only">{label}</span></button>;
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 md:py-14 xl:px-10">{children}</div>;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-[30vh] items-center justify-center">{children}</div>;
}
