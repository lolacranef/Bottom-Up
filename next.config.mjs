/** @type {import('next').NextConfig} */
// STATIC_EXPORT=1 builds a static site for GitHub Pages (no server, so the /api Live Intelligence
// proxy is excluded and its toggle hidden). PAGES_BASE_PATH is set by the Pages workflow.
const isStatic = process.env.STATIC_EXPORT === '1';
const basePath = isStatic ? process.env.PAGES_BASE_PATH || '' : '';

const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['three'],
  ...(isStatic && { output: 'export', basePath, images: { unoptimized: true }, trailingSlash: true }),
  env: { NEXT_PUBLIC_STATIC: isStatic ? '1' : '' },
};
export default nextConfig;
