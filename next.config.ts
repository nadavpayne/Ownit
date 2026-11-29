import path from "node:path";
import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// `next dev` gets local copies of the Cloudflare bindings (R2 buckets etc., wrangler.jsonc); never in builds
if (process.env.NODE_ENV === "development") initOpenNextCloudflareForDev();

const isDev = process.env.NODE_ENV === "development";

// Static CSP, sent on every response. Scripts keep 'unsafe-inline' because a nonce
// would force every page into dynamic rendering; what this blocks is loading code
// from anywhere else, framing the site, plugins and form posts to other origins.
// - *.blob.vercel-storage.com / vercel.com: listing photos and browser uploads (Vercel Blob)
// - challenges.cloudflare.com: the Turnstile bot check on public forms
// - Google Maps (maps.googleapis.com, places.googleapis.com, gstatic, fonts): the address
//   suggestions and map on the add-business / edit forms (lib/googleMaps)
// - googletagmanager, google-analytics: Google Analytics (components/layout/GoogleAnalytics)
// - connect.facebook.net, www.facebook.com: the Meta Pixel, after cookie consent (components/layout/MetaPixel)
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://maps.googleapis.com https://*.gstatic.com https://*.googletagmanager.com https://connect.facebook.net${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://media.ownit-il.com https://*.public.blob.vercel-storage.com https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.google-analytics.com https://*.googletagmanager.com https://www.facebook.com",
  "font-src 'self' https://fonts.gstatic.com",
  "connect-src 'self' https://vercel.com https://*.blob.vercel-storage.com https://challenges.cloudflare.com https://maps.googleapis.com https://places.googleapis.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.facebook.com https://connect.facebook.net",
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Browsers remember to use HTTPS only (Vercel already redirects http → https)
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]),
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework in an X-Powered-By header
  poweredByHeader: false,
  env: {
    // Public by design. Production builds only, so dev and previews stay out of GA's numbers
    NEXT_PUBLIC_GA_ID: (process.env.APP_ENV ?? process.env.VERCEL_ENV) === "production" ? "G-T3WLJ0Y186" : "",
    // Set in Vercel (and in .env to test locally). Never on preview deployments, so test runs don't
    // reach the ad account's numbers.
    NEXT_PUBLIC_META_PIXEL_ID: (process.env.APP_ENV ?? process.env.VERCEL_ENV) === "preview" ? "" : (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? ""),
  },
  // Lets the dev server be opened from a phone on the same Wi-Fi (the computer's
  // LAN address). Without it Next.js blocks the page's JS, nothing hydrates, and
  // forms like login submit as plain GETs. Wildcards cover the private ranges, since
  // the address changes between networks. Dev-only; no effect on production.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  images: {
    // Listing photos uploaded in production live in the public Vercel Blob store
    remotePatterns: [
      { protocol: "https", hostname: "media.ownit-il.com", pathname: "/listings/**" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/listings/**" },
    ],
  },
  // The markdown guides are read from disk on the server (content/guides): ship them with every function
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
  experimental: {
    serverActions: {
      // Room for the listing photos plus up to 5 verification documents of 10MB each
      bodySizeLimit: "80mb",
    },
  },
  // Older guides replaced by the markdown guides of the 12.11.2026 SEO package (content/guides)
  async redirects() {
    return [
      { source: "/guides/sell-business-without-broker", destination: "/guides/selling-a-business-in-israel", permanent: true },
      { source: "/guides/how-much-is-my-business-worth", destination: "/guides/small-business-valuation", permanent: true },
      { source: "/guides/5-things-to-check-before-buying-a-business", destination: "/guides/buying-an-existing-business", permanent: true },
      { source: "/guides/how-to-calculate-business-goodwill", destination: "/guides/business-goodwill", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Cloudflare: leave Prisma's `import("…wasm?module")` for OpenNext/wrangler to bundle (Workers only
  // run WebAssembly imported as a module); the path is made absolute so it still resolves from the chunk.
  webpack(config, { isServer }) {
    if (isServer) {
      config.externals = [
        ...(Array.isArray(config.externals) ? config.externals : [config.externals].filter(Boolean)),
        ({ request, context }: { request?: string; context?: string }, callback: (err?: null, result?: string) => void) =>
          request?.endsWith(".wasm?module") && context
            ? callback(null, `import ${path.resolve(context, request).replaceAll("\\", "/")}`)
            : callback(),
      ];
    }
    return config;
  },
};

export default nextConfig;
