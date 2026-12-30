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
  /** What the encoder refused before, although the browser had said yes. */
  refusals: string[];
};

type Video = { blob: Blob; report: Report };

/**
 * From the best to the simplest. The first one is left to the library: High,
 * or what Safari needs. Android asks the chip of the phone for the exact
 * profile, and some only know the last ones.
 */
const PROFILES = [undefined, "avc1.4d0028", "avc1.424028"];

export type Setup = {
  ratio: number;
  is_hardware: boolean;
  profile: string | undefined;
};

const getEncoding = ({ is_hardware, profile }: Setup) => ({
  bitrate: VIDEO_BITRATE,
  // Nothing rather than "no-preference", its default, for older browsers.
  ...(is_hardware && { hardwareAcceleration: "prefer-hardware" as const }),
  ...(profile && { fullCodecString: profile }),
});

/**
 * Every way to write H.264, which the apps want with AAC. The chip made for
 * videos is asked for first: left to choose, a browser may take a program
 * instead, much slower. The size of the pictures comes before all.
 */
export const getSetups = (format: Format): Setup[] =>
  FORMATS[format].ratios.flatMap((ratio) =>
    [true, false].flatMap((is_hardware) =>
      PROFILES.map((profile) => ({ ratio, is_hardware, profile })),
    ),
  );

export const canUse = (format: Format, setup: Setup) =>
  canEncodeVideo("avc", {
    ...getEncoding(setup),
    width: FORMATS[format].width * setup.ratio,
    height: FORMATS[format].height * setup.ratio,
    frameRate: FPS,
  });

export const describe = (
  format: Format,
  { ratio, is_hardware, profile }: Setup,
) => {
  const { width, height } = FORMATS[format];
  const chip = is_hardware ? "hardware" : "any encoder";
  return `${width * ratio}x${height * ratio}, ${profile ?? "best"}, ${chip}`;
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

const makeReplay = (params: Params, ratio: number) =>
  new Replay(
    params.recording,
    params.format,
    ratio,
    params.labels,
    params.card_labels,
  );

const makeSound = async (params: Params, replay: Replay) => {
  if (!(await canEncodeAudio("aac"))) {
    // A megabyte: only for the browsers that need it.
    const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
    registerAacEncoder();
  }

  const { from_s, duration_s, hits_s } = replay;
  return renderSoundtrack({
    level: params.recording.level,
    song: params.song,
    hits_s,
    from_s,
    to_s: from_s + duration_s,
  });
};

const encode = async (
  { format, signal, onProgress }: Params,
  setup: Setup,
  replay: Replay,
  sound: AudioBuffer,
): Promise<{ blob: Blob; times: Omit<Times, "sound">; codec: string }> => {
  const times = { draw: 0, capture: 0, encoder: 0, finish: 0 };
  let codec = "";
  const video = new CanvasSource(replay.canvas, {
    codec: "avc",
    ...getEncoding(setup),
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
    const count = Math.round(replay.duration_s * FPS);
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
  return { blob, times, codec };
};

/** A whole game as an MP4. Throws when this browser can't make it. */
export const makeVideo = async (params: Params): Promise<Video> => {
  const { format, signal } = params;
  const started_ms = performance.now();
  let sound: AudioBuffer | null = null;
  let sound_ms = 0;
  const refusals: string[] = [];
  for (const setup of getSetups(format)) {
    if (!(await canUse(format, setup))) continue;
    const replay = makeReplay(params, setup.ratio);
    if (!sound) {
      const before_ms = performance.now();
      sound = await makeSound(params, replay);
      sound_ms = performance.now() - before_ms;
    }
    signal.throwIfAborted();
    try {
      const { blob, times, codec } = await encode(params, setup, replay, sound);
      const { width, height } = FORMATS[format];
      const report = {
        times: { sound: sound_ms, ...times },
        total: performance.now() - started_ms,
        lines: Math.min(width, height) * setup.ratio,
        is_hardware: setup.is_hardware,
        codec,
        refusals,
      };
      return { blob, report };
    } catch (error) {
      signal.throwIfAborted();
      // Left in the background: it is not the fault of the encoder.
      if (document.hidden) throw error;
      // Accepted, then refused: the next one may work.
      console.warn(error);
      refusals.push(`${describe(format, setup)}: ${error}`);
    }
  }
  throw new Error(refusals.join("\n") || "No H.264 encoder");
};
