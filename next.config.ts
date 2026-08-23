import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Turbopack configuration for Next.js 16
  turbopack: {},

  // Prevent Next.js from trying to bundle Node-specific pdfjs/canvas packages on the server
  serverExternalPackages: ["pdfjs-dist", "canvas"],

  // Webpack fallbacks for client-side processing libraries when building with Webpack
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
      encoding: false,
    };
    config.resolve.fallback = {
      ...config.resolve.fallback,
      canvas: false,
      fs: false,
      path: false,
      crypto: false,
      stream: false,
      http: false,
      https: false,
      zlib: false,
    };
    return config;
  },

  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
