"use client";

import HostGate from "@/components/host/HostGate";
import ListingForm from "@/components/host/ListingForm";

export default function NewListingPage() {
  return (
    <HostGate>
      <ListingForm />
    </HostGate>
  );
}
