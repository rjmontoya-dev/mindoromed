import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read live data from the local store on every request, so the
  // prerender-first Cache Components model is switched off for this build.
  cacheComponents: false,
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
