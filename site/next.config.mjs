/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/dev-tools',
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['@base-ui/react', '@chirag127/oriz-ui', 'radix-ui', 'lucide-react'],
  },
};

export default nextConfig;
