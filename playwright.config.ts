import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 4,
  use: { channel: "chrome", headless: true, viewport: { width: 960, height: 720 } },
});
