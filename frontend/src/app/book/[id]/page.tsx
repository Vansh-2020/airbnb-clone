import { Suspense } from "react";

import Checkout from "@/components/booking/Checkout";

export default function BookPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Checkout />
    </Suspense>
  );
}
