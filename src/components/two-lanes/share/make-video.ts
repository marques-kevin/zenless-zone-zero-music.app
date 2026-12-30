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
import { Format, FORMATS } from "./frame";
import { CardLabels, Replay } from "./replay";
import { renderSoundtrack } from "./soundtrack";

const FPS = 30;
/** Flat colours: 6 looks the same, 2 shows blocks on the towers. */
const VIDEO_BITRATE = 4_000_000;
const AUDIO_BITRATE = 160_000;
const KEY_FRAME_S = 4;
/** Pictures between two pauses, which let the page show the progress. */
const BREATH = 6;

type Params = {
  recording: Recording;
  song: AudioBuffer;
  format: Format;
  labels: Labels;
  card_labels: CardLabels;
  signal: AbortSignal;
  onProgress: (progress: number) => void;
};

/** In milliseconds, one after the other. */
type Times = Record<
  "sound" | "draw" | "capture" | "encoder" | "finish",
  number
>;

/** Shown on the page with `yarn start` only. */
export type Report = {
  times: Times;
  total: number;
  /** 1080 or 720. */
  lines: number;
  is_hardware: boolean;
  codec: string;
};

type Video = { blob: Blob; report: Report };

const getEncoding = (is_hardware: boolean) => ({
  bitrate: VIDEO_BITRATE,
  // Nothing rather than "no-preference", its default, for older browsers.
  ...(is_hardware && { hardwareAcceleration: "prefer-hardware" as const }),
});

type Setup = { ratio: number; is_hardware: boolean };

/**
 * The apps only take H.264 with AAC. null when this browser can't write it.
 * The chip made for videos is asked for first: left to choose, a browser may
 * take a program instead, much slower. The size of the pictures comes before.
 */
const getSetup = async (
  format: Format,
  can_use_hardware: boolean,
): Promise<Setup | null> => {
  if (typeof VideoEncoder === "undefined") return null;
  const { ratios, ...size } = FORMATS[format];
  for (const ratio of ratios) {
    const width = size.width * ratio;
    const height = size.height * ratio;
    for (const is_hardware of can_use_hardware ? [true, false] : [false]) {
      const options = { ...getEncoding(is_hardware), width, height };
      if (await canEncodeVideo("avc", options)) return { ratio, is_hardware };
    }
  }
  return null;
};

/** Lets the page breathe. A timer would crawl in a tab left aside. */
const breathe = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

const encode = async (
  params: Params,
  { ratio, is_hardware }: Setup,
): Promise<Video> => {
  const { recording, format, signal, onProgress } = params;
  const times: Times = { sound: 0, draw: 0, capture: 0, encoder: 0, finish: 0 };
  const started_ms = performance.now();
  if (!(await canEncodeAudio("aac"))) {
    // A megabyte: only for the browsers that need it.
    const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
    registerAacEncoder();
  }

  const sound_ms = performance.now();
  const replay = new Replay(
    recording,
    format,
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
  times.sound = performance.now() - sound_ms;

  let codec = "";
  const video = new CanvasSource(replay.canvas, {
    codec: "avc",
    ...getEncoding(is_hardware),
    onEncoderConfig: (config) => {
      codec = config.codec;
    },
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

  const film = async () => {
    const count = Math.round(duration_s * FPS);
    for (let i = 0; i < count; i++) {
      const draw_ms = performance.now();
      replay.draw(i / FPS);
      const capture_ms = performance.now();
      // It takes the picture at once, then waits for room in the encoder.
      const added = video.add(i / FPS, 1 / FPS);
      const encoder_ms = performance.now();
      await added;
      times.draw += capture_ms - draw_ms;
      times.capture += encoder_ms - capture_ms;
      times.encoder += performance.now() - encoder_ms;
      if (i % BREATH) continue;
      onProgress(i / count);
      await breathe();
      signal.throwIfAborted();
    }
  };

  try {
    await output.start();
    await Promise.all([audio.add(sound), film()]);
    const finish_ms = performance.now();
    await output.finalize();
    times.finish = performance.now() - finish_ms;
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  }
  if (!target.buffer) throw new Error("Empty video");
  const blob = new Blob([target.buffer], { type: "video/mp4" });
  const total = performance.now() - started_ms;
  const lines = Math.min(FORMATS[format].width, FORMATS[format].height) * ratio;
  return { blob, report: { times, total, lines, is_hardware, codec } };
};

/** A whole game as an MP4. null when this browser can't make it. */
export const makeVideo = async (params: Params): Promise<Video | null> => {
  const setup = await getSetup(params.format, true);
  if (!setup) return null;
  try {
    return await encode(params, setup);
  } catch (error) {
    params.signal.throwIfAborted();
    // Left in the background: it is not the fault of the chip.
    if (!setup.is_hardware || document.hidden) throw error;
    // Accepted, then refused: the browser chooses.
    console.warn(error);
    const other = await getSetup(params.format, false);
    if (!other) throw error;
    return encode(params, other);
  }
};
