import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is what the installed desktop sidecar runs.
  // Browser / `npm run dev` is a build target, not the product.
  output: "standalone",
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
