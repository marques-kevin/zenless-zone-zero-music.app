import { burning_desires_chart } from "./burning-desires";
import { come_alive_chart } from "./come-alive";
import { derailed_order_day_chart } from "./derailed-order-day";
import { derailed_order_night_chart } from "./derailed-order-night";
import { endless_construction_day_chart } from "./endless-construction-day";
import { gatcha_theme_chart } from "./gatcha-theme";
import { hugo_boss_theme_chart } from "./hugo-boss-theme";
import { my_curse_my_fate_chart } from "./my-curse-my-fate";
import { original_me_chart } from "./original-me";
import { pinking_chart } from "./pinking";
import { sixty_percent_daily_chart } from "./sixty-percent-daily";
import { sixty_percent_daily_leisure_chart } from "./sixty-percent-daily-leisure";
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
  // The most liked songs of the site.
  come_alive_chart,
  endless_construction_day_chart,
  sixty_percent_daily_chart,
  hugo_boss_theme_chart,
  derailed_order_night_chart,
  derailed_order_day_chart,
  sixty_percent_daily_leisure_chart,
  gatcha_theme_chart,
];
