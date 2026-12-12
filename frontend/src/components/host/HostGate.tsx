"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Button, Spinner } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";

/** Renders children only for logged-in hosts. */
export default function HostGate({ children }: { children: ReactNode }) {
  const { user, ready, openLogin } = useAuth();
  if (!ready) return <div className="flex min-h-[50vh] items-center justify-center"><Spinner /></div>;
  if (!user || !user.is_host) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-3xl font-extrabold">Hosts only</h1>
        <p className="mt-3 text-muted">Log in with a host account (or switch on hosting) to manage listings.</p>
        <div className="mt-8 flex justify-center gap-3">
          {!user && <Button variant="primary" onClick={openLogin}>Log in</Button>}
          <Link href="/host" className="rounded-lg border border-ink px-6 py-3.5 font-bold">Go to hosting</Link>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
