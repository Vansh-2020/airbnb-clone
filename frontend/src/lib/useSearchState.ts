"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

/** The search bar's state lives in the URL so results are shareable and survive refresh. */
export interface SearchState {
  location: string;
  checkIn: string | null;
  checkOut: string | null;
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

export const EMPTY_SEARCH: SearchState = {
  location: "", checkIn: null, checkOut: null, adults: 0, children: 0, infants: 0, pets: 0,
};

const int = (v: string | null) => Math.max(0, Number.parseInt(v ?? "0", 10) || 0);

export function readSearch(params: URLSearchParams): SearchState {
  return {
    location: params.get("location") ?? "",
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
  set("check_in", s.checkIn);
  set("check_out", s.checkIn ? s.checkOut : null);
  set("adults", s.adults);
  set("children", s.children);
  set("infants", s.infants);
  set("pets", s.pets);
  params.delete("page");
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
