import { getAccuracy } from "../../../lib/two-lanes/engine";
import { Game } from "@/lib/two-lanes/types";
import { getPop } from "./effects";
import { drawHeart, getHeartPlace } from "./heart";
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

/** Left for the "×", in sizes of the combo. */
const COMBO_INDENT = 0.4;
/** Between two statistics, in sizes of the combo. */
const GAP = 0.7;

type Box = { x: number; y: number; size: number; width: number };

/**
 * Where the statistics are: together in the middle, always at the same place,
 * with room for the longest ones. `measure` gives the width of a text of size 1,
 * as it depends on the font.
 */
export const getStatsLayout = (
  screen: Screen,
  measure: (text: string) => number,
): { combo: Box; score: Box; accuracy: Box } => {
  const { width, height } = screen;
  const hud_height = getHudHeight(screen);
  const combo_ratio = COMBO_INDENT + measure("000");
  const accuracy_ratio = measure("100.0%");
  const score_ratio = SCORE_DIGITS * DIGIT_WIDTH;

  if (isPortrait(screen)) {
    const row = hud_height / 2;
    const y = height - row * 0.18;
    const line = combo_ratio + GAP + 0.525 * accuracy_ratio;
    const size = Math.min(
      row * 0.8,
      (width * 0.92) / Math.max(line, score_ratio),
    );
    const x = (width - line * size) / 2;
    const combo = { x, y: y - row, size, width: combo_ratio * size };
    const score_width = score_ratio * size;
    return {
      combo,
      score: { x: (width - score_width) / 2, y, size, width: score_width },
      accuracy: {
        x: x + combo.width + GAP * size,
        y: y - row,
        size: 0.525 * size,
        width: 0.525 * accuracy_ratio * size,
      },
    };
  }

  const y = height - hud_height * 0.2;
  const size = Math.min(hud_height * 0.72, width * 0.075);
  const score_width = score_ratio * size * 0.86;
  // The score stays right in the middle, under the hero.
  const x = (width - score_width) / 2;
  const combo_width = combo_ratio * size;
  return {
    combo: { x: x - GAP * size - combo_width, y, size, width: combo_width },
    score: { x, y, size: size * 0.86, width: score_width },
    accuracy: {
      x: x + score_width + GAP * size,
      y,
      size: size * 0.56,
      width: accuracy_ratio * size * 0.56,
    },
  };
};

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

  draw(
    context: Context,
    screen: Screen,
    game: Game,
    time_s: number,
    is_still: boolean,
    pulse: number,
  ) {
    this.follow(game, time_s);
    if (is_still) this.shown_score = game.score;
    context.save();
    context.textBaseline = "alphabetic";
    context.lineJoin = "round";
    drawHeart(context, getHeartPlace(screen), {
      life: is_still ? game.life : this.shown_life,
      time_s,
      pulse: is_still ? 0 : pulse,
      hurt_age_s: is_still ? NEVER_S : time_s - this.hurt_s,
    });
    // The tutorial has no score: its explanations take this place.
    if (!game.is_safe) {
      const { combo, score, accuracy } = getStatsLayout(screen, (text) => {
        setFont(context, 100, "left");
        return context.measureText(text).width / 100;
      });
      this.drawCombo(context, combo.x, combo.y, combo.size, time_s, is_still);
      this.drawScore(context, score.x, score.y, score.size, time_s, is_still);
      const right = accuracy.x + accuracy.width;
      drawAccuracy(context, right, accuracy.y, accuracy.size, game);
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
      const grow =
        1 + pop * 0.12 + (is_party && !is_still ? 0.25 * party ** 2 : 0);
      // From its middle: it keeps its distance with the score.
      setFont(context, size, "left");
      const text_width = context.measureText(String(this.combo)).width;
      const middle = size * COMBO_INDENT + text_width / 2;
      context.translate(middle, 0);
      context.scale(grow, grow);
      context.translate(-middle, 0);
      drawComboText(
        context,
        this.combo,
        size,
        is_party ? COLORS.hot : COLORS.text,
      );
    }
    context.restore();
  }

  /** The lost combo splits in two halves that fall apart. */
  private drawBreak(context: Context, size: number, t: number) {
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
  context.fillText(String(combo), size * COMBO_INDENT, -size * 0.06);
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
