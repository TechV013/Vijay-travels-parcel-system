import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every business screen is authenticated and reads request state (cookies),
  // so there is no static shell worth prerendering in Phase 1.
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
