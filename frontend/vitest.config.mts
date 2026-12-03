import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const mockPath = (file: string) =>
  fileURLToPath(new URL(`./test/mocks/${file}`, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      "next/image": mockPath("next-image.tsx"),
      "next/link": mockPath("next-link.tsx"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    include: ["test/unit/**/*.spec.{ts,tsx}"],
    restoreMocks: true,
    clearMocks: true,
  },
});
