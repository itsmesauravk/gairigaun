import type { NextConfig } from "next";

// Extra public media hosts (for example a future R2 custom domain).
// Comma-separated hostnames only, no protocol or path.
const mediaHostnames = (process.env.MEDIA_HOSTNAMES ?? "")
  .split(",")
  .map((hostname) => hostname.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Uploaded media is served by the backend proxy on localhost/127.0.0.1 in
    // development (and may live on a private host in production). Next 16
    // blocks local/private image hosts by default unless this is enabled.
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        // Backblaze B2 public bucket URLs, e.g. f004.backblazeb2.com
        protocol: "https",
        hostname: "**.backblazeb2.com",
      },
      {
        // Local backend media proxy for private storage buckets
        protocol: "http",
        hostname: "localhost",
        port: "3000",
        pathname: "/api/media/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "3000",
        pathname: "/api/media/**",
      },
      ...mediaHostnames.map((hostname) => ({
        protocol: "https" as const,
        hostname,
      })),
    ],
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
