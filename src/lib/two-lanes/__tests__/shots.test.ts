import { describe, expect, it } from "vitest";
import { MAX_ZOOM } from "../../../components/two-lanes/canvas/camera";
import { getLastTime } from "../engine";
import { apt_level } from "../levels/apt";
import { burning_desires_level } from "../levels/burning-desires";
import { i_ask_level } from "../levels/i-ask";
import { no_batidao_level } from "../levels/no-batidao";
import { pinking_level } from "../levels/pinking";
import { yidhari_level } from "../levels/yidhari";
import {
  getFraming,
  getHiddenNotes,
  getOpening,
  getStaging,
  SHOT_CHANGE_S,
} from "../shots";
import { tutorial_level } from "../tutorial";
import { Note, Shot, Side } from "../types";

const tap = (time_s: number, side: Side): Note => ({
  type: "tap",
  lane: "top",
  is_linked: false,
  time_s,
  side,
});
const songs = [
  burning_desires_level,
  no_batidao_level,
  apt_level,
  yidhari_level,
  i_ask_level,
  pinking_level,
];

describe("shots", () => {
  it("starts wide, then goes to the first shot on the count-in", () => {
    const shots: Shot[] = [{ from_s: 0, view: "right" }];
    const opening_s = getOpening(120);
    expect(opening_s).toBe(-2);
    const before = getFraming(shots, opening_s - 0.01, opening_s);
    expect(before).toEqual({ from: "both", to: "right", progress: 0 });
    expect(getFraming(shots, -1.8, opening_s).progress).toBe(1);
  });

  it("reports the enemies that nobody would see coming", () => {
    const shots: Shot[] = [
      { from_s: 0, view: "right" },
      { from_s: 5, view: "both" },
      { from_s: 9, view: "left" },
    ];
    const seen = [tap(3, "right"), tap(6.5, "left"), tap(8.9, "right")];
    // Gone too early, then too late.
    const hidden = [tap(5.5, "left"), tap(9.5, "right")];
    expect(getHiddenNotes({ notes: seen, shots })).toEqual([]);
    expect(getHiddenNotes({ notes: hidden, shots })).toEqual(hidden);
  });

  it.each([...songs, tutorial_level])("hides no enemy: $id", (level) => {
    expect(getHiddenNotes(level)).toEqual([]);
  });

  it.each(songs)(
    "has few changes, far from each other: $title",
    ({ shots }) => {
      expect(new Set(shots.map(({ view }) => view)).size).toBe(3);
      expect(shots.length).toBeLessThanOrEqual(10);
      shots.slice(1).forEach(({ from_s }, i) => {
        expect(from_s - shots[i].from_s).toBeGreaterThan(1.8);
      });
    },
  );

  it.each(songs)(
    "changes on a beat or half a beat, with nothing to hit meanwhile: $title",
    (level) => {
      const { shots, notes, bpm } = level;
      const half_s = 30 / bpm;
      shots.slice(1).forEach(({ from_s }) => {
        const arrival = (from_s + SHOT_CHANGE_S) / half_s;
        expect(Math.abs(arrival - Math.round(arrival))).toBeLessThan(1e-6);
        notes.forEach(({ time_s }) => {
          const is_during =
            time_s > from_s && time_s < from_s + SHOT_CHANGE_S + 0.05;
          expect(is_during).toBe(false);
        });
      });
    },
  );

  it.each(songs)(
    "keeps the moves of the level in order and within bounds: $title",
    (level) => {
      const camera = level.camera ?? [];
      camera.slice(1).forEach(({ from_s }, i) => {
        expect(from_s).toBeGreaterThanOrEqual(camera[i].from_s);
      });
      for (let time_s = 0; time_s < getLastTime(level); time_s += 0.1) {
        const { zoom, lean } = getStaging(camera, time_s);
        expect(zoom).toBeGreaterThan(0.9);
        expect(zoom).toBeLessThan(MAX_ZOOM);
        expect(Math.abs(lean)).toBeLessThan(5);
      }
    },
  );
});
