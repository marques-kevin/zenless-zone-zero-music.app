import { describe, expect, it } from "vitest";
import { getPoses, Pose } from "../panel";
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
  it.each(screens)("stay in the picture at $width x $height", (screen) => {
    const { width, height } = screen;
    const hud_height = getHudHeight(screen);
    const margin = Math.max(14, width * 0.025);
    const life_half = Math.min(320, width * 0.44) / 2;

    cameras.forEach((camera) =>
      framings.forEach((framing) => {
        const { ground, life } = getPoses(screen, camera, framing);
        [margin, width - margin].forEach((x) => {
          // The texts start a little lower than the top of their place.
          [height, height - hud_height * 0.84].forEach((y) => {
            const seen = place(ground, { x: width / 2, y: height }, { x, y });
            expect(seen.x).toBeGreaterThan(0);
            expect(seen.x).toBeLessThan(width);
            expect(seen.y).toBeLessThanOrEqual(height);
            expect(seen.y).toBeGreaterThan(height - hud_height * 1.12);
          });
        });
        [-life_half, life_half].forEach((dx) =>
          [17, 33].forEach((y) => {
            const point = { x: width / 2 + dx, y };
            const seen = place(life, { x: width / 2, y: 25 }, point);
            expect(seen.y).toBeGreaterThan(0);
            expect(seen.y).toBeLessThan(55);
          }),
        );
      }),
    );
  });

  it("move with the camera", () => {
    const camera = { zoom: 1, angle: 0, x: 0, y: 0 };
    const [wide, right] = framings;
    const rest = getPoses(screens[1], camera, wide).ground;
    const close = getPoses(screens[1], { ...camera, zoom: 1.1 }, wide).ground;
    expect(close.scale).toBeGreaterThan(rest.scale);
    expect(getPoses(screens[1], camera, right).ground.x).toBeLessThan(rest.x);
    const leaning = { ...camera, angle: DEGREE };
    expect(getPoses(screens[1], leaning, wide).ground.angle).toBeGreaterThan(0);
  });
});
