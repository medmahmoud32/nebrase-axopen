import type { NextConfig } from "next";

// Site 100 % statique : aucun serveur, déployable partout (Vercel, Netlify, GitHub Pages).
// GitHub Pages (défi P2P) : le site est servi sous /nebrase-axopen. PAGES_BASE_PATH n'est défini
// que par le workflow Pages ; ailleurs (dev, Vercel), rien ne change.
const basePath = process.env.PAGES_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // Voix enregistrées (public/audio) : le navigateur a besoin du préfixe pour les charger
  env: { NEXT_PUBLIC_BASE_PATH: basePath ?? "" },
  trailingSlash: true,
  images: { unoptimized: true },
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
