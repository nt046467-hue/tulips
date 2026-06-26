import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // "standalone" output is only for self-hosting (Docker/Caddy). On Vercel,
  // Vercel builds its own optimized serverless output, so we skip it there
  // (Vercel sets the VERCEL env var automatically during build).
  ...(process.env.VERCEL ? {} : { output: "standalone" }),
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Hide the Next.js dev tools floating indicator (the circular logo button
  // that appears at the bottom-right in dev mode). It looks like an "AI icon"
  // and disturbs the romantic garden experience.
  devIndicators: false,
};

export default nextConfig;
