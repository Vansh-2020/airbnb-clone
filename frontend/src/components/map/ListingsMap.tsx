"use client";

/**
 * Interactive map with price pins (bonus feature). Uses Leaflet + OpenStreetMap
 * tiles, so no API key is needed. Loaded only in the browser via next/dynamic.
 */
import L from "leaflet";
import { Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";

import { SafeImage } from "@/components/ui/primitives";
import { money, rating } from "@/lib/format";
import type { ListingCard } from "@/lib/types";

function pinIcon(price: string, active: boolean) {
  const label = Number(price) >= 1000 ? `₹${(Number(price) / 1000).toFixed(Number(price) >= 10000 ? 0 : 1)}k` : `₹${price}`;
  return L.divIcon({
    className: "",
    html: `<div class="price-pin${active ? " active" : ""}">${label}</div>`,
    iconSize: [60, 28],
    iconAnchor: [30, 14],
  });
}

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join("|");
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 11);
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 12 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

export default function ListingsMap({ listings, highlighted, query = "", userLocation = null }: {
  listings: ListingCard[]; highlighted?: number | null; query?: string; userLocation?: [number, number] | null;
}) {
  const withCoords = useMemo(
    () => listings.filter((l) => l.latitude && l.longitude),
    [listings],
  );
  // In near-me mode, frame the visitor and the closest few stays rather than every result.
  const listingPoints = withCoords.map((l) => [Number(l.latitude), Number(l.longitude)] as [number, number]);
  const points = userLocation ? [userLocation, ...listingPoints.slice(0, 6)] : listingPoints;
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <MapContainer center={[20.59, 78.96]} zoom={4} scrollWheelZoom className="h-full w-full" zoomControl>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} />
      {userLocation && (
        <CircleMarker
          center={userLocation}
          radius={9}
          pathOptions={{ color: "#fff", weight: 3, fillColor: "#1a73e8", fillOpacity: 1 }}
        >
          <Tooltip direction="top" offset={[0, -8]}>You are here</Tooltip>
        </CircleMarker>
      )}
      {withCoords.map((l) => (
        <Marker
          key={l.id}
          position={[Number(l.latitude), Number(l.longitude)]}
          icon={pinIcon(l.price_per_night, highlighted === l.id || selected === l.id)}
          zIndexOffset={highlighted === l.id ? 1000 : 0}
          eventHandlers={{ click: () => setSelected(l.id) }}
        >
          <Popup closeButton={false} minWidth={260} maxWidth={260}>
            <Link href={`/rooms/${l.id}${query ? `?${query}` : ""}`} className="block text-ink! no-underline">
              <SafeImage src={l.images[0]} alt={l.title} className="h-40 w-full rounded-t-xl" width={480} />
              <div className="p-3">
                <div className="flex justify-between text-sm font-bold">
                  <span className="truncate">{l.city}, {l.country}</span>
                  <span className="flex items-center gap-1 font-normal">
                    <Star size={11} className="fill-ink" /> {rating(l.avg_rating)}
                  </span>
                </div>
                <p className="truncate text-sm text-muted">{l.title}</p>
                <p className="text-sm"><b>{money(l.price_per_night)}</b> night</p>
              </div>
            </Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
