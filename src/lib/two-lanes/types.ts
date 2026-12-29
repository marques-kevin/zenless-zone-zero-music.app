export type Lane = "top" | "bottom";
/** Where an enemy comes from. The buttons stay the same on both sides. */
export type Side = "left" | "right";

type Base = {
  /** When it reaches the strike circle, in seconds. */
  time_s: number;
  side: Side;
};

export type Note =
  /** One hit. `is_linked`: another one arrives at the same time on the other lane. */
  | (Base & { type: "tap"; lane: Lane; is_linked: boolean })
  /** Press, keep pressing, then release at `end_s`. */
  | (Base & { type: "hold"; lane: Lane; end_s: number })
  /** Hit, bounces, then lands on `second_lane` to be hit again. */
  | (Base & { type: "bounce"; lane: Lane; second_s: number; second_lane: Lane })
  /** Stays in front of the hero and takes one hit per time, with any button. */
  | (Base & { type: "series"; hits_s: number[] })
  /** Fills both lanes until `end_s`: any button, as fast as possible. */
  | (Base & { type: "giant"; end_s: number; hits_needed: number })
  /** Must not be touched: be on the other lane. */
  | (Base & { type: "trap"; lane: Lane });

/**
 * The side the camera frames, or both from further away. `center` is on the way
 * from one side to the other, as close as they are: the camera only slides.
 */
export type View = Side | "both" | "center";
export type Shot = { from_s: number; view: View };

/** A camera move chosen for a moment of the song. What is left out stays. */
export type CameraMove = {
  from_s: number;
  duration_s: number;
  /** 1 is the normal distance. */
  zoom?: number;
  /** Degrees, positive clockwise. */
  lean?: number;
  /** Units of the world, upwards. */
  lift?: number;
  /** Strength of the push on each beat. None by default. */
  pulse?: number;
  /** From 0 to 1: seen from the ground, everyone looks huge. */
  low?: number;
  /** From 0 to 1: the backdrop goes dark, never the enemies. */
  dark?: number;
  /** Units of the world, to the right. */
  slide?: number;
  /** From 0 to 1: the backdrop is on fire, and jumps on the beat. */
  heat?: number;
  /** From 0 to 1: the towers light up and jump in turn on the beat. */
  party?: number;
  /** From 0 to 1: the towers hang from the top, upside down. */
  flip?: number;
  /** From 0 to 1: the towers leave the ground, each one to its own height. */
  float?: number;
  /** From 0 to 1: a wave of tall towers runs through the town, beat by beat. */
  wave?: number;
  /** From 0 to 1: the towers sink into the ground. */
  flat?: number;
  /** From 0 to 1: the towers lean to one side then the other, on each beat. */
  swing?: number;
  /** Position in the `palettes` of the level, in between while it changes. */
  paint?: number;
};

export type Color = readonly [number, number, number];
/** Of the backdrop, all dark: the enemies are read over it. */
export type Palette = {
  sky: Color;
  /** Every other tower. */
  towers: readonly [Color, Color];
};

export type Level = {
  /** title_id of its song, when it is a track of the site. */
  id: string;
  /** Address of the audio file, when it is not. */
  source?: string;
  title: string;
  bpm: number;
  /** Where the song starts in the audio file: its beginning by default. */
  start_s?: number;
  /** 1 by default, less for a song louder than the others. */
  volume?: number;
  /** Between the last hit and the fade of the song: a bar by default. */
  outro_beats?: number;
  /** Position in the audio file of the time 0 of the level. */
  first_beat_s: number;
  notes: Note[];
  /** Written by hand, checked by `getHiddenNotes`. */
  shots: Shot[];
  /** In order. Added to the shots and to the reactions to the hits. */
  camera?: CameraMove[];
  /** Colors of the town when no effect paints it. Grey by default. */
  palettes?: Palette[];
  /** The picture, never the sound, is in slow motion from the last hit. */
  is_slow_at_the_end?: boolean;
};

export type Judgement = "perfect" | "great" | "good" | "miss";

/** One thing to do at one time. A note has one or more. */
export type Target = {
  note_index: number;
  /** Position among the targets of its note. */
  step: number;
  kind: "press" | "release" | "giant" | "dodge";
  /** null: both buttons work. */
  lane: Lane | null;
  time_s: number;
  judgement: Judgement | null;
  /** When it was judged. */
  judged_s: number;
};

export type GameEvent =
  | {
      type: "judged";
      time_s: number;
      target: Target;
      note: Note;
      judgement: Judgement;
      /** Negative when early. null without a press. */
      delta_ms: number | null;
    }
  | { type: "swing"; time_s: number; lane: Lane }
  | { type: "giant-hit"; time_s: number; lane: Lane; note_index: number }
  | { type: "game-over"; time_s: number };

export type Game = {
  level: Level;
  targets: Target[];
  /** Targets of each note, by index. */
  by_note: Target[][];
  /** Presses received by each giant, by note index. */
  giant_hits: Record<number, number>;
  held: Record<Lane, boolean>;
  moves: { time_s: number; lane: Lane }[];
  /** Presses that hit nothing. */
  swings: number;
  score: number;
  combo: number;
  max_combo: number;
  life: number;
  is_over: boolean;
  /** Before this index, every target is judged. */
  first_pending: number;
  /** The tutorial can't be lost. */
  is_safe: boolean;
};

export type Rank = "S+" | "S" | "A" | "B" | "C";

export type Result = {
  level_id: string;
  score: number;
  accuracy: number;
  max_combo: number;
  counts: Record<Judgement, number>;
  is_over: boolean;
  /** null when the hero was knocked out, or below C. */
  rank: Rank | null;
};
