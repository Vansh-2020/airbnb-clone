"use client";

import { useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

import { api } from "./api";

/** Optimistic heart toggle. Asks the visitor to log in first if needed. */
export function useWishlist(listingId: number, initial: boolean, image?: string) {
  const { user, openLogin } = useAuth();
  const toast = useToast();
  const [saved, setSaved] = useState(initial);
  const [syncedInitial, setSyncedInitial] = useState(initial);

  // When the server value changes (e.g. after switching account), adopt it.
  if (initial !== syncedInitial) {
    setSyncedInitial(initial);
    setSaved(initial);
  }

  async function toggle() {
    if (!user) {
      openLogin();
      return;
    }
    const next = !saved;
    setSaved(next);
    try {
      if (next) {
        await api.addToWishlist(listingId);
        toast.success("Saved to Wishlist", { image, action: { label: "View", href: "/wishlists" } });
      } else {
        await api.removeFromWishlist(listingId);
        toast.show("Removed from Wishlist", { image });
      }
    } catch (e) {
      setSaved(!next);
      toast.error(e instanceof Error ? e.message : "Couldn't update your wishlist.");
    }
  }

  return { saved, toggle };
}
