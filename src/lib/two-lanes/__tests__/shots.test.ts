import { describe, expect, it } from "vitest";
import { burning_desires_level } from "../levels/burning-desires";
import { getFraming, getNoteEnd, getShots, LEAD_S, getStaging, SHOT_CHANGE_S } from "../shots";
import { tutorial_level } from "../tutorial";
import { Note, Side } from "../types";

const tap = (time_s: number, side: Side): Note => ({
  type: "tap",
  lane: "top",
  is_linked: false,
  time_s,
  side,
});
const getViews = (notes: Note[]) => getShots(notes, 120).map(({ view }) => view);

describe("shots", () => {
  it("frames the side of the enemies, and both sides when they mix", () => {
    const right = [2, 4, 6].map((time_s) => tap(time_s, "right"));
    const left = [12, 14, 16].map((time_s) => tap(time_s, "left"));
    expect(getViews(right)).toEqual(["right"]);
    expect(getViews(left)).toEqual(["left"]);
    expect(getViews([...right, ...left])).toEqual(["right", "left"]);
    expect(getViews([...right, tap(6.5, "left"), tap(7, "right")])).toEqual([
      "right",
      "both",
    ]);
  });

  it("does not go back and forth for a short passage", () => {
    const sides: Side[] = ["right", "left", "right", "left", "right", "left"];
    const notes = sides.map((side, i) => tap(2 + i * 1.5, side));
    expect(getViews(notes)).toEqual(["right", "both"]);
  });

  it("uses every framing in the song, each for a while", () => {
    const { shots } = burning_desires_level;
    expect(new Set(shots.map(({ view }) => view)).size).toBe(4);
    shots.slice(1).forEach(({ from_s }, i) => {
      expect(from_s - shots[i].from_s).toBeGreaterThan(1.2);
    });
    expect(getFraming(shots, 10)).toMatchObject({ to: "right", progress: 1 });
    expect(getFraming(shots, 27)).toMatchObject({ to: "left", progress: 1 });
    expect(getFraming(shots, 34)).toMatchObject({ to: "both", progress: 1 });
  });

  it("shows a side before its first enemy sets off, until its last hit", () => {
    [burning_desires_level, tutorial_level].forEach(({ notes, shots }) => {
      notes.forEach((note) => {
        const end_s = getNoteEnd(note);
        for (let time_s = note.time_s - LEAD_S; time_s <= end_s; time_s += 0.02) {
          const { from, to, progress } = getFraming(shots, time_s);
          const views = progress < 1 ? [from, to] : [to];
          const hidden = note.side === "left" ? "right" : "left";
          expect(views).not.toContain(hidden);
        }
      });
    });
  });

  it("changes on a beat or half a beat, with nothing to hit meanwhile", () => {
    const { shots, notes, bpm } = burning_desires_level;
    const half_s = 30 / bpm;
    shots.slice(1).forEach(({ from_s }) => {
      const arrival = (from_s + SHOT_CHANGE_S) / half_s;
      expect(Math.abs(arrival - Math.round(arrival))).toBeLessThan(1e-6);
      notes.forEach(({ time_s }) => {
        const is_during = time_s > from_s && time_s < from_s + SHOT_CHANGE_S + 0.05;
        expect(is_during).toBe(false);
      });
    });
  });

  it("keeps the moves of the level in order and within bounds", () => {
    const camera = burning_desires_level.camera ?? [];
    camera.slice(1).forEach(({ from_s }, i) => {
      expect(from_s).toBeGreaterThanOrEqual(camera[i].from_s);
    });
    for (let time_s = 0; time_s < 80; time_s += 0.1) {
      const { zoom, lean } = getStaging(camera, time_s);
      expect(zoom).toBeGreaterThan(0.9);
      expect(zoom).toBeLessThan(1.08);
      expect(Math.abs(lean)).toBeLessThan(3);
    }
  });
});
