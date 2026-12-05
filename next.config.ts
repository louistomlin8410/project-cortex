import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The floating dev badge overlaps the mobile tab bar; build errors still show as an overlay.
  devIndicators: false,
};

export default nextConfig;
