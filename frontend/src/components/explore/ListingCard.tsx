"use client";

import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import HeartButton from "@/components/listing/HeartButton";
import { SafeImage } from "@/components/ui/primitives";
import { locationLabel, money, nightsBetween, rating } from "@/lib/format";
import { formatDistance } from "@/lib/geolocation";
import type { ListingCard as Listing } from "@/lib/types";

interface Props {
  listing: Listing;
  checkIn?: string | null;
  checkOut?: string | null;
  query?: string; // search params to carry into the detail page
  onHover?: (id: number | null) => void;
  eager?: boolean;
}

/** Explore grid card: swipeable photo carousel, heart, rating, price. */
export default function ListingCard({ listing, checkIn, checkOut, query = "", onHover, eager }: Props) {
  const [index, setIndex] = useState(0);
  const [engaged, setEngaged] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const images = listing.images.length ? listing.images : [""];
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const price = Number(listing.price_per_night);

  const step = (e: React.MouseEvent, delta: number) => {
    e.preventDefault();
    e.stopPropagation();
    setEngaged(true);
    setIndex((i) => Math.min(images.length - 1, Math.max(0, i + delta)));
  };

  return (
    <Link
      href={`/rooms/${listing.id}${query ? `?${query}` : ""}`}
      className="group block"
      onMouseEnter={() => {
        setEngaged(true);
        onHover?.(listing.id);
      }}
      onMouseLeave={() => onHover?.(null)}
    >
      <div
        className="relative aspect-[20/19] overflow-hidden rounded-xl bg-soft"
        onTouchStart={(e) => {
          setEngaged(true);
          setTouchX(e.touches[0].clientX);
        }}
        onTouchEnd={(e) => {
          // Swipe between photos on touch screens.
          if (touchX === null) return;
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 40) setIndex((i) => Math.min(images.length - 1, Math.max(0, i + (dx < 0 ? 1 : -1))));
          setTouchX(null);
        }}
      >
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {images.map((src, i) => {
            const shouldLoad = i === index || (engaged && Math.abs(i - index) <= 1);
            return shouldLoad ? (
              <SafeImage
                key={i}
                src={src}
                alt={`${listing.title} photo ${i + 1}`}
                className="h-full w-full shrink-0"
                eager={eager && i === 0}
                width={480}
              />
            ) : (
              <div key={i} className="h-full w-full shrink-0 bg-soft-2" aria-hidden />
            );
          })}
        </div>

        {listing.is_guest_favourite && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[13px] font-bold text-[#222222] shadow-sm dark:bg-[#1a1a1f]/90 dark:text-[#f4f4f5]">
            Guest favourite
          </span>
        )}
        <div className="absolute right-3 top-3">
          <HeartButton listingId={listing.id} initial={listing.is_wishlisted} image={listing.images[0]} />
        </div>

        {index > 0 && (
          <CarouselArrow side="left" onClick={(e) => step(e, -1)} />
        )}
        {index < images.length - 1 && (
          <CarouselArrow side="right" onClick={(e) => step(e, 1)} />
        )}
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full transition ${i === index ? "bg-white" : "bg-white/60"}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 flex justify-between gap-2 text-[15px]">
        <h3 className="truncate font-bold">{locationLabel(listing)}</h3>
        <span className="flex shrink-0 items-center gap-1">
          <Star size={12} className="fill-ink" />
          {rating(listing.avg_rating)}
          {listing.review_count > 0 && <span className="text-muted">({listing.review_count})</span>}
        </span>
      </div>
      <p className="truncate text-[15px] text-muted">{listing.title}</p>
      {listing.distance_km !== null && listing.distance_km !== undefined && (
        <p className="truncate text-[15px] text-muted">{formatDistance(listing.distance_km)}</p>
      )}
      <p className="truncate text-[15px] text-muted">
        {listing.bedrooms > 0 ? `${listing.bedrooms} bedroom${listing.bedrooms > 1 ? "s" : ""}` : "Studio"} · {listing.beds} bed
        {listing.beds > 1 ? "s" : ""}
        {listing.host_is_superhost ? " · Superhost" : ""}
      </p>
      <p className="mt-1 text-[15px]">
        {nights > 0 ? (
          <>
            <span className="font-bold underline">{money(price * nights)}</span>{" "}
            <span className="text-muted">for {nights} night{nights > 1 ? "s" : ""}</span>
          </>
        ) : (
          <>
            <span className="font-bold">{money(price)}</span> <span>night</span>
          </>
        )}
      </p>
    </Link>
  );
}

function CarouselArrow({ side, onClick }: { side: "left" | "right"; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
      className={`absolute top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] opacity-0 shadow transition hover:scale-105 hover:bg-white group-hover:opacity-100 md:flex dark:bg-[#1a1a1f]/90 dark:text-[#f4f4f5] dark:hover:bg-[#1a1a1f] ${
        side === "left" ? "left-3" : "right-3"
      }`}
    >
      {side === "left" ? <ChevronLeft size={16} strokeWidth={2.5} /> : <ChevronRight size={16} strokeWidth={2.5} />}
    </button>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[20/19] rounded-xl bg-soft-2" />
      <div className="mt-3 h-4 w-2/3 rounded bg-soft-2" />
      <div className="mt-2 h-4 w-1/2 rounded bg-soft-2" />
      <div className="mt-2 h-4 w-1/3 rounded bg-soft-2" />
    </div>
  );
}
