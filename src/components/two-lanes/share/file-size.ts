import { Lines } from "./frame";

/** Flat colours: more looks the same, less shows blocks on the towers. */
export const VIDEO_BITRATES: Record<Lines, number> = {
  720: 2_500_000,
  1080: 4_000_000,
};
export const AUDIO_BITRATE = 160_000;

/** In megabytes. The encoders of phones and computers keep to their bitrate. */
export const getFileSize = (duration_s: number, lines: Lines) =>
  (duration_s * (VIDEO_BITRATES[lines] + AUDIO_BITRATE)) / 8 / 1e6;
