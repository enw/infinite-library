import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable experimental features for streaming and API routes
  experimental: {
    // Enable server actions for form handling
    serverActions: {
      allowedOrigins: ['localhost:3000'],
    },
  },
  
  // Headers for CORS and security
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
          {
            key: 'Cache-Control',
            value: 'no-store, max-age=0',
          },
        ],
      },
    ];
  },
  
  // Webpack configuration for better performance
  webpack: (config, { isServer }) => {
    // Optimize for streaming responses
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    
    return config;
  },
  
  // Output configuration
  output: 'standalone',
  
  // Environment variables validation
  env: {
    CUSTOM_KEY: process.env.CUSTOM_KEY,
  },
  
  // Image optimization (if needed for future features)
  images: {
    domains: [],
    formats: ['image/webp', 'image/avif'],
  },
  
  // Compression for better performance
  compress: true,
  
  // PoweredByHeader removal for security
  poweredByHeader: false,
  
  // React strict mode for development
  reactStrictMode: true,
  
  // TypeScript configuration
  typescript: {
    // Don't fail build on type errors during development
    ignoreBuildErrors: false,
  },
  
  // ESLint configuration
  eslint: {
    // Don't fail build on ESLint errors during development
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
