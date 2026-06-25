import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "sharp",
    "pdf-to-img",
    "pdfjs-dist",
    "canvas",
    "tesseract.js",
    "libreoffice-convert",
    "archiver",
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
    middlewareClientMaxBodySize: "50mb",
  },
};

export default nextConfig;
