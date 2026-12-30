import React, { useEffect, useRef, useState } from "react";
import { DownloadIcon, Share2Icon } from "lucide-react";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { Recording } from "@/lib/two-lanes/recording";
import { Labels } from "../canvas/renderer";
import { makePicture } from "./make-picture";

type State =
  | { step: "idle" | "error" }
  | { step: "making"; progress: number }
  | { step: "ready"; file: File; can_share: boolean };

const download = (file: File) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  // Safari reads it a little after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

const createFile = (blob: Blob) =>
  new File(
    [blob],
    blob.type === "video/mp4" ? "two-lanes.mp4" : "two-lanes.png",
    {
      type: blob.type,
    },
  );

/** Makes the video of a finished game when asked, then shares or saves it. */
export const ShareButtons: React.FC<{
  recording: Recording;
  song: AudioBuffer;
  labels: Labels;
  button_class: string;
}> = ({ recording, song, labels, button_class }) => {
  const intl = useIntl();
  const [state, setState] = useState<State>({ step: "idle" });
  const controller_ref = useRef<AbortController | null>(null);
  useEffect(() => () => controller_ref.current?.abort(), []);

  const make = async () => {
    const controller = new AbortController();
    controller_ref.current = controller;
    const { signal } = controller;
    const read = (id: string) => intl.formatMessage({ id });
    const card_labels = {
      score: read("two-lanes/score"),
      accuracy: read("two-lanes/accuracy"),
      combo: read("two-lanes/combo"),
    };
    setState({ step: "making", progress: 0 });

    let blob: Blob | null = null;
    try {
      await document.fonts.load("italic 800 20px Lexend").catch(() => {});
      // Loaded on demand: most games are never shared.
      const { makeVideo } = await import("./make-video");
      blob = await makeVideo({
        recording,
        song,
        labels,
        card_labels,
        signal,
        onProgress: (progress) => setState({ step: "making", progress }),
      });
    } catch (error) {
      if (!signal.aborted) console.error(error);
    }
    if (signal.aborted) return;
    try {
      blob ??= await makePicture(recording, labels, card_labels);
    } catch (error) {
      console.error(error);
    }
    if (signal.aborted) return;
    if (!blob) return setState({ step: "error" });
    const file = createFile(blob);
    const can_share = !!navigator.canShare?.({ files: [file] });
    setState({ step: "ready", file, can_share });
  };

  const share = (file: File) =>
    navigator.share({ files: [file] }).catch((error) => {
      // Closing the menu is not a failure. The download stays there otherwise.
      if (error.name !== "AbortError") console.error(error);
    });

  if (state.step === "ready") {
    const { file, can_share } = state;
    return (
      <div className="flex flex-col items-center gap-2">
        {file.type !== "video/mp4" && (
          <p role="status" dir="auto" className="text-sm text-zinc-300">
            <FormattedMessage id="two-lanes/share/picture-only" />
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          {can_share && (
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
        </div>
      </div>
    );
  }

  const is_making = state.step === "making";
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        // Not `disabled`, which would drop the focus.
        aria-disabled={is_making}
        onClick={() => !is_making && make()}
        className={button_class}
      >
        <Share2Icon className="h-4 w-4 shrink-0" />
        {is_making ? (
          <span className="tabular-nums">
            <FormattedMessage
              id="two-lanes/share/making"
              values={{ percent: Math.round(state.progress * 100) }}
            />
          </span>
        ) : (
          <FormattedMessage id="two-lanes/share/make" />
        )}
      </button>
      {state.step === "error" && (
        <p role="alert" dir="auto" className="text-sm font-bold text-red-400">
          <FormattedMessage id="two-lanes/share/error" />
        </p>
      )}
    </div>
  );
};
