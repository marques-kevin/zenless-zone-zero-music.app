import { GameEvent, Level } from "@/lib/two-lanes/types";

/** The hits to be heard: once per time, even when both lanes have one. */
export const getHits = (level: Level) => {
  const times = level.notes.flatMap((note) => {
    if (note.type === "trap" || note.type === "giant") return [];
    if (note.type === "series") return note.hits_s;
    if (note.type === "bounce") return [note.time_s, note.second_s];
    return [note.time_s];
  });
  return [...new Set(times)];
};

/** Whether a press hit an enemy. A swing, a miss or a dodge makes no sound. */
export const isHit = (events: GameEvent[]) =>
  events.some(
    (event) =>
      event.type === "giant-hit" ||
      (event.type === "judged" &&
        event.target.kind === "press" &&
        event.judgement !== "miss"),
  );
