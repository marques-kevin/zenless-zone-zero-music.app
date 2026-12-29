import { describe, expect, it } from "vitest";
import { burning_desires_level } from "../levels/burning-desires";
import { getPan, getShots, getStaging } from "../shots";
import { Note, Side } from "../types";

const tap = (time_s: number, side: Side): Note => ({
  type: "tap",
  lane: "top",
  is_linked: false,
  time_s,
  side,
});
const getViews = (notes: Note[]) => getShots(notes).map(({ view }) => view);

describe("shots", () => {
  it("frames the side of the enemies, and both sides when they mix", () => {
    const right = [2, 4, 6].map((time_s) => tap(time_s, "right"));
    const left = [12, 14, 16].map((time_s) => tap(time_s, "left"));
    expect(getViews(right)).toEqual(["right"]);
    expect(getViews(left)).toEqual(["left"]);
    expect(getViews([...right, ...left])).toEqual(["right", "left"]);
    expect(getViews([...right, tap(6.5, "left"), tap(7, "right")])).toEqual([
      "right",
      "both",
    ]);
  });

  it("does not go back and forth for a short passage", () => {
    const sides: Side[] = ["right", "left", "right", "left", "right", "left"];
    const notes = sides.map((side, i) => tap(2 + i * 1.5, side));
    expect(getViews(notes)).toEqual(["right", "both"]);
  });

  it("uses the three framings in the song, each for a while", () => {
    const { shots } = burning_desires_level;
    expect(new Set(shots.map(({ view }) => view)).size).toBe(3);
    shots.slice(1).forEach(({ from_s }, i) => {
      expect(from_s - shots[i].from_s).toBeGreaterThan(1.2);
    });
    expect(getPan(shots, 10)).toBe(1);
    expect(getPan(shots, 27)).toBe(-1);
    expect(getPan(shots, 34)).toBeCloseTo(0);
  });

  it("keeps the moves of the level in order and within bounds", () => {
    const camera = burning_desires_level.camera ?? [];
    camera.slice(1).forEach(({ from_s }, i) => {
      expect(from_s).toBeGreaterThanOrEqual(camera[i].from_s);
    });
    for (let time_s = 0; time_s < 80; time_s += 0.1) {
      const { zoom, lean } = getStaging(camera, time_s);
      expect(zoom).toBeGreaterThan(0.9);
      expect(zoom).toBeLessThan(1.08);
      expect(Math.abs(lean)).toBeLessThan(3);
    }
  });
});
