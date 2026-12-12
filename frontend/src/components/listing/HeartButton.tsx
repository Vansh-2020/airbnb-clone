"use client";

import { useWishlist } from "@/lib/useWishlist";

export default function HeartButton({ listingId, initial, image, size = 24 }: {
  listingId: number; initial: boolean; image?: string; size?: number;
}) {
  const { saved, toggle } = useWishlist(listingId, initial, image);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={saved}
      className="transition active:scale-90"
    >
      <svg
        viewBox="0 0 32 32"
        width={size}
        height={size}
        className={`overflow-visible drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] transition ${saved ? "fill-brand" : "fill-black/50"}`}
        stroke="white"
        strokeWidth={2}
        aria-hidden
      >
        <path d="M16 28c7-4.73 14-10 14-17a6.98 6.98 0 0 0-7-7c-1.8 0-3.58.68-4.95 2.05L16 8.1l-2.05-2.05a6.98 6.98 0 0 0-9.9 0A6.98 6.98 0 0 0 2 11c0 7 7 12.27 14 17z" />
      </svg>
    </button>
  );
}
