import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    /* ADR-0013 — product photos uploaded to DigitalOcean Spaces (and its
       optional CDN) live on a different host than the app; next/image
       refuses to optimize an untrusted remote host (400) without this. */
    remotePatterns: [
      // "**" (not "*") because a real Spaces hostname is two labels deep —
      // <bucket>.<region>.digitaloceanspaces.com — and "*" matches only one.
      { protocol: "https", hostname: "**.digitaloceanspaces.com" },
      { protocol: "https", hostname: "**.cdn.digitaloceanspaces.com" },
    ],
    /* The app server is a Droplet in the same DO region as the Space, so
       DO resolves the Space's hostname to a private VPC IP for it (their
       own same-datacenter peering, not attacker-controlled) — Next's SSRF
       guard otherwise blocks any upstream image resolving privately. Safe
       here because remotePatterns above already restricts fetches to our
       own storage host, never an arbitrary URL. */
    dangerouslyAllowLocalIP: true,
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
