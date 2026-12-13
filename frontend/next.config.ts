import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app is client-rendered against the Django API, so the classic
  // (non cache-components) rendering model keeps behaviour predictable.
  experimental: {
    turbopackPluginRuntimeStrategy: "forceWorkerThreads",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
