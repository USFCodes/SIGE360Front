/** @type {import('next').NextConfig} */
const productionApiBase = 'https://api.futurese.audicontabissau.gw';
const configuredApiBase = (process.env.NEXT_PUBLIC_API_URL || '').trim();
const localApiBase = /^https?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?(?:\/.*)?$/i;
const publicApiBase = process.env.NODE_ENV === 'production'
  ? (!configuredApiBase || localApiBase.test(configuredApiBase) ? productionApiBase : configuredApiBase)
  : configuredApiBase || 'http://localhost:5000';

const nextConfig = {
  output: 'export',
  distDir: 'dist',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_API_URL: publicApiBase,
  },
  experimental: {
    agentFeedback: true,
  },
  reactCompiler: true,
};

export default nextConfig;
