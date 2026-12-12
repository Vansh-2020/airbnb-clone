import { Suspense } from "react";

import Explore from "@/components/explore/Explore";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Explore />
    </Suspense>
  );
}
