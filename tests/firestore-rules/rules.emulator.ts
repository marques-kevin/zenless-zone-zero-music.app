import admin from "firebase-admin";
import { initializeApp } from "firebase/app";
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  runTransaction,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AskMusicsRepositoryFirebase } from "@/repositories/ask-musics.repository.firebase";
import { AuthRepositoryFirebase } from "@/repositories/auth.repository.firebase";
import { LadderRepositoryFirebase } from "@/repositories/ladder.repository.firebase";
import { LikesRepositoryFirebase } from "@/repositories/likes.repository.firebase";
import { PlaylistsRepositoryFirebase } from "@/repositories/playlists.repository.firebase";
import { RhythmRaveRepositoryFirebase } from "@/repositories/rhythm-rave.repository.firebase";
import { CHARTS } from "@/lib/rhythm-rave/charts";
import { getDefaultPlayerName } from "@/lib/rhythm-rave/player-name";
import { FirebaseService } from "@/services/firebase.service";
import { Track } from "@/types/track.type";
import { encode_url_as_firestore_doc_id } from "@/utils/youtube-url";

const PROJECT_ID = "demo-zzz";
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
if (!emulator) throw new Error("Run these tests with `yarn test:rules`");

setLogLevel("silent");
vi.spyOn(console, "error").mockImplementation(() => {});

/** The app's own repositories, connected as `uid`, or signed out. */
const connectAs = (uid: string | null) => {
  const app = initializeApp({ projectId: PROJECT_ID }, uid ?? "signed-out");
  const db = getFirestore(app);
  const [host, port] = emulator.split(":");
  connectFirestoreEmulator(
    db,
    host,
    Number(port),
    uid ? { mockUserToken: { sub: uid } } : {},
  );
  const service = { getInstance: () => app } as unknown as FirebaseService;

  return {
    db,
    auth: new AuthRepositoryFirebase(service),
    playlists: new PlaylistsRepositoryFirebase(service),
    likes: new LikesRepositoryFirebase(service),
    ladder: new LadderRepositoryFirebase(service),
    rhythm_rave: new RhythmRaveRepositoryFirebase(service),
    ask_musics: new AskMusicsRepositoryFirebase(service),
  };
};

const alice = connectAs("alice");
const bob = connectAs("bob");
const visitor = connectAs(null);

// Not subject to the rules, like the scripts.
const server = admin.initializeApp({ projectId: PROJECT_ID }).firestore();
const stored = async (path: string) => (await server.doc(path).get()).data();

const expectDenied = (operation: Promise<unknown>) =>
  expect(operation).rejects.toMatchObject({ code: "permission-denied" });

const track = { title_id: "pinking", title: "pinKing" } as Track;
const url = "https://www.youtube.com/watch?v=abc";
const request_path = `ask-musics/${encode_url_as_firestore_doc_id(url)}`;

beforeEach(async () => {
  await fetch(
    `http://${emulator}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: "DELETE" },
  );
});

describe("users", () => {
  const score = { pinking: { perfect: 46, total: 60, rank: "S" } };

  it("lets a player keep a profile picture and best scores", async () => {
    const picture = { user_id: "alice", profile_picture: "Burnice" };
    expect((await alice.auth.set_profile_picture(picture)).error).toBe(false);

    const user_ref = doc(alice.db, "users/alice");
    await runTransaction(alice.db, async (transaction) => {
      await transaction.get(user_ref);
      transaction.set(user_ref, { rhythm_rave: score }, { merge: true });
    });

    expect(await stored("users/alice")).toEqual({
      profile_picture: "Burnice",
      rhythm_rave: score,
    });
    expect(
      await alice.auth.get_profile_picture({ user_id: "alice" }),
    ).toMatchObject({ data: "Burnice" });
  });

  it("lets a first best score create the document", async () => {
    await setDoc(
      doc(alice.db, "users/alice"),
      { rhythm_rave: score },
      { merge: true },
    );
    expect(await stored("users/alice")).toEqual({ rhythm_rave: score });
  });

  it("keeps working on a document that has older fields", async () => {
    await server.doc("users/alice").set({ playlists: [] });
    const picture = { user_id: "alice", profile_picture: "Burnice" };
    expect((await alice.auth.set_profile_picture(picture)).error).toBe(false);
  });

  it("keeps a player's document private", async () => {
    await server.doc("users/alice").set({ profile_picture: "Burnice" });
    for (const { db } of [bob, visitor]) {
      const ref = doc(db, "users/alice");
      await expectDenied(getDoc(ref));
      await expectDenied(getDocs(collection(db, "users")));
      await expectDenied(setDoc(ref, { rhythm_rave: score }, { merge: true }));
    }
  });

  it("refuses unknown fields, wrong types and deletion", async () => {
    const ref = doc(alice.db, "users/alice");
    await expectDenied(setDoc(ref, { is_admin: true }));
    await expectDenied(setDoc(ref, { profile_picture: 1 }));
    await expectDenied(setDoc(ref, { rhythm_rave: "S" }));
    await server.doc("users/alice").set({ profile_picture: "Burnice" });
    await expectDenied(updateDoc(ref, { is_admin: true }));
    await expectDenied(deleteDoc(ref));
  });
});

describe("playlists", () => {
  const create = async () => {
    const response = await alice.playlists.create({
      user_id: "alice",
      name: "Mine",
      cover: "Burnice",
    });
    if (response.error) throw new Error(response.message);
    return { user_id: "alice", playlist_id: response.data.playlist_id };
  };

  it("lets a player do everything the app offers", async () => {
    const key = await create();
    const { playlists } = alice;
    const responses = [
      await playlists.change_playlist_name({ ...key, playlist_name: "New" }),
      await playlists.change_playlist_picture({ ...key, character: "Jane" }),
      await playlists.add_track_on_playlist({ ...key, track }),
    ];
    expect(responses.map((response) => response.error)).toEqual([
      false,
      false,
      false,
    ]);
    expect(await playlists.fetch({ user_id: "alice" })).toMatchObject({
      data: [{ playlist_name: "New", playlist_cover: "Jane", tracks: [track] }],
    });

    const removal = { ...key, title_id: track.title_id };
    expect((await playlists.remove_track_from_playlist(removal)).error).toBe(
      false,
    );
    expect((await playlists.delete_playlist(key)).error).toBe(false);
    expect((await playlists.fetch({ user_id: "alice" })).error).toBe(false);
  });

  it("keeps playlists private", async () => {
    const { playlist_id } = await create();
    for (const { db } of [bob, visitor]) {
      const ref = doc(db, `users/alice/playlists/${playlist_id}`);
      await expectDenied(getDoc(ref));
      await expectDenied(getDocs(collection(db, "users/alice/playlists")));
      await expectDenied(updateDoc(ref, { playlist_name: "Taken" }));
      await expectDenied(deleteDoc(ref));
    }
  });

  it("refuses fields the app never writes", async () => {
    const { playlist_id } = await create();
    const ref = doc(alice.db, `users/alice/playlists/${playlist_id}`);
    await expectDenied(updateDoc(ref, { playlist_id: "other" }));
    await expectDenied(updateDoc(ref, { extra: 1 }));
  });

  it("lets a player change an older playlist that misses fields", async () => {
    const key = { user_id: "alice", playlist_id: "old" };
    const path = "users/alice/playlists/old";
    const { playlists } = alice;
    for (const change of [
      () => playlists.change_playlist_name({ ...key, playlist_name: "New" }),
      () => playlists.change_playlist_picture({ ...key, character: "Jane" }),
      () => playlists.add_track_on_playlist({ ...key, track }),
      () => playlists.remove_track_from_playlist({ ...key, title_id: "x" }),
    ]) {
      await server.doc(path).set({ playlist_id: "old" });
      expect((await change()).error).toBe(false);
    }
  });
});

describe("ladders", () => {
  it("lets a player keep a ladder", async () => {
    for (const selection of [["Burnice"], ["Jane", "Burnice"]]) {
      const params = { user_id: "alice", selection };
      expect((await alice.ladder.store_selection(params)).error).toBe(false);
    }
    expect(
      await alice.ladder.fetch_selection({ user_id: "alice" }),
    ).toMatchObject({ data: { characters: ["Jane", "Burnice"] } });
    expect(await bob.ladder.fetch_selection({ user_id: "bob" })).toMatchObject({
      data: { characters: [] },
    });
  });

  it("refuses other players, unknown fields and deletion", async () => {
    await server.doc("ladders/alice").set({ characters: ["Burnice"] });
    for (const { db } of [bob, visitor]) {
      const ref = doc(db, "ladders/alice");
      await expectDenied(getDoc(ref));
      await expectDenied(getDocs(collection(db, "ladders")));
      await expectDenied(setDoc(ref, { characters: [] }));
    }
    const ref = doc(alice.db, "ladders/alice");
    await expectDenied(setDoc(ref, { characters: [], extra: 1 }));
    await expectDenied(setDoc(ref, { characters: "Burnice" }));
    await expectDenied(deleteDoc(ref));
  });
});

describe("likes", () => {
  const like = { title_id: "pinking" };

  it("lets each player add and remove their own like", async () => {
    const users = async () => (await stored("likes/pinking"))?.users;
    const as_alice = { ...like, user_id: "alice" };
    const as_bob = { ...like, user_id: "bob" };

    await alice.likes.store_user_liked_title(as_alice);
    expect(await users()).toEqual(["alice"]);
    await bob.likes.store_user_liked_title(as_bob);
    expect(await users()).toEqual(["alice", "bob"]);
    await alice.likes.delete_user_liked_title(as_alice);
    expect(await users()).toEqual(["bob"]);
    await bob.likes.delete_user_liked_title(as_bob);
    expect(await users()).toEqual([]);
    await alice.likes.store_user_liked_title(as_alice);
    expect(await users()).toEqual(["alice"]);
  });

  it("keeps both likes of two players at the same time", async () => {
    for (let i = 0; i < 20; i += 1) {
      const title_id = `song-${i}`;
      // Half of the songs have no like yet, so both players create them.
      if (i % 2) {
        await server
          .doc(`likes/${title_id}`)
          .set({ id: title_id, users: ["x"] });
      }
      const responses = await Promise.all([
        alice.likes.store_user_liked_title({ title_id, user_id: "alice" }),
        bob.likes.store_user_liked_title({ title_id, user_id: "bob" }),
      ]);
      expect(responses.map(({ error }) => error)).toEqual([false, false]);
      const users = (await stored(`likes/${title_id}`))?.users;
      expect([...users].sort()).toEqual([
        "alice",
        "bob",
        ...(i % 2 ? ["x"] : []),
      ]);
    }
  });

  it("accepts a repeated like or unlike, without any effect", async () => {
    const params = { ...like, user_id: "alice" };
    const { likes } = alice;
    expect((await likes.delete_user_liked_title(params)).error).toBe(false);
    expect((await likes.store_user_liked_title(params)).error).toBe(false);
    expect((await likes.store_user_liked_title(params)).error).toBe(false);
    expect(await stored("likes/pinking")).toMatchObject({ users: ["alice"] });
  });

  it("shows the counts to visitors", async () => {
    await server.doc("likes/pinking").set({ id: "pinking", users: ["bob"] });
    expect(await visitor.likes.fetch_all_tracks_with_likes()).toMatchObject({
      data: [{ title_id: "pinking", number_of_likes: 1 }],
    });
  });

  it("removes every copy of a like that was stored twice", async () => {
    const users = ["alice", "bob", "alice"];
    await server.doc("likes/pinking").set({ id: "pinking", users });
    await alice.likes.delete_user_liked_title({ ...like, user_id: "alice" });
    expect(await stored("likes/pinking")).toMatchObject({ users: ["bob"] });
  });

  it("refuses to touch the likes of other players", async () => {
    await server.doc("likes/pinking").set({ id: "pinking", users: ["bob"] });
    const ref = doc(alice.db, "likes/pinking");
    for (const users of [
      [],
      ["alice"],
      ["bob", "carol"],
      ["bob", "alice", "carol"],
      ["bob", "alice", "alice"],
    ]) {
      await expectDenied(updateDoc(ref, { users }));
    }
    await expectDenied(updateDoc(ref, { id: "other" }));
    await expectDenied(updateDoc(ref, { users: ["bob", "alice"], extra: 1 }));
    await expectDenied(deleteDoc(ref));
  });

  it("refuses a second like, a like for someone else and visitors", async () => {
    await server.doc("likes/pinking").set({ id: "pinking", users: ["alice"] });
    await expectDenied(
      updateDoc(doc(alice.db, "likes/pinking"), { users: ["alice", "alice"] }),
    );
    await expectDenied(
      setDoc(doc(alice.db, "likes/other"), { id: "other", users: ["bob"] }),
    );
    await expectDenied(
      setDoc(doc(alice.db, "likes/other"), { id: "wrong", users: ["alice"] }),
    );
    await expectDenied(
      updateDoc(doc(visitor.db, "likes/pinking"), { users: [] }),
    );
  });
});

describe("ask-musics", () => {
  const submit = (player: typeof alice, user_id: string) =>
    player.ask_musics.submit_requests({ user_id, urls: [url] });

  it("lets players request a song and join a request", async () => {
    expect(await submit(alice, "alice")).toMatchObject({
      data: { submitted_urls: [url] },
    });
    expect(await submit(bob, "bob")).toMatchObject({
      data: { submitted_urls: [url] },
    });
    expect(await submit(bob, "bob")).toMatchObject({
      data: { already_requested_urls: [url] },
    });
    expect(await stored(request_path)).toMatchObject({
      status: "pending",
      users: ["alice", "bob"],
    });
  });

  it("keeps both players who request a song at the same time", async () => {
    for (let i = 0; i < 6; i += 1) {
      const song = `${url}${i}`;
      const path = `ask-musics/${encode_url_as_firestore_doc_id(song)}`;
      if (i % 2) {
        const now = Timestamp.now().toDate();
        await server.doc(path).set({
          url: song,
          users: ["x"],
          status: "pending",
          created_at: now,
          updated_at: now,
        });
      }
      const responses = await Promise.all(
        [alice, bob].map((player, index) =>
          player.ask_musics.submit_requests({
            user_id: index ? "bob" : "alice",
            urls: [song],
          }),
        ),
      );
      expect(responses.map(({ error }) => error)).toEqual([false, false]);
      const users = (await stored(path))?.users;
      expect([...users].sort()).toEqual([
        "alice",
        "bob",
        ...(i % 2 ? ["x"] : []),
      ]);
    }
  });

  it("lists only the requests of the player", async () => {
    await submit(alice, "alice");
    const mine = await alice.ask_musics.fetch_user_requests({
      user_id: "alice",
    });
    expect(mine).toMatchObject({ data: [{ url }] });
    expect(
      await bob.ask_musics.fetch_user_requests({ user_id: "bob" }),
    ).toMatchObject({ error: false, data: [] });
    expect(
      await bob.ask_musics.fetch_user_requests({ user_id: "alice" }),
    ).toMatchObject({ error: true });
    await expectDenied(getDocs(collection(bob.db, "ask-musics")));
  });

  it("refuses to change the status or the other players", async () => {
    await submit(alice, "alice");
    const ref = doc(bob.db, request_path);
    const updated_at = Timestamp.now();
    await expectDenied(updateDoc(ref, { status: "added" }));
    await expectDenied(updateDoc(ref, { users: ["bob"], updated_at }));
    await expectDenied(updateDoc(ref, { users: ["alice", "carol"] }));
    await expectDenied(
      updateDoc(ref, { users: ["alice", "bob"], status: "added" }),
    );
    await expectDenied(deleteDoc(ref));
  });

  it("refuses requests the app would not create, and visitors", async () => {
    const now = Timestamp.now();
    const valid = {
      url,
      users: ["alice"],
      status: "pending",
      created_at: now,
      updated_at: now,
    };
    const ref = doc(alice.db, request_path);
    await expectDenied(setDoc(ref, { ...valid, status: "added" }));
    await expectDenied(setDoc(ref, { ...valid, users: ["bob"] }));
    await expectDenied(setDoc(ref, { ...valid, url: "https://example.com" }));
    await expectDenied(setDoc(ref, { ...valid, extra: 1 }));
    await expectDenied(setDoc(doc(visitor.db, request_path), valid));
    await expectDenied(getDoc(doc(visitor.db, request_path)));
    await setDoc(ref, valid);
  });
});

describe("rhythm-rave-leaderboards", () => {
  const { title_id, sequences } = CHARTS[0];
  const total = sequences.length;
  const path = (uid: string, title = title_id) =>
    `rhythm-rave-leaderboards/${title}/players/${uid}`;

  const play = async (player: typeof alice, user_id: string, perfect: number) => {
    const score = { perfect, total, rank: null };
    const { rhythm_rave } = player;
    const saved = await rhythm_rave.save_if_best({ user_id, title_id, score });
    expect(saved.error).toBe(false);
    expect((await rhythm_rave.publish_scores({ user_id })).error).toBe(false);
  };

  it("accepts a full score on every song", async () => {
    const scores = Object.fromEntries(
      CHARTS.map((chart) => {
        const count = chart.sequences.length;
        return [chart.title_id, { perfect: count, total: count, rank: "S+" }];
      }),
    );
    await server.doc("users/alice").set({ rhythm_rave: scores });
    const { rhythm_rave } = alice;
    expect((await rhythm_rave.publish_scores({ user_id: "alice" })).error).toBe(
      false,
    );
    for (const chart of CHARTS) {
      expect(await stored(path("alice", chart.title_id))).toEqual({
        name: getDefaultPlayerName("alice"),
        perfect: chart.sequences.length,
        total: chart.sequences.length,
      });
    }
  });

  it("shows everyone the players, best first", async () => {
    await play(alice, "alice", 10);
    await play(bob, "bob", 20);
    await play(bob, "bob", 15);

    const read = (player: typeof alice, user_id: string | null) =>
      player.rhythm_rave.fetch_leaderboard({ title_id, user_id });
    const players = [
      { user_id: "bob", perfect: 20, position: 1 },
      { user_id: "alice", perfect: 10, position: 2 },
    ];
    expect(await read(visitor, null)).toMatchObject({
      data: { players, me: null },
    });
    expect(await read(alice, "alice")).toMatchObject({
      data: { players, me: players[1] },
    });
  });

  it("gives their position to a player below the list", async () => {
    const batch = server.batch();
    for (let i = 0; i < 55; i += 1) {
      const entry = { name: `player ${i}`, perfect: 30, total };
      batch.set(server.doc(path(`p${i}`)), entry);
    }
    await batch.commit();
    await play(alice, "alice", 10);

    const response = await alice.rhythm_rave.fetch_leaderboard({
      title_id,
      user_id: "alice",
    });
    if (response.error) throw new Error(response.message);
    expect(response.data.players).toHaveLength(50);
    expect(response.data.me).toMatchObject({ perfect: 10, position: 56 });
  });

  it("changes the name everywhere, and keeps it for the next scores", async () => {
    await play(alice, "alice", 10);
    const player_name = "Zoé の été-2";
    const renamed = await alice.rhythm_rave.set_player_name({
      user_id: "alice",
      player_name,
    });
    expect(renamed.error).toBe(false);
    expect(await stored(path("alice"))).toMatchObject({ name: player_name });
    await play(alice, "alice", 12);
    expect(await stored(path("alice"))).toEqual({
      name: player_name,
      perfect: 12,
      total,
    });
  });

  it("refuses names, scores and songs that do not exist", async () => {
    const valid = { name: "Alice", perfect: 10, total };
    const ref = doc(alice.db, path("alice"));
    for (const change of [
      { name: "" },
      { name: "a" },
      { name: "a".repeat(25) },
      { name: "<b>Alice" },
      { name: "a\u202Eb" },
      { name: 1 },
      { perfect: 0 },
      { perfect: total + 1 },
      { perfect: 1.5 },
      { perfect: "10" },
      { total: total + 1 },
      { extra: 1 },
    ]) {
      await expectDenied(setDoc(ref, { ...valid, ...change }));
    }
    await expectDenied(setDoc(doc(alice.db, path("alice", "other")), valid));
    const user_ref = doc(alice.db, "users/alice");
    await expectDenied(setDoc(user_ref, { player_name: "<b>" }));
    await setDoc(ref, valid);
  });

  it("refuses to write for another player, or to delete", async () => {
    const valid = { name: "Alice", perfect: 10, total };
    await server.doc(path("alice")).set(valid);
    for (const { db } of [bob, visitor]) {
      await expectDenied(setDoc(doc(db, path("alice")), valid));
    }
    await expectDenied(deleteDoc(doc(alice.db, path("alice"))));
  });
});

it("refuses any other collection", async () => {
  await server.doc("other/one").set({ a: 1 });
  for (const { db } of [alice, visitor]) {
    await expectDenied(getDoc(doc(db, "other/one")));
    await expectDenied(setDoc(doc(db, "other/two"), { a: 1 }));
  }
});
