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
