"use client";

import dynamic from "next/dynamic";

const Loading = () => <div className="h-full w-full animate-pulse bg-soft" />;

// Leaflet touches `window`, so map components only render in the browser.
export const ListingsMap = dynamic(() => import("./ListingsMap"), { ssr: false, loading: Loading });
export const LocationMap = dynamic(() => import("./LocationMap"), { ssr: false, loading: Loading });
