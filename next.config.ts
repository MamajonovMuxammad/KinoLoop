import type { NextConfig } from "next";
import { contentPolicy } from "./src/content-policy";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Значок разработки лежал бы поверх кнопки паузы.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentPolicy(process.env.NODE_ENV === "development") },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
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
