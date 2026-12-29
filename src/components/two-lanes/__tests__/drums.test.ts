import { describe, expect, it } from "vitest";
import { i_ask_level } from "../../../lib/two-lanes/levels/i-ask";
import { getDrumSample } from "../drums";
import { getHits } from "../hits";

const RATE = 48000;
const render = (lane: "top" | "bottom") =>
  Array.from({ length: 0.3 * RATE }, (_, i) => getDrumSample(lane, i / RATE));
const getPeak = (samples: number[]) =>
  Math.max(...samples.map((sample) => Math.abs(sample)));

describe("drums", () => {
  it.each(["top", "bottom"] as const)(
    "hits at once, and leaves room for the next one: %s",
    (lane) => {
      const samples = render(lane);
      const peak = getPeak(samples);
      expect(getPeak(samples.slice(0, 0.005 * RATE))).toBeGreaterThan(
        peak * 0.8,
      );
      // The closest hits of the levels.
      expect(getPeak(samples.slice(0.11 * RATE))).toBeLessThan(peak * 0.12);
    },
  );

  it("is lower on the bottom lane", () => {
    const countTurns = (lane: "top" | "bottom") =>
      render(lane)
        .slice(0.08 * RATE, 0.2 * RATE)
        .filter((sample, i, all) => i > 0 && all[i - 1] < 0 && sample >= 0)
        .length;
    expect(countTurns("bottom")).toBeLessThan(countTurns("top"));
  });

  it("plays once per time, on the times of the level", () => {
    const hits = getHits(i_ask_level);
    const times = hits.map(({ time_s }) => time_s);
    expect(new Set(times).size).toBe(times.length);
    // Both lanes together: the low one.
    const last_s = Math.max(...times);
    expect(hits.find(({ time_s }) => time_s === last_s)?.lane).toBe("bottom");
  });
});
