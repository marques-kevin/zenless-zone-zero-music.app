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

/**
 * Whether the player hit an enemy, by a press or by letting a hold go in time.
 * A swing, a miss or a dodge makes no sound, nor a hold that ends by itself.
 */
export const isHit = (events: GameEvent[]) =>
  events.some((event) => {
    if (event.type === "giant-hit") return true;
    if (event.type !== "judged" || event.judgement === "miss") return false;
    const { kind } = event.target;
    return kind === "press" || (kind === "release" && event.delta_ms !== null);
  });
