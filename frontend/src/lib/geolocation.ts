/** Ask the browser for the visitor's location (needs HTTPS and the visitor's permission). */
export function getCurrentPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Your browser doesn't support location access."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        const messages: Record<number, string> = {
          1: "Location access was blocked. Allow it in your browser's site settings to see stays near you.",
          2: "We couldn't work out your location. Try again in a moment.",
          3: "Finding your location took too long. Try again.",
        };
        reject(new Error(messages[err.code] ?? "Couldn't get your location."));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  });
}

/** Round coordinates to ~100 m so URLs stay short and we don't store a precise location. */
export function roundCoord(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function formatDistance(km: number): string {
  if (km < 1) return "Less than 1 km away";
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km).toLocaleString("en-IN")} km away`;
}
