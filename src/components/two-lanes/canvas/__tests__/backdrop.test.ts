import { describe, expect, it } from "vitest";
import { no_batidao_level } from "../../../../lib/two-lanes/levels/no-batidao";
import { getStaging } from "../../../../lib/two-lanes/shots";
import { getHips } from "../backdrop";

describe("dance on the kicks", () => {
  it("changes side on each kick, then holds the pose", () => {
    [0, 1, 2, 3, 4, 5, 6, 6.75, 7.5, 8, 9].forEach((kick, i, kicks) => {
      if (i === 0) return;
      const before = getHips(kick - 0.01);
      expect(Math.abs(before)).toBeCloseTo(1);
      expect(getHips(kick)).toBeCloseTo(before);
      expect(getHips(kick + 0.3)).toBeCloseTo(-before);
      expect(getHips(kicks[i - 1] + 0.4)).toBeCloseTo(before);
    });
  });

  it("dances for most of the song, and freezes in the silences", () => {
    const camera = no_batidao_level.camera ?? [];
    const getGroove = (bar: number) =>
      getStaging(camera, (bar * 240) / no_batidao_level.bpm).groove;
    const bars = Array.from({ length: 48 }, (_, bar) => getGroove(bar + 0.6));
    expect(bars.filter((groove) => groove >= 0.6).length).toBeGreaterThan(36);
    [8.3, 24.3, 36.2].forEach((bar) => expect(getGroove(bar)).toBe(0));
  });
});
