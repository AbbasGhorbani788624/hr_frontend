import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      include: [
        "src/aiuig/**/*.test.{ts,tsx}",
        "src/pages/**/*.test.{ts,tsx}",
        "src/rbac/**/*.test.{ts,tsx}",
        "src/evaluation/**/*.test.{ts,tsx}",
        "src/notifications/**/*.test.{ts,tsx}",
        "src/lib/**/*.test.ts",
      ],
      exclude: ["src/aiuig/lib/server/**"],
    },
  })
);
