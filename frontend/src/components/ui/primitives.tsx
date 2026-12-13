"use client";

import { Loader2, Minus, Plus } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";

import { optimizeImageUrl } from "@/lib/format";

/* ---------- Button ---------- */

type Variant = "primary" | "dark" | "outline" | "ghost" | "link";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-gradient text-white",
  dark: "bg-ink text-on-ink hover:bg-black dark:hover:bg-[#e4e4e7]",
  outline: "border border-ink bg-surface text-ink hover:bg-soft",
  ghost: "text-ink hover:bg-soft",
  link: "text-ink underline underline-offset-2 hover:text-black dark:hover:text-white px-0! py-0!",
};

export function Button({
  variant = "dark", loading, children, className = "", disabled, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 text-base font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    >
      {loading && <Loader2 size={18} className="animate-spin" />}
      {children}
    </button>
  );
}

/* ---------- Avatar (initial letter when there is no photo, like Airbnb) ---------- */

const AVATAR_COLORS = ["#222222", "#484848", "#e61e4d", "#008489", "#914669", "#c13515", "#3f6e5f", "#5a4fcf"];

export function Avatar({ name, src, size = 40, className = "" }: { name: string; src?: string; size?: number; className?: string }) {
  const [broken, setBroken] = useState(false);
  const color = AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
  if (src && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        onError={() => setBroken(true)}
        className={`shrink-0 rounded-full object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${className}`}
      style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/* ---------- Image with graceful fallback ---------- */

export function SafeImage({
  src,
  alt,
  className = "",
  eager,
  width = 640,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  eager?: boolean;
  width?: number;
}) {
  const [broken, setBroken] = useState(false);
  const resolvedSrc = src ? optimizeImageUrl(src, width) : null;
  if (!resolvedSrc || broken) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-soft-2 to-soft text-muted ${className}`} aria-label={alt}>
        <svg viewBox="0 0 32 32" className="h-10 w-10 opacity-40" fill="currentColor" aria-hidden>
          <path d="M16 3 2 14h4v15h8v-9h4v9h8V14h4z" />
        </svg>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      onError={() => setBroken(true)}
      className={`bg-soft-2 object-cover ${className}`}
    />
  );
}

/* ---------- +/- counter (guests, bedrooms...) ---------- */

export function Counter({
  label, sublabel, value, onChange, min = 0, max = 16,
}: { label: string; sublabel?: string; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <div className="flex items-center justify-between py-4">
      <div>
        <div className="font-semibold text-ink">{label}</div>
        {sublabel && <div className="text-sm text-muted">{sublabel}</div>}
      </div>
      <div className="flex items-center gap-4">
        <CircleButton onClick={() => onChange(value - 1)} disabled={value <= min} label={`Decrease ${label}`}>
          <Minus size={14} />
        </CircleButton>
        <span className="w-5 text-center tabular-nums" aria-live="polite">{value}</span>
        <CircleButton onClick={() => onChange(value + 1)} disabled={value >= max} label={`Increase ${label}`}>
          <Plus size={14} />
        </CircleButton>
      </div>
    </div>
  );
}

function CircleButton({ children, disabled, onClick, label }: { children: ReactNode; disabled?: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-line-strong text-muted transition hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:border-soft-2 disabled:text-soft-2"
    >
      {children}
    </button>
  );
}

/* ---------- Misc ---------- */

export function Spinner({ className = "" }: { className?: string }) {
  return <Loader2 className={`animate-spin text-ink ${className}`} size={28} aria-label="Loading" />;
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 border-b border-line py-10">
      <h3 className="text-2xl font-extrabold">{title}</h3>
      {body && <p className="max-w-md text-muted">{body}</p>}
      {action}
    </div>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  return <hr className={`border-line ${className}`} />;
}
