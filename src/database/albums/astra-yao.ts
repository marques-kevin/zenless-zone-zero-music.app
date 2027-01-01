import { Track } from "@/types/track.type";
import { Albums } from "../albums";
import { Artists } from "../artists";

export const AstraYaoTracks: Track[] = [
  {
    title: "Original Me",
    title_id: "original-me",
    source: "/musics/original-me.mp3",
    duration: 60 * 3 + 43,
    created_at: new Date("2025-02-08"),
    ...Artists["1.5"],
  },
  {
    title: "Ridus Holidays",
    title_id: "astra-yao--ridu-holidays",
    source: "/musics/astra-yao--ridu-holidays.mp3",
    duration: 60 * 4 + 31,
    created_at: new Date("2025-02-08"),
    ...Artists["1.5"],
  },
  {
    title: "Shining",
    title_id: "shining",
    source: "/musics/1.5--shining.mp3",
    duration: 233,
    created_at: new Date("2026-01-02"),
    ...Artists["1.5"],
  },
  {
    title: "Wonderland Reverie",
    title_id: "wonderland-reverie",
    source: "/musics/1.5--wonderland-reverie.mp3",
    duration: 173,
    created_at: new Date("2026-12-12"),
    ...Artists["1.5"],
  },
  {
    title: "Original Me (1st Take Ver.)",
    title_id: "original-me-1st-take-ver",
    source: "/musics/1.5--original-me-1st-take-ver.mp3",
    duration: 224,
    created_at: new Date("2026-12-12"),
    ...Artists["1.5"],
  },
  {
    title: "The Heartbeat - Astra Yao EP",
    title_id: "the-heartbeat-astra-yao-ep",
    source: "/musics/3.4--the-heartbeat-astra-yao-ep.mp3",
    duration: 230,
    created_at: new Date("2027-01-01"),
    ...Artists["3.4"],
  },
  {
    title: "The Heartbeat (Instrumental) - Astra Yao EP",
    title_id: "the-heartbeat-instrumental-astra-yao-ep",
    source: "/musics/3.4--the-heartbeat-instrumental-astra-yao-ep.mp3",
    duration: 231,
    created_at: new Date("2027-01-01"),
    ...Artists["3.4"],
  },
].map((track) => ({
  ...track,
  ...Albums["astra-yao"],
}));
