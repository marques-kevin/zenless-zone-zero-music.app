import { CameraMove, Note, Shot, Side, View } from "./types";

/**
 * How long an enemy takes from the edge of the picture to its circle, whatever
 * the framing. The camera shows a side before its first enemy sets off.
 */
export const LEAD_S = 1.6;
export const SHOT_CHANGE_S = 0.15;
/** Time to read again between a change and the hits around it. */
const CLEAR_S = 0.08;
/** A shorter shot on one side is not worth two camera moves. */
const MIN_SHOT_S = 2;
/** Longer than this, enemies really come from both sides. */
const MAX_CROSSING_S = 3;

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
export const getShots = (notes: Note[], bpm: number): Shot[] => {
  const needs = notes.map((note) => ({
    side: note.side,
    from_s: note.time_s - LEAD_S,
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

  // From one side straight to the other: no step back for the few seconds
  // when the last enemies of one and the first ones of the other overlap.
  const isSide = (view?: View) => view === "left" || view === "right";
  const framed = steady.map((part, i) => {
    const before = steady[i - 1]?.view;
    const after = steady[i + 1]?.view;
    const is_crossing =
      part.view === "both" &&
      isSide(before) &&
      isSide(after) &&
      before !== after &&
      part.to_s - part.from_s < MAX_CROSSING_S;
    return is_crossing ? { ...part, view: "center" as const } : part;
  });

  const shots: Shot[] = [];
  framed.forEach(({ from_s, view }, i) => {
    const last = shots[shots.length - 1];
    if (last?.view === view) return;
    if (!last) return void shots.push({ from_s: from_s - SHOT_CHANGE_S, view });
    const beat_s = 60 / bpm;
    // To a single side: once the last enemy of the other one is beaten.
    // Otherwise: in place before the first enemy to read.
    const window =
      last.view === "both" || last.view === "center"
        ? [from_s + SHOT_CHANGE_S, from_s + 2 * beat_s]
        : [Math.max(from_s - 2 * beat_s, steady[i - 1].from_s + 0.5), from_s];
    const arrival_s = getArrival(notes, window[0], window[1], beat_s);
    shots.push({ from_s: arrival_s - SHOT_CHANGE_S, view });
  });
  return shots.length ? shots : [{ from_s: 0, view: "right" }];
};

/** Every time when the player has something to do. */
const getHits = (note: Note) => {
  if (note.type === "trap") return [note.time_s];
  if (note.type === "series") return note.hits_s;
  if (note.type === "bounce") return [note.time_s, note.second_s];
  if (note.type === "hold") return [note.time_s, note.end_s];
  return [note.time_s];
};

/** On a beat if possible, and away from the hits: nothing is played meanwhile. */
const getArrival = (notes: Note[], min_s: number, max_s: number, beat_s: number) => {
  const hits_s = notes.flatMap(getHits);
  const getRoom = (arrival_s: number) =>
    Math.min(
      ...hits_s.map((hit_s) =>
        Math.max(arrival_s - SHOT_CHANGE_S - hit_s, hit_s - arrival_s),
      ),
    );
  let best = { arrival_s: max_s, room_s: -1 };
  for (const step_s of [beat_s, beat_s / 2, beat_s / 4]) {
    const from = Math.ceil(min_s / step_s - 1e-6);
    const to = Math.floor(max_s / step_s + 1e-6);
    for (let i = from; i <= to; i++) {
      const room_s = getRoom(i * step_s);
      if (room_s > best.room_s + 1e-6) best = { arrival_s: i * step_s, room_s };
    }
    if (best.room_s >= CLEAR_S) break;
  }
  return best.arrival_s;
};

/** Straight from start to end: no slow start, no slow end. */
export const getProgress = (from_s: number, duration_s: number, time_s: number) =>
  Math.max(0, Math.min(1, (time_s - from_s) / duration_s));

/** The framing it leaves, the one it goes to, and how far it is. */
export const getFraming = (shots: Shot[], time_s: number) => {
  let i = shots.length - 1;
  while (i > 0 && shots[i].from_s > time_s) i--;
  const { from_s, view } = shots[i];
  const progress = i === 0 ? 1 : getProgress(from_s, SHOT_CHANGE_S, time_s);
  return { from: shots[Math.max(0, i - 1)].view, to: view, progress };
};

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
