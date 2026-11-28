import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // Scan every source file up front so lazily loaded pages (map, 3D trainer)
  // never trigger a mid-session dependency re-bundle, which can load React twice.
  optimizeDeps: { entries: ["index.html", "src/**/*.{ts,tsx}"] },
});
