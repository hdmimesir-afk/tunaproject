import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Tombol bawaan Next.js di pojok bawah (mode dev) disembunyikan, biar nggak nongol di layar contoh /update. Galat tetap muncul.
  devIndicators: false,
  turbopack: { root },
  // exceljs cuma dipakai di browser (unduh dan impor Excel). Di server jangan dibundel: unzipper versi tambalan keamanan
  // nyebut @aws-sdk/client-s3 yang opsional dan nggak dipasang, bikin build gagal.
  serverExternalPackages: ["exceljs"],
  // Pola data dan sesi sistem ERP mengikuti Cache Components (lihat AGENTS.md).
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    // Header keamanan (PRD, Keamanan data). SAMEORIGIN karena /demo/live menyematkan demo dalam iframe sendiri.
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
      ],
    }, {
      // Service worker selalu dicek ulang biar versi barunya langsung kepakai.
      source: "/sw.js",
      headers: [
        { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
      ],
    }, {
      // Hanya halaman Absensi yang boleh memakai kamera dan lokasi (header dengan kunci sama di aturan terakhir menang).
      source: "/absensi/:path*",
      headers: [{ key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self), payment=()" }],
    }];
  },
  async redirects() {
    // Halaman utama adalah sistem ERP; penawaran pindah ke /penawaran.
    return [{ source: "/", destination: "/dashboard", permanent: false }];
  },
};
export default nextConfig;
