import { SONG_VOLUME } from "@/components/rhythm-rave/song-player";
import {
  createInstruments,
  playInstrument,
} from "@/components/rhythm-rave/sounds";
import { Level } from "@/lib/two-lanes/types";
import { getCountdown, TOGETHER_S } from "../clock";

const SAMPLE_RATE = 48000;
/** Avoids a click when a song starts from its middle. */
const FADE_IN_S = 0.03;
const FADE_OUT_S = 1.5;

/** The song under the hits of the player, both where they were in the game. */
export const renderSoundtrack = (params: {
  level: Level;
  song: AudioBuffer;
  hits_s: number[];
  from_s: number;
  to_s: number;
}): Promise<AudioBuffer> => {
  const { level, song, from_s, to_s } = params;
  const duration_s = to_s - from_s;
  const context = new OfflineAudioContext(
    2,
    Math.ceil(duration_s * SAMPLE_RATE),
    SAMPLE_RATE,
  );
  const output = context.createGain();
  output.connect(context.destination);
  output.gain.setValueAtTime(1, duration_s - FADE_OUT_S);
  output.gain.linearRampToValueAtTime(0, duration_s);

  const music = context.createGain();
  music.connect(output);
  const source = context.createBufferSource();
  source.buffer = song;
  source.connect(music);
  // The video begins before the song does.
  const position_s = from_s + level.first_beat_s;
  const start_s = Math.max(position_s, level.start_s ?? 0);
  const at_s = start_s - position_s;
  source.start(at_s, start_s);
  music.gain.setValueAtTime(0, at_s);
  music.gain.linearRampToValueAtTime(
    SONG_VOLUME * (level.volume ?? 1),
    at_s + FADE_IN_S,
  );

  const { tick } = createInstruments(context, output);
  getCountdown(level).forEach((time_s) =>
    playInstrument(tick, time_s - from_s),
  );
  let last_s = -Infinity;
  params.hits_s.forEach((hit_s) => {
    if (hit_s - last_s < TOGETHER_S) return;
    last_s = hit_s;
    playInstrument(tick, hit_s - from_s);
  });
  return context.startRendering();
};
