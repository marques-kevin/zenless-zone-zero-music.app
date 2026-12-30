import { getLastTime } from "./engine";
import { Level } from "./types";

/** The song fades out while the picture steps back and the bands close. */
export const FADE_S = 1.8;
const OUTRO_BEATS = 4;

/** After the last hit, the song ends its phrase, then everything fades out. */
export const getOutro = (level: Level) => {
  const beats = level.outro_beats ?? OUTRO_BEATS;
  const fade_from_s = getLastTime(level) + (beats * 60) / level.bpm;
  return { fade_from_s, end_s: fade_from_s + FADE_S };
};

/** From 0 to 1, once the fade has started. */
export const getOutroProgress = (level: Level, time_s: number) =>
  Math.max(0, Math.min(1, (time_s - getOutro(level).fade_from_s) / FADE_S));
