import { AIR_S, other } from "./engine";
import { Lane, Level } from "./types";

export type BotAction = {
  time_s: number;
  type: "press" | "release";
  lane: Lane;
};

const TAP_S = 0.05;

/** Everything a perfect player does. Proves that a level can be finished. */
export const getBotActions = (level: Level, delay_s = 0): BotAction[] => {
  const actions: BotAction[] = [];
  const hit = (lane: Lane, from_s: number, to_s = from_s + TAP_S) => {
    actions.push({ time_s: from_s + delay_s, type: "press", lane });
    actions.push({ time_s: to_s + delay_s, type: "release", lane });
  };

  level.notes.forEach((note) => {
    if (note.type === "tap") hit(note.lane, note.time_s);
    if (note.type === "hold") hit(note.lane, note.time_s, note.end_s);
    if (note.type === "bounce") {
      hit(note.lane, note.time_s);
      hit(note.second_lane, note.second_s);
    }
    if (note.type === "series") {
      note.hits_s.forEach((time_s) => hit("bottom", time_s));
    }
    if (note.type === "giant") {
      const step_s = (note.end_s - note.time_s) / (note.hits_needed + 1);
      for (let i = 0; i < note.hits_needed; i++) {
        hit(i % 2 ? "top" : "bottom", note.time_s + i * step_s);
      }
    }
    if (note.type === "trap" && note.lane === "bottom") {
      const is_already_up = level.notes.some(
        (n) =>
          n.type !== "series" &&
          n.type !== "giant" &&
          n.type !== "trap" &&
          n.lane === "top" &&
          Math.abs(n.time_s - note.time_s) < AIR_S / 2,
      );
      if (!is_already_up) hit(other(note.lane), note.time_s - 0.15);
    }
  });

  return actions.sort((a, b) => a.time_s - b.time_s);
};
