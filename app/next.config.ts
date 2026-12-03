import type { NextConfig } from "next";

// cacheComponents kapalı: her sayfa oturuma bağlı ve kullanıcıya özel,
// bu yüzden klasik dinamik render (cookies() kullanan sayfa dinamik olur) yeterli.
const nextConfig: NextConfig = {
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
