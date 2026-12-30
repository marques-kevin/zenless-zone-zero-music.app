import { Recording } from "@/lib/two-lanes/recording";
import { Labels } from "../canvas/renderer";
import { Format, Lines } from "./frame";
import { makePicture } from "./make-picture";
import type { Report } from "./make-video";
import { CardLabels } from "./replay";

type Params = {
  recording: Recording;
  song: AudioBuffer;
  format: Format;
  lines: Lines;
  labels: Labels;
  card_labels: CardLabels;
  signal: AbortSignal;
  onProgress: (progress: number) => void;
};

export type Made = {
  file: File;
  /** null for a picture. */
  report: Report | null;
  /** Why there is no video, shown on the page with `yarn start` only. */
  refusal?: string;
};

const waitUntilVisible = () =>
  new Promise<void>((resolve) => {
    if (!document.hidden) return resolve();
    const check = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", check);
      resolve();
    };
    document.addEventListener("visibilitychange", check);
  });

/** A phone that goes to sleep would stop the work. Not on every browser. */
const keepAwake = async () => {
  const lock = await navigator.wakeLock?.request("screen").catch(() => null);
  return () => lock?.release().catch(() => {});
};

/**
 * A system can take the encoder away from a page left in the background: the
 * video starts again, once, when the player is back.
 */
const tryVideo = async (params: Params) => {
  // Loaded on demand: most games are never shared.
  const { makeVideo } = await import("./make-video");
  let was_hidden = document.hidden;
  const watch = () => {
    was_hidden ||= document.hidden;
  };
  document.addEventListener("visibilitychange", watch);
  try {
    return await makeVideo(params);
  } catch (error) {
    if (params.signal.aborted || !was_hidden) throw error;
    await waitUntilVisible();
    params.signal.throwIfAborted();
    return await makeVideo(params);
  } finally {
    document.removeEventListener("visibilitychange", watch);
  }
};

/** The video of a game, or the picture of its result without an encoder. */
export const makeFile = async (params: Params): Promise<Made> => {
  const { recording, format, labels, card_labels, signal } = params;
  const letSleep = await keepAwake();
  try {
    await document.fonts.load("italic 800 20px Lexend").catch(() => {});
    let refusal = "";
    const video = await tryVideo(params).catch((error) => {
      signal.throwIfAborted();
      console.error(error);
      refusal = String(error);
      return null;
    });
    signal.throwIfAborted();
    if (video) {
      const { blob, report } = video;
      const file = new File([blob], `two-lanes-${report.lines}p.mp4`, {
        type: blob.type,
      });
      return { file, report };
    }
    const picture = await makePicture(recording, format, labels, card_labels);
    const file = new File([picture], "two-lanes.png", { type: picture.type });
    return { file, report: null, refusal };
  } finally {
    letSleep();
  }
};
