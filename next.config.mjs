/** @type {import('next').NextConfig} */

// The canonical app is a normal dynamic Next.js app (local dev + Vercel).
// When STATIC_EXPORT=1 (GitHub Pages workflow only) we emit a static site into
// `out/`. basePath makes it work under https://<user>.github.io/<repo>/.
const isStaticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig = {
  reactStrictMode: true,
  ...(isStaticExport
    ? { output: "export", basePath, images: { unoptimized: true } }
    : {}),
};

export default nextConfig;
