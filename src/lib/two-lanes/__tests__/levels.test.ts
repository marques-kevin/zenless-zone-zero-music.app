import { afterEach, describe, expect, it, vi } from "vitest";

const load = async (env: string) => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", env);
  return import("../levels");
};

describe("levels", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("only lists the songs of the CDN online", async () => {
    const { levels, getLevel } = await load("production");
    expect(levels.length).toBeGreaterThan(0);
    expect(levels.every(({ source }) => source === undefined)).toBe(true);
    // Chosen locally, then gone.
    expect(getLevel("no-batidao")).toBe(levels[0]);
  });

  it("adds the local ones with yarn start", async () => {
    const { levels, getLevel } = await load("development");
    expect(getLevel("no-batidao").source).toBe("/local-musics/no-batidao.mp3");
    expect(new Set(levels.map(({ id }) => id)).size).toBe(levels.length);
  });
});
