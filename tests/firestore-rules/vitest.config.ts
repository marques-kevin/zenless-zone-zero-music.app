import { resolve } from "path";
import { defineConfig } from "vitest/config";

// Kept apart from `yarn test:ci`: these tests need the Firestore emulator.
export default defineConfig({
  resolve: { alias: { "@": resolve(__dirname, "../../src") } },
  test: {
    include: ["tests/firestore-rules/*.emulator.ts"],
    testTimeout: 20000,
  },
});
