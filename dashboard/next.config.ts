import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: {
    // Lint is run separately by `npm run lint`. Running it inside `next build`
    // makes local iteration slower and couples two concerns.
    ignoreDuringBuilds: true
  },
  // Dev-only: allow the dev server to be reached from 127.0.0.1 as well as
  // localhost. Needed because the session cookies are scoped to
  // 127.0.0.1:8000 (the backend), so the browser must access the dashboard
  // at 127.0.0.1:3000 for cookie forwarding to work. Next.js warns without
  // this in 15.x and will require it in 16.x.
  allowedDevOrigins: ["127.0.0.1"]
};

export default nextConfig;