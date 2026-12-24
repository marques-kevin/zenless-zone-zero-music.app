import {
  burning_desires_easy_chart,
  burning_desires_hard_chart,
} from "./burning-desires";
import {
  my_curse_my_fate_easy_chart,
  my_curse_my_fate_hard_chart,
} from "./my-curse-my-fate";
import { original_me_easy_chart, original_me_hard_chart } from "./original-me";
import { pinking_easy_chart, pinking_hard_chart } from "./pinking";
import {
  uniforms_shark_tails_scissors_easy_chart,
  uniforms_shark_tails_scissors_hard_chart,
} from "./uniforms-shark-tails-scissors";
import {
  wonderland_trickery_easy_chart,
  wonderland_trickery_hard_chart,
} from "./wonderland-trickery";
import { Chart, Level } from "../types";

/** Charts of every song, in the order of the selection screen. */
export const CHARTS: Array<Record<Level, Chart>> = [
  { easy: pinking_easy_chart, hard: pinking_hard_chart },
  { easy: burning_desires_easy_chart, hard: burning_desires_hard_chart },
  { easy: my_curse_my_fate_easy_chart, hard: my_curse_my_fate_hard_chart },
  { easy: original_me_easy_chart, hard: original_me_hard_chart },
  {
    easy: uniforms_shark_tails_scissors_easy_chart,
    hard: uniforms_shark_tails_scissors_hard_chart,
  },
  {
    easy: wonderland_trickery_easy_chart,
    hard: wonderland_trickery_hard_chart,
  },
];
