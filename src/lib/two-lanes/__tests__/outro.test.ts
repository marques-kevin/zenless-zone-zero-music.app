import { describe, expect, it } from "vitest";
import { getCount } from "../../../components/two-lanes/canvas/countdown";
import { getLastTime } from "../engine";
import { apt_level } from "../levels/apt";
import { burning_desires_level } from "../levels/burning-desires";
import { i_ask_level } from "../levels/i-ask";
import { no_batidao_level } from "../levels/no-batidao";
import { pinking_level } from "../levels/pinking";
import { yidhari_level } from "../levels/yidhari";
import { getOutro, getOutroProgress } from "../outro";

describe("end of a game", () => {
  it.each([
    burning_desires_level,
    yidhari_level,
    i_ask_level,
    pinking_level,
    no_batidao_level,
    apt_level,
  ])("lets the song breathe, but not for long: $title", (level) => {
    const last_s = getLastTime(level);
    const { fade_from_s, end_s } = getOutro(level);
    expect(fade_from_s - last_s).toBeGreaterThan(0.9);
    expect(end_s - last_s).toBeLessThan(4.5);
    expect(getOutroProgress(level, last_s)).toBe(0);
    expect(getOutroProgress(level, end_s)).toBeCloseTo(1, 6);
  });
});

describe("countdown", () => {
  it("counts the three beats before the first one", () => {
    expect([-4, -3, -2.5, -2, -1, -0.01, 0].map(getCount)).toEqual([
      null,
      3,
      3,
      2,
      1,
      1,
      null,
    ]);
  });
});
