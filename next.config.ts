import type { NextConfig } from "next";

// CSP nonce bilan proxy.ts da qo'yiladi; bu yerda o'zgarmas xavfsizlik sarlavhalari.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  /* config options here */
  // Cache Components/PPR YO'Q: nonce asosidagi CSP (proxy.ts) faqat har so'rovda dinamik chiziladigan sahifalarda ishlaydi.
  // Statik qobiq nonce olmaydi va brauzer Next skriptlarini bloklaydi (production'da sahifa "o'lik" bo'lib qolardi).
  poweredByHeader: false,
  // Faqat `next dev` dagi pastki-chap "N" belgisi; production'ga ta'sir qilmaydi.
  devIndicators: false,
  experimental: {
    agentUpgrade: "security",
    // Admin JSON import (savollar + tarjimalar + chizmalar) 1 MB dan katta bo'lishi mumkin
    serverActions: { bodySizeLimit: "5mb" },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
