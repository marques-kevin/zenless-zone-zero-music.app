import React from "react";
import { Made } from "./make-file";

const LABELS = {
  sound: "Sound",
  draw: "Drawing",
  capture: "Picture capture",
  encoder: "Waiting for the encoder",
  finish: "End of the file",
};

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** Where the time went, to compare devices. Never online, so not translated. */
export const VideoReport: React.FC<Made> = ({ file, report }) => {
  if (!report) return null;
  const { times, total, lines, is_hardware, codec } = report;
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
