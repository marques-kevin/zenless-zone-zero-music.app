import { createGame, getResult } from "@/lib/two-lanes/engine";
import { applyAction, getSpan, Recording } from "@/lib/two-lanes/recording";
import { Game } from "@/lib/two-lanes/types";
import { Labels, Renderer } from "../canvas/renderer";
import { isHit } from "../hits";
import { Card, drawFrame, Format, FORMATS } from "./frame";

/** The result, at the end of the video. */
const CARD_S = 3;

export type CardLabels = Omit<Card, "result" | "title">;

/** The whole game at once, without its pictures. */
const finish = (recording: Recording) => {
  const { level, actions } = recording;
  const game = createGame(level);
  const hits_s: number[] = [];
  actions.forEach((action) => {
    const is_press = action.type === "press" || action.type === "release";
    const is_loud = isHit(applyAction(game, action));
    if (is_press && is_loud) hits_s.push(action.time_s);
  });
  const result = getResult(game);
  const { from_s, to_s } = getSpan(recording, result.is_over);
  return { hits_s, result, from_s, duration_s: to_s - from_s + CARD_S };
};

export const getDuration = (recording: Recording) =>
  finish(recording).duration_s;

/** Plays a recorded game again, from start to end, picture by picture. */
export class Replay {
  private game: Game;
  private next = 0;
  private renderer: Renderer;
  private context: CanvasRenderingContext2D;
  readonly canvas = document.createElement("canvas");
  private card: Card;
  /** When the sounds of the hits are. */
  readonly hits_s: number[];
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
    const { level } = recording;
    const { hits_s, result, from_s, duration_s } = finish(recording);
    this.hits_s = hits_s;
    this.card = { ...card_labels, title: level.title, result };
    this.from_s = from_s;
    this.duration_s = duration_s;

    this.game = createGame(level);
    const { width, height, game, game_y } = FORMATS[format];
    this.canvas.width = width * ratio;
    this.canvas.height = height * ratio;
    const context = this.canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("No canvas");
    this.context = context;
    const place = { ...game, top: game_y, ratio };
    this.renderer = new Renderer(this.canvas, labels, place);
  }

  /** Always forwards: `at_s` is a time of the video. */
  draw(at_s: number) {
    const time_s = this.from_s + at_s;
    const { actions } = this.recording;
    while (this.next < actions.length && actions[this.next].time_s <= time_s) {
      const events = applyAction(this.game, actions[this.next++]);
      this.renderer.react(this.game, events);
    }
    const card_age_s = at_s - (this.duration_s - CARD_S);
    const { format, ratio, card } = this;
    const drawGame = () => this.renderer.draw(this.game, time_s);
    drawFrame(this.context, { format, ratio, drawGame, card, card_age_s });
  }

  drawResult() {
    this.draw(this.duration_s);
  }
}
