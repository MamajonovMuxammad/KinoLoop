import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Картинки идут с сервера TMDB прямо в браузер. Ширины те, что он умеет отдавать.
  images: {
    loader: "custom",
    loaderFile: "./src/ui/image-loader.ts",
    imageSizes: [185, 342],
    deviceSizes: [500, 780, 1280],
  },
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
