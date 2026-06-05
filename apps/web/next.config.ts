import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: [
    "@venue/contracts",
    "@venue/core",
    "@venue/catalog",
    "@venue/ui",
    "@venue/ai",
    "@venue/db",
  ],
};

export default withNextIntl(nextConfig);
