import React, { useEffect, useState } from "react";
import { Format, Lines } from "./frame";
import { Made } from "./make-file";

const LABELS = {
  sound: "Sound",
  draw: "Drawing",
  capture: "Picture capture",
  encoder: "Waiting for the encoder",
  finish: "End of the file",
};

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** From `yarn serve:phone`. */
const PHONE_PORT = 28475;

/** What this browser says it can do, to send a screenshot of it. */
const Refusal: React.FC<{ format: Format; asked: Lines; refusal: string }> = ({
  format,
  asked,
  refusal,
}) => {
  const [lines, setLines] = useState<string[]>([]);
  useEffect(() => {
    const ask = async () => {
      const { canUse, describe, getSetups } = await import("./make-video");
      const { canEncodeAudio } = await import("mediabunny");
      const answers = await Promise.all(
        getSetups(asked).map(async (setup) => {
          const answer = (await canUse(format, setup)) ? "yes" : "no";
          return `${describe(format, setup)}: ${answer}`;
        }),
      );
      setLines([
        "Secure page: yes",
        `VideoEncoder: ${typeof VideoEncoder}`,
        `AudioEncoder: ${typeof AudioEncoder}`,
        `AAC: ${(await canEncodeAudio("aac")) ? "yes" : "no"}`,
        `WebAssembly: ${typeof WebAssembly}`,
        ...answers,
        navigator.userAgent,
      ]);
    };
    ask().catch((error) => setLines([String(error)]));
  }, [format, asked]);
  if (!window.isSecureContext) {
    const { hostname, pathname } = window.location;
    const url = `https://${hostname}:${PHONE_PORT}${pathname}`;
    return (
      <p className="max-w-full break-words rounded-lg bg-zinc-900 px-4 py-2 text-sm text-zinc-300">
        This page is not secure (HTTP), so the browser hides its video encoder.
        Run <code>yarn serve:phone</code>, then open{" "}
        <a href={url} className="font-bold text-teal-400 underline">
          {url}
        </a>
      </p>
    );
  }
  return (
    <pre className="max-w-full whitespace-pre-wrap break-words rounded-lg bg-zinc-900 px-4 py-2 text-left text-xs text-zinc-300">
      {[refusal, ...lines].join("\n")}
    </pre>
  );
};

/** Where the time went, to compare devices. Never online, so not translated. */
export const VideoReport: React.FC<Made & { format: Format; lines: Lines }> = ({
  file,
  report,
  refusal = "",
  format,
  lines: asked,
}) => {
  if (!report) {
    return <Refusal format={format} asked={asked} refusal={refusal} />;
  }
  const { times, total, lines, is_hardware, codec, refusals } = report;
  return (
    <dl className="grid grid-cols-[auto_auto] gap-x-4 rounded-lg bg-zinc-900 px-4 py-2 text-left text-xs tabular-nums text-zinc-300">
      {(
        [
          ["Total", seconds(total)],
          ...Object.entries(LABELS).map(([key, label]) => [
            label,
            seconds(times[key as keyof typeof times]),
          ]),
          ["Encoder asked", is_hardware ? "hardware" : "browser's choice"],
          ["Video", `${lines}p, ${codec}, ${(file.size / 1e6).toFixed(0)} MB`],
          ...refusals.map((text) => ["Refused", text]),
        ] as const
      ).map(([label, value]) => (
        <React.Fragment key={label}>
          <dt>{label}</dt>
          <dd className="text-right font-bold text-zinc-50">{value}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
};
