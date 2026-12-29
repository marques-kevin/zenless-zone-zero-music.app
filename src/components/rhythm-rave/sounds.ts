import { Sound } from "@/lib/rhythm-rave/types";

export type SoundSettings = {
  volume: number;
  duration_s: number;
  filter: { type: BiquadFilterType; frequency: number; Q: number };
  getSample: (time_s: number) => number;
};

const noise = () => Math.random() * 2 - 1;

// Several hands, never quite together, then the room.
const CLAP_BURSTS = [
  { at_s: 0, volume: 1, decay_s: 0.0025 },
  { at_s: 0.01, volume: 1, decay_s: 0.003 },
  { at_s: 0.02, volume: 0.8, decay_s: 0.018 },
  { at_s: 0.02, volume: 0.06, decay_s: 0.09 },
];

const tick = {
  duration_s: 0.12,
  filter: { type: "highpass", frequency: 6000, Q: 0.7 },
  getSample: (time_s: number) => noise() * Math.exp(-time_s * 45),
} as const;

/** Close to the sounds of the original game, without any file to download. */
const SOUNDS: Record<Sound, SoundSettings> = {
  tick: { ...tick, volume: 0.22 },
  "soft-tick": { ...tick, volume: 0.06 },
  clap: {
    volume: 1.4,
    duration_s: 0.35,
    filter: { type: "bandpass", frequency: 1400, Q: 1.4 },
    getSample: (time_s) =>
      noise() *
      CLAP_BURSTS.filter(({ at_s }) => time_s >= at_s).reduce(
        (sum, burst) =>
          sum + burst.volume * Math.exp(-(time_s - burst.at_s) / burst.decay_s),
        0,
      ),
  },
};

export type Instrument = { buffer: AudioBuffer; input: AudioNode };

export const createInstrument = (
  context: AudioContext,
  settings: SoundSettings,
  output: AudioNode,
): Instrument => {
  const { volume, duration_s, filter, getSample } = settings;
  const { sampleRate } = context;

  const length = Math.ceil(duration_s * sampleRate);
  const buffer = context.createBuffer(1, length, sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) samples[i] = getSample(i / sampleRate);

  const input = context.createBiquadFilter();
  input.type = filter.type;
  input.frequency.value = filter.frequency;
  input.Q.value = filter.Q;
  const gain = context.createGain();
  gain.gain.value = volume;
  input.connect(gain).connect(output);

  return { buffer, input };
};

export const createInstruments = (
  context: AudioContext,
  output: AudioNode,
): Record<Sound, Instrument> => ({
  tick: createInstrument(context, SOUNDS.tick, output),
  "soft-tick": createInstrument(context, SOUNDS["soft-tick"], output),
  clap: createInstrument(context, SOUNDS.clap, output),
});

/** Plays a sound at a time of the clock of its context. */
export const playInstrument = ({ buffer, input }: Instrument, at_s: number) => {
  const source = input.context.createBufferSource();
  source.buffer = buffer;
  source.connect(input);
  source.start(at_s);
  return source;
};
