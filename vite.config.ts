import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // Only scan the app's own entry. public/cozy-world.html is a standalone page that loads
  // its libraries from a CDN import map, which Vite's dependency scanner can't resolve.
  optimizeDeps: { entries: ["index.html"] },
});
