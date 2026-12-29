import { getLastTime } from "../../../lib/two-lanes/engine";
import { Staging } from "@/lib/two-lanes/shots";
import { Game, Lane, Level, Side } from "@/lib/two-lanes/types";
import { getCharges, getTension } from "./charge";

/** How the world is filmed. It only changes the picture, never the timing. */
export type Camera = {
  zoom: number;
  angle: number;
  x: number;
  y: number;
  /** See `CameraMove`. */
  low: number;
  dark: number;
  heat: number;
  party: number;
  flip: number;
  float: number;
  wave: number;
  flat: number;
  swing: number;
  paint: number;
  groove: number;
  light: number;
  /** Of the cinema bands, from 0 to 1. */
  tightness: number;
};

export type Impact = {
  from_s: number;
  /** 1 for a perfect hit, less for the others. */
  force: number;
  side: Side;
  lane: Lane | null;
  is_miss: boolean;
};

export const STILL: Camera = {
  zoom: 1,
  angle: 0,
  x: 0,
  y: 0,
  low: 0,
  dark: 0,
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
  tightness: 0.35,
};

const DEGREE = Math.PI / 180;
/** The strike circles and the next enemies must stay in the picture. */
export const MAX_ZOOM = 1.13;
/** With a hold: enough to feel it, and both lanes stay easy to read. */
export const PULL_ANGLE = 3;
export const MAX_ANGLE = 6 * DEGREE;

const IMPACT_S = 0.2;
const FOCUS_ZOOM = 0.06;
const FOCUS_SMOOTH_S = 0.06;

/** 1 when it starts, then quickly down to 0. */
const fade = (age_s: number, duration_s: number) => {
  if (age_s < 0 || age_s >= duration_s) return 0;
  return (1 - age_s / duration_s) ** 3;
};

/**
 * How close the camera should be, from 0 to 1: closer while the player holds,
 * hits a series or hammers a giant, which gets nearer with each hit.
 */
export const getFocusGoal = (game: Game, time_s: number) => {
  let goal = 0;
  for (let i = 0; i < game.level.notes.length; i++) {
    const note = game.level.notes[i];
    if (note.time_s > time_s + 0.1) break;
    if (note.type === "giant") {
      if (time_s > note.end_s || game.by_note[i][0].judgement) continue;
      const hits = game.giant_hits[i] ?? 0;
      goal = Math.max(goal, 0.6 + 0.4 * Math.min(1, hits / note.hits_needed));
    }
    if (note.type !== "hold" && note.type !== "series") continue;
    const targets = game.by_note[i];
    const last = targets[targets.length - 1];
    const is_started =
      !!targets[0].judgement && targets[0].judgement !== "miss";
    if (!is_started || last.judgement) continue;
    if (note.type === "series") goal = Math.max(goal, 1);
    // Closer as it charges, and closer still with two at once.
    else goal = Math.max(goal, getTension(getCharges(game, time_s)) / 1.2);
  }
  return Math.min(1, goal);
};

export const smoothFocus = (focus: number, goal: number, elapsed_s: number) =>
  focus +
  (goal - focus) * (1 - Math.exp(-Math.max(0, elapsed_s) / FOCUS_SMOOTH_S));

const clamp = (value: number, max: number) =>
  Math.max(-max, Math.min(max, value));

export const getCamera = (params: {
  time_s: number;
  bpm: number;
  /** The moves written in the level. */
  staging: Staging;
  focus: number;
  /** What the holds have stored: see `getTension`. */
  tension?: number;
  /** Smoothed: see `getPull`. */
  pull?: number;
  impact: Impact | null;
}): Camera => {
  const { time_s, staging, focus, impact, tension = 0, pull = 0 } = params;
  const beat = (time_s * params.bpm) / 60;
  const beat_s = 60 / params.bpm;
  const since_beat_s = (((beat % 1) + 1) % 1) * beat_s;

  // Still and straight, unless the level, a new framing or a hit moves it.
  let angle = staging.lean + PULL_ANGLE * pull;
  let zoom =
    staging.zoom +
    0.01 * staging.pulse * fade(since_beat_s, beat_s) +
    FOCUS_ZOOM * focus;
  // A tremor that grows with the charge.
  let y = Math.sin(time_s * 88) * 2.2 * tension - staging.lift;

  if (impact) {
    const age_s = time_s - impact.from_s;
    const kick = fade(age_s, IMPACT_S) * impact.force;
    if (impact.is_miss) {
      zoom -= 0.035 * kick;
      y += 12 * kick * Math.cos(age_s * 60);
    } else {
      const way =
        (impact.side === "right" ? 1 : -1) * (impact.lane === "top" ? -1 : 1);
      zoom += 0.055 * kick;
      angle += 1.5 * way * kick;
    }
  }
  return {
    // Only a move of the level, after the last enemy, can go closer.
    zoom: Math.min(Math.max(MAX_ZOOM, staging.zoom), zoom),
    angle: clamp(angle * DEGREE, MAX_ANGLE),
    // The camera goes to the right: the world goes to the left.
    x: -staging.slide,
    y,
    low: staging.low,
    dark: staging.dark,
    heat: staging.heat,
    party: staging.party,
    flip: staging.flip,
    float: staging.float,
    wave: staging.wave,
    flat: staging.flat,
    swing: staging.swing,
    paint: staging.paint,
    groove: staging.groove,
    light: staging.light,
    // They close when the level gets closer or darker, and open with it.
    tightness: Math.max(
      0,
      Math.min(1, 0.35 + 0.65 * staging.dark + 5 * (staging.zoom - 1)),
    ),
  };
};

/** The end of a game: it steps back, straight, and the street goes to sleep. */
export const calm = (camera: Camera, progress: number): Camera => {
  if (!progress) return camera;
  const left = 1 - progress;
  return {
    ...camera,
    zoom: camera.zoom * (1 - 0.3 * progress),
    angle: camera.angle * left,
    x: camera.x * left,
    y: camera.y * left,
    dark: camera.dark + (0.9 - camera.dark) * progress,
    heat: camera.heat * left,
    party: camera.party * left,
    wave: camera.wave * left,
    swing: camera.swing * left,
    paint: camera.paint * left,
    groove: camera.groove * left,
    light: camera.light * left,
  };
};

const SLOWNESS = 0.35;

/** The time of the picture: slower after the last hit of some levels. */
export const getPictureTime = (level: Level, time_s: number) => {
  if (!level.is_slow_at_the_end) return time_s;
  const late_s = Math.max(0, time_s - getLastTime(level));
  return time_s - late_s * (1 - SLOWNESS);
};
