import { describe, expect, it } from "vitest";
import { BAND_COUNT, Equalizer, getBandLevels } from "../equalizer";
import { getBands } from "../letterbox";
import { getHudHeight } from "../stage";

const FRAME_S = 1 / 60;
const fill = (level: number) => Array<number>(BAND_COUNT).fill(level);

describe("equalizer", () => {
  it("puts the low sounds in the first bars, the high ones in the last", () => {
    const getLoudest = (hz: number) => {
      const bins = new Uint8Array(1024);
      bins[Math.round(hz / (44100 / 2 / 1024))] = 255;
      const levels = getBandLevels(bins, 44100);
      return levels.indexOf(Math.max(...levels));
    };
    expect(getLoudest(65)).toBeLessThan(4);
    expect(getLoudest(800)).toBeGreaterThan(8);
    expect(getLoudest(9000)).toBe(BAND_COUNT - 1);
  });

  it("rises at once on a hit, and falls more slowly", () => {
    const equalizer = new Equalizer();
    // A loud song, where a hit is only a little louder.
    for (let i = 0; i < 300; i++) equalizer.follow(fill(0.6), FRAME_S);
    const [rest] = equalizer.heights;
    equalizer.follow(fill(0.85), FRAME_S);
    const [hit] = equalizer.follow(fill(0.85), FRAME_S);
    expect(hit - rest).toBeGreaterThan(0.5);
    const [after] = equalizer.follow(fill(0.6), FRAME_S);
    expect(after).toBeGreaterThan(hit * 0.8);
    for (let i = 0; i < 40; i++) equalizer.follow(fill(0.6), FRAME_S);
    expect(equalizer.heights[0]).toBeLessThan(hit * 0.4);
  });

  it("is flat in silence, and never out of its band", () => {
    const equalizer = new Equalizer();
    expect(equalizer.follow(fill(0), FRAME_S)).toEqual(fill(0));
    for (let i = 0; i < 200; i++) {
      equalizer.follow(fill(((i * 37) % 100) / 100), FRAME_S);
      equalizer.heights.forEach((height) => {
        expect(height).toBeGreaterThanOrEqual(0);
        expect(height).toBeLessThanOrEqual(1);
      });
    }
  });

  it.each([
    { width: 1280, height: 720 },
    { width: 757, height: 384 },
    { width: 360, height: 740 },
  ])("has thin bands at $width", (screen) => {
    const { top, bottom } = getBands(screen, 1);
    expect(top).toBeLessThan(screen.height * 0.12);
    expect(bottom).toBeLessThan(getHudHeight(screen));
  });
});
