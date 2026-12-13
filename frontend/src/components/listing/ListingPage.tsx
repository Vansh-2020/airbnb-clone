"use client";

import { Award, ChevronLeft, Share, Star } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { LocationMap } from "@/components/map";
import DateRangeCalendar from "@/components/search/DateRangeCalendar";
import { Avatar, Button, Divider, Spinner } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import { formatRange, money, nightsBetween, plural, rating, shortDate, yearsSince } from "@/lib/format";
import type { DateRange, ListingDetail, Review } from "@/lib/types";
import { useWishlist } from "@/lib/useWishlist";

import BookingCard from "./BookingCard";
import PhotoGallery from "./PhotoGallery";
import { Amenities, Description, Highlights, MeetHost, Reviews, ThingsToKnow } from "./Sections";

type Guests = { adults: number; children: number; infants: number; pets: number };

export default function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { user, openLogin } = useAuth();
  const toast = useToast();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [blocked, setBlocked] = useState<DateRange[]>([]);
  const [notFound, setNotFound] = useState(false);

  const [checkIn, setCheckIn] = useState<string | null>(params.get("check_in"));
  const [checkOut, setCheckOut] = useState<string | null>(params.get("check_out"));
  const [guests, setGuests] = useState<Guests>({
    adults: Math.max(1, Number(params.get("adults")) || 1),
    children: Number(params.get("children")) || 0,
    infants: Number(params.get("infants")) || 0,
    pets: Number(params.get("pets")) || 0,
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.listing(id), api.reviews(id), api.availability(id)])
      .then(([l, r, a]) => {
        if (cancelled) return;
        setListing(l);
        setReviews(r.results);
        setBlocked(a.booked);
      })
      .catch((e) => {
        if (!cancelled && e instanceof ApiError && e.status === 404) setNotFound(true);
        else if (!cancelled) toast.error(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id, user?.id, toast]);

  // Keep the URL in sync so the page is shareable with dates/guests.
  const syncUrl = useCallback(
    (ci: string | null, co: string | null, g: Guests) => {
      const p = new URLSearchParams();
      if (ci) p.set("check_in", ci);
      if (ci && co) p.set("check_out", co);
      if (g.adults > 1) p.set("adults", String(g.adults));
      if (g.children) p.set("children", String(g.children));
      if (g.infants) p.set("infants", String(g.infants));
      if (g.pets) p.set("pets", String(g.pets));
      const qs = p.toString();
      router.replace(`/rooms/${id}${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [id, router],
  );

  const setDates = (ci: string | null, co: string | null) => {
    setCheckIn(ci);
    setCheckOut(co);
    syncUrl(ci, co, guests);
  };
  const changeGuests = (g: Guests) => {
    setGuests(g);
    syncUrl(checkIn, checkOut, g);
  };

  const reserve = () => {
    if (!user) {
      toast.show("Log in to book this stay.");
      openLogin();
      return;
    }
    const p = new URLSearchParams({ check_in: checkIn!, check_out: checkOut!, adults: String(guests.adults) });
    if (guests.children) p.set("children", String(guests.children));
    if (guests.infants) p.set("infants", String(guests.infants));
    if (guests.pets) p.set("pets", String(guests.pets));
    router.push(`/book/${id}?${p.toString()}`);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
    } catch {
      toast.show("Copy the link from your browser's address bar to share.");
    }
  };

  if (notFound) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-3xl font-extrabold">This listing isn&apos;t available</h1>
        <p className="mt-3 text-muted">It may have been removed by the host.</p>
        <Link href="/" className="mt-8 inline-block rounded-lg bg-ink px-6 py-3 font-bold text-on-ink">Explore other stays</Link>
      </div>
    );
  }
  if (!listing) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const isOwner = user?.id === listing.host.id;
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const lat = listing.latitude ? Number(listing.latitude) : null;
  const lng = listing.longitude ? Number(listing.longitude) : null;
  const where = [listing.city, listing.state, listing.country].filter(Boolean).join(", ");

  return (
    <div className="pb-28 md:pb-0">
      <div className="mx-auto max-w-[1120px] md:px-10 md:pt-6 xl:px-0">
        {/* Title row (desktop) */}
        <div className="mb-6 hidden items-end justify-between gap-4 md:flex">
          <h1 className="text-[26px] font-extrabold leading-tight">{listing.title}</h1>
          <div className="flex shrink-0 gap-1">
            <button onClick={share} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold underline hover:bg-soft">
              <Share size={16} /> Share
            </button>
            <SaveButton listing={listing} />
          </div>
        </div>

        <PhotoGallery
          images={listing.images}
          title={listing.title}
          overlay={
            <div className="absolute inset-x-4 top-4 flex justify-between">
              <button onClick={() => router.back()} className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#222222] shadow dark:bg-[#1a1a1f]/90 dark:text-[#f4f4f5]" aria-label="Back">
                <ChevronLeft size={18} />
              </button>
              <div className="flex gap-3">
                <button onClick={share} className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#222222] shadow dark:bg-[#1a1a1f]/90 dark:text-[#f4f4f5]" aria-label="Share">
                  <Share size={16} />
                </button>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#222222] shadow dark:bg-[#1a1a1f]/90 dark:text-[#f4f4f5]">
                  <SaveButton listing={listing} compact />
                </span>
              </div>
            </div>
          }
        />

        {!listing.is_active && (
          <div className="mx-4 mt-6 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900 dark:border dark:border-amber-800/50 dark:bg-amber-950/60 dark:text-amber-200 md:mx-0">
            This listing is paused and hidden from search. Only you can see it.
          </div>
        )}

        <div className="grid gap-16 px-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)] md:px-0 lg:gap-24 lg:grid-cols-[minmax(0,1fr)_372px]">
          <div>
            <div className="pt-6 md:pt-8">
              <h1 className="mb-3 text-[26px] font-extrabold leading-tight md:hidden">{listing.title}</h1>
              <h2 className="text-[22px] font-bold leading-snug">
                {listing.room_type === "entire" ? `Entire ${listing.property_type_label.toLowerCase()}` : listing.room_type_label} in {listing.city}, {listing.country}
              </h2>
              <p className="text-[15px]">
                {plural(listing.max_guests, "guest")} · {plural(listing.bedrooms, "bedroom")} · {plural(listing.beds, "bed")} ·{" "}
                {plural(Number(listing.bathrooms), "bath")}
              </p>
              {listing.is_guest_favourite ? (
                <div className="mt-6 flex items-center justify-between gap-2 rounded-xl border border-line px-4 py-4 sm:gap-4 sm:px-6">
                  <span className="text-center text-sm font-extrabold leading-tight">🏆 Guest<br />favourite</span>
                  <span className="hidden flex-1 text-sm font-semibold sm:block">One of the most loved homes on Wanderstay, according to guests</span>
                  <span className="border-l border-line pl-3 text-center sm:pl-4">
                    <span className="block text-lg font-extrabold">{rating(listing.avg_rating)}</span>
                    <span className="flex">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={8} className="fill-ink" />)}</span>
                  </span>
                  <a href="#reviews" className="border-l border-line pl-3 text-center sm:pl-4">
                    <span className="block text-lg font-extrabold">{listing.review_count}</span>
                    <span className="text-xs underline">Reviews</span>
                  </a>
                </div>
              ) : (
                <p className="mt-1 flex items-center gap-1 text-[15px] font-semibold">
                  <Star size={14} className="fill-ink" />
                  {rating(listing.avg_rating)}
                  {listing.review_count > 0 && (
                    <>
                      {" "}· <a href="#reviews" className="underline">{plural(listing.review_count, "review")}</a>
                    </>
                  )}
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center gap-5 border-y border-line py-6">
              <div className="relative">
                <Avatar name={listing.host.name} src={listing.host.avatar_url} size={40} />
                {listing.host.is_superhost && (
                  <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white ring-2 ring-surface">
                    <Award size={11} />
                  </span>
                )}
              </div>
              <div>
                <p className="font-bold">Hosted by {listing.host.name}</p>
                <p className="text-sm text-muted">
                  {listing.host.is_superhost ? "Superhost · " : ""}
                  {plural(yearsSince(listing.host.joined), "year")} hosting
                </p>
              </div>
            </div>

            <Highlights listing={listing} />
            <Divider />
            <Description text={listing.description} />
            <Divider />
            <Amenities amenities={listing.amenities} />
            <Divider />

            <div id="calendar" className="scroll-mt-8 py-12">
              <h2 className="text-[22px] font-extrabold">
                {nights > 0 ? `${plural(nights, "night")} in ${listing.city}` : checkIn ? "Select checkout date" : "Select check-in date"}
              </h2>
              <p className="mb-8 text-sm text-muted">
                {checkIn && checkOut ? formatRange(checkIn, checkOut, true) : "Add your travel dates for exact pricing"}
              </p>
              <div className="hidden lg:block">
                <DateRangeCalendar checkIn={checkIn} checkOut={checkOut} blocked={blocked} onChange={setDates} />
              </div>
              <div className="lg:hidden">
                <DateRangeCalendar months={1} checkIn={checkIn} checkOut={checkOut} blocked={blocked} onChange={setDates} />
              </div>
              {(checkIn || checkOut) && (
                <button onClick={() => setDates(null, null)} className="mt-4 text-sm font-bold underline">
                  Clear dates
                </button>
              )}
            </div>
          </div>

          <aside className="hidden md:block">
            <div className="sticky top-8 pb-12 pt-8">
              <BookingCard
                listing={listing}
                checkIn={checkIn}
                checkOut={checkOut}
                guests={guests}
                blocked={blocked}
                isOwner={isOwner}
                onDates={setDates}
                onGuests={changeGuests}
                onReserve={reserve}
              />
            </div>
          </aside>
        </div>

        <div className="px-4 sm:px-6 md:px-0">
          <Divider />
          <div id="reviews" className="scroll-mt-8">
            <Reviews listing={listing} reviews={reviews} />
          </div>
          <Divider />
          <div className="py-12">
            <h2 className="mb-6 text-[22px] font-extrabold">Where you&apos;ll be</h2>
            <p className="mb-6">{where}</p>
            {lat !== null && lng !== null ? (
              <div className="isolate h-[320px] overflow-hidden rounded-xl md:h-[480px]">
                <LocationMap lat={lat} lng={lng} />
              </div>
            ) : (
              <div className="flex h-60 items-center justify-center rounded-xl bg-soft text-muted">Map coming soon</div>
            )}
            <p className="mt-4 text-sm text-muted">Exact location provided after booking.</p>
          </div>
          <Divider />
          <MeetHost host={listing.host} />
          <Divider />
          <ThingsToKnow listing={listing} />
        </div>
      </div>

      {/* Mobile reserve bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 md:hidden">
        <div className="min-w-0">
          <p className="truncate">
            <span className="font-extrabold">{money(Number(listing.price_per_night) * Math.max(1, nights))}</span>{" "}
            {nights ? `for ${plural(nights, "night")}` : "night"}
          </p>
          <p className="truncate text-sm font-semibold underline">
            {checkIn && checkOut ? `${shortDate(checkIn)} – ${shortDate(checkOut)}` : "Add dates"}
          </p>
        </div>
        {isOwner ? (
          <Link href={`/host/listings/${listing.id}/edit`} className="shrink-0 rounded-lg bg-ink px-6 py-3 font-bold text-on-ink">Edit</Link>
        ) : (
          <Button
            variant="primary"
            onClick={() => {
              if (!checkIn || !checkOut) {
                document.getElementById("calendar")?.scrollIntoView({ behavior: "smooth", block: "start" });
                toast.show("Pick your dates on the calendar.");
                return;
              }
              reserve();
            }}
            className="shrink-0 px-5! sm:px-8!"
          >
            {checkIn && checkOut ? "Reserve" : "Check availability"}
          </Button>
        )}
      </div>
    </div>
  );
}

function SaveButton({ listing, compact }: { listing: ListingDetail; compact?: boolean }) {
  const { saved, toggle } = useWishlist(listing.id, listing.is_wishlisted, listing.images[0]?.url);
  const heart = (
    <svg viewBox="0 0 32 32" className={`h-4 w-4 ${saved ? "fill-brand stroke-brand" : "fill-none stroke-ink"}`} strokeWidth={3} aria-hidden>
      <path d="M16 28c7-4.73 14-10 14-17a6.98 6.98 0 0 0-7-7c-1.8 0-3.58.68-4.95 2.05L16 8.1l-2.05-2.05a6.98 6.98 0 0 0-9.9 0A6.98 6.98 0 0 0 2 11c0 7 7 12.27 14 17z" />
    </svg>
  );
  if (compact) {
    return <button onClick={toggle} aria-label={saved ? "Unsave" : "Save"}>{heart}</button>;
  }
  return (
    <button onClick={toggle} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold underline hover:bg-soft">
      {heart} {saved ? "Saved" : "Save"}
    </button>
  );
}
