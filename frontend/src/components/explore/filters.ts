import type { PropertyType, RoomType } from "@/lib/types";

/** Filter values that live in the URL alongside the search. */
export interface Filters {
  room_type: RoomType | "";
  min_price: number | null;
  max_price: number | null;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  property_type: PropertyType[];
  amenities: number[];
  superhost: boolean;
  sort: string;
}

export const EMPTY_FILTERS: Filters = {
  room_type: "", min_price: null, max_price: null, bedrooms: 0, beds: 0, bathrooms: 0,
  property_type: [], amenities: [], superhost: false, sort: "",
};

const csv = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);
const num = (v: string | null) => (v ? Number(v) || 0 : 0);

export function readFilters(p: URLSearchParams): Filters {
  return {
    room_type: (p.get("room_type") as RoomType) || "",
    min_price: p.get("min_price") ? Number(p.get("min_price")) : null,
    max_price: p.get("max_price") ? Number(p.get("max_price")) : null,
    bedrooms: num(p.get("bedrooms")),
    beds: num(p.get("beds")),
    bathrooms: num(p.get("bathrooms")),
    property_type: csv(p.get("property_type")) as PropertyType[],
    amenities: csv(p.get("amenities")).map(Number),
    superhost: p.get("superhost") === "true",
    sort: p.get("sort") || "",
  };
}

export function writeFilters(p: URLSearchParams, f: Filters) {
  const set = (k: string, v: string | number | null | undefined) => {
    if (v === null || v === undefined || v === "" || v === 0) p.delete(k);
    else p.set(k, String(v));
  };
  set("room_type", f.room_type);
  set("min_price", f.min_price);
  set("max_price", f.max_price);
  set("bedrooms", f.bedrooms);
  set("beds", f.beds);
  set("bathrooms", f.bathrooms);
  set("property_type", f.property_type.join(","));
  set("amenities", f.amenities.join(","));
  set("superhost", f.superhost ? "true" : "");
  set("sort", f.sort);
  p.delete("page");
}

export function countFilters(f: Filters): number {
  return (
    (f.room_type ? 1 : 0) +
    (f.min_price !== null || f.max_price !== null ? 1 : 0) +
    (f.bedrooms ? 1 : 0) +
    (f.beds ? 1 : 0) +
    (f.bathrooms ? 1 : 0) +
    f.property_type.length +
    f.amenities.length +
    (f.superhost ? 1 : 0)
  );
}

export const PROPERTY_TYPES: { value: PropertyType; label: string; icon: string }[] = [
  { value: "house", label: "House", icon: "house" },
  { value: "apartment", label: "Apartment", icon: "building-2" },
  { value: "villa", label: "Villa", icon: "castle" },
  { value: "cabin", label: "Cabin", icon: "tent-tree" },
  { value: "cottage", label: "Cottage", icon: "flower-2" },
  { value: "guesthouse", label: "Guesthouse", icon: "coffee" },
  { value: "hotel", label: "Boutique hotel", icon: "anchor" },
  { value: "tiny_home", label: "Tiny home", icon: "trees" },
];
