import { Track } from "@/types/track.type";
import { Albums } from "../albums";
import { Artists } from "../artists";

export const RobinTracks: Track[] = [
  {
    title: "Robin's W-Engine Song - Hope Is the Thing With Feathers",
    title_id: "robin-s-w-engine-song-hope-is-the-thing-with-feathers",
    source: "/musics/3.4--robin-s-w-engine-song-hope-is-the-thing-with-feathers.mp3",
    duration: 91,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
  {
    title: "Robin Idle Song Loop - Sway to My Beat in Cosmos",
    title_id: "robin-idle-song-loop-sway-to-my-beat-in-cosmos",
    source: "/musics/3.4--robin-idle-song-loop-sway-to-my-beat-in-cosmos.mp3",
    duration: 156,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
  {
    title: "Lost in a Theatrical Dream Event - Robin Filming Theme",
    title_id: "lost-in-a-theatrical-dream-event-robin-filming-theme",
    source: "/musics/3.4--lost-in-a-theatrical-dream-event-robin-filming-theme.mp3",
    duration: 240,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
  {
    title: "Robin Demo Theme - Astra Yao x Robin Song",
    title_id: "robin-demo-theme-astra-yao-x-robin-song",
    source: "/musics/3.4--robin-demo-theme-astra-yao-x-robin-song.mp3",
    duration: 79,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
].map((track) => ({
  ...track,
  ...Albums["robin"],
}));
