"use client";

import { ChevronDown, List, Loader2, Map as MapIcon, MapPin, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ListingsMap } from "@/components/map";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";
import { getCurrentPosition, roundCoord } from "@/lib/geolocation";
import type { Amenity, Category, ListingCard as Listing } from "@/lib/types";
import { isNearby, readSearch, totalGuests } from "@/lib/useSearchState";

import CategoryBar from "./CategoryBar";
import { countFilters, EMPTY_FILTERS, type Filters, readFilters, writeFilters } from "./filters";
import FiltersModal from "./FiltersModal";
import ListingCard, { ListingCardSkeleton } from "./ListingCard";

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: "", label: "Recommended" },
  { value: "distance", label: "Distance" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "newest", label: "Newest" },
];

export default function Explore() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const toast = useToast();
  const [locating, setLocating] = useState(false);

  const queryString = params.toString();
  const search = useMemo(() => readSearch(new URLSearchParams(queryString)), [queryString]);
  const filters = useMemo(() => readFilters(new URLSearchParams(queryString)), [queryString]);
  const category = params.get("category");

  const [categories, setCategories] = useState<Category[]>([]);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // Which query the current results / error belong to; loading = they don't match the URL yet.
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.categories().then(setCategories).catch(() => {});
    api.amenities().then(setAmenities).catch(() => {});
  }, []);

  /** Map URL params to the API's query params. */
  const apiQuery = useCallback(
    (pageNumber: number) => {
      const p = new URLSearchParams();
      if (search.location) p.set("location", search.location);
      if (isNearby(search)) {
        p.set("near_lat", String(search.nearLat));
        p.set("near_lng", String(search.nearLng));
      }
      if (search.checkIn && search.checkOut) {
        p.set("check_in", search.checkIn);
        p.set("check_out", search.checkOut);
      }
      const guests = totalGuests(search);
      if (guests) p.set("guests", String(guests));
      if (category) p.set("category", category);
      // "distance" is the default order for near-me searches, so it isn't sent as a sort.
      writeFilters(p, filters.sort === "distance" ? { ...filters, sort: "" } : filters);
      p.set("page", String(pageNumber));
      p.set("page_size", String(PAGE_SIZE));
      return Object.fromEntries(p);
    },
    [search, filters, category],
  );

  // First page whenever the search, filters or logged-in user change.
  const requestKey = `${JSON.stringify(apiQuery(1))}|${user?.id ?? "anon"}`;
  useEffect(() => {
    let cancelled = false;
    api
      .listings(apiQuery(1))
      .then((res) => {
        if (cancelled) return;
        setListings(res.results);
        setCount(res.count);
        setHasMore(res.has_more);
        setPage(1);
        setLoadedKey(requestKey);
      })
      .catch((e: Error) => !cancelled && setFailure({ key: requestKey, message: e.message }));
    return () => {
      cancelled = true;
    };
  }, [apiQuery, requestKey]);
  const error = failure?.key === requestKey ? failure.message : null;
  const loading = !error && loadedKey !== requestKey;

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    api
      .listings(apiQuery(page + 1))
      .then((res) => {
        setListings((prev) => [...prev, ...res.results.filter((r) => !prev.some((p) => p.id === r.id))]);
        setHasMore(res.has_more);
        setPage(res.page);
      })
      .catch(() => setHasMore(false))
      .finally(() => setLoadingMore(false));
  }, [apiQuery, hasMore, loadingMore, page]);

  // Infinite scroll: load the next page when the sentinel comes into view.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => entries[0].isIntersecting && loadMore(), {
      rootMargin: "600px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  const updateUrl = (mutate: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(queryString);
    mutate(p);
    const qs = p.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const selectCategory = (slug: string | null) =>
    updateUrl((p) => (slug ? p.set("category", slug) : p.delete("category")));

  /** "Near me": ask for the browser location and show the closest stays first. */
  const searchNearMe = async () => {
    setLocating(true);
    try {
      const { lat, lng } = await getCurrentPosition();
      updateUrl((p) => {
        p.delete("location");
        p.set("near_lat", String(roundCoord(lat)));
        p.set("near_lng", String(roundCoord(lng)));
        p.delete("sort");
      });
      toast.success("Showing stays near you");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't get your location.");
    } finally {
      setLocating(false);
    }
  };

  const clearNearMe = () =>
    updateUrl((p) => {
      p.delete("near_lat");
      p.delete("near_lng");
    });

  const applyFilters = (f: Filters) => {
    setFiltersOpen(false);
    updateUrl((p) => writeFilters(p, f));
  };

  const baseForFilters = useMemo(() => {
    const p = new URLSearchParams();
    if (search.location) p.set("location", search.location);
    if (isNearby(search)) {
      p.set("near_lat", String(search.nearLat));
      p.set("near_lng", String(search.nearLng));
    }
    if (search.checkIn && search.checkOut) {
      p.set("check_in", search.checkIn);
      p.set("check_out", search.checkOut);
    }
    if (totalGuests(search)) p.set("guests", String(totalGuests(search)));
    if (category) p.set("category", category);
    return p;
  }, [search, category]);

  // Query string passed on to listing pages so dates/guests carry over.
  const carry = useMemo(() => {
    const p = new URLSearchParams();
    ["check_in", "check_out", "adults", "children", "infants", "pets"].forEach((k) => {
      const v = params.get(k);
      if (v) p.set(k, v);
    });
    return p.toString();
  }, [params]);

  const filterCount = countFilters(filters);
  const nearby = isNearby(search);
  const isSearching = Boolean(search.location || nearby || search.checkIn || totalGuests(search) || filterCount || category);
  const categoryName = categories.find((c) => c.slug === category)?.name;

  return (
    <div className="pb-24 md:pb-10">
      <div className="sticky top-[81px] z-20 border-b border-transparent bg-surface pt-3 shadow-[0_1px_0_rgba(0,0,0,0.04)] dark:shadow-[0_1px_0_rgba(255,255,255,0.06)] md:top-[81px] md:pt-4">
        <div className="mx-auto max-w-[2520px] px-4 md:px-6 xl:px-20">
          <CategoryBar
            categories={categories}
            active={category}
            onSelect={selectCategory}
            filterCount={filterCount}
            onOpenFilters={() => setFiltersOpen(true)}
            extra={
              nearby ? (
                <button
                  onClick={clearNearMe}
                  className="flex shrink-0 items-center gap-2 rounded-xl border border-ink bg-soft px-3 py-2.5 text-xs font-semibold md:px-4 md:py-3"
                  aria-label="Stop showing stays near me"
                >
                  <MapPin size={16} /> <span className="hidden sm:inline">Near me</span> <X size={14} />
                </button>
              ) : (
                <button
                  onClick={searchNearMe}
                  disabled={locating}
                  className="flex shrink-0 items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-xs font-semibold transition hover:border-ink hover:bg-soft disabled:opacity-60 md:px-4 md:py-3"
                >
                  {locating ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
                  <span className="hidden sm:inline">{locating ? "Locating…" : "Near me"}</span>
                </button>
              )
            }
          />
        </div>
      </div>

      <div className={`mx-auto max-w-[2520px] ${showMap ? "lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" : ""}`}>
        <div className={`px-4 pt-5 md:px-6 md:pt-6 xl:px-20 ${showMap ? "hidden lg:block xl:pr-6" : ""}`}>
          {isSearching && !loading && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-sm font-semibold md:text-base">
                {nearby
                  ? count === 0
                    ? "No stays near you"
                    : `Stays near you · closest first`
                  : (count === 0 ? "No places" : `${count > 999 ? "1,000+" : count} place${count === 1 ? "" : "s"}`) +
                    (search.location ? ` in ${search.location}` : categoryName ? ` · ${categoryName}` : "")}
              </h1>
              <SortSelect
                value={nearby && !filters.sort ? "distance" : filters.sort}
                showDistance={nearby}
                onChange={(sort) => updateUrl((p) => writeFilters(p, { ...filters, sort: sort === "distance" ? "" : sort }))}
              />
            </div>
          )}

          {error ? (
            <div className="rounded-2xl border border-line p-8 text-center">
              <h2 className="text-xl font-bold">Something went wrong</h2>
              <p className="mt-2 text-muted">{error}</p>
            </div>
          ) : loading ? (
            <Grid showMap={showMap}>
              {Array.from({ length: 12 }, (_, i) => <ListingCardSkeleton key={i} />)}
            </Grid>
          ) : listings.length === 0 ? (
            <div className="mx-auto max-w-md py-20 text-center">
              <h2 className="text-[22px] font-extrabold">No exact matches</h2>
              <p className="mt-2 text-muted">Try changing or removing some of your filters or adjusting your search area.</p>
              <button
                onClick={() => router.push(pathname)}
                className="mt-6 rounded-lg border border-ink px-6 py-3 font-bold hover:bg-soft"
              >
                Remove all filters
              </button>
            </div>
          ) : (
            <Grid showMap={showMap}>
              {listings.map((l, i) => (
                <ListingCard
                  key={l.id}
                  listing={l}
                  checkIn={search.checkIn}
                  checkOut={search.checkOut}
                  query={carry}
                  onHover={setHovered}
                  eager={i < 6}
                />
              ))}
              {loadingMore && Array.from({ length: 6 }, (_, i) => <ListingCardSkeleton key={`more-${i}`} />)}
            </Grid>
          )}
          <div ref={sentinel} className="h-4" />
          {!loading && !hasMore && listings.length > 0 && (
            <p className="mt-10 text-center text-sm text-muted">You&apos;ve seen all {count} stays{search.location ? ` in ${search.location}` : ""}.</p>
          )}
        </div>

        {showMap && (
          <div className="fixed inset-0 bottom-16 top-[140px] z-10 md:bottom-0 md:top-[160px] lg:sticky lg:top-[161px] lg:h-[calc(100vh-161px)]">
            <ListingsMap
              listings={listings}
              highlighted={hovered}
              query={carry}
              userLocation={nearby ? [search.nearLat!, search.nearLng!] : null}
            />
          </div>
        )}
      </div>

      <button
        onClick={() => setShowMap((s) => !s)}
        className="fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-5 py-3.5 text-sm font-bold text-on-ink shadow-card transition hover:scale-105 md:bottom-10"
      >
        {showMap ? (
          <>Show list <List size={16} /></>
        ) : (
          <>Show map <MapIcon size={16} /></>
        )}
      </button>

      <FiltersModal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        value={filtersOpen ? filters : EMPTY_FILTERS}
        baseParams={baseForFilters}
        amenities={amenities}
        onApply={applyFilters}
      />
    </div>
  );
}

function Grid({ children, showMap }: { children: React.ReactNode; showMap: boolean }) {
  return (
    <div
      className={`grid gap-x-6 gap-y-10 ${
        showMap
          ? "grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 [@media(min-width:1880px)]:grid-cols-6"
      }`}
    >
      {children}
    </div>
  );
}

function SortSelect({ value, onChange, showDistance }: { value: string; onChange: (v: string) => void; showDistance: boolean }) {
  return (
    <label className="relative flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-ink">
      Sort:
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer appearance-none bg-surface pr-5 text-ink outline-none"
      >
        {SORT_OPTIONS.filter((o) => showDistance || o.value !== "distance").map((o) => (
          <option key={o.value} value={o.value} className="bg-surface text-ink">{o.label}</option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3" />
    </label>
  );
}
