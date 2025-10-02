/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  // Remove output: 'export' to enable API routes on Netlify
  trailingSlash: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  // Ensure proper handling of environment variables
  env: {
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    APP_BASE_URL: process.env.APP_BASE_URL,
  },
}

module.exports = nextConfig