"use client";

import { BadgeCheck, CreditCard, Lock, MessageSquare, Moon, ShieldCheck, Sun, UserRound } from "lucide-react";
import Link from "next/link";

import { Avatar, Button, Spinner } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";

const SOON = [
  { icon: ShieldCheck, title: "Identity verification", body: "Verify your ID to build trust with hosts and guests." },
  { icon: CreditCard, title: "Payments & payouts", body: "Saved payment methods, payouts and invoices." },
  { icon: MessageSquare, title: "Messages", body: "Chat with hosts and guests about your trips." },
  { icon: Lock, title: "Login & security", body: "Password, connected accounts and device history." },
];

export default function AccountPage() {
  const { user, ready, openLogin } = useAuth();
  const { theme, mounted, toggleTheme } = useTheme();
  const toast = useToast();
  const isDark = mounted && theme === "dark";

  if (!ready) return <div className="flex min-h-[50vh] items-center justify-center"><Spinner /></div>;
  if (!user) {
    return (
      <div className="mx-auto max-w-[1080px] px-6 py-14">
        <h1 className="text-[32px] font-extrabold">Account</h1>
        <Button className="mt-6" variant="primary" onClick={openLogin}>Log in</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-10 sm:px-6 md:py-14">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[32px] font-extrabold">Account</h1>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-elevated px-4 py-2 text-sm font-semibold transition hover:border-ink"
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
          {isDark ? "Light mode" : "Dark mode"}
        </button>
      </div>
      <p className="mt-1 break-words text-lg"><b>{user.first_name} {user.last_name}</b>, {user.email}</p>

      <div className="mt-10 grid gap-10 md:grid-cols-[320px_1fr]">
        <div className="flex flex-col items-center rounded-3xl bg-elevated p-6 text-center shadow-[0_6px_20px_rgba(0,0,0,0.15)] dark:shadow-card md:p-8">
          <Avatar name={user.name} src={user.avatar_url} size={104} />
          <p className="mt-3 text-[28px] font-extrabold">{user.name}</p>
          <p className="text-sm font-semibold text-muted">{user.is_host ? (user.is_superhost ? "Superhost" : "Host") : "Guest"}</p>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted"><BadgeCheck size={16} /> Demo account</p>
        </div>
        <div>
          <h2 className="mb-4 text-[22px] font-extrabold">About {user.name}</h2>
          {user.bio && <p className="mb-4 leading-relaxed">{user.bio}</p>}
          <ul className="space-y-2 text-[15px]">
            {user.city && <li className="flex items-center gap-3"><UserRound size={18} /> Lives in {user.city}</li>}
            {user.languages && <li className="flex items-center gap-3"><MessageSquare size={18} /> Speaks {user.languages}</li>}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/trips" className="rounded-lg border border-ink px-5 py-3 font-bold hover:bg-soft">My trips</Link>
            <Link href="/wishlists" className="rounded-lg border border-ink px-5 py-3 font-bold hover:bg-soft">Wishlists</Link>
            <Link href="/host" className="rounded-lg border border-ink px-5 py-3 font-bold hover:bg-soft">
              {user.is_host ? "Host dashboard" : "Become a host"}
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-14 grid gap-4 sm:grid-cols-2">
        {SOON.map((s) => (
          <button
            key={s.title}
            onClick={() => toast.show(`${s.title} is coming soon.`)}
            className="flex flex-col items-start gap-6 rounded-2xl bg-elevated p-6 text-left shadow-[0_2px_12px_rgba(0,0,0,0.1)] transition hover:shadow-card dark:shadow-float"
          >
            <s.icon size={30} strokeWidth={1.5} />
            <span>
              <span className="flex items-center gap-2 font-bold">
                {s.title} <span className="rounded-full bg-soft-2 px-2 py-0.5 text-[10px] font-extrabold uppercase">Coming soon</span>
              </span>
              <span className="mt-1 block text-sm text-muted">{s.body}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
