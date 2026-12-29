import { Lane, Level } from "@/lib/two-lanes/types";

/**
 * The hits to be heard, with their lane. Once per time: when both lanes have
 * one, the low drum plays alone, as two together would be too loud.
 */
export const getHits = (level: Level) => {
  const lanes = new Map<number, Lane>();
  const add = (time_s: number, lane: Lane) => {
    if (lanes.get(time_s) !== "bottom") lanes.set(time_s, lane);
  };
  level.notes.forEach((note) => {
    if (note.type === "trap" || note.type === "giant") return;
    // Any button works: the low drum.
    if (note.type === "series") {
      note.hits_s.forEach((time_s) => add(time_s, "bottom"));
      return;
    }
    add(note.time_s, note.lane);
    if (note.type === "bounce") add(note.second_s, note.second_lane);
  });
  return [...lanes].map(([time_s, lane]) => ({ time_s, lane }));
};
