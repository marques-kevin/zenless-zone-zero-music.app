import { Recording } from "@/lib/two-lanes/recording";
import { Labels } from "../canvas/renderer";
import { CardLabels, Replay } from "./replay";

/** The result as a picture, for the browsers that can't make a video. */
export const makePicture = (
  recording: Recording,
  labels: Labels,
  card_labels: CardLabels,
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  new Replay(recording, 3, labels, card_labels).drawResult(canvas);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Empty picture"))),
      "image/png",
    ),
  );
};
