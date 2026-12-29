import { describe, expect, it } from "vitest";
import { burning_desires_level } from "../../../../lib/two-lanes/levels/burning-desires";
import { BAR_OFFSET, getHudHeight, getLaneY, getStage, LANE_GAP } from "../stage";
import { MAX_ZOOM } from "../camera";

const SCREENS = [
  [1920, 1080],
  [1280, 720],
  [844, 390],
  [757, 384],
  [667, 375],
  [360, 740],
  [390, 844],
  [768, 1024],
];

describe("statistics at the bottom", () => {
  it.each(SCREENS)("never cover the bottom lane at %i x %i", (width, height) => {
    const screen = { width, height };
    [0, 23, 27, 33, 45, 52].forEach((time_s) => {
      const stage = getStage(burning_desires_level, time_s, screen);
      // The worst case: the camera as close as it can be.
      const pivot = stage.ground_y - LANE_GAP / 2;
      const below = getLaneY(stage, "bottom") + 34 - pivot;
      const lowest = (pivot + below * MAX_ZOOM) * stage.scale;
      expect(lowest).toBeLessThanOrEqual(height - getHudHeight(screen));
      // And the top lane stays under the life bar.
      const top = pivot - (LANE_GAP / 2 + 34) * MAX_ZOOM;
      expect(top * stage.scale).toBeGreaterThan(33);
      expect(stage.hero_x).toBeGreaterThan(BAR_OFFSET - 1);
    });
  });
});
