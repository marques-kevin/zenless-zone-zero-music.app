import { describe, expect, it } from "vitest";
import { getHeartAnchor, getHeartSize, getShake } from "../heart";
import { EdgeHit, getBands, getDent, getFolds, HIT_S } from "../letterbox";
import { getHeartPose } from "../panel";
import { getHudHeight } from "../stage";

const DEGREE = Math.PI / 180;
const screens = [
  { width: 1920, height: 1080 },
  { width: 1280, height: 720 },
  { width: 757, height: 384 },
  { width: 360, height: 740 },
];

describe("heart", () => {
  it.each(screens)(
    "hangs between the band and the lanes at $width",
    (screen) => {
      const size = getHeartSize(screen);
      const anchor = getHeartAnchor(screen);
      // Further than any level goes.
      for (const zoom of [0.7, 1, 1.45])
        for (const angle of [-6, 0, 6])
          for (const y of [-30, 0, 30]) {
            const camera = { zoom, angle: angle * DEGREE, x: 0, y };
            const pose = getHeartPose(screen, camera, {
              pan: 1,
              closeness: 1.12,
            });
            const middle = anchor.y + pose.y;
            const half = (size / 2) * pose.scale;
            expect(middle - half).toBeGreaterThan(getBands(screen, 1).top - 4);
            expect(middle + half).toBeLessThan(screen.height * 0.25);
          }
    },
  );

  it("shakes on the beat, more when life is low, most on a miss", () => {
    expect(getShake(100, 0, 99).size).toBe(0);
    const calm = getShake(100, 1, 99).size;
    const danger = getShake(15, 1, 99).size;
    expect(calm).toBeGreaterThan(0);
    expect(danger).toBeGreaterThan(calm * 2);
    expect(getShake(15, 1, 0).size).toBeGreaterThan(danger * 2);
  });
});

describe("cinema bands", () => {
  const getSize = (beat: number) =>
    Math.max(...getFolds(beat, 0).map((fold) => Math.abs(fold)));

  it("crumple on the beat, and are flat before the next one", () => {
    expect(getSize(4)).toBeGreaterThan(0.5);
    expect(getSize(4)).toBeLessThanOrEqual(1);
    expect(getSize(4.3)).toBeLessThan(getSize(4));
    expect(getSize(4.7)).toBe(0);
    expect(getSize(-0.2)).toBe(0);
    expect(getFolds(5, 0)).not.toEqual(getFolds(6, 0));
  });

  it("carry a hit away from its circle, then forget it", () => {
    const hit: EdgeHit = {
      from_s: 1,
      lane: "top",
      x: 0.5,
      force: 1,
      color: "#ffffff",
    };
    expect(getDent(hit, 0.5, 1)).toBe(1);
    expect(getDent(hit, 0.8, 1)).toBe(0);
    expect(getDent(hit, 0.8, 1 + HIT_S / 2)).toBeGreaterThan(0.1);
    expect(getDent(hit, 0.5, 1 + HIT_S / 2)).toBe(0);
    expect(getDent(hit, 0.8, 1 + HIT_S)).toBe(0);
  });

  it.each(screens)("are thin at $width", (screen) => {
    const { top, bottom } = getBands(screen, 1);
    expect(top).toBeLessThan(screen.height * 0.12);
    expect(bottom).toBeLessThan(getHudHeight(screen));
  });
});
