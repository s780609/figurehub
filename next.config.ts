import type { NextConfig } from "next";

// CSP（所有頁面共用）
// 注意：未設定 form-action，因為 Google 登入靠表單 POST 後跳轉到外部網域，
// Chrome 會對跳轉目標套用 form-action，設錯會導致登入失敗。
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com https://vercel.live",
  "style-src 'self' 'unsafe-inline'",
  "connect-src 'self' https://drive.usercontent.google.com https://vercel.live https://va.vercel-scripts.com",
  "frame-src 'self' https://drive.google.com https://vercel.live",
  "font-src 'self' data:",
  "media-src 'self' https://drive.usercontent.google.com https://www.googleapis.com https://*.googleusercontent.com",
  "img-src 'self' data: https: blob:",
  // 禁止 <object>/<embed> 等外掛內容
  "object-src 'none'",
  // 避免被注入 <base> 竄改相對網址
  "base-uri 'self'",
  // 禁止被其他網站用 iframe 嵌入（防點擊劫持）
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // 舊瀏覽器的點擊劫持防護（新瀏覽器以 frame-ancestors 為準）
  { key: "X-Frame-Options", value: "DENY" },
  // 禁止瀏覽器猜測 MIME 類型
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 跨站只送出來源網域，不洩漏完整網址
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 關閉用不到的瀏覽器權限
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  // 強制 HTTPS（一年）
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

// 轉送使用者登記的雲端影片：檔案內容不可信任，直接開啟這個網址時不准執行任何程式，
// 也不讓其他網站嵌入（避免流量被盜連）
const driveVideoHeaders = [
  { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; sandbox" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // 不回傳 X-Powered-By: Next.js，減少技術棧資訊外洩
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "drive.google.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      // 同一個標頭以後面的規則為準，所以要放在全站規則之後
      {
        source: "/api/drive/video/:path*",
        headers: driveVideoHeaders,
      },
    ];
  },
};

export default nextConfig;
