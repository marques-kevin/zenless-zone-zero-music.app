import { Recording } from "@/lib/two-lanes/recording";
import { Labels } from "../canvas/renderer";
import { Format, FORMATS } from "./frame";
import { CardLabels, Replay } from "./replay";

/** The result as a picture, for the browsers that can't make a video. */
export const makePicture = (
  recording: Recording,
  format: Format,
  labels: Labels,
  card_labels: CardLabels,
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  const [ratio] = FORMATS[format].ratios;
  const replay = new Replay(recording, format, ratio, labels, card_labels);
  replay.drawResult(canvas);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Empty picture"))),
      "image/png",
    ),
  );
};
