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

  /** A blow on a beat: closer at once, then straight back to `zoom`. */
  const punch = (bar: number, beat: number, zoom = 1, goals: Goals = {}) => [
    move(bar, beat, 0.08, { zoom: zoom + 0.075, ...goals }),
    move(bar, beat + 0.14, 0.3, { zoom }),
  ];

  /** Snaps to an angle on a beat, and holds it. */
  const snap = (bar: number, beat: number, lean: number, goals: Goals = {}) =>
    move(bar, beat, 0.1, { lean, ...goals });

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

  return { move, jolt, open, punch, snap, shot };
};
