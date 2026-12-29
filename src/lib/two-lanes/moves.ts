import { SHOT_CHANGE_S } from "./shots";
import { CameraMove, Shot, View } from "./types";

type Goals = Omit<CameraMove, "from_s" | "duration_s">;

/** The words used to write the camera moves of a level, in bars and beats. */
export const createMoves = (bpm: number) => {
  const beat_s = 60 / bpm;

  /** From a beat of a bar, during some beats. */
  const move = (
    bar: number,
    beat: number,
    beats: number,
    goals: Goals,
  ): CameraMove => ({
    from_s: (bar * 4 + beat) * beat_s,
    duration_s: beats * beat_s,
    ...goals,
  });

  /** A sharp lean on the first beat of a bar, straight again one beat later. */
  const jolt = (bar: number, lean: number) => [
    move(bar, 0, 0.25, { lean }),
    move(bar, 0.75, 0.25, { lean: 0 }),
  ];

  /** Wide open on a beat, then back to the action one beat later. */
  const open = (bar: number, lean: number, beat = 0) => [
    move(bar, beat, 0.25, { zoom: 0.92, lean, lift: 0 }),
    move(bar, beat + 1, 0.35, { zoom: 1, lean: 0 }),
  ];

  /** The framing from a beat of a bar: the camera is in place on that beat. */
  const shot = (bar: number, beat: number, view: View): Shot => ({
    from_s: (bar * 4 + beat) * beat_s - SHOT_CHANGE_S,
    view,
  });

  return { move, jolt, open, shot };
};
