import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  // The React plugin enables the automatic JSX runtime for tests.
  // Without it, `.tsx` test files fail with "React is not defined"
  // because the compiled output expects React in scope. React 19 apps
  // use the automatic runtime throughout, so tests must too.
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    css: false
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  }
});