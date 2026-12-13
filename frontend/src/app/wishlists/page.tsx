"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import ListingCard, { ListingCardSkeleton } from "@/components/explore/ListingCard";
import { Button, Spinner } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";
import type { ListingCard as Listing } from "@/lib/types";

export default function WishlistsPage() {
  const { user, ready, openLogin } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<Listing[] | null>(null);

  useEffect(() => {
    if (!user) return;
    api.wishlist().then(setItems).catch((e: Error) => toast.error(e.message));
  }, [user, toast]);

  return (
    <div className="mx-auto max-w-[1760px] px-4 py-10 sm:px-6 md:py-14 xl:px-20">
      <h1 className="mb-8 text-[32px] font-extrabold">Wishlists</h1>
      {!ready ? (
        <Spinner />
      ) : !user ? (
        <div className="border-y border-line py-10">
          <h2 className="text-[22px] font-extrabold">Log in to view your wishlists</h2>
          <p className="mt-2 text-muted">You can create, view or edit wishlists once you&apos;ve logged in.</p>
          <Button className="mt-6" variant="primary" onClick={openLogin}>Log in</Button>
        </div>
      ) : !items ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <ListingCardSkeleton key={i} />)}
        </div>
      ) : items.length === 0 ? (
        <div className="border-b border-line pb-10">
          <h2 className="text-[22px] font-extrabold">Create your first wishlist</h2>
          <p className="mt-2 max-w-md text-muted">
            As you search, tap the heart icon to save your favourite places and experiences to a wishlist.
          </p>
          <Link href="/" className="mt-6 inline-block rounded-lg border border-ink px-6 py-3 font-bold hover:bg-soft">
            Start exploring
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-6 font-semibold">{items.length} saved</p>
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {items.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
