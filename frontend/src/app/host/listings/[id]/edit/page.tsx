"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import HostGate from "@/components/host/HostGate";
import ListingForm from "@/components/host/ListingForm";
import { Spinner } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { ListingDetail } from "@/lib/types";

export default function EditListingPage() {
  return (
    <HostGate>
      <EditLoader />
    </HostGate>
  );
}

function EditLoader() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listing(id).then(setListing).catch((e: Error) => setError(e.message));
  }, [id]);

  if (error) return <Message text={error} />;
  if (!listing) return <div className="flex min-h-[50vh] items-center justify-center"><Spinner /></div>;
  if (listing.host.id !== user?.id) return <Message text="Only the host of this listing can edit it." />;
  return <ListingForm existing={listing} />;
}

function Message({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-extrabold">{text}</h1>
      <Link href="/host" className="mt-6 inline-block font-bold underline">Back to hosting</Link>
    </div>
  );
}
