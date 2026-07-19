/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // firebase-admin y cheerio son solo de servidor; evitamos que el bundler
  // intente empaquetarlos para el cliente.
  experimental: {
    serverComponentsExternalPackages: ["firebase-admin", "cheerio"],
  },
};

export default nextConfig;
