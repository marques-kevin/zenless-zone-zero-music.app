import { Lane } from "../../lib/two-lanes/types";
import type { SoundSettings } from "@/components/rhythm-rave/sounds";

type Skin = { from_hz: number; to_hz: number; decay_s: number };

/** Above the kick drums of the songs, which are around 50 Hz. */
const SKINS: Record<Lane, Skin> = {
  bottom: { from_hz: 250, to_hz: 135, decay_s: 0.05 },
  top: { from_hz: 370, to_hz: 205, decay_s: 0.042 },
};
/** How fast the skin goes down to its note. */
const DROP_S = 0.018;

/**
 * A short drum: the stick, sharp enough to hear when to hit, then the skin. The
 * overtones carry it on a phone, whose speaker plays nothing this low.
 */
export const getDrumSample = (lane: Lane, time_s: number) => {
  const { from_hz, to_hz, decay_s } = SKINS[lane];
  // Turns made since the start, with a pitch that drops.
  const turns =
    to_hz * time_s +
    (from_hz - to_hz) * DROP_S * (1 - Math.exp(-time_s / DROP_S));
  const angle = turns * Math.PI * 2;
  const skin =
    Math.sin(angle) +
    0.6 * Math.sin(angle * 2.1) * Math.exp(-time_s / 0.035) +
    0.45 * Math.sin(angle * 3.6) * Math.exp(-time_s / 0.02);
  const stick = (Math.random() * 2 - 1) * Math.exp(-time_s / 0.004);
  return skin * Math.exp(-time_s / decay_s) + 0.7 * stick;
};

const createDrum = (lane: Lane): SoundSettings => ({
  volume: 0.22,
  duration_s: 0.3,
  filter: { type: "lowpass", frequency: 5000, Q: 0.7 },
  getSample: (time_s) => getDrumSample(lane, time_s),
});

export const DRUMS: Record<Lane, SoundSettings> = {
  bottom: createDrum("bottom"),
  top: createDrum("top"),
};
