import {
  AudioBufferSource,
  BufferTarget,
  canEncodeAudio,
  canEncodeVideo,
  CanvasSource,
  Mp4OutputFormat,
  Output,
} from "mediabunny";
import { Recording } from "@/lib/two-lanes/recording";
import { Labels } from "../canvas/renderer";
import { FRAME_SIZE } from "./frame";
import { CardLabels, Replay } from "./replay";
import { renderSoundtrack } from "./soundtrack";

const FPS = 30;
const VIDEO_BITRATE = 6_000_000;
const AUDIO_BITRATE = 160_000;
const KEY_FRAME_S = 2;
/** 1080 pixels wide, or 720 for a device that can't. */
const RATIOS = [3, 2];
/** Pictures between two pauses, which let the page show the progress. */
const BREATH = 6;

type Params = {
  recording: Recording;
  song: AudioBuffer;
  labels: Labels;
  card_labels: CardLabels;
  signal: AbortSignal;
  onProgress: (progress: number) => void;
};

/** The apps only take H.264 with AAC. null when this browser can't write it. */
const getRatio = async () => {
  if (typeof VideoEncoder === "undefined") return null;
  for (const ratio of RATIOS) {
    const width = FRAME_SIZE.width * ratio;
    const height = FRAME_SIZE.height * ratio;
    if (await canEncodeVideo("avc", { width, height })) return ratio;
  }
  return null;
};

/** The best moment of a game as an MP4. null when this browser can't make it. */
export const makeVideo = async (params: Params): Promise<Blob | null> => {
  const { recording, signal, onProgress } = params;
  const ratio = await getRatio();
  if (!ratio) return null;
  if (!(await canEncodeAudio("aac"))) {
    // A megabyte: only for the browsers that need it.
    const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
    registerAacEncoder();
  }

  const replay = new Replay(
    recording,
    ratio,
    params.labels,
    params.card_labels,
  );
  const { from_s, duration_s, hits_s } = replay;
  const sound = await renderSoundtrack({
    level: recording.level,
    song: params.song,
    hits_s,
    from_s,
    to_s: from_s + duration_s,
  });
  signal.throwIfAborted();

  const canvas = document.createElement("canvas");
  canvas.width = FRAME_SIZE.width * ratio;
  canvas.height = FRAME_SIZE.height * ratio;
  const video = new CanvasSource(canvas, {
    codec: "avc",
    bitrate: VIDEO_BITRATE,
    keyFrameInterval: KEY_FRAME_S,
  });
  const audio = new AudioBufferSource({ codec: "aac", bitrate: AUDIO_BITRATE });
  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target,
  });
  output.addVideoTrack(video, { frameRate: FPS });
  output.addAudioTrack(audio);

  try {
    await output.start();
    await audio.add(sound);
    const count = Math.round(duration_s * FPS);
    for (let i = 0; i < count; i++) {
      replay.draw(canvas, i / FPS);
      await video.add(i / FPS, 1 / FPS);
      if (i % BREATH) continue;
      onProgress(i / count);
      await new Promise((resolve) => setTimeout(resolve));
      signal.throwIfAborted();
    }
    await output.finalize();
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  }
  if (!target.buffer) throw new Error("Empty video");
  return new Blob([target.buffer], { type: "video/mp4" });
};
