import { tracks } from "@/database/tracks";
import { SongPlayer } from "@/components/rhythm-rave/song-player";
import { getOutro } from "@/lib/two-lanes/outro";
import { CALM_S, COUNT_IN_BEATS, getOpening } from "@/lib/two-lanes/shots";
import { Level } from "@/lib/two-lanes/types";
import { getCdnUrl } from "@/utils/get-cdn-url";
import { getHits } from "./hits";
import { Metronome } from "./metronome";

/**
 * What makes the sound of a hit: the "press" that hits an enemy, or the "beat"
 * of the level, whatever the player does.
 */
const HIT_SOUND_ON = "press" as "press" | "beat";

/** Two hits closer than this make one sound. */
export const TOGETHER_S = 0.03;
const NEVER_S = -99;

/** Sound of a game, and its time: 0 is the first beat of the level. */
export type Clock = {
  load: () => Promise<void>;
  start: () => void;
  getTime: () => number;
  /** null for a game without a song. */
  getSong: () => AudioBuffer | null;
  /** An enemy was hit, just now. */
  hit: () => void;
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
    getSong: () => null,
    hit: () => {
      if (HIT_SOUND_ON === "press") metronome.hit();
    },
    finish: () => metronome.stop(),
    pause: () => metronome.pause(),
    resume: () => metronome.resume(),
    close: () => metronome.close(),
  };
};

/** On 3, 2 and 1. */
export const getCountdown = (level: Level) =>
  [3, 2, 1].map((count) => (-count * 60) / level.bpm);

/** Create it from a user gesture: browsers keep the sound locked otherwise. */
export const createSongClock = (level: Level): Clock => {
  const player = new SongPlayer();
  let hit_at_s = NEVER_S;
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
        [
          ...getCountdown(level),
          ...(HIT_SOUND_ON === "beat" ? getHits(level) : []),
        ].map((time_s) => ({
          sound: "tick",
          time_s: time_s + level.first_beat_s,
        })),
      ),
    getTime: () => player.getTime() - level.first_beat_s,
    getSong: () => player.song_buffer,
    hit: () => {
      const time_s = player.getTime();
      // Both lanes at once: one sound, or it would be twice as loud.
      if (Math.abs(time_s - hit_at_s) < TOGETHER_S) return;
      hit_at_s = time_s;
      if (HIT_SOUND_ON === "press") player.play("tick");
    },
    finish: (fade_s) => player.fadeOut(fade_s),
    pause: () => player.pause(),
    resume: () => player.resume(),
    close: () => player.close(),
  };
};
