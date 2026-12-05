import type { NextConfig } from "next";

// Set by the GitHub Pages workflow (e.g. "/project-cortex"); empty for local dev.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The floating dev badge overlaps the mobile tab bar; build errors still show as an overlay.
  devIndicators: false,
  // Static HTML export so the app can be hosted on GitHub Pages (no Node server).
  output: "export",
  // Emit /brain/index.html etc., which static hosts serve without rewrites.
  trailingSlash: true,
  basePath,
};

export default nextConfig;
