import { describe, expect, it } from "vitest";
import { getHeartPlace, getShake } from "../heart";
import {
  EdgeHit,
  getBands,
  getDent,
  getFolds,
  HIT_S,
  REST,
} from "../letterbox";
import { getStatsLayout } from "../hud";
import { LIT, PAINT, SWING } from "../backdrop";
import {
  getCloseGround,
  getFoldSize,
  getHudHeight,
  getPlayedTop,
  getStage,
} from "../stage";
import { burning_desires_level } from "../../../../lib/two-lanes/levels/burning-desires";

const WIDE = {
  ...burning_desires_level,
  shots: [{ from_s: -9, view: "both" as const }],
};

const screens = [
  { width: 1920, height: 1080 },
  { width: 1280, height: 720 },
  { width: 757, height: 384 },
  { width: 360, height: 740 },
];

describe("heart", () => {
  it.each(screens)(
    "is in the middle, between the band and what is played, at $width",
    (screen) => {
      const { x, y, size } = getHeartPlace(screen);
      expect(x).toBe(screen.width / 2);
      expect(y - size / 2).toBeGreaterThan(getBands(screen, 1).top);
      // Of the ring of the top circles, just before it closes.
      expect(y + size / 2).toBeLessThan(getPlayedTop(screen) + 95);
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

  const getPicture = (screen: { width: number; height: number }) => {
    const { top, bottom } = getBands(screen, REST);
    return screen.width / (screen.height - top - bottom);
  };

  it.each([
    { width: 1280, height: 720 },
    { width: 1920, height: 1080 },
    { width: 1510, height: 846 },
  ])("make a film of the picture at $width", (screen) => {
    expect(getPicture(screen)).toBeCloseTo(2.35, 1);
  });

  it.each([
    { width: 1280, height: 720 },
    { width: 1440, height: 900 },
    { width: 1211, height: 908 },
    { width: 2560, height: 1080 },
    { width: 1000, height: 1000 },
  ])("leave the heart and the hero in the picture at $width", (screen) => {
    const heart = getHeartPlace(screen);
    const { ground_y, scale } = getCloseGround(screen);
    [0, REST, 1].forEach((tightness) => {
      const { top, bottom } = getBands(screen, tightness);
      expect(top).toBeLessThan(heart.y - heart.size / 2);
      // The feet of the hero, with the folds and the closest camera.
      const edge = screen.height - bottom - getFoldSize(screen);
      expect(edge).toBeGreaterThan(ground_y + 62 * scale);
    });
  });

  it("stay thin on a phone lying down", () => {
    const { top, bottom } = getBands({ width: 844, height: 390 }, 1);
    expect(top + bottom).toBeLessThan(390 * 0.25);
  });

  it.each([
    { width: 320, height: 568 },
    { width: 360, height: 740 },
    { width: 430, height: 932 },
    { width: 768, height: 1024 },
  ])("frame the scene on an upright screen at $width", (screen) => {
    const { hero_x, scale, ground_y } = getStage(WIDE, 9, screen);
    expect(hero_x * scale).toBeCloseTo(screen.width / 2);
    [0, 0.35, 1].forEach((tightness) => {
      const { top, bottom } = getBands(screen, tightness);
      const edge = screen.height - bottom;
      // About the same scene, in units of the world, on every screen.
      const height = (edge - top) / scale;
      expect(height).toBeGreaterThan(550);
      expect(height).toBeLessThan(900);
      // The street and the ring of the bottom circles are in the picture.
      expect(edge).toBeGreaterThan((ground_y + 102) * scale);
      expect(bottom).toBeGreaterThan(getHudHeight(screen) * 0.89);
    });
  });
});

describe("statistics", () => {
  // A little wider than the font of the site.
  const measure = (text: string) => text.length * 0.75;

  it.each([
    ...screens,
    { width: 320, height: 568 },
    { width: 700, height: 700 },
  ])("are together in the middle, apart and whole at $width", (screen) => {
    const { combo, score, accuracy } = getStatsLayout(screen, measure);
    const gap = combo.size * 0.6;
    const end = combo.x + combo.width;
    if (combo.y === score.y) {
      expect(score.x - end).toBeGreaterThan(gap);
      expect(accuracy.x - score.x - score.width).toBeGreaterThan(gap);
    } else {
      expect(accuracy.x - end).toBeGreaterThan(gap);
    }
    const right = accuracy.x + accuracy.width;
    expect(Math.min(combo.x, score.x)).toBeGreaterThan(0);
    expect(right).toBeLessThan(screen.width);
    expect(combo.x + right).toBeCloseTo(screen.width, -2);
  });
});

it("paints a town no brighter than the one of pinKing", () => {
  const getLight = ([red, green, blue]: readonly number[]) =>
    0.2126 * (red / 255) ** 2.2 +
    0.7152 * (green / 255) ** 2.2 +
    0.0722 * (blue / 255) ** 2.2;
  const pinking = Math.max(...SWING.map(getLight));
  [...PAINT, LIT].forEach((color) =>
    expect(getLight(color)).toBeLessThan(pinking),
  );
});
