import { burning_desires_chart } from "./burning-desires";
import { my_curse_my_fate_chart } from "./my-curse-my-fate";
import { original_me_chart } from "./original-me";
import { pinking_chart } from "./pinking";
import { uniforms_shark_tails_scissors_chart } from "./uniforms-shark-tails-scissors";
import { wonderland_trickery_chart } from "./wonderland-trickery";
import { Chart } from "../types";

/** Chart of every song, in the order of the selection screen. */
export const CHARTS: Chart[] = [
  pinking_chart,
  burning_desires_chart,
  my_curse_my_fate_chart,
  original_me_chart,
  uniforms_shark_tails_scissors_chart,
  wonderland_trickery_chart,
];
