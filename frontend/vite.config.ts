import path from "node:path"
import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

const SITE_URL = (process.env.VITE_SITE_URL || "https://kinsred.github.io/ez-recon").replace(/\/+$/, "")

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [
    tailwindcss(),
    react(),
    {
      name: "ezrecon-seo-site-url",
      transformIndexHtml(html) {
        return html.replace(/__SITE_URL__/g, SITE_URL)
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 1050,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react-vendor",
              test: /[/\\]node_modules[/\\](react|react-dom|scheduler|react-router|react-router-dom)[/\\]/,
            },
            {
              name: "excel-vendor",
              test: /[/\\]node_modules[/\\]exceljs[/\\]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
})
