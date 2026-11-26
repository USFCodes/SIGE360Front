/** @type {import('next').NextConfig} */
const configuredApiBase = (process.env.NEXT_PUBLIC_API_URL || '').trim();
const localApiBase = /^https?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?(?:\/.*)?$/i;
const publicApiBase = process.env.NODE_ENV === 'production' && localApiBase.test(configuredApiBase)
  ? ''
  : configuredApiBase || (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '');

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
