import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async rewrites() {
    if (process.env.VERCEL && !process.env.BACKEND_URL) return { fallback: [] };
    return { fallback: [{ source: '/api/:path*', destination: `${process.env.BACKEND_URL || 'http://127.0.0.1:8000'}/api/:path*` }] };
  },
};
export default nextConfig;
