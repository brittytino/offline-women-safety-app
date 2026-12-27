import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { version } from "./package.json";

// `--mode native` builds the bundle that goes inside the Android app.
export default defineConfig(({ mode }) => {
  const native = mode === "native";
  return {
    define: { __NATIVE__: JSON.stringify(native), __VERSION__: JSON.stringify(version) },
    publicDir: native ? false : "public",
    build: { outDir: native ? "dist-native" : "dist", chunkSizeWarningLimit: 700 },
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    plugins: [
      react(),
      VitePWA({
        disable: native,
        registerType: "autoUpdate",
        injectRegister: false,
        manifest: {
          name: "SHE: Secure in Her Environment", short_name: "SHE",
          description: "SOS, check-in timer, support guides and an encrypted vault. Works offline.",
          start_url: "/#/app", display: "standalone", background_color: "#0f2b33", theme_color: "#0f2b33",
          icons: [
            { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: {
          globPatterns: ["**/*.{js,mjs,css,html,woff2,png,webp,wav}"],
          navigateFallbackDenylist: [/^\/downloads\//],
        },
      }),
    ],
  };
});
