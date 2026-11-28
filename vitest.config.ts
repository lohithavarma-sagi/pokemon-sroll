import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Unit tests (map feature). Kept separate from vite.config.ts so the app build is unaffected.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
