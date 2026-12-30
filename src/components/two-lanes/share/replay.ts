import { createGame, getResult } from "@/lib/two-lanes/engine";
import { getHighlight } from "@/lib/two-lanes/highlight";
import { applyAction, Recording } from "@/lib/two-lanes/recording";
import { Game } from "@/lib/two-lanes/types";
import { Labels, Renderer } from "../canvas/renderer";
import { isHit } from "../hits";
import { Card, drawFrame, GAME_SIZE } from "./frame";

/** The result, over the game that goes on behind. */
const CARD_S = 3;
/** Drawn for nothing before the first picture: the effects need a past. */
const WARM_UP_S = 1;
const STEP_S = 1 / 30;

export type CardLabels = Omit<Card, "result" | "title">;

/** Plays a recorded game again and draws its best moment, picture by picture. */
export class Replay {
  private game: Game;
  private next = 0;
  private renderer: Renderer;
  private stage = document.createElement("canvas");
  private card: Card;
  private highlight: { from_s: number; to_s: number };
  /** When the sounds of the hits are. */
  readonly hits_s: number[] = [];
  readonly from_s: number;
  readonly duration_s: number;

  constructor(
    private recording: Recording,
    /** Of the pictures: 1080 pixels wide with 3. */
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
    this.highlight = getHighlight(finished);
    this.from_s = this.highlight.from_s;
    this.duration_s = this.highlight.to_s - this.from_s + CARD_S;

    this.game = createGame(level);
    this.renderer = new Renderer(this.stage, labels, { ...GAME_SIZE, ratio });
    for (let at_s = -WARM_UP_S; at_s < 0; at_s += STEP_S) this.play(at_s);
  }

  private play(at_s: number) {
    const time_s = this.from_s + at_s;
    const { actions } = this.recording;
    while (this.next < actions.length && actions[this.next].time_s <= time_s) {
      const events = applyAction(this.game, actions[this.next++]);
      this.renderer.react(this.game, events);
    }
    this.renderer.draw(this.game, time_s);
  }

  /** Always forwards: `at_s` is a time of the video. */
  draw(canvas: HTMLCanvasElement, at_s: number) {
    this.play(at_s);
    const card_age_s = at_s - (this.duration_s - CARD_S);
    drawFrame(canvas, this.ratio, this.stage, this.card, card_age_s);
  }

  /** The result alone, over the end of the best moment. */
  drawResult(canvas: HTMLCanvasElement) {
    this.play(this.duration_s - CARD_S);
    drawFrame(canvas, this.ratio, this.stage, this.card, 1);
  }
}
