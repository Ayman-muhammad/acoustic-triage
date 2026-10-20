import type { Config } from "tailwindcss";

// Tailwind v4 reads most configuration from CSS via @theme, but a minimal
// config is still useful for content paths and future plugin additions.
const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
};

export default config;