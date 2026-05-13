import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backend = env.VITE_API_PROXY_TARGET ?? "http://localhost:5080";

  return {
    plugins: [react()],
    resolve: {
      alias: { "@": path.resolve(__dirname, "src") },
    },
    server: {
      port: 5173,
      strictPort: true,
      // Proxy /api → backend so the frontend can talk to a same-origin path in dev.
      // In production the same path would be served via a reverse proxy or fronted by Azure App Service routing.
      proxy: {
        "/api": {
          target: backend,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      sourcemap: true,
      target: "es2022",
    },
  };
});
