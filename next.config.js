/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["*.freebuff.site"],
  async redirects() {
    return [
      {
        source: "/status",
        destination: "/admin/status",
        permanent: false,
      },
      // Alias lama vercel.app tetap hidup setelah domain kanonis pindah.
      // Alihkan permanen supaya SEO dan tautan lama tidak terpecah.
      {
        source: "/:path*",
        has: [{ type: "host", value: "yas-hub-two.vercel.app" }],
        destination: "https://yas-hub.web.id/:path*",
        permanent: true,
      },
    ];
  },
  output: "standalone",
  outputFileTracingRoot: __dirname,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        port: "",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
      },
      {
        protocol: "https",
        hostname: "images.weserv.nl",
        port: "",
      },
    ],
  },
};

module.exports = nextConfig;
