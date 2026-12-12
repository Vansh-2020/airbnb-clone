"use client";

import { Counter } from "@/components/ui/primitives";
import type { SearchState } from "@/lib/useSearchState";

type Guests = Pick<SearchState, "adults" | "children" | "infants" | "pets">;

export default function GuestPicker({
  value, onChange, maxGuests = 16, showPets = true,
}: { value: Guests; onChange: (v: Guests) => void; maxGuests?: number; showPets?: boolean }) {
  const guests = value.adults + value.children;
  // Adding a child/infant/pet implies at least one adult, like on Airbnb.
  const update = (patch: Partial<Guests>) => {
    const next = { ...value, ...patch };
    if ((next.children || next.infants || next.pets) && next.adults === 0) next.adults = 1;
    onChange(next);
  };

  return (
    <div className="divide-y divide-line">
      <Counter label="Adults" sublabel="Ages 13 or above" value={value.adults} min={value.children || value.infants || value.pets ? 1 : 0}
        max={guests >= maxGuests ? value.adults : 16} onChange={(adults) => update({ adults })} />
      <Counter label="Children" sublabel="Ages 2 – 12" value={value.children}
        max={guests >= maxGuests ? value.children : 15} onChange={(children) => update({ children })} />
      <Counter label="Infants" sublabel="Under 2" value={value.infants} max={5} onChange={(infants) => update({ infants })} />
      {showPets && (
        <Counter label="Pets" sublabel="Bringing a service animal?" value={value.pets} max={5} onChange={(pets) => update({ pets })} />
      )}
    </div>
  );
}
