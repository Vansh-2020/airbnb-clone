"use client";

import { format } from "date-fns";
import { Globe, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import MobileSearch from "@/components/search/MobileSearch";
import SearchBar, { type Panel } from "@/components/search/SearchBar";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { toDate } from "@/lib/format";
import { isNearby, totalGuests, useSearchState } from "@/lib/useSearchState";

import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "./UserMenu";

/**
 * Airbnb-style header:
 *  - On the explore page the big search bar sits under the logo row and collapses
 *    into a compact pill once you scroll.
 *  - Elsewhere the compact pill is shown; clicking it expands the full bar.
 *
 * On the explore page (desktop) the header is `fixed` and a spacer of the full
 * expanded height stays in the page flow. Shrinking the header therefore never
 * changes the page height or scroll position — otherwise collapsing could pull the
 * scroll back above the threshold and the header would flicker open/closed.
 */
const EXPANDED_HEADER_PX = 175; // 80px logo row + 94px search row + 1px border
export default function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [expanded, setExpanded] = useState<Panel | "open" | null>(null);

  useEffect(() => {
    // Hysteresis: collapse after 40px, expand again only near the very top.
    const onScroll = () =>
      setScrolled((was) => (was ? window.scrollY > 8 : window.scrollY > 40));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Collapse an expanded bar when scrolling or navigating.
  useEffect(() => {
    if (!expanded) return;
    const collapse = () => setExpanded(null);
    window.addEventListener("scroll", collapse, { passive: true, once: true });
    return () => window.removeEventListener("scroll", collapse);
  }, [expanded]);

  const showBigBar = (isHome && !scrolled) || expanded !== null;
  const hideOnMobile = pathname.startsWith("/rooms/") || pathname.startsWith("/book/");

  return (
    <>
      {expanded && <div className="fixed inset-0 z-30 hidden bg-black/25 md:block" onClick={() => setExpanded(null)} />}
      {isHome && <div aria-hidden className="hidden md:block" style={{ height: EXPANDED_HEADER_PX }} />}
      <header
        className={`sticky top-0 z-40 border-b border-line bg-surface ${hideOnMobile ? "hidden md:block" : ""} ${
          isHome ? "md:fixed md:inset-x-0" : "md:relative"
        }`}
      >
        <div className="mx-auto hidden max-w-[2520px] px-6 md:block xl:px-20">
          <div className="flex h-20 items-center justify-between gap-4">
            <div className="flex-1">
              <Logo />
            </div>

            {showBigBar ? (
              <nav className="flex items-center gap-2" aria-label="Product">
                <Tab active label="Homes" emoji="🏠" />
                <Tab label="Experiences" emoji="🎈" soon />
                <Tab label="Services" emoji="🛎️" soon />
              </nav>
            ) : (
              <Suspense fallback={<div className="h-12 w-[380px] rounded-full border border-line" />}>
                <CompactSearch onOpen={(panel) => setExpanded(panel)} />
              </Suspense>
            )}

            <div className="flex flex-1 items-center justify-end gap-1">
              <HostLink />
              <ThemeToggle />
              <GlobeButton />
              <UserMenu />
            </div>
          </div>

          {showBigBar && (
            <div className="h-[94px] pt-1">
              <Suspense fallback={<div className="mx-auto h-[66px] max-w-[850px] rounded-full border border-line" />}>
                <SearchBar
                  initialPanel={expanded && expanded !== "open" ? expanded : null}
                  onDone={() => setExpanded(null)}
                />
              </Suspense>
            </div>
          )}
        </div>

        {/* Mobile */}
        <div className="flex min-h-[80px] items-center gap-2.5 px-4 py-2.5 md:hidden">
          <div className="min-w-0 flex-1">
            <Suspense fallback={<div className="h-12 rounded-full border border-line" />}>
              <MobileSearchPill />
            </Suspense>
          </div>
          <ThemeToggle compact />
        </div>
      </header>
    </>
  );
}

function Tab({ label, emoji, active, soon }: { label: string; emoji: string; active?: boolean; soon?: boolean }) {
  const toast = useToast();
  return (
    <button
      onClick={() => soon && toast.show(`${label} are coming soon.`)}
      className={`group relative flex items-center gap-2 px-3 py-2 text-[15px] ${active ? "font-bold text-ink" : "font-semibold text-muted hover:text-ink"}`}
    >
      <span className="text-2xl transition group-hover:scale-110" aria-hidden>{emoji}</span>
      {label}
      {soon && (
        <span className="absolute -right-1 -top-0.5 rounded-full bg-[#3b5998] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
          Soon
        </span>
      )}
      {active && <span className="absolute inset-x-3 -bottom-1 h-0.5 rounded bg-ink" />}
    </button>
  );
}

function CompactSearch({ onOpen }: { onOpen: (panel: Panel) => void }) {
  const { search } = useSearchState();
  const guests = totalGuests(search);
  const dates =
    search.checkIn && search.checkOut
      ? `${format(toDate(search.checkIn), "MMM d")} – ${format(toDate(search.checkOut), "MMM d")}`
      : "Any week";
  return (
    <div className="flex h-12 items-center rounded-full border border-line pl-2 pr-2 text-sm shadow-float transition hover:shadow-card">
      <button onClick={() => onOpen("where")} className="flex items-center gap-2 px-4 font-semibold">
        <span aria-hidden>{isNearby(search) ? "📍" : "🏠"}</span> {isNearby(search) ? "Nearby" : search.location || "Anywhere"}
      </button>
      <span className="h-6 w-px bg-line" />
      <button onClick={() => onOpen("checkin")} className="px-4 font-semibold">{dates}</button>
      <span className="h-6 w-px bg-line" />
      <button onClick={() => onOpen("who")} className={`px-4 ${guests ? "font-semibold" : "text-muted"}`}>
        {guests ? `${guests} guest${guests > 1 ? "s" : ""}` : "Add guests"}
      </button>
      <button onClick={() => onOpen("where")} className="bg-brand-gradient flex h-8 w-8 items-center justify-center rounded-full text-white" aria-label="Search">
        <Search size={12} strokeWidth={4} />
      </button>
    </div>
  );
}

function MobileSearchPill() {
  const { search } = useSearchState();
  const [open, setOpen] = useState(false);
  const guests = totalGuests(search);
  const summary = [
    search.checkIn && search.checkOut
      ? `${format(toDate(search.checkIn), "MMM d")} – ${format(toDate(search.checkOut), "MMM d")}`
      : "Any week",
    guests ? `${guests} guest${guests > 1 ? "s" : ""}` : "Add guests",
  ].join(" · ");
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-full bg-elevated px-4 py-2.5 text-left shadow-[0_3px_10px_rgba(0,0,0,0.12)] ring-1 ring-black/5 dark:ring-white/10"
      >
        <Search size={20} strokeWidth={2.5} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">
            {isNearby(search) ? "Stays near you" : search.location || "Start your search"}
          </span>
          {search.location || isNearby(search) || guests || search.checkIn ? (
            <span className="block truncate text-xs text-muted">{summary}</span>
          ) : null}
        </span>
      </button>
      {open && <MobileSearch onClose={() => setOpen(false)} />}
    </>
  );
}

function HostLink() {
  const { user, openLogin } = useAuth();
  const cls = "hidden rounded-full px-4 py-3 text-sm font-semibold hover:bg-soft lg:block";
  if (!user) {
    return <button onClick={openLogin} className={cls}>Become a host</button>;
  }
  return (
    <Link href="/host" className={cls}>
      {user.is_host ? "Switch to hosting" : "Become a host"}
    </Link>
  );
}

function GlobeButton() {
  const toast = useToast();
  return (
    <button
      onClick={() => toast.show("English (IN) · ₹ INR. More languages and currencies coming soon.")}
      className="rounded-full p-3 hover:bg-soft"
      aria-label="Choose a language and currency"
    >
      <Globe size={18} />
    </button>
  );
}
