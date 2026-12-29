import { tracks } from "@/database/tracks";
import { SongPlayer } from "@/components/rhythm-rave/song-player";
import { getLastTime } from "@/lib/two-lanes/engine";
import { Level } from "@/lib/two-lanes/types";
import { getCdnUrl } from "@/utils/get-cdn-url";
import { getBandLevels } from "./canvas/equalizer";
import { Metronome } from "./metronome";

export const COUNT_IN_BEATS = 4;
export const END_DELAY_S = 1;

/** Sound of a game, and its time: 0 is the first beat of the level. */
export type Clock = {
  load: () => Promise<void>;
  start: () => void;
  getTime: () => number;
  /** Loudness of each band of the song. null when there is no song. */
  getLevels: () => number[] | null;
  finish: () => void;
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
        duration_s: getLastTime(level) + END_DELAY_S,
        count_in_beats: COUNT_IN_BEATS,
      }),
    getTime: () => metronome.getTime(),
    getLevels: () => null,
    finish: () => metronome.stop(),
    pause: () => metronome.pause(),
    resume: () => metronome.resume(),
    close: () => metronome.close(),
  };
};

/** Create it from a user gesture: browsers keep the sound locked otherwise. */
export const createSongClock = (level: Level): Clock => {
  const player = new SongPlayer();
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
          start_s: 0,
          first_beat_s: level.first_beat_s,
          count_in_s: (COUNT_IN_BEATS * 60) / level.bpm,
        },
        // On the times of the level, never on the presses.
        getHitSounds(level).map((time_s) => ({
          sound: "tick",
          time_s: time_s + level.first_beat_s,
        })),
      ),
    getTime: () => player.getTime() - level.first_beat_s,
    getLevels: () => {
      const { bins, sample_rate } = player.getSpectrum();
      return getBandLevels(bins, sample_rate);
    },
    finish: () => player.fadeOut(),
    pause: () => player.pause(),
    resume: () => player.resume(),
    close: () => player.close(),
  };
};

/** Once per time, even when both lanes have a hit. */
const getHitSounds = (level: Level) => {
  const times = level.notes.flatMap((note) => {
    if (note.type === "trap" || note.type === "giant") return [];
    if (note.type === "series") return note.hits_s;
    if (note.type === "bounce") return [note.time_s, note.second_s];
    return [note.time_s];
  });
  return [...new Set(times)];
};
