import { describe, expect, it } from "vitest";
import { levels } from "../../../../lib/two-lanes/levels";
import type { Color } from "../../../../lib/two-lanes/types";
import { getPalette } from "../backdrop";

/** From 0 to 1, as the eye sees it. */
const getLuminance = (color: Color) => {
  const [red, green, blue] = color.map((value) => (value / 255) ** 2.2);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

describe("palettes of the levels", () => {
  const palettes = levels.flatMap((level) => level.palettes ?? []);

  it("stay dark enough to read the enemies over them", () => {
    palettes.forEach(({ sky, towers }) => {
      expect(1.05 / (getLuminance(sky) + 0.05)).toBeGreaterThan(12);
      towers.forEach((tower) =>
        expect(1.05 / (getLuminance(tower) + 0.05)).toBeGreaterThan(5),
      );
    });
  });

  it("go through the colors in between, and stay on the last one", () => {
    const [from, to] = palettes;
    const middle = getPalette([from, to], 0.5).sky[0];
    expect(middle).toBeCloseTo((from.sky[0] + to.sky[0]) / 2);
    expect(getPalette([from, to], 9).sky).toEqual(to.sky);
    expect(getPalette(undefined, 0).towers).toHaveLength(2);
  });
});
