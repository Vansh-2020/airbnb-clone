"use client";

import { Globe, Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";

import { useTheme } from "@/context/ThemeContext";

const COLUMNS = [
  { title: "Support", links: ["Help Centre", "Get help with a safety issue", "Booking protection", "Anti-discrimination", "Cancellation options"] },
  { title: "Hosting", links: ["Wanderstay your home", "Hosting resources", "Community forum", "Hosting responsibly", "Find a co-host"] },
  { title: "Wanderstay", links: ["Newsroom", "Careers", "Investors", "Gift cards", "Emergency stays"] },
];

export default function Footer() {
  const pathname = usePathname();
  const { theme, mounted, toggleTheme } = useTheme();
  const isDark = mounted && theme === "dark";
  if (pathname.startsWith("/book/") || pathname.startsWith("/host/listings")) return null;
  return (
    <footer className="mt-16 border-t border-line bg-soft pb-20 md:pb-0">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-6 py-12 md:grid-cols-3 xl:px-10">
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="mb-3 text-sm font-bold">{col.title}</h3>
            <ul className="space-y-3 text-sm text-ink">
              {col.links.map((l) => (
                <li key={l}>
                  <span className="cursor-default hover:underline">{l}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-3 border-t border-line px-6 py-6 text-sm md:flex-row xl:px-10">
        <p>© {new Date().getFullYear()} Wanderstay · A demo marketplace built for an SDE assignment · Privacy · Terms</p>
        <p className="flex flex-wrap items-center gap-4 font-semibold">
          <span className="flex items-center gap-2"><Globe size={16} /> English (IN)</span>
          <span>₹ INR</span>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold transition hover:border-ink"
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
            {isDark ? "Light" : "Dark"}
          </button>
        </p>
      </div>
    </footer>
  );
}
