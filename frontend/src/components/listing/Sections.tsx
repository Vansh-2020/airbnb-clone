"use client";

import { format, parseISO } from "date-fns";
import { Award, CalendarX, DoorOpen, KeyRound, MapPin, MessageSquare, ShieldCheck, Sparkles, Star } from "lucide-react";
import { useMemo, useState } from "react";

import Modal from "@/components/ui/Modal";
import { DynamicIcon } from "@/components/ui/icons";
import { Avatar } from "@/components/ui/primitives";
import { useToast } from "@/context/ToastContext";
import { rating, yearsSince } from "@/lib/format";
import type { Amenity, HostProfile, ListingDetail, Review } from "@/lib/types";

/* ---------- Highlights ---------- */

export function Highlights({ listing }: { listing: ListingDetail }) {
  const items = [
    listing.host.is_superhost && {
      icon: <Award size={26} strokeWidth={1.5} />,
      title: `${listing.host.name} is a Superhost`,
      body: "Superhosts are experienced, highly rated hosts.",
    },
    {
      icon: <KeyRound size={26} strokeWidth={1.5} />,
      title: "Self check-in",
      body: "Check yourself in with the smart lock.",
    },
    (listing.rating_breakdown?.location ?? 0) >= 4.7
      ? { icon: <MapPin size={26} strokeWidth={1.5} />, title: "Great location", body: "Recent guests loved the location." }
      : { icon: <DoorOpen size={26} strokeWidth={1.5} />, title: "Room in a quiet area", body: "Guests say it's peaceful and private." },
    { icon: <CalendarX size={26} strokeWidth={1.5} />, title: "Free cancellation before check-in", body: "Get a full refund if you change your mind." },
  ].filter(Boolean) as { icon: React.ReactNode; title: string; body: string }[];

  return (
    <div className="space-y-6 py-8">
      {items.slice(0, 3).map((h) => (
        <div key={h.title} className="flex gap-6">
          <span className="mt-0.5 shrink-0">{h.icon}</span>
          <div>
            <p className="font-bold">{h.title}</p>
            <p className="text-sm text-muted">{h.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Description ---------- */

export function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const preview = text.split("\n\n")[0];
  return (
    <div className="py-8">
      <p className="whitespace-pre-line leading-relaxed">{preview}</p>
      {text.length > preview.length && (
        <button onClick={() => setOpen(true)} className="mt-6 rounded-lg bg-soft px-4 py-2.5 font-semibold hover:bg-soft-2">
          Show more
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} size="lg">
        <h2 className="mb-6 text-[26px] font-extrabold">About this space</h2>
        {text.split("\n\n").map((para, i) => {
          const [first, ...rest] = para.split("\n");
          const isHeading = rest.length > 0 && first.length < 40;
          return (
            <div key={i} className="mb-6">
              {isHeading ? (
                <>
                  <h3 className="mb-2 font-bold">{first}</h3>
                  <p className="leading-relaxed">{rest.join("\n")}</p>
                </>
              ) : (
                <p className="leading-relaxed">{para}</p>
              )}
            </div>
          );
        })}
      </Modal>
    </div>
  );
}

/* ---------- Amenities ---------- */

const GROUP_LABELS: Record<Amenity["group"], string> = {
  essentials: "Essentials",
  features: "Features",
  location: "Location features",
  safety: "Home safety",
};

export function Amenities({ amenities }: { amenities: Amenity[] }) {
  const [open, setOpen] = useState(false);
  const grouped = useMemo(() => {
    const groups: Partial<Record<Amenity["group"], Amenity[]>> = {};
    amenities.forEach((a) => (groups[a.group] ??= []).push(a));
    return groups;
  }, [amenities]);

  return (
    <div className="py-12">
      <h2 className="mb-6 text-[22px] font-extrabold">What this place offers</h2>
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {amenities.slice(0, 10).map((a) => (
          <div key={a.id} className="flex items-center gap-4">
            <DynamicIcon name={a.icon} size={24} />
            <span>{a.name}</span>
          </div>
        ))}
      </div>
      {amenities.length > 10 && (
        <button onClick={() => setOpen(true)} className="mt-8 rounded-lg border border-ink px-6 py-3 font-semibold hover:bg-soft">
          Show all {amenities.length} amenities
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} size="lg">
        <h2 className="mb-6 text-[26px] font-extrabold">What this place offers</h2>
        {(Object.keys(GROUP_LABELS) as Amenity["group"][]).map((g) =>
          grouped[g]?.length ? (
            <div key={g} className="mb-8">
              <h3 className="mb-2 text-lg font-bold">{GROUP_LABELS[g]}</h3>
              {grouped[g]!.map((a) => (
                <div key={a.id} className="flex items-center gap-4 border-b border-line py-5">
                  <DynamicIcon name={a.icon} size={24} />
                  {a.name}
                </div>
              ))}
            </div>
          ) : null,
        )}
      </Modal>
    </div>
  );
}

/* ---------- Reviews ---------- */

const CATEGORY_LABELS: [keyof NonNullable<ListingDetail["rating_breakdown"]>, string, React.ReactNode][] = [
  ["cleanliness", "Cleanliness", <Sparkles key="c" size={28} strokeWidth={1.25} />],
  ["accuracy", "Accuracy", <ShieldCheck key="a" size={28} strokeWidth={1.25} />],
  ["communication", "Communication", <MessageSquare key="m" size={28} strokeWidth={1.25} />],
  ["location", "Location", <MapPin key="l" size={28} strokeWidth={1.25} />],
  ["value", "Value", <Star key="v" size={28} strokeWidth={1.25} />],
];

export function Reviews({ listing, reviews }: { listing: ListingDetail; reviews: Review[] }) {
  const [open, setOpen] = useState(false);

  if (!listing.review_count) {
    return (
      <div className="py-12">
        <h2 className="flex items-center gap-2 text-[22px] font-extrabold">
          <Star size={20} className="fill-ink" /> No reviews (yet)
        </h2>
        <p className="mt-2 text-muted">This place is new. Be one of the first guests to leave a review!</p>
      </div>
    );
  }

  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    share: reviews.length ? reviews.filter((r) => r.rating === star).length / reviews.length : 0,
  }));

  return (
    <div className="py-12">
      {listing.is_guest_favourite ? (
        <div className="mb-10 flex flex-col items-center text-center">
          <div className="flex items-center gap-2 text-[64px] font-extrabold leading-none">
            <Laurel /> {rating(listing.avg_rating)} <Laurel flip />
          </div>
          <h3 className="mt-3 text-[22px] font-extrabold">Guest favourite</h3>
          <p className="max-w-xs text-muted">One of the most loved homes on Wanderstay, according to guests</p>
        </div>
      ) : (
        <h2 className="mb-8 flex items-center gap-2 text-[22px] font-extrabold">
          <Star size={20} className="fill-ink" /> {rating(listing.avg_rating)} · {listing.review_count} reviews
        </h2>
      )}

      {listing.rating_breakdown && (
        <div className="no-scrollbar mb-10 flex gap-0 overflow-x-auto border-b border-line pb-8">
          <div className="hidden min-w-44 pr-6 md:block">
            <p className="mb-2 text-sm font-semibold">Overall rating</p>
            {distribution.map((d) => (
              <div key={d.star} className="flex items-center gap-2 text-xs">
                <span className="w-2">{d.star}</span>
                <span className="h-1 flex-1 rounded bg-soft-2">
                  <span className="block h-1 rounded bg-ink" style={{ width: `${d.share * 100}%` }} />
                </span>
              </div>
            ))}
          </div>
          {CATEGORY_LABELS.map(([key, label, icon]) => (
            <div key={key} className="flex min-w-32 flex-1 flex-col justify-between gap-6 border-l border-line px-6 first:border-l-0 md:first:border-l">
              <div>
                <p className="text-sm font-semibold">{label}</p>
                <p className="text-lg font-bold">{listing.rating_breakdown?.[key]?.toFixed(1) ?? "–"}</p>
              </div>
              {icon}
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 md:gap-x-24">
        {reviews.slice(0, 6).map((r) => (
          <ReviewItem key={r.id} review={r} clamp />
        ))}
      </div>
      {listing.review_count > 6 && (
        <button onClick={() => setOpen(true)} className="mt-10 rounded-lg bg-soft px-6 py-3 font-semibold hover:bg-soft-2">
          Show all {listing.review_count} reviews
        </button>
      )}

      <Modal open={open} onClose={() => setOpen(false)} size="xl">
        <h2 className="mb-8 flex items-center gap-2 text-[26px] font-extrabold">
          <Star size={22} className="fill-ink" /> {rating(listing.avg_rating)} · {listing.review_count} reviews
        </h2>
        <div className="space-y-10">
          {reviews.map((r) => (
            <ReviewItem key={r.id} review={r} />
          ))}
        </div>
      </Modal>
    </div>
  );
}

function ReviewItem({ review, clamp }: { review: Review; clamp?: boolean }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <Avatar name={review.author.name} src={review.author.avatar_url} size={48} />
        <div>
          <p className="font-bold">{review.author.name}</p>
          <p className="text-sm text-muted">Wanderstay guest</p>
        </div>
      </div>
      <div className="mb-1 flex items-center gap-2 text-sm">
        <span className="flex">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} size={10} className={i < review.rating ? "fill-ink text-ink" : "fill-soft-2 text-soft-2"} />
          ))}
        </span>
        <span>·</span>
        <span className="font-semibold">{review.stay_month}</span>
        <span className="text-muted">· {format(parseISO(review.created_at), "d MMM")}</span>
      </div>
      <p className={`leading-relaxed ${clamp ? "line-clamp-3" : ""}`}>{review.comment}</p>
    </div>
  );
}

function Laurel({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 20 32" className={`h-16 w-10 ${flip ? "-scale-x-100" : ""}`} fill="currentColor" aria-hidden>
      <path d="M15.4 31.3c-4.5-.9-8.7-3.8-10.8-8.1C2.2 18.6 2 13.2 3.9 8.4 5 5.6 6.8 3 9.1 1l.9 1.1C7.9 4 6.3 6.3 5.3 8.9c-1.7 4.4-1.5 9.3.6 13.5 1.9 3.9 5.7 6.5 9.8 7.4z" />
      <path d="M8.3 9.4c-.8-1.8-.6-4 .6-5.6 1.4 1.4 1.7 3.6.8 5.4l-1.4.2zm-2.6 4.7C4.5 12.6 4 10.4 4.7 8.6c1.6 1 2.4 3.1 1.9 5zm-.8 5.3c-1.5-1.1-2.3-3.1-2-5 1.8.7 3 2.6 2.9 4.6zm1.2 5.1c-1.7-.6-3-2.3-3.2-4.2 1.9.3 3.5 1.8 3.9 3.7zm3 4.3c-1.8-.2-3.4-1.5-4-3.3 1.9 0 3.7 1.1 4.4 2.9z" />
    </svg>
  );
}

/* ---------- Host ---------- */

export function MeetHost({ host }: { host: HostProfile }) {
  const toast = useToast();
  const years = yearsSince(host.joined);
  return (
    <div className="py-12">
      <h2 className="mb-6 text-[22px] font-extrabold">Meet your host</h2>
      <div className="grid gap-10 md:grid-cols-[380px_1fr]">
        <div className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-3xl bg-elevated p-5 shadow-[0_6px_20px_rgba(0,0,0,0.2)] dark:shadow-card sm:gap-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <Avatar name={host.name} src={host.avatar_url} size={104} />
              {host.is_superhost && (
                <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-brand-gradient text-white">
                  <ShieldCheck size={16} />
                </span>
              )}
            </div>
            <p className="mt-3 text-[28px] font-extrabold leading-tight">{host.name}</p>
            <p className="flex items-center gap-1 text-sm font-semibold">
              {host.is_superhost && <Award size={14} />} {host.is_superhost ? "Superhost" : "Host"}
            </p>
          </div>
          <div className="divide-y divide-line">
            <Stat value={String(host.review_count)} label="Reviews" />
            <Stat value={host.rating ? `${host.rating.toFixed(2)}★` : "New"} label="Rating" />
            <Stat value={String(years)} label={`Year${years > 1 ? "s" : ""} hosting`} />
          </div>
        </div>
        <div>
          {host.is_superhost && (
            <>
              <p className="font-bold">{host.name} is a Superhost</p>
              <p className="mb-6 mt-1 text-muted">
                Superhosts are experienced, highly rated hosts who are committed to providing great stays for guests.
              </p>
            </>
          )}
          <p className="font-bold">Host details</p>
          <p className="mt-1 text-muted">Response rate: {host.response_rate}%</p>
          <p className="text-muted">Responds within an hour</p>
          {host.languages && <p className="text-muted">Speaks {host.languages}</p>}
          {host.bio && <p className="mt-4 leading-relaxed">{host.bio}</p>}
          <button
            onClick={() => toast.show("Messaging hosts is coming soon.")}
            className="mt-6 rounded-lg bg-soft px-6 py-3 font-semibold hover:bg-soft-2"
          >
            Message host
          </button>
          <p className="mt-6 flex items-start gap-3 text-xs text-muted">
            <ShieldCheck size={22} className="shrink-0 text-brand" />
            To help protect your payment, always use Wanderstay to send money and communicate with hosts.
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <p className="text-[22px] font-extrabold leading-tight">{value}</p>
      <p className="text-[10px] font-semibold">{label}</p>
    </div>
  );
}

/* ---------- Things to know ---------- */

export function ThingsToKnow({ listing }: { listing: ListingDetail }) {
  return (
    <div className="py-12">
      <h2 className="mb-6 text-[22px] font-extrabold">Things to know</h2>
      <div className="grid gap-8 md:grid-cols-3">
        <div>
          <h3 className="mb-3 font-bold">House rules</h3>
          <ul className="space-y-3 text-[15px]">
            <li>Check-in after 2:00 pm</li>
            <li>Checkout before 11:00 am</li>
            <li>{listing.max_guests} guests maximum</li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-bold">Safety & property</h3>
          <ul className="space-y-3 text-[15px]">
            {listing.amenities.filter((a) => a.group === "safety").slice(0, 3).map((a) => (
              <li key={a.id}>{a.name}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-bold">Cancellation policy</h3>
          <p className="text-[15px]">Free cancellation any time before check-in. Cancelled bookings release the dates immediately.</p>
        </div>
      </div>
    </div>
  );
}
