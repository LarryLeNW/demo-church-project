import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    proxyClientMaxBodySize: 160 * 1024 * 1024,
  },
  async rewrites() {
    const apiOrigin = (process.env.API_PROXY_ORIGIN ?? "http://localhost:4000").replace(/\/+$/, "");
    return [
      { source: "/api/:path*", destination: `${apiOrigin}/api/:path*` },
      { source: "/uploads/:path*", destination: `${apiOrigin}/uploads/:path*` },
    ];
  },
  // Tạm ẩn các module dành cho Hội Thánh địa phương (không thuộc phạm vi hợp đồng SAM).
  // Code vẫn giữ nguyên; xóa dòng tương ứng ở đây để mở lại.
  async redirects() {
    const hiddenAdminModules = [
      "analytics",
      "bible",
      "checkin",
      "communications",
      "events",
      "facilities",
      "groups",
      "pastoral",
      "pathway",
      "prayers",
      "scripture",
      "sermons",
      "volunteers",
    ];
    return [
      ...hiddenAdminModules.map((m) => ({
        source: `/dashboard/${m}/:path*`,
        destination: "/dashboard",
        permanent: false,
      })),
      { source: "/announcements", destination: "/", permanent: false },
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "127.0.0.1" },
    ],
  },
};

export default nextConfig;
