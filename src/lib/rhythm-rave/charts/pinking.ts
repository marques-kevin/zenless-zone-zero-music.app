import { Chart } from "../types";

/**
 * Sequences transcribed from a recorded game. The first beat was measured in
 * the audio file.
 */
export const pinking_chart: Chart = {
  title_id: "rhythm-rave-event-theme-pinking",
  bpm: 120,
  first_beat_s: 0.195,
  discs_count: 6,
  sequences: [
    { start_beat: 0, step_beats: 0.5, open_discs: [1, 2, 3, 4, 5, 6] },
    { start_beat: 4, step_beats: 0.5, open_discs: [1, 2, 3, 4, 5, 6] },
    { start_beat: 8, step_beats: 0.5, open_discs: [1, 2, 3, 4, 5, 6] },
    { start_beat: 12, step_beats: 0.5, open_discs: [1, 2, 3, 4, 5, 6] },
    { start_beat: 16, step_beats: 0.5, open_discs: [1, 3, 5] },
    { start_beat: 20, step_beats: 0.25, open_discs: [1, 3, 5] },
    { start_beat: 21.5, step_beats: 0.25, open_discs: [1, 3, 5] },
    { start_beat: 24, step_beats: 0.5, open_discs: [1, 2, 3, 5, 6] },
    { start_beat: 28, step_beats: 0.5, open_discs: [1, 2, 3, 5, 6] },
    { start_beat: 31.5, step_beats: 0.25, open_discs: [1, 2, 3, 5, 6] },
    { start_beat: 33.5, step_beats: 0.25, open_discs: [1, 2, 3, 5, 6] },
    { start_beat: 35.5, step_beats: 0.25, open_discs: [1, 2, 3, 5, 6] },
    { start_beat: 37.5, step_beats: 0.25, open_discs: [1, 2, 3, 5, 6] },
  ],
};
