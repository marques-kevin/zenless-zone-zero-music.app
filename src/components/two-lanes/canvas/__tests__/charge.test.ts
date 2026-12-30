import { describe, expect, it } from "vitest";
import { createGame, press, release } from "../../../../lib/two-lanes/engine";
import { Pattern, readPatterns } from "../../../../lib/two-lanes/notation";
import { tutorial_level } from "../../../../lib/two-lanes/tutorial";
import { getCharges, getPull, getTension, MAX_REACH } from "../charge";
import { LANE_GAP } from "../stage";

// At 120 bpm, a step lasts 0.125 s: both holds go from 0 to 1 s.
const level = {
  ...tutorial_level,
  notes: readPatterns(
    [{ bottom: "[=======].......", top: "[=======]......." }],
    120,
  ),
};

describe("charge of a hold", () => {
  it("fills up while the button is down, and stops when it goes up", () => {
    const game = createGame(level);
    expect(getCharges(game, 0)).toEqual({});
    press(game, "bottom", 0);
    expect(getCharges(game, 0.25).bottom).toBeCloseTo(0.25);
    expect(getCharges(game, 0.75).bottom).toBeCloseTo(0.75);
    release(game, "bottom", 0.8);
    expect(getCharges(game, 0.85)).toEqual({});
  });

  it("is stronger with two holds at once", () => {
    const game = createGame(level);
    press(game, "bottom", 0);
    const one = getTension(getCharges(game, 0.05));
    press(game, "top", 0.01);
    expect(getTension(getCharges(game, 0.05))).toBeGreaterThan(one);
  });

  it("leaves the circle of the other lane clear", () => {
    expect(MAX_REACH + 34).toBeLessThan(LANE_GAP);
  });
});

describe("pull of a hold on the camera", () => {
  const getPullOf = (pattern: Pattern) => {
    const game = createGame({
      ...tutorial_level,
      notes: readPatterns([pattern], 120),
    });
    if (pattern.bottom) press(game, "bottom", 0);
    if (pattern.top) press(game, "top", 0);
    return getPull(game, 0.9);
  };

  it("leans one way for each lane, mirrored from the left", () => {
    const pull = getPullOf({ bottom: "[=======]......." });
    expect(pull).toBeGreaterThan(0.5);
    expect(getPullOf({ top: "[=======]......." })).toBeCloseTo(-pull);
    expect(getPullOf({ bottom: "{=======]......." })).toBeCloseTo(-pull);
  });

  it("stays straight with two holds, or none", () => {
    const both = { bottom: "[=======].......", top: "[=======]......." };
    expect(getPullOf(both)).toBe(0);
    expect(getPullOf({ middle: "................" })).toBe(0);
  });
});
