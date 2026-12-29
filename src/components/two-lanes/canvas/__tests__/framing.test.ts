import { describe, expect, it } from "vitest";
import { burning_desires_level as level } from "../../../../lib/two-lanes/levels/burning-desires";
import { MAX_ZOOM } from "../camera";
import { BAR_OFFSET, getEnemyX, getStage } from "../stage";

describe("framing of the song", () => {
  // Half an enemy, so that at least a part of it is in the picture.
  const HALF = 28;

  it.each([
    [1280, 720],
    [757, 384],
    [360, 740],
  ])("shows every enemy long before its hit at %i x %i", (width, height) => {
    level.notes.forEach(({ side, time_s }) => {
      const now_s = time_s - 0.85;
      const stage = getStage(level, now_s, { width, height });
      const x = getEnemyX(stage, side, time_s, now_s);
      const pivot = stage.hero_x + BAR_OFFSET * stage.pan;
      // Even with the camera as close as it can be.
      const seen_x = pivot + (x - pivot) * MAX_ZOOM;
      expect(seen_x).toBeGreaterThan(-HALF);
      expect(seen_x).toBeLessThan(stage.width + HALF);
    });
  });
});
