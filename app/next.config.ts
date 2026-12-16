import type { NextConfig } from "next";

// cacheComponents kapalı: her sayfa oturuma bağlı ve kullanıcıya özel,
// bu yüzden klasik dinamik render (cookies() kullanan sayfa dinamik olur) yeterli.
const nextConfig: NextConfig = {
  // Geliştirici düğmesi kenar çubuğundaki kullanıcı adının üstüne binmesin
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
