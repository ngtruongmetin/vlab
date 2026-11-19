import { defineConfig, loadEnv } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "")
  return {
    plugins: [react()],
    server: {
      port: 58741,
      strictPort: true,
      proxy: {
        "/api": { target: env.VITE_API_PROXY_TARGET || "http://localhost:58742", changeOrigin: true },
        "/assets": { target: env.VITE_API_PROXY_TARGET || "http://localhost:58742", changeOrigin: true },
      },
    },
  }
})
