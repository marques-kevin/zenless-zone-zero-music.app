import { Track } from "@/types/track.type";
import { Albums } from "../albums";
import { Artists } from "../artists";

export const SeverianTracks: Track[] = [
  {
    title: "Severian Intro Theme (Visitor Traveling by Airship)",
    title_id: "severian-intro-theme-visitor-traveling-by-airship",
    source: "/musics/3.3--severian-intro-theme-visitor-traveling-by-airship.mp3",
    duration: 40,
    created_at: new Date("2026-10-21"),
    ...Artists["3.3"],
  },
  {
    title: "Gambit - Severian EP (Full Ver.) | English Lyrics",
    title_id: "gambit-severian-ep-full-ver-english-lyrics",
    source: "/musics/3.3--gambit-severian-ep-full-ver-english-lyrics.mp3",
    duration: 225,
    created_at: new Date("2026-10-21"),
    ...Artists["3.3"],
  },
  {
    title: "Gambit - Severian EP (Instrumental Ver.) | English Lyrics",
    title_id: "gambit-severian-ep-instrumental-ver-english-lyrics",
    source: "/musics/3.3--gambit-severian-ep-instrumental-ver-english-lyrics.mp3",
    duration: 225,
    created_at: new Date("2026-10-21"),
    ...Artists["3.3"],
  },
].map((track) => ({
  ...track,
  ...Albums["severian"],
}));
