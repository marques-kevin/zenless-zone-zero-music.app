import { createGame, getResult } from "@/lib/two-lanes/engine";
import { applyAction, getSpan, Recording } from "@/lib/two-lanes/recording";
import { Game } from "@/lib/two-lanes/types";
import { Labels, Renderer } from "../canvas/renderer";
import { isHit } from "../hits";
import { Card, drawFrame, Format, FORMATS } from "./frame";

/** The result, at the end of the video. */
const CARD_S = 3;

export type CardLabels = Omit<Card, "result" | "title">;

/** Plays a recorded game again, from start to end, picture by picture. */
export class Replay {
  private game: Game;
  private next = 0;
  private renderer: Renderer;
  private stage = document.createElement("canvas");
  private card: Card;
  /** When the sounds of the hits are. */
  readonly hits_s: number[] = [];
  /** Time of the level at the start of the video. */
  readonly from_s: number;
  readonly duration_s: number;

  constructor(
    private recording: Recording,
    private format: Format,
    /** Of the pictures, in pixels for a unit of the format. */
    private ratio: number,
    labels: Labels,
    card_labels: CardLabels,
  ) {
    const { level, actions } = recording;
    const finished = createGame(level);
    actions.forEach((action) => {
      const is_press = action.type === "press" || action.type === "release";
      const is_loud = isHit(applyAction(finished, action));
      if (is_press && is_loud) this.hits_s.push(action.time_s);
    });
    const result = getResult(finished);
    this.card = { ...card_labels, title: level.title, result };
    const { from_s, to_s } = getSpan(recording, result.is_over);
    this.from_s = from_s;
    this.duration_s = to_s - from_s + CARD_S;

    this.game = createGame(level);
    const { game } = FORMATS[format];
    this.renderer = new Renderer(this.stage, labels, { ...game, ratio });
  }

  /** Always forwards: `at_s` is a time of the video. */
  draw(canvas: HTMLCanvasElement, at_s: number) {
    const time_s = this.from_s + at_s;
    const { actions } = this.recording;
    while (this.next < actions.length && actions[this.next].time_s <= time_s) {
      const events = applyAction(this.game, actions[this.next++]);
      this.renderer.react(this.game, events);
    }
    this.renderer.draw(this.game, time_s);
    const card_age_s = at_s - (this.duration_s - CARD_S);
    const { format, ratio, stage, card } = this;
    drawFrame(canvas, { format, ratio, game: stage, card, card_age_s });
  }

  drawResult(canvas: HTMLCanvasElement) {
    this.draw(canvas, this.duration_s);
  }
}
