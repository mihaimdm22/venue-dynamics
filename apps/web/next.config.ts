import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  transpilePackages: [
    "@venue/contracts",
    "@venue/core",
    "@venue/catalog",
    "@venue/ui",
    "@venue/ai",
    "@venue/db",
  ],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  // Serve the static Apogee Neon rebrand landing at "/" (the React (marketing) page is
  // bypassed). beforeFiles runs before the filesystem so it wins over the page route.
  // The inline-script-driven landing is exempted from the nonce CSP in middleware.ts.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", destination: "/apogee-neon-rebrand.html" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default withNextIntl(nextConfig);
