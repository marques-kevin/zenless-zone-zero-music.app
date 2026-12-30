import { describe, expect, it } from "vitest";
import { apt_level } from "../../../../lib/two-lanes/levels/apt";
import { burning_desires_level } from "../../../../lib/two-lanes/levels/burning-desires";
import { i_ask_level } from "../../../../lib/two-lanes/levels/i-ask";
import { no_batidao_level } from "../../../../lib/two-lanes/levels/no-batidao";
import { pinking_level } from "../../../../lib/two-lanes/levels/pinking";
import { yidhari_level } from "../../../../lib/two-lanes/levels/yidhari";
import { getStaging } from "../../../../lib/two-lanes/shots";
import { getCamera, MAX_ZOOM } from "../camera";
import {
  BAR_OFFSET,
  getEnemyX,
  getHudHeight,
  getLaneY,
  getRingRadius,
  getStage,
  getBarX,
  LANE_GAP,
  STRIKE_RADIUS,
} from "../stage";

const levels = [burning_desires_level, no_batidao_level, apt_level, yidhari_level, i_ask_level, pinking_level];
const screens = [
  { width: 1280, height: 720 },
  { width: 757, height: 384 },
  { width: 360, height: 740 },
];

describe.each(levels)("framing of $title", (level) => {
  // Half an enemy, so that at least a part of it is in the picture.
  const HALF = 28;

  it.each(screens)("shows every enemy before its hit at $width", (screen) => {
    level.notes.forEach(({ side, time_s }) => {
      const now_s = time_s - 0.85;
      const framed = getStage(level, now_s, screen);
      // Even with the camera as close as it can be: see `draw`.
      const stage = { ...framed, speed: framed.speed / MAX_ZOOM };
      const x = getEnemyX(stage, side, time_s, now_s);
      const pivot = stage.hero_x + BAR_OFFSET * stage.pan;
      const seen_x = pivot + (x - pivot) * MAX_ZOOM;
      expect(seen_x).toBeGreaterThan(-HALF);
      expect(seen_x).toBeLessThan(stage.width + HALF);
    });
  });

  it.each(screens)("keeps one speed on the screen at $width", (screen) => {
    const speeds = level.shots.map(({ from_s }) => {
      const stage = getStage(level, from_s + 1, screen);
      const getX = (time_s: number) => getEnemyX(stage, "right", 100, time_s);
      return (getX(99) - getX(99.5)) * stage.scale;
    });
    speeds.forEach((speed) => expect(speed).toBeCloseTo(speeds[0], 6));
  });

  it.each(screens)(
    "keeps both lanes in the picture, even at an angle, at $width",
    (screen) => {
      level.notes.forEach(({ side, time_s }) => {
        for (const left_s of [0.8, 0.5, 0.25, 0])
          // Even with a hold that pulls the camera on top of its own angle.
          for (const pull of [-1, 0, 1]) {
            const now_s = time_s - left_s;
            const framed = getStage(level, now_s, screen);
            const {
              angle,
              zoom,
              x: slide_x,
              y,
            } = getCamera({
              time_s: now_s,
              bpm: level.bpm,
              staging: getStaging(level.camera ?? [], now_s),
              focus: 0,
              pull,
              impact: null,
            });
            const stage = { ...framed, speed: framed.speed / zoom };
            const pivot_x = stage.hero_x + BAR_OFFSET * stage.pan;
            const pivot_y = stage.ground_y - LANE_GAP / 2;
            const x = (getEnemyX(stage, side, time_s, now_s) - pivot_x) * zoom;
            // The circle, and the hero behind it.
            const bar_x = pivot_x + slide_x;
            const enemy_x = bar_x + x;
            expect(stage.hero_x + slide_x).toBeGreaterThan(40);
            if (left_s < 0.8) {
              expect(enemy_x).toBeGreaterThan(0);
              expect(enemy_x).toBeLessThan(stage.width);
            }
            (["top", "bottom"] as const).forEach((lane) => {
              const lane_y = (getLaneY(stage, lane) - pivot_y) * zoom;
              const seen_y =
                pivot_y + y + x * Math.sin(angle) + lane_y * Math.cos(angle);
              expect(seen_y * stage.scale).toBeGreaterThan(20);
              // At most, the lower half of an enemy goes behind the statistics.
              expect(seen_y * stage.scale).toBeLessThan(
                screen.height - getHudHeight(screen) + 20 * stage.scale,
              );
            });
          }
      });
    },
  );

  it.each(screens)(
    "closes the ring on the circle at the hit at $width",
    (screen) => {
      level.notes.forEach(({ type, side, time_s }) => {
        const stage = getStage(level, time_s, screen);
        expect(getEnemyX(stage, side, time_s, time_s)).toBe(
          getBarX(stage, side),
        );
        expect(getRingRadius(type, 0.1)).toBeGreaterThan(
          getRingRadius(type, 0),
        );
        if (type === "series") return;
        expect(getRingRadius(type, 0)).toBe(STRIKE_RADIUS);
        expect(getRingRadius(type, -0.05)).toBe(STRIKE_RADIUS);
      });
    },
  );
});
