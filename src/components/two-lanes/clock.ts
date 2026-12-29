import { tracks } from "@/database/tracks";
import { SongPlayer } from "@/components/rhythm-rave/song-player";
import { getOutro } from "@/lib/two-lanes/outro";
import { CALM_S, COUNT_IN_BEATS, getOpening } from "@/lib/two-lanes/shots";
import { Level } from "@/lib/two-lanes/types";
import { getCdnUrl } from "@/utils/get-cdn-url";
import { DRUMS } from "./drums";
import { getHits } from "./hits";
import { Metronome } from "./metronome";

/** "tick" brings the short hiss of before back. */
const HIT_SOUND = "drum" as "drum" | "tick";

/** Sound of a game, and its time: 0 is the first beat of the level. */
export type Clock = {
  load: () => Promise<void>;
  start: () => void;
  getTime: () => number;
  /** Fades the sound out, quickly by default. */
  finish: (fade_s?: number) => void;
  pause: () => void;
  resume: () => void;
  close: () => void;
};

/** Create it from a user gesture: browsers keep the sound locked otherwise. */
export const createMetronomeClock = (level: Level): Clock => {
  const metronome = new Metronome();
  return {
    load: async () => {},
    start: () =>
      metronome.start({
        bpm: level.bpm,
        duration_s: getOutro(level).fade_from_s,
        calm_s: CALM_S,
        count_in_beats: COUNT_IN_BEATS,
      }),
    getTime: () => metronome.getTime(),
    finish: () => metronome.stop(),
    pause: () => metronome.pause(),
    resume: () => metronome.resume(),
    close: () => metronome.close(),
  };
};

/** A drum on 3, 2 and 1. */
const getCountdown = (level: Level) =>
  [3, 2, 1].map((count) => ({
    sound: "top" as const,
    time_s: level.first_beat_s - (count * 60) / level.bpm,
  }));

/** Create it from a user gesture: browsers keep the sound locked otherwise. */
export const createSongClock = (level: Level): Clock => {
  const player = new SongPlayer(DRUMS);
  let loading: Promise<void> | null = null;

  return {
    load: () => {
      const track = tracks.find(({ title_id }) => title_id === level.id);
      const url = level.source ?? (track && getCdnUrl(track.source));
      if (!url) return Promise.reject(new Error(`Unknown track ${level.id}`));
      loading ??= player.load(url);
      return loading;
    },
    start: () =>
      player.start(
        {
          start_s: level.start_s ?? 0,
          first_beat_s: level.first_beat_s,
          volume: level.volume,
          count_in_s: CALM_S - getOpening(level.bpm),
        },
        // On the times of the level, never on the presses.
        [
          ...getCountdown(level),
          ...getHits(level).map(({ time_s, lane }) => ({
            sound: HIT_SOUND === "tick" ? HIT_SOUND : lane,
            time_s: time_s + level.first_beat_s,
          })),
        ],
      ),
    getTime: () => player.getTime() - level.first_beat_s,
    finish: (fade_s) => player.fadeOut(fade_s),
    pause: () => player.pause(),
    resume: () => player.resume(),
    close: () => player.close(),
  };
};
