import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Keep the dev-only Next.js badge out of the sidebar navigation.
  devIndicators: { position: "bottom-right" },
  // The design case study is a static page in public/case-study.
  async rewrites() {
    return [{ source: "/case-study", destination: "/case-study/index.html" }]
  },
  experimental: {
    // Ticket replies can carry up to 3 attachments of 3 MB each.
    serverActions: { bodySizeLimit: "10mb" },
  },
}

export default nextConfig
