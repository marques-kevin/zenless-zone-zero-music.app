import { getAccuracy } from "@/lib/two-lanes/engine";
import { Game } from "@/lib/two-lanes/types";
import { getPop } from "./effects";
import { pose, Poses } from "./panel";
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
/** Same width for every digit, so that a number never trembles. */
const DIGIT_WIDTH = 0.68;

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
  private last_draw_s = NEVER_S;

  reset() {
    this.combo = this.score = this.shown_score = 0;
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
    this.shown_score += (game.score - this.shown_score) * (1 - Math.exp(-elapsed_s / 0.05));
    if (game.score - this.shown_score < 1) this.shown_score = game.score;
  }

  draw(
    context: Context,
    screen: Screen,
    game: Game,
    time_s: number,
    is_still: boolean,
    poses: Poses,
  ) {
    this.follow(game, time_s);
    if (is_still) this.shown_score = game.score;
    const { width, height } = screen;
    const hud_height = getHudHeight(screen);
    const margin = Math.max(14, width * 0.025);
    context.save();
    context.textBaseline = "alphabetic";
    context.lineJoin = "round";

    context.save();
    pose(context, poses.life, { x: width / 2, y: LIFE_Y });
    drawLife(context, screen, game.life);
    context.restore();
    pose(context, poses.ground, { x: width / 2, y: height });
    if (game.is_safe) {
      // The tutorial has no score: its explanations take this place.
    } else if (isPortrait(screen)) {
      const row = hud_height / 2;
      const score_size = Math.min(row * 0.8, (width - 2 * margin) / (SCORE_DIGITS * DIGIT_WIDTH + 0.4));
      const bottom = height - row * 0.18;
      this.drawScore(context, margin, bottom, score_size, time_s, is_still);
      this.drawCombo(context, margin, bottom - row, row * 0.8, time_s, is_still);
      drawAccuracy(context, width - margin, bottom - row, row * 0.42, game);
    } else {
      const bottom = height - hud_height * 0.2;
      const size = Math.min(hud_height * 0.72, width * 0.075);
      this.drawCombo(context, margin, bottom, size, time_s, is_still);
      const score_x = width / 2 - (SCORE_DIGITS * DIGIT_WIDTH * size * 0.86) / 2;
      this.drawScore(context, score_x, bottom, size * 0.86, time_s, is_still);
      drawAccuracy(context, width - margin, bottom, size * 0.56, game);
    }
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
    const digits = String(Math.round(this.shown_score)).padStart(SCORE_DIGITS, "0");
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

  /** On a slanted plate, which fills up until the next milestone. */
  private drawCombo(
    context: Context,
    x: number,
    y: number,
    size: number,
    time_s: number,
    is_still: boolean,
  ) {
    const break_age_s = time_s - this.broken.from_s;
    const is_breaking = break_age_s >= 0 && break_age_s < BREAK_S;
    const party = Math.max(0, 1 - (time_s - this.milestone_s) / MILESTONE_S);
    const is_party = party > 0 && party <= 1;
    const width = size * 2.35;
    const pop = is_still ? 0 : getPop(time_s - this.combo_s);

    context.save();
    context.translate(x, y);
    context.save();
    context.transform(1, 0, SLANT, 1, size * 0.1, 0);
    context.fillStyle = is_breaking ? COLORS.low : COLORS.plate;
    context.fillRect(0, size * 0.08, width, size * 0.12);
    if (!is_breaking) {
      const progress = is_party ? 1 : (this.combo % MILESTONE) / MILESTONE;
      context.fillStyle = is_party ? COLORS.hot : COLORS.fill;
      context.fillRect(0, size * 0.08, width * progress, size * 0.12);
    }
    context.restore();

    if (is_breaking && !is_still) {
      this.drawBreak(context, size, break_age_s / BREAK_S);
    } else {
      const grow = 1 + pop * 0.12 + (is_party && !is_still ? 0.25 * party ** 2 : 0);
      context.scale(grow, grow);
      drawComboText(context, this.combo, size, is_party ? COLORS.hot : COLORS.text);
    }
    context.restore();
  }

  /** The lost combo splits in two halves that fall apart. */
  private drawBreak(context: Context, size: number, t: number) {
    [-1, 1].forEach((half) => {
      context.save();
      context.globalAlpha = 1 - t ** 2;
      context.translate(half * t * size * 0.35, t * t * size * 0.7 - t * size * 0.15);
      context.rotate(half * t * 0.35);
      context.beginPath();
      const top = -size;
      const middle = -size * 0.36;
      // Broken along a crooked line.
      context.moveTo(-size, half < 0 ? top : size * 0.2);
      context.lineTo(-size, middle);
      context.lineTo(size * 0.6, middle - size * 0.14);
      context.lineTo(size * 1.1, middle + size * 0.14);
      context.lineTo(size * 4, middle);
      context.lineTo(size * 4, half < 0 ? top : size * 0.2);
      context.clip();
      drawComboText(context, this.broken.combo, size, COLORS.low);
      context.restore();
    });
  }
}

const setFont = (context: Context, size: number, align: CanvasTextAlign) => {
  context.font = `italic 800 ${size.toFixed(1)}px Lexend, sans-serif`;
  context.textAlign = align;
};

const drawComboText = (
  context: Context,
  combo: number,
  size: number,
  color: string,
) => {
  setFont(context, size * 0.55, "left");
  context.fillStyle = COLORS.fill;
  context.fillText("×", 0, -size * 0.08);
  setFont(context, size, "left");
  context.fillStyle = COLORS.plate;
  context.fillText(String(combo), size * 0.46, size * 0.0);
  context.fillStyle = color;
  context.fillText(String(combo), size * 0.4, -size * 0.06);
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
  const color = accuracy >= 95 ? COLORS.hot : accuracy >= 70 ? COLORS.text : COLORS.low;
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

/** Middle of the life bar. */
const LIFE_Y = 25;

/** A sign that hangs from two cables. */
const drawLife = (context: Context, screen: Screen, life: number) => {
  const width = Math.min(320, screen.width * 0.44);
  const x = (screen.width - width) / 2;
  context.strokeStyle = COLORS.dim;
  context.lineWidth = 3;
  context.beginPath();
  [0.12, 0.88].forEach((t) => {
    context.moveTo(x + width * t, -60);
    context.lineTo(x + width * t, 17);
  });
  context.stroke();
  context.fillStyle = COLORS.dim;
  context.fillRect(x - 7, 13, width + 14, 24);
  context.fillStyle = COLORS.ink;
  context.fillRect(x - 4, 16, width + 8, 18);
  context.fillStyle = life > 30 ? COLORS.fill : COLORS.low;
  context.fillRect(x, 20, (width * life) / 100, 10);
};
