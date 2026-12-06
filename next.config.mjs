// Security headers on every response. The Content-Security-Policy is set
// per request in middleware.ts (it carries a nonce).
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  poweredByHeader: false,
  // Cover images on /admin/content are uploaded through a server action (5 MB cap in scripts/060).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Every page but the IMOYE security check, which the IMOYE web app shows in a frame.
      // That page's own frame-ancestors rule (lib/csp.ts) names the one site allowed to.
      { source: "/((?!imoye/captcha$).*)", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
    ]
  },
}

export default nextConfig
