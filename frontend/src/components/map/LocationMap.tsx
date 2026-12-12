"use client";

import L from "leaflet";
import { useEffect } from "react";
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

const homeIcon = L.divIcon({
  className: "",
  html: `<div style="width:48px;height:48px;border-radius:9999px;background:#ff385c;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,.3)">
    <svg viewBox="0 0 32 32" width="24" height="24" fill="#fff"><path d="M16 3 2 14h4v15h8v-9h4v9h8V14h4z"/></svg></div>`,
  iconSize: [48, 48],
  iconAnchor: [24, 24],
});

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
}

function ClickToPick({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** Single-location map. On the listing page it shows an approximate area; in the host form it's a pin picker. */
export default function LocationMap({ lat, lng, zoom = 13, approximate = true, onPick }: {
  lat: number; lng: number; zoom?: number; approximate?: boolean; onPick?: (lat: number, lng: number) => void;
}) {
  return (
    <MapContainer center={[lat, lng]} zoom={zoom} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Recenter lat={lat} lng={lng} />
      {approximate ? (
        <Circle center={[lat, lng]} radius={600} pathOptions={{ color: "#ff385c", fillColor: "#ff385c", fillOpacity: 0.15, weight: 0 }} />
      ) : null}
      <Marker position={[lat, lng]} icon={homeIcon} />
      {onPick && <ClickToPick onPick={onPick} />}
    </MapContainer>
  );
}
