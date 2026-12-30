import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Cache only the application shell and build assets. Supabase, Pi SDK,
      // LiveKit, signed media URLs, and all authenticated data remain network-only.
      registerType: "autoUpdate",
      injectRegister: "auto",
      manifest: false,
      workbox: {
        // Force a fresh Workbox cache namespace so clients stop serving the pre-gift-selection app shell.
        cacheId: "livora-comment-gifts-20261230",
        globPatterns: ["**/*.{js,css,html,svg,png,webp,woff2,wasm}"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/validation-key\.txt$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
    }),
  ],
});
