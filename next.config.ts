import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server be opened from a phone on the same Wi-Fi (the computer's
  // LAN address). Without it Next.js blocks the page's JS, nothing hydrates, and
  // forms like login submit as plain GETs. Wildcards cover the private ranges, since
  // the address changes between networks. Dev-only; no effect on production.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  images: {
    // Listing photos uploaded in production live in the public Vercel Blob store
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/listings/**" }],
  },
  experimental: {
    serverActions: {
      // Room for the listing photos plus up to 5 verification documents of 10MB each
      bodySizeLimit: "80mb",
    },
  },
};

export default nextConfig;
