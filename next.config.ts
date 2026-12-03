import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The old single/bulk pages were merged into /compare.
  async redirects() {
    return [
      { source: "/single-comparison", destination: "/compare", permanent: true },
      { source: "/bulk-comparison", destination: "/compare", permanent: true },
    ];
  },
  // The JSON data never changes between deploys, so let browsers cache it.
  async headers() {
    return [
      {
        source: "/data/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
