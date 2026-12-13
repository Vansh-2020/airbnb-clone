"use client";

import { Menu, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";

export default function UserMenu() {
  const { user, openLogin, logout } = useAuth();
  const { theme, mounted, toggleTheme } = useTheme();
  const toast = useToast();
  const isDark = mounted && theme === "dark";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const item = "block w-full px-4 py-3 text-left text-sm hover:bg-soft";
  const close = () => setOpen(false);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-3 rounded-full border border-line py-1.5 pl-3.5 pr-1.5 transition hover:shadow-float"
        aria-label="Main navigation menu"
        aria-expanded={open}
      >
        <Menu size={16} strokeWidth={2.5} />
        {user ? (
          <Avatar name={user.name} src={user.avatar_url} size={30} />
        ) : (
          <svg viewBox="0 0 32 32" className="h-[30px] w-[30px] fill-muted" aria-hidden>
            <path d="M16 .7C7.56.7.7 7.56.7 16S7.56 31.3 16 31.3 31.3 24.44 31.3 16 24.44.7 16 .7zm0 28c-4.02 0-7.6-1.88-9.93-4.81a12.43 12.43 0 0 1 6.45-4.4A6.5 6.5 0 0 1 9.5 14a6.5 6.5 0 0 1 13 0 6.51 6.51 0 0 1-3.02 5.5 12.42 12.42 0 0 1 6.45 4.4A12.67 12.67 0 0 1 16 28.7z" />
          </svg>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-14 z-50 w-64 animate-fade-in overflow-hidden rounded-xl bg-elevated py-2 shadow-panel">
          {user ? (
            <>
              <div className="px-4 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted">
                {user.name} · {user.is_host ? "Host" : "Guest"}
              </div>
              <Link href="/wishlists" onClick={close} className={`${item} font-semibold`}>Wishlists</Link>
              <Link href="/trips" onClick={close} className={`${item} font-semibold`}>Trips</Link>
              <button onClick={() => { close(); toast.show("Messaging is coming soon."); }} className={`${item} font-semibold`}>
                Messages
              </button>
              <hr className="my-2 border-line" />
              <Link href="/host" onClick={close} className={item}>
                {user.is_host ? "Host dashboard" : "Become a host"}
              </Link>
              {user.is_host && (
                <Link href="/host/listings/new" onClick={close} className={item}>Create a new listing</Link>
              )}
              <Link href="/account" onClick={close} className={item}>Account</Link>
              <hr className="my-2 border-line" />
              <button onClick={() => { close(); openLogin(); }} className={item}>Switch account</button>
              <button onClick={() => { toggleTheme(); close(); }} className={`flex items-center justify-between ${item}`}>
                <span>{isDark ? "Light mode" : "Dark mode"}</span>
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button
                onClick={() => {
                  close();
                  logout();
                  toast.show("You've logged out.");
                  router.push("/");
                }}
                className={item}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <button onClick={() => { close(); openLogin(); }} className={`${item} font-semibold`}>Log in</button>
              <button onClick={() => { close(); openLogin(); }} className={item}>Sign up</button>
              <hr className="my-2 border-line" />
              <button onClick={() => { close(); openLogin(); }} className={item}>Become a host</button>
              <button onClick={() => { toggleTheme(); close(); }} className={`flex items-center justify-between ${item}`}>
                <span>{isDark ? "Light mode" : "Dark mode"}</span>
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button onClick={() => { close(); toast.show("The Help Centre is coming soon."); }} className={item}>Help Centre</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
