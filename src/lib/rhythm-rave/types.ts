export type ChartSequence = {
  /** Beat of the first disc, counted from the first beat of the track. */
  start_beat: number;
  /** Beats between two discs. */
  step_beats: number;
  /** Discs that light up, from 1. A closed disc keeps its step, with a softer sound. */
  open_discs: number[];
};

export type Chart = {
  title_id: string;
  bpm: number;
  /** Position of the first beat in the audio file. */
  first_beat_s: number;
  /**
   * Position in the audio file where the sound starts, for a song played from
   * its middle. At most 4 beats, the count-in, before the first beat.
   */
  start_s?: number;
  /** Discs that light up, without the final one that the player hits. */
  discs_count: number;
  sequences: ChartSequence[];
};

/** A chart sequence placed on the audio file, in seconds. */
export type Sequence = {
  start_s: number;
  step_s: number;
  hit_s: number;
  open_discs: number[];
};

export type Sound = "tick" | "soft-tick" | "clap";

/** A sound to play at a position of the track, whatever the player does. */
export type GameSound = { sound: Sound; time_s: number };

export type Judgement = "perfect" | "fail";

export type Game = {
  title_id: string;
  discs_count: number;
  sequences: Sequence[];
  /** One entry per sequence, null until it is judged. */
  judgements: Array<Judgement | null>;
};

export type Rank = "S+" | "S" | "A" | "B";

export type GameResult = {
  title_id: string;
  perfect: number;
  fail: number;
  total: number;
  /** null below the B threshold. */
  rank: Rank | null;
};
