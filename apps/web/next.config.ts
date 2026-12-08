import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@finora/types", "@finora/finance"],
};

export default nextConfig;
