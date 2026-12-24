import { tracks } from "@/database/tracks";
import { Track } from "@/types/track.type";
import { CHARTS } from "./charts";
import { Chart, Level } from "./types";

export type Song = {
  title: string;
  track: Track;
  charts: Record<Level, Chart>;
};

const TITLE_PREFIX = "Rhythm Rave Event Theme - ";

/** The songs of the event. */
export const SONGS: Song[] = CHARTS.flatMap((charts) => {
  const track = tracks.find((t) => t.title_id === charts.hard.title_id);
  if (!track) return [];

  return [{ title: track.title.replace(TITLE_PREFIX, ""), track, charts }];
});
