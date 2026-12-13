import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-[1080px] items-center gap-10 px-6 py-24 md:grid-cols-2">
      <div>
        <h1 className="text-[64px] font-extrabold leading-none text-ink sm:text-[96px] md:text-[140px]">Oops!</h1>
        <p className="mt-4 text-2xl">We can&apos;t seem to find the page you&apos;re looking for.</p>
        <p className="mt-2 text-sm font-semibold text-muted">Error code: 404</p>
        <Link href="/" className="mt-8 inline-block rounded-lg bg-ink px-6 py-3 font-bold text-on-ink">Back to home</Link>
      </div>
      <div className="text-[100px] leading-none sm:text-[160px]" aria-hidden>🧳</div>
    </div>
  );
}
