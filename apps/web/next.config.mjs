/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@facesmash/shared'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
    ],
  },
};

export default nextConfig;
