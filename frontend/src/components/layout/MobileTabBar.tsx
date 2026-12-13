"use client";

import { CircleUser, Heart, LayoutDashboard, Luggage, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

/** Bottom navigation on phones (Explore · Wishlists · Trips · Profile), like the Airbnb app. */
export default function MobileTabBar() {
  const pathname = usePathname();
  const { user, openLogin } = useAuth();
  if (pathname.startsWith("/rooms/") || pathname.startsWith("/book/")) return null;

  const tab = (active: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold ${active ? "text-brand" : "text-muted"}`;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex min-h-16 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <Link href="/" className={tab(pathname === "/")}>
        <Search size={24} strokeWidth={pathname === "/" ? 2.5 : 1.75} />
        Explore
      </Link>
      <Link href="/wishlists" className={tab(pathname === "/wishlists")}>
        <Heart size={24} strokeWidth={pathname === "/wishlists" ? 2.5 : 1.75} />
        Wishlists
      </Link>
      {user ? (
        <>
          <Link href="/trips" className={tab(pathname.startsWith("/trips"))}>
            <Luggage size={24} strokeWidth={pathname.startsWith("/trips") ? 2.5 : 1.75} />
            Trips
          </Link>
          {user.is_host && (
            <Link href="/host" className={tab(pathname.startsWith("/host"))}>
              <LayoutDashboard size={24} strokeWidth={pathname.startsWith("/host") ? 2.5 : 1.75} />
              Hosting
            </Link>
          )}
          <Link href="/account" className={tab(pathname === "/account")}>
            <CircleUser size={24} strokeWidth={pathname === "/account" ? 2.5 : 1.75} />
            Profile
          </Link>
        </>
      ) : (
        <button onClick={openLogin} className={tab(false)}>
          <CircleUser size={24} strokeWidth={1.75} />
          Log in
        </button>
      )}
    </nav>
  );
}
