import { differenceInCalendarDays, format, parseISO } from "date-fns";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹12,500 */
export function money(value: number | string): string {
  return inr.format(Number(value));
}

/** "2026-12-24" → Date (local, no timezone shift) */
export function toDate(iso: string): Date {
  return parseISO(iso);
}

/** Date → "2026-12-24" */
export function toISO(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return differenceInCalendarDays(toDate(checkOut), toDate(checkIn));
}

/** "Dec 24 – 28", "Dec 30 – Jan 2", "Dec 30, 2026 – Jan 2, 2027" */
export function formatRange(checkIn: string, checkOut: string, withYear = false): string {
  const a = toDate(checkIn);
  const b = toDate(checkOut);
  if (withYear && a.getFullYear() !== b.getFullYear()) {
    return `${format(a, "MMM d, yyyy")} – ${format(b, "MMM d, yyyy")}`;
  }
  const suffix = withYear ? `, ${format(b, "yyyy")}` : "";
  if (a.getMonth() === b.getMonth()) return `${format(a, "MMM d")} – ${format(b, "d")}${suffix}`;
  return `${format(a, "MMM d")} – ${format(b, "MMM d")}${suffix}`;
}

export function shortDate(iso: string): string {
  return format(toDate(iso), "d/M/yyyy");
}

export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${n} ${n === 1 ? word : pluralWord}`;
}

export function rating(value: number | null | undefined): string {
  if (value === null || value === undefined) return "New";
  return value.toFixed(2).replace(/0$/, "").replace(/\.0$/, ".0");
}

export function locationLabel(l: { city: string; state?: string; country: string }): string {
  return l.country === "India" && l.state ? `${l.city}, ${l.state}` : `${l.city}, ${l.country}`;
}

export function yearsSince(iso: string): number {
  return Math.max(1, Math.floor(differenceInCalendarDays(new Date(), parseISO(iso)) / 365));
}

export function guestsLabel(adults: number, children = 0, infants = 0, pets = 0): string {
  const guests = adults + children;
  const parts = [plural(guests, "guest")];
  if (infants) parts.push(plural(infants, "infant"));
  if (pets) parts.push(plural(pets, "pet"));
  return parts.join(", ");
}

/** Request an appropriately sized Cloudinary or Unsplash image so thumbnails load quickly. */
export function optimizeImageUrl(src: string, width = 640): string {
  if (src.includes("res.cloudinary.com") && src.includes("/image/upload/")) {
    const [prefix, rest] = src.split("/image/upload/");
    if (!rest || rest.startsWith("f_") || rest.startsWith("w_") || rest.startsWith("c_")) return src;
    return `${prefix}/image/upload/f_auto,q_auto,w_${width},c_limit/${rest}`;
  }
  if (!src.includes("images.unsplash.com")) return src;
  try {
    const url = new URL(src);
    url.searchParams.set("auto", "format");
    url.searchParams.set("fit", "crop");
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", width <= 700 ? "75" : "80");
    return url.toString();
  } catch {
    return src;
  }
}
