import React, { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
  DownloadIcon,
  RectangleHorizontalIcon,
  RectangleVerticalIcon,
  Share2Icon,
  XIcon,
} from "lucide-react";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { Recording } from "@/lib/two-lanes/recording";
import { Labels } from "../canvas/renderer";
import { Format } from "./frame";
import { Made, makeFile } from "./make-file";
import { VideoReport } from "./video-report";

const FORMAT_ICONS = [
  ["portrait", RectangleVerticalIcon],
  ["landscape", RectangleHorizontalIcon],
] as const;

const download = (file: File) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  // Safari reads it a little after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

const share = (file: File) =>
  navigator.share({ files: [file] }).catch((error) => {
    // Closing the menu is not a failure. The download stays there otherwise.
    if (error.name !== "AbortError") console.error(error);
  });

/** Makes the video of a finished game when asked, then shares or saves it. */
export const ShareButtons: React.FC<{
  recording: Recording;
  song: AudioBuffer;
  labels: Labels;
  button_class: string;
}> = ({ recording, song, labels, button_class }) => {
  const intl = useIntl();
  const [format, setFormat] = useState<Format>("portrait");
  /** Kept, to go from one format to the other without waiting again. */
  const [made, setMade] = useState<Partial<Record<Format, Made>>>({});
  /** From 0 to 1, null when nothing is being made. */
  const [progress, setProgress] = useState<number | null>(null);
  const [has_failed, setHasFailed] = useState(false);
  const controller_ref = useRef<AbortController | null>(null);
  useEffect(() => () => controller_ref.current?.abort(), []);

  const make = async () => {
    const controller = new AbortController();
    controller_ref.current = controller;
    const { signal } = controller;
    const read = (id: string) => intl.formatMessage({ id });
    setHasFailed(false);
    setProgress(0);
    try {
      const result = await makeFile({
        recording,
        song,
        format,
        labels,
        card_labels: {
          score: read("two-lanes/score"),
          accuracy: read("two-lanes/accuracy"),
          combo: read("two-lanes/combo"),
        },
        signal,
        onProgress: (value) => !signal.aborted && setProgress(value),
      });
      if (signal.aborted) return;
      setMade((others) => ({ ...others, [format]: result }));
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      setHasFailed(true);
    }
    setProgress(null);
  };

  const cancel = () => {
    controller_ref.current?.abort();
    setProgress(null);
  };

  const file = made[format]?.file;
  const is_making = progress !== null;
  return (
    <div className="flex flex-col items-center gap-3 [@media(max-height:500px)]:gap-2">
      <fieldset
        disabled={is_making}
        className="flex rounded-full border-2 border-zinc-700 bg-zinc-950 p-0.5 text-sm font-bold disabled:opacity-60"
      >
        <legend className="sr-only">
          <FormattedMessage id="two-lanes/share/format" />
        </legend>
        {FORMAT_ICONS.map(([id, Icon]) => (
          <label
            key={id}
            className={clsx(
              "flex min-h-[2.5rem] cursor-pointer items-center gap-2 rounded-full px-4 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-white",
              id === format ? "bg-zinc-50 text-zinc-950" : "text-zinc-300",
            )}
          >
            <input
              type="radio"
              name="two-lanes-format"
              value={id}
              checked={id === format}
              onChange={() => setFormat(id)}
              className="sr-only"
            />
            <Icon className="h-4 w-4 shrink-0" />
            <FormattedMessage id={`two-lanes/share/${id}`} />
          </label>
        ))}
      </fieldset>

      {file && file.type !== "video/mp4" && (
        <p role="status" dir="auto" className="text-sm text-zinc-300">
          <FormattedMessage id="two-lanes/share/picture-only" />
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {is_making ? (
          <>
            <div
              role="progressbar"
              aria-valuenow={Math.round(progress * 100)}
              className={clsx(button_class, "relative overflow-hidden")}
            >
              <div
                className="absolute inset-y-0 left-0 bg-teal-700"
                style={{ width: `${progress * 100}%` }}
              />
              <span dir="auto" className="relative tabular-nums">
                <FormattedMessage
                  id="two-lanes/share/making"
                  values={{ percent: Math.round(progress * 100) }}
                />
              </span>
            </div>
            <button type="button" onClick={cancel} className={button_class}>
              <XIcon className="h-4 w-4 shrink-0" />
              <FormattedMessage id="two-lanes/share/cancel" />
            </button>
          </>
        ) : file ? (
          <>
            {navigator.canShare?.({ files: [file] }) && (
              <button
                type="button"
                onClick={() => share(file)}
                className={button_class}
              >
                <Share2Icon className="h-4 w-4 shrink-0" />
                <FormattedMessage id="two-lanes/share/share" />
              </button>
            )}
            <button
              type="button"
              onClick={() => download(file)}
              className={button_class}
            >
              <DownloadIcon className="h-4 w-4 shrink-0" />
              <FormattedMessage id="two-lanes/share/download" />
            </button>
          </>
        ) : (
          <button type="button" onClick={make} className={button_class}>
            <Share2Icon className="h-4 w-4 shrink-0" />
            <FormattedMessage id="two-lanes/share/make" />
          </button>
        )}
      </div>
      {process.env.NODE_ENV !== "production" && made[format] && (
        <VideoReport {...made[format]} format={format} />
      )}
      {has_failed && (
        <p role="alert" dir="auto" className="text-sm font-bold text-red-400">
          <FormattedMessage id="two-lanes/share/error" />
        </p>
      )}
    </div>
  );
};
