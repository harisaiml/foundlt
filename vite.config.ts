import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // Forward /api to a local Vercel/dev server (run `vercel dev` on :3000)
      "/api": { target: "http://localhost:3000", changeOrigin: true },
    },
  },
})
