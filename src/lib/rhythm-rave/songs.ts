import { tracks } from "@/database/tracks";
import { Track } from "@/types/track.type";
import { pinking_easy_chart, pinking_hard_chart } from "./charts/pinking";
import { Chart, Level } from "./types";

export type Song = {
  title: string;
  track: Track;
  /** null as long as the charts are not written: the song can't be played. */
  charts: Record<Level, Chart> | null;
};

export type PlayableSong = Song & { charts: Record<Level, Chart> };

const TITLE_PREFIX = "Rhythm Rave Event Theme - ";

const CHARTS: Array<Record<Level, Chart>> = [
  { easy: pinking_easy_chart, hard: pinking_hard_chart },
];

/** The songs of the event. The ones that can be played come first. */
export const SONGS: Song[] = tracks
  .filter((track) => track.title.startsWith(TITLE_PREFIX))
  .map((track) => ({
    title: track.title.slice(TITLE_PREFIX.length),
    track,
    charts: CHARTS.find(({ hard }) => hard.title_id === track.title_id) ?? null,
  }))
  .sort((a, b) => Number(!!b.charts) - Number(!!a.charts));

export const PLAYABLE_SONGS = SONGS.filter(
  (song): song is PlayableSong => song.charts !== null
);
