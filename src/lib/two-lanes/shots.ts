import { CameraMove, Note, Shot, Side, View } from "./types";

/** An enemy must be in the picture this long before its hit. */
export const SEEN_S = 1.3;
export const SHOT_CHANGE_S = 0.7;
/** A shorter shot on one side is not worth two camera moves. */
const MIN_SHOT_S = 2;

export const getNoteEnd = (note: Note) => {
  if (note.type === "hold" || note.type === "giant") return note.end_s;
  if (note.type === "bounce") return note.second_s;
  if (note.type === "series") return note.hits_s[note.hits_s.length - 1];
  return note.time_s;
};

/**
 * Frames the side the enemies come from, and both sides only when there are
 * some on both. Known in advance, so that nobody arrives out of the picture.
 */
export const getShots = (notes: Note[]): Shot[] => {
  const needs = notes.map((note) => ({
    side: note.side,
    from_s: note.time_s - SEEN_S,
    to_s: getNoteEnd(note) + 0.15,
  }));
  const times = [...new Set(needs.flatMap(({ from_s, to_s }) => [from_s, to_s]))].sort(
    (a, b) => a - b,
  );

  // What is needed between two of these times. Nothing: the camera stays.
  const parts: { from_s: number; to_s: number; view: View }[] = [];
  const add = (from_s: number, to_s: number, view: View) => {
    const last = parts[parts.length - 1];
    if (last?.view === view) last.to_s = to_s;
    else parts.push({ from_s, to_s, view });
  };
  times.slice(0, -1).forEach((from_s, i) => {
    const to_s = times[i + 1];
    const sides = new Set<Side>(
      needs
        .filter((need) => need.from_s < to_s && need.to_s > from_s)
        .map(({ side }) => side),
    );
    const [side] = sides;
    const previous = parts[parts.length - 1];
    if (side) add(from_s, to_s, sides.size === 2 ? "both" : side);
    else if (previous) previous.to_s = to_s;
  });

  const steady = parts.map((part, i) => {
    const is_short = part.to_s - part.from_s < MIN_SHOT_S;
    return is_short && i > 0 ? { ...part, view: "both" as const } : part;
  });

  const shots: Shot[] = [];
  steady.forEach(({ from_s, view }) => {
    const last = shots[shots.length - 1];
    if (last?.view === view) return;
    // Another side is added: in place before its first enemy shows up.
    // Otherwise the last enemy of the other side has just been beaten.
    const is_narrower = last?.view === "both";
    shots.push({ from_s: is_narrower ? from_s : from_s - SHOT_CHANGE_S, view });
  });
  return shots.length ? shots : [{ from_s: 0, view: "right" }];
};

const ease = (t: number) => t * t * (3 - 2 * t);
export const getProgress = (from_s: number, duration_s: number, time_s: number) =>
  ease(Math.max(0, Math.min(1, (time_s - from_s) / duration_s)));

const PANS: Record<View, number> = { left: -1, both: 0, right: 1 };

/** -1 when it frames the left, 0 for both sides, 1 for the right. */
export const getPan = (shots: Shot[], time_s: number) =>
  shots.reduce((pan, { from_s, view }, i) => {
    const progress = i === 0 ? 1 : getProgress(from_s, SHOT_CHANGE_S, time_s);
    return pan + (PANS[view] - pan) * progress;
  }, 0);

export type Staging = { zoom: number; lean: number; lift: number; pulse: number };

/** Where the moves written in the level have led the camera. */
export const getStaging = (moves: CameraMove[], time_s: number): Staging => {
  const staging: Staging = { zoom: 1, lean: 0, lift: 0, pulse: 0 };
  for (const { from_s, duration_s, ...goals } of moves) {
    if (from_s > time_s) break;
    const progress = getProgress(from_s, duration_s, time_s);
    (Object.keys(staging) as (keyof Staging)[]).forEach((key) => {
      const goal = goals[key];
      if (goal !== undefined) staging[key] += (goal - staging[key]) * progress;
    });
  }
  return staging;
};
