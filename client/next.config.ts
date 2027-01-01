import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // The browser only talks to this app, which passes /api on to ../server.
  // That keeps login cookies and the Google redirect on one address.
  rewrites: async () => [
    {
      source: "/api/:path*",
      destination: `${process.env.API_URL || "http://127.0.0.1:4000"}/api/:path*`,
    },
  ],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
