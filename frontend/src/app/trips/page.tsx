import { Suspense } from "react";

import Trips from "@/components/booking/Trips";

export const metadata = { title: "Trips · Wanderstay" };

export default function TripsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Trips />
    </Suspense>
  );
}
