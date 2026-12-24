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
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,html,ico,png,webp,svg,jpg,jpeg,woff,woff2}"],
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            // Cache static images and fonts for offline resilience
            urlPattern: ({ url }) =>
              url.origin === self.location.origin &&
              /\.(?:png|webp|svg|jpg|jpeg|ico|woff2?)$/i.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "gym-media-v6",
              expiration: {
                maxEntries: 300,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 Year
              },
            },
          },
          {
            // Cache all TalktoFit 3D clips, rigs, equipment & skins permanently for zero-internet offline workouts
            urlPattern: ({ url }) =>
              url.origin === "https://cihataykas.github.io" &&
              url.pathname.startsWith("/talktofit-3d-exercises/"),
            handler: "CacheFirst",
            options: {
              cacheName: "talktofit-3d-offline-v1",
              cacheableResponse: {
                statuses: [0, 200],
              },
              expiration: {
                maxEntries: 3500,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 Year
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
