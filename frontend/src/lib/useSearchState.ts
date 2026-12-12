"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

/** The search bar's state lives in the URL so results are shareable and survive refresh. */
export interface SearchState {
  location: string;
  /** Set when the visitor chose "Nearby" (their browser location). */
  nearLat: number | null;
  nearLng: number | null;
  checkIn: string | null;
  checkOut: string | null;
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

export const EMPTY_SEARCH: SearchState = {
  location: "", nearLat: null, nearLng: null, checkIn: null, checkOut: null, adults: 0, children: 0, infants: 0, pets: 0,
};

const int = (v: string | null) => Math.max(0, Number.parseInt(v ?? "0", 10) || 0);
const coord = (v: string | null) => (v !== null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);

export function readSearch(params: URLSearchParams): SearchState {
  return {
    location: params.get("location") ?? "",
    nearLat: coord(params.get("near_lat")),
    nearLng: coord(params.get("near_lng")),
    checkIn: params.get("check_in"),
    checkOut: params.get("check_out"),
    adults: int(params.get("adults")),
    children: int(params.get("children")),
    infants: int(params.get("infants")),
    pets: int(params.get("pets")),
  };
}

export function writeSearch(params: URLSearchParams, s: SearchState) {
  const set = (k: string, v: string | number | null) => {
    if (v === null || v === "" || v === 0) params.delete(k);
    else params.set(k, String(v));
  };
  set("location", s.location.trim());
  const near = s.nearLat !== null && s.nearLng !== null && !s.location.trim();
  if (near) {
    params.set("near_lat", String(s.nearLat));
    params.set("near_lng", String(s.nearLng));
  } else {
    params.delete("near_lat");
    params.delete("near_lng");
  }
  set("check_in", s.checkIn);
  set("check_out", s.checkIn ? s.checkOut : null);
  set("adults", s.adults);
  set("children", s.children);
  set("infants", s.infants);
  set("pets", s.pets);
  params.delete("page");
}

export function isNearby(s: Pick<SearchState, "nearLat" | "nearLng" | "location">) {
  return s.nearLat !== null && s.nearLng !== null && !s.location;
}

export function totalGuests(s: Pick<SearchState, "adults" | "children">) {
  return s.adults + s.children;
}

/** Read the current search and navigate to the explore page with a new one. */
export function useSearchState() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const search = useMemo(() => readSearch(new URLSearchParams(params.toString())), [params]);

  const submit = useCallback(
    (next: SearchState) => {
      // Keep category/filters when searching from the explore page.
      const base = new URLSearchParams(pathname === "/" ? params.toString() : "");
      writeSearch(base, next);
      const qs = base.toString();
      router.push(qs ? `/?${qs}` : "/");
    },
    [params, pathname, router],
  );

  return { search, submit };
}
