import { describe, expect, it } from "vitest";
import { getStaging } from "../../../../lib/two-lanes/shots";
import { getBotActions } from "../../../../lib/two-lanes/bot";
import { advance, createGame, getLastTime, press, release } from "../../../../lib/two-lanes/engine";
import { burning_desires_level } from "../../../../lib/two-lanes/levels/burning-desires";
import { no_batidao_level } from "../../../../lib/two-lanes/levels/no-batidao";
import {
  getCamera,
  getFocusGoal,
  getPictureTime,
  Impact,
  MAX_ANGLE,
  MAX_ZOOM,
  smoothFocus,
} from "../camera";

const base = { time_s: 0.25, bpm: 60, staging: getStaging([], 0), focus: 0, impact: null };
const impact: Impact = {
  from_s: 0.25,
  force: 1,
  side: "right",
  lane: "bottom",
  is_miss: false,
};

describe("camera", () => {
  it("gets closer on a hit and moves back on a miss, then settles", () => {
    const { zoom } = getCamera(base);
    expect(getCamera({ ...base, impact }).zoom).toBeGreaterThan(zoom);
    const miss = { ...impact, is_miss: true };
    expect(getCamera({ ...base, impact: miss }).zoom).toBeLessThan(zoom);
    const later = { ...base, time_s: 0.6 };
    expect(getCamera({ ...later, impact })).toEqual(getCamera(later));
  });

  it("is still and straight when nothing happens", () => {
    for (let time_s = 0; time_s < 20; time_s += 0.1) {
      expect(getCamera({ ...base, time_s })).toMatchObject({ zoom: 1 });
      expect(getCamera({ ...base, time_s }).angle).toBeCloseTo(0);
    }
  });

  it("stays within its limits with everything at once", () => {
    for (let time_s = 0; time_s < 20; time_s += 0.05) {
      const camera = getCamera({
        ...base,
        time_s,
       
        focus: 1,
        impact: { ...impact, from_s: time_s },
      });
      expect(camera.zoom).toBeLessThanOrEqual(MAX_ZOOM);
      expect(Math.abs(camera.angle)).toBeLessThanOrEqual(MAX_ANGLE);
    }
  });

  it("gets closer during a hold that is played, not one that is missed", () => {
    const hold = burning_desires_level.notes.find(({ type }) => type === "hold")!;
    const time_s = hold.time_s + 0.3;
    const played = createGame(burning_desires_level);
    getBotActions(burning_desires_level)
      .filter((action) => action.time_s <= time_s)
      .forEach((action) =>
        (action.type === "press" ? press : release)(
          played,
          action.lane,
          action.time_s,
        ),
      );
    expect(getFocusGoal(played, time_s)).toBeGreaterThan(0);

    const missed = createGame(burning_desires_level, true);
    advance(missed, time_s);
    expect(getFocusGoal(missed, time_s)).toBe(0);
  });

  it("moves at the same speed whatever the frame rate", () => {
    const once = smoothFocus(0, 1, 0.1);
    const twice = smoothFocus(smoothFocus(0, 1, 0.05), 1, 0.05);
    expect(twice).toBeCloseTo(once);
  });

  it("only slows the picture down, and only after the last hit", () => {
    const last_s = getLastTime(no_batidao_level);
    expect(getPictureTime(no_batidao_level, last_s)).toBe(last_s);
    expect(getPictureTime(no_batidao_level, last_s + 1)).toBeCloseTo(last_s + 0.35);
    expect(getPictureTime(burning_desires_level, 500)).toBe(500);
  });
});
