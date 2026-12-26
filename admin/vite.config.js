import { defineConfig } from "vite";

export default defineConfig({
  base: "/admin/",
  server: {
    host: "127.0.0.1",
    proxy: {
      "/auth": "http://127.0.0.1:8000",
      // Keep the browser-facing Host for FastAPI’s same-origin session check.
      "/api/admin": { target: "http://127.0.0.1:8000", changeOrigin: false },
    },
  },
});
