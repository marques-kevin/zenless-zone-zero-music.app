import { getAccuracy } from "../../../lib/two-lanes/engine";
import { Game } from "@/lib/two-lanes/types";
import { getPop } from "./effects";
import { drawHeart } from "./heart";
import { getHudHeight, isPortrait, Screen } from "./stage";

const COLORS = {
  ink: "#07090f",
  plate: "#0e4f52",
  fill: "#19c4b4",
  text: "#f4f1e6",
  dim: "#3d4763",
  hot: "#ffe45c",
  low: "#f0504f",
};

/** The combo celebrates each time it passes a multiple of this. */
export const MILESTONE = 25;
const MILESTONE_S = 0.6;
const BREAK_S = 0.55;
/** A shorter combo is not worth a break. */
const MIN_BREAK = 5;
const NEVER_S = -99;
const SLANT = -0.2;
const SCORE_DIGITS = 7;
/** Compared to the digits of the score, like the space in between. */
const ACCURACY_SIZE = 0.6;
const STATS_GAP = 0.6;
/** Same width for every digit, so that a number never trembles. */
const DIGIT_WIDTH = 0.68;

/**
 * In units of the world, from halfway between the lanes: clear of the strike
 * circles, of the hero on the bottom lane and of a series in front of it.
 */
export const NEAR = {
  heart_y: -32,
  heart_size: 48,
  /** Bottom of the digits. */
  combo_y: 46,
  combo_size: 62,
  line_y: 52,
  line_height: 5,
  width: 118,
  /** Away from the side that the camera frames, and from its impacts. */
  shift: 24,
};

type Context = CanvasRenderingContext2D;

export const getMilestone = (from: number, to: number) =>
  Math.floor(to / MILESTONE) > Math.floor(from / MILESTONE);

export class Hud {
  private combo = 0;
  private combo_s = NEVER_S;
  private milestone_s = NEVER_S;
  private broken = { combo: 0, from_s: NEVER_S };
  private score = 0;
  private score_s = NEVER_S;
  private shown_score = 0;
  private life: number | null = null;
  private shown_life = 100;
  private hurt_s = NEVER_S;
  private last_draw_s = NEVER_S;

  reset() {
    this.combo = this.score = this.shown_score = 0;
    this.life = null;
    this.hurt_s = NEVER_S;
    this.combo_s = this.milestone_s = this.score_s = NEVER_S;
    this.last_draw_s = NEVER_S;
    this.broken = { combo: 0, from_s: NEVER_S };
  }

  /** Compares the game with the last picture, to know what has to move. */
  private follow(game: Game, time_s: number) {
    if (game.combo > this.combo) {
      this.combo_s = time_s;
      if (getMilestone(this.combo, game.combo)) this.milestone_s = time_s;
    }
    if (game.combo < this.combo && this.combo >= MIN_BREAK) {
      this.broken = { combo: this.combo, from_s: time_s };
    }
    this.combo = game.combo;
    if (game.score > this.score) this.score_s = time_s;
    this.score = game.score;

    const elapsed_s = Math.max(0, Math.min(0.1, time_s - this.last_draw_s));
    this.last_draw_s = time_s;
    this.shown_score +=
      (game.score - this.shown_score) * (1 - Math.exp(-elapsed_s / 0.05));
    if (this.life === null) this.shown_life = game.life;
    else if (game.life < this.life) this.hurt_s = time_s;
    this.life = game.life;
    this.shown_life +=
      (game.life - this.shown_life) * (1 - Math.exp(-elapsed_s / 0.07));
    if (game.score - this.shown_score < 1) this.shown_score = game.score;
  }

  /** The score and the accuracy: small, together, under the street. */
  draw(
    context: Context,
    screen: Screen,
    game: Game,
    time_s: number,
    is_still: boolean,
  ) {
    this.follow(game, time_s);
    if (is_still) this.shown_score = game.score;
    // The tutorial has no score: its explanations take this place.
    if (game.is_safe) return;
    const { width, height } = screen;
    const hud_height = getHudHeight(screen);
    const is_portrait = isPortrait(screen);
    context.save();
    // Measured, as it depends on the font, with the longest accuracy.
    setFont(context, 100, "left");
    const accuracy_ratio =
      (context.measureText("100.0%").width / 100) * ACCURACY_SIZE;
    const ratio = SCORE_DIGITS * DIGIT_WIDTH + STATS_GAP + accuracy_ratio;
    const size = Math.min(
      is_portrait ? 40 : hud_height * 0.5,
      (width * 0.9) / ratio,
    );
    // At the top of the band when it is a tall one, near the lanes.
    const y = is_portrait
      ? height - hud_height * 0.9 + size * 1.7
      : height - hud_height * 0.28;
    const left = (width - ratio * size) / 2;
    const right = left + ratio * size;
    context.textBaseline = "alphabetic";
    context.lineJoin = "round";
    this.drawScore(context, left, y, size, time_s, is_still);
    drawAccuracy(context, right, y, size * ACCURACY_SIZE, game);
    context.restore();
  }

  /**
   * The life and the combo, where the player looks: between the lanes, next to
   * the hero. They follow it, and never grow with the camera.
   */
  drawNear(
    context: Context,
    place: { x: number; y: number; unit: number },
    game: Game,
    time_s: number,
    pulse: number,
    is_still: boolean,
  ) {
    context.save();
    context.translate(place.x, place.y);
    context.scale(place.unit, place.unit);
    context.textBaseline = "alphabetic";
    context.lineJoin = "round";
    drawHeart(
      context,
      { x: 0, y: NEAR.heart_y, size: NEAR.heart_size },
      {
        life: is_still ? game.life : this.shown_life,
        time_s,
        pulse: is_still ? 0 : pulse,
        hurt_age_s: is_still ? NEVER_S : time_s - this.hurt_s,
      },
    );
    if (!game.is_safe) this.drawCombo(context, time_s, is_still);
    context.restore();
  }

  private drawScore(
    context: Context,
    x: number,
    y: number,
    size: number,
    time_s: number,
    is_still: boolean,
  ) {
    const digits = String(Math.round(this.shown_score)).padStart(
      SCORE_DIGITS,
      "0",
    );
    const first = digits.search(/[1-9]/);
    const jump = is_still ? 0 : getPop(time_s - this.score_s);
    context.save();
    context.translate(x, y);
    setFont(context, size, "center");
    [...digits].forEach((digit, i) => {
      const is_lit = first >= 0 && i >= first;
      // The digits jump one after the other, the last one the highest.
      const lift = is_lit ? jump * size * 0.03 * (i + 1) : 0;
      const digit_x = (i + 0.5) * DIGIT_WIDTH * size;
      if (is_lit) {
        context.fillStyle = COLORS.plate;
        context.fillText(digit, digit_x + size * 0.06, size * 0.06);
      }
      context.fillStyle = is_lit ? COLORS.text : COLORS.dim;
      if (is_lit && jump > 0.4) context.fillStyle = COLORS.hot;
      context.fillText(digit, digit_x, -lift);
    });
    context.restore();
  }

  /** Over a line, which fills up until the next milestone. */
  private drawCombo(context: Context, time_s: number, is_still: boolean) {
    const break_age_s = time_s - this.broken.from_s;
    const is_breaking = break_age_s >= 0 && break_age_s < BREAK_S;
    if (!this.combo && !is_breaking) return;
    const party = Math.max(0, 1 - (time_s - this.milestone_s) / MILESTONE_S);
    const is_party = party > 0 && party <= 1;
    const pop = is_still ? 0 : getPop(time_s - this.combo_s);
    const { line_y, line_height, width } = NEAR;

    context.save();
    context.transform(1, 0, SLANT, 1, -SLANT * line_y, 0);
    context.fillStyle = is_breaking ? COLORS.low : COLORS.plate;
    context.fillRect(-width / 2, line_y, width, line_height);
    if (!is_breaking) {
      const progress = is_party ? 1 : (this.combo % MILESTONE) / MILESTONE;
      context.fillStyle = is_party ? COLORS.hot : COLORS.fill;
      context.fillRect(-width / 2, line_y, width * progress, line_height);
    }
    context.restore();

    context.translate(0, NEAR.combo_y);
    if (is_breaking && !is_still) {
      this.drawBreak(context, break_age_s / BREAK_S);
    } else if (this.combo) {
      const cheer = is_party && !is_still ? 0.15 * party ** 2 : 0;
      const grow = 1 + pop * 0.1 + cheer;
      context.scale(grow, grow);
      drawComboText(context, this.combo, is_party ? COLORS.hot : COLORS.text);
    }
  }

  /** The lost combo splits in two halves that fall apart. */
  private drawBreak(context: Context, t: number) {
    const size = NEAR.combo_size;
    [-1, 1].forEach((half) => {
      context.save();
      context.globalAlpha = 1 - t ** 2;
      context.translate(
        half * t * size * 0.35,
        t * t * size * 0.7 - t * size * 0.15,
      );
      context.rotate(half * t * 0.35);
      context.beginPath();
      const top = -size;
      const middle = -size * 0.36;
      // Broken along a crooked line.
      context.moveTo(-size * 2, half < 0 ? top : size * 0.2);
      context.lineTo(-size * 2, middle);
      context.lineTo(-size * 0.4, middle - size * 0.14);
      context.lineTo(size * 0.3, middle + size * 0.14);
      context.lineTo(size * 2, middle);
      context.lineTo(size * 2, half < 0 ? top : size * 0.2);
      context.clip();
      drawComboText(context, this.broken.combo, COLORS.low);
      context.restore();
    });
  }
}

const setFont = (context: Context, size: number, align: CanvasTextAlign) => {
  context.font = `italic 800 ${size.toFixed(1)}px Lexend, sans-serif`;
  context.textAlign = align;
};

const drawComboText = (context: Context, combo: number, color: string) => {
  const text = String(combo);
  const size = Math.min(
    NEAR.combo_size,
    NEAR.width / (text.length * DIGIT_WIDTH),
  );
  setFont(context, size, "center");
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 8;
  context.strokeText(text, 0, 0);
  context.fillStyle = COLORS.plate;
  context.fillText(text, size * 0.06, size * 0.06);
  context.fillStyle = color;
  context.fillText(text, 0, 0);
};

/** Ten slanted ticks under the number: it reads at a glance. */
const drawAccuracy = (
  context: Context,
  right: number,
  y: number,
  size: number,
  game: Game,
) => {
  const accuracy = getAccuracy(game);
  const color =
    accuracy >= 95 ? COLORS.hot : accuracy >= 70 ? COLORS.text : COLORS.low;
  setFont(context, size, "right");
  context.fillStyle = color;
  context.fillText(`${accuracy.toFixed(1)}%`, right, y - size * 0.12);
  const step = size * 0.34;
  context.save();
  context.transform(1, 0, SLANT, 1, right - step * 10, y);
  for (let i = 0; i < 10; i++) {
    context.fillStyle = accuracy >= (i + 1) * 10 - 5 ? color : COLORS.dim;
    context.fillRect(i * step, size * 0.14, step * 0.68, size * 0.2);
  }
  context.restore();
};
