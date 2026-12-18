const defaultMediaPattern = {
  protocol: 'https',
  hostname: 'maktab51.pythonanywhere.com',
  pathname: '/media/**',
};
const remotePatterns = [defaultMediaPattern];
const configuredApi = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL;

if (configuredApi) {
  const api = new URL(configuredApi);
  if (api.protocol === 'http:' || api.protocol === 'https:') {
    remotePatterns.push({
      protocol: api.protocol.slice(0, -1),
      hostname: api.hostname,
      port: api.port,
      pathname: `${api.pathname.replace(/\/$/, '')}/media/**`,
    });
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  compress: true,
  images: {
    remotePatterns,
  },
};
export default nextConfig;
