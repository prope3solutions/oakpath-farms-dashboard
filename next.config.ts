import type { NextConfig } from "next";

// Cache Components is off on purpose: almost every screen depends on who is
// signed in, so pages render per request. Revisit if a public page appears.
const nextConfig: NextConfig = {
  // Dev only: lets a phone on the same Wi-Fi open the dev server by the
  // laptop's network address (for demos and phone testing). No effect in production.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  experimental: {
    // Logo uploads go through server actions. Logos are shrunk in the browser
    // first and capped at 2 MB by lib/storage; this leaves room for the form.
    serverActions: { bodySizeLimit: "3mb" },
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
