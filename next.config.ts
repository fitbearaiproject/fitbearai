/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/menu-scan", destination: "/menu-scanner", permanent: true },
      { source: "/photo-log", destination: "/meal-scanner", permanent: true },
      { source: "/meal-analyzer", destination: "/meal-scanner", permanent: true },
    ];
  },
};
export default nextConfig;
