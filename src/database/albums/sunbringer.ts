import { Track } from "@/types/track.type";
import { Albums } from "../albums";
import { Artists } from "../artists";

export const SunbringerTracks: Track[] = [
  {
    title: "Triple Threat - Sunbringer EP | English Lyrics",
    title_id: "triple-threat-sunbringer-ep-english-lyrics",
    source: "/musics/3.4--triple-threat-sunbringer-ep-english-lyrics.mp3",
    duration: 185,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
  {
    title: "Triple Threat - Sunbringer EP (Instrumental Ver.) | English Lyrics",
    title_id: "triple-threat-sunbringer-ep-instrumental-ver-english-lyrics",
    source: "/musics/3.4--triple-threat-sunbringer-ep-instrumental-ver-english-lyrics.mp3",
    duration: 185,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
  {
    title: "Sunbringer Highlight - In the Name of Sunbringer",
    title_id: "sunbringer-highlight-in-the-name-of-sunbringer",
    source: "/musics/3.4--sunbringer-highlight-in-the-name-of-sunbringer.mp3",
    duration: 141,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
].map((track) => ({
  ...track,
  ...Albums["sunbringer"],
}));
