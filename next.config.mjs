/** @type {import('next').NextConfig} */

// The tracker uses Server Actions + dynamic routes (e.g. /items/[id]), so it
// CANNOT be statically exported — it needs a Node server. The canonical host is
// Vercel (`git push` → live URL). Local dev and `next start` behave identically.
const nextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
