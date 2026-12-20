import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// ── Base path strategy ──
// Relative base "./" ensures all bundled JS, CSS, local exercise images,
// and audio files resolve cleanly inside Capacitor's local WebView (https://localhost)
// as well as in GitHub Pages with HashRouter.
const BASE = "./";

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["icon.png", "icons/icon-192.png", "icons/icon-512.png"],
      manifest: {
        id: "./",
        name: "GymTracker",
        short_name: "GymTracker",
        description:
          "Track your hypertrophy journey with biomechanically complete programs",
        start_url: BASE,
        scope: BASE,
        theme_color: "#0B0F17",
        background_color: "#0B0F17",
        display: "standalone",
        icons: [
          {
            src: "icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        importScripts: ["sw-notifications.js"],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,html,ico,png,webp,svg,jpg,jpeg}"],
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            // Cache static images and fonts for offline resilience without caching stale HTML/JS chunks
            urlPattern: ({ url }) =>
              url.origin === self.location.origin &&
              /\.(?:png|webp|svg|jpg|jpeg|ico|woff2?)$/i.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "gym-media-v5",
              expiration: {
                maxEntries: 250,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 Days
              },
            },
          },
          {
            // Cache MoveKit 3D WebP preview posters for fast repeat/offline browsing
            urlPattern: ({ url }) =>
              url.origin === "https://previews.movekit.com" &&
              /\.webp$/i.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "movekit-posters-v1",
              expiration: {
                maxEntries: 350,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 Days
              },
            },
          },
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
  },
});
