/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["pv-9d4162ec2841-a37l-7cfdd25f-368d-4867-a539-e7f4e3209ba9.freebuff.site"],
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
