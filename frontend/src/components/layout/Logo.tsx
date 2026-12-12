import Link from "next/link";

/** Original Wanderstay mark: a location pin with a roof cut-out. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden fill="currentColor">
      <path d="M16 1.5c-6.9 0-12.5 5.5-12.5 12.4 0 8.3 10.1 15.6 11.6 16.6.5.4 1.3.4 1.8 0 1.5-1 11.6-8.3 11.6-16.6C28.5 7 22.9 1.5 16 1.5Zm0 4.6 7.2 6v8.4h-4.6v-5.2h-5.2v5.2H8.8v-8.4L16 6.1Z" />
    </svg>
  );
}

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-1.5 text-brand" aria-label="Wanderstay home">
      <LogoMark />
      <span className="hidden text-[22px] font-extrabold tracking-tight lg:inline">wanderstay</span>
    </Link>
  );
}
