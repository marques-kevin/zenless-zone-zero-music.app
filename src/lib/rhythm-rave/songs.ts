import { tracks } from "@/database/tracks";
import { Track } from "@/types/track.type";
import { CHARTS } from "./charts";
import { Chart } from "./types";

export type Song = {
  title: string;
  track: Track;
  chart: Chart;
};

const TITLE_PREFIX = "Rhythm Rave Event Theme - ";

/** The songs of the event, then the most liked ones of the site. */
export const SONGS: Song[] = CHARTS.flatMap((chart) => {
  const track = tracks.find((t) => t.title_id === chart.title_id);
  if (!track) return [];

  return [{ title: track.title.replace(TITLE_PREFIX, ""), track, chart }];
});
