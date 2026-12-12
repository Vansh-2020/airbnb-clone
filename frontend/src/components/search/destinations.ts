export interface Destination {
  name: string;
  query: string;
  blurb: string;
  emoji: string;
  /** Use the visitor's browser location instead of a place name. */
  nearby?: boolean;
}

export const SUGGESTED_DESTINATIONS: Destination[] = [
  { name: "Nearby", query: "", blurb: "Find what's around you", emoji: "📍", nearby: true },
  { name: "Goa, India", query: "Goa", blurb: "For sights like Baga beach", emoji: "🏖️" },
  { name: "Manali, India", query: "Manali", blurb: "Popular with travellers near you", emoji: "🏔️" },
  { name: "Kerala, India", query: "Kerala", blurb: "Great for backwaters and tea estates", emoji: "🌴" },
  { name: "Udaipur, India", query: "Udaipur", blurb: "For its stunning lakes", emoji: "🏰" },
  { name: "Bali, Indonesia", query: "Bali", blurb: "Jungle villas and beach clubs", emoji: "🌺" },
  { name: "Lisbon, Portugal", query: "Lisbon", blurb: "For its bustling nightlife", emoji: "🚋" },
  { name: "Kyoto, Japan", query: "Kyoto", blurb: "Temples, tea houses and gardens", emoji: "⛩️" },
];
