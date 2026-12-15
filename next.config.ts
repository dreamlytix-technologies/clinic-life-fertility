import type { NextConfig } from 'next';

/**
 * Static demo: `npm run build` writes plain HTML, CSS and JS to `out/`. No server, database or env
 * variables are needed. The full app (API, MongoDB, Razorpay, email) is on the `main` branch.
 */
const nextConfig: NextConfig = {
  output: 'export',
  // /about → about/index.html, which every static host can serve.
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
