import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets other devices on the home network load the dev server's JavaScript. No effect in production.
  allowedDevOrigins: ["192.168.1.*"],
  cacheComponents: true,
  partialPrefetching: true,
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
