import type { NextConfig } from "next";

// Cache Components is off on purpose: almost every screen depends on who is
// signed in, so pages render per request. Revisit if a public page appears.
const nextConfig: NextConfig = {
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
