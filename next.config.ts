import type { NextConfig } from 'next';

const SAFETY_HEADERS = [
  { key: 'content-security-policy', value: "frame-ancestors 'none'; base-uri 'none'; object-src 'none'" },
  { key: 'x-content-type-options', value: 'nosniff' },
  { key: 'referrer-policy', value: 'same-origin' }
];

const nextConfig: NextConfig = {
  output: 'standalone',
  devIndicators: { position: 'bottom-left' },
  // The migrations run when the server starts.
  outputFileTracingIncludes: { '/**': ['./src/db/migrations/**'] },
  serverExternalPackages: ['sharp', 'postgres'],
  async headers() {
    return [{ source: '/((?!raw/|api/).*)', headers: SAFETY_HEADERS }];
  },
  turbopack: { root: import.meta.dirname }
};

export default nextConfig;
