import { CameraMove, Note, Level, Shot, Side } from "./types";

/**
 * How long an enemy is in the picture before its circle, at least, when both
 * sides are shown. Longer when the camera frames the side it comes from.
 */
export const WIDE_LEAD_S = 1;
export const SHOT_CHANGE_S = 0.15;

/** Every game starts wide and still for this long, before the count-in. */
export const CALM_S = 1;
export const COUNT_IN_BEATS = 4;

/** When the camera goes to the first shot of the level: on the count-in. */
export const getOpening = (bpm: number) => (-COUNT_IN_BEATS * 60) / bpm;

export const getNoteEnd = (note: Note) => {
  if (note.type === "hold" || note.type === "giant") return note.end_s;
  if (note.type === "bounce") return note.second_s;
  if (note.type === "series") return note.hits_s[note.hits_s.length - 1];
  return note.time_s;
};

/**
 * The shots are written by hand in each level. This only checks them: the
 * enemies that would come from a side out of the picture, or shown too late.
 */
export const getHiddenNotes = ({
  notes,
  shots,
}: Pick<Level, "notes" | "shots">) => {
  const isHidden = (side: Side, from_s: number, to_s: number) =>
    shots.some(({ from_s: shot_s, view }, i) => {
      if (view === "both" || view === "center" || view === side) return false;
      const next_s = shots[i + 1]
        ? shots[i + 1].from_s + SHOT_CHANGE_S
        : Infinity;
      return shot_s < to_s && next_s > from_s + 1e-6;
    });
  return notes.filter((note) =>
    isHidden(note.side, note.time_s - WIDE_LEAD_S, getNoteEnd(note)),
  );
};

/** Straight from start to end: no slow start, no slow end. */
export const getProgress = (
  from_s: number,
  duration_s: number,
  time_s: number,
) => Math.max(0, Math.min(1, (time_s - from_s) / duration_s));

/** The framing it leaves, the one it goes to, and how far it is. */
export const getFraming = (
  shots: Shot[],
  time_s: number,
  opening_s: number,
) => {
  let i = shots.length - 1;
  while (i > 0 && shots[i].from_s > time_s) i--;
  const { from_s, view } = shots[i];
  const change_s = i === 0 ? opening_s : from_s;
  const progress = getProgress(change_s, SHOT_CHANGE_S, time_s);
  return { from: i === 0 ? "both" : shots[i - 1].view, to: view, progress };
};

export type Staging = Required<Omit<CameraMove, "from_s" | "duration_s">>;

/** Where the moves written in the level have led the camera. */
export const getStaging = (moves: CameraMove[], time_s: number): Staging => {
  const staging: Staging = {
    zoom: 1,
    lean: 0,
    lift: 0,
    pulse: 0,
    low: 0,
    dark: 0,
    slide: 0,
    heat: 0,
    party: 0,
    flip: 0,
    float: 0,
    wave: 0,
    flat: 0,
    swing: 0,
    paint: 0,
    groove: 0,
    light: 0,
  };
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
