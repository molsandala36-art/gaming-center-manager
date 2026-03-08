import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    base: "./",

    plugins: [
      react(),
      tailwindcss(),

      VitePWA({
        registerType: "autoUpdate",
        manifest: {
          name: "Gaming Center Manager",
          short_name: "G-Center",
          description: "Ultimate Gaming Center Management System",
          theme_color: "#0a0a0a",
          background_color: "#0a0a0a",
          display: "standalone",
          icons: [
            {
              src: "/icon-192.png",
              sizes: "192x192",
              type: "image/png"
            },
            {
              src: "/icon-512.png",
              sizes: "512x512",
              type: "image/png"
            }
          ]
        }
      })
    ],

    define: {
      "process.env.GEMINI_API_KEY": JSON.stringify(env.GEMINI_API_KEY)
    },

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src")
      }
    },

    server: {
      port: 5173,
      strictPort: true,
      hmr: process.env.DISABLE_HMR !== "true",

      proxy: {
        "/api": {
          target: "http://localhost:3000",
          changeOrigin: true,
          secure: false
        }
      }
    },

    preview: {
      port: 4173,
      strictPort: true
    },

    build: {
      outDir: "dist",
      emptyOutDir: true,
      sourcemap: false
    }
  };
});