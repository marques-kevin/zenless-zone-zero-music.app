import { describe, expect, it } from "vitest";
import { getHeartAnchor, getHeartSize, getShake } from "../heart";
import { getPoses, getStatsAnchor, Pose } from "../panel";
import { getHudHeight } from "../stage";

const DEGREE = Math.PI / 180;
const screens = [
  { width: 1920, height: 1080 },
  { width: 1280, height: 720 },
  { width: 757, height: 384 },
  { width: 360, height: 740 },
];
// Further than any level goes.
const cameras = [0.7, 1, 1.13, 1.45].flatMap((zoom) =>
  [-6, 0, 6].flatMap((angle) =>
    [-60, 0, 60].map((x) => ({ zoom, angle: angle * DEGREE, x, y: x / 2 })),
  ),
);
const framings = [
  { pan: 0, closeness: 1 },
  { pan: 1, closeness: 1.2 },
  { pan: -1, closeness: 1.2 },
];

/** Where a point of the sign goes, for an anchor. */
const place = (
  { x, y, angle, scale }: Pose,
  anchor: { x: number; y: number },
  point: { x: number; y: number },
) => {
  const dx = (point.x - anchor.x) * scale;
  const dy = (point.y - anchor.y) * scale;
  return {
    x: anchor.x + x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: anchor.y + y + dx * Math.sin(angle) + dy * Math.cos(angle),
  };
};

describe("signs of the street", () => {
  it.each(screens)("keep their digits in the picture at $width", (screen) => {
    const { width, height } = screen;
    const hud_height = getHudHeight(screen);
    const anchor = getStatsAnchor(screen);
    const size = getHeartSize(screen);
    const heart = getHeartAnchor(screen);
    // Where the digits of the combo start, and those of the accuracy end.
    const inside = Math.max(14, width * 0.025) + hud_height * 0.3;

    cameras.forEach((camera) =>
      framings.forEach((framing) => {
        const { stats, life } = getPoses(screen, camera, framing);
        [inside, width - inside].forEach((x) => {
          const top = place(stats, anchor, { x, y: anchor.y });
          expect(top.x).toBeGreaterThan(-0.035 * width);
          expect(top.x).toBeLessThan(1.035 * width);
          // Never up to the lanes.
          expect(top.y).toBeGreaterThan(height - hud_height * 1.1);
          const base = place(stats, anchor, {
            x,
            y: height - hud_height * 0.2,
          });
          expect(base.y).toBeLessThan(height + hud_height * 0.12);
        });
        // The heart, shaken as much as it can be.
        [-size / 2, size / 2].forEach((dx) => {
          const above = { x: heart.x + dx, y: heart.y - size * 0.42 };
          const tip = { x: heart.x + dx, y: heart.y + size / 2 };
          expect(place(life, heart, above).y).toBeGreaterThan(0);
          expect(place(life, heart, tip).y).toBeLessThan(height * 0.18);
        });
      }),
    );
  });

  it("are whole in a wide shot, and cross the edges in a close one", () => {
    const [wide, right] = framings;
    screens.forEach((screen) => {
      const margin = Math.max(14, screen.width * 0.025);
      const anchor = getStatsAnchor(screen);
      const getLeft = (zoom: number, framing: typeof wide) => {
        const camera = { zoom, angle: 0, x: 0, y: 0 };
        const { stats } = getPoses(screen, camera, framing);
        return place(stats, anchor, { x: margin, y: anchor.y }).x;
      };
      expect(getLeft(1, wide)).toBeGreaterThan(margin);
      expect(getLeft(1.07, right)).toBeLessThan(0);
    });
  });

  it("zoom with the camera, but less", () => {
    const [wide, right] = framings;
    const camera = { zoom: 1, angle: 0, x: 0, y: 0 };
    const rest = getPoses(screens[1], camera, wide).stats.scale;
    const close = getPoses(screens[1], camera, right).stats.scale;
    expect(close / rest).toBeGreaterThan(1.1);
    expect(close / rest).toBeLessThan(1.2);
  });
});

describe("heart", () => {
  it("shakes on the beat, more when life is low, most on a miss", () => {
    expect(getShake(100, 0, 99).size).toBe(0);
    const calm = getShake(100, 1, 99).size;
    const danger = getShake(15, 1, 99).size;
    expect(calm).toBeGreaterThan(0);
    expect(danger).toBeGreaterThan(calm * 2);
    expect(getShake(15, 1, 0).size).toBeGreaterThan(danger * 2);
  });
});
