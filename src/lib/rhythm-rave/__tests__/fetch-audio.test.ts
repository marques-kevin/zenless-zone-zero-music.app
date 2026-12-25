import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAudio } from "../fetch-audio";

const URL = "https://cdn.test/song.mp3";

const mockFetch = (...answers: Array<Response | Error>) => {
  const mock = vi.fn();
  answers.forEach((answer) =>
    answer instanceof Error
      ? mock.mockRejectedValueOnce(answer)
      : mock.mockResolvedValueOnce(answer),
  );
  vi.stubGlobal("fetch", mock);
  return mock;
};

describe("fetchAudio", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("downloads once when the browser accepts the answer", async () => {
    const mock = mockFetch(new Response("song"));
    expect((await fetchAudio(URL)).byteLength).toBe(4);
    expect(mock.mock.calls).toEqual([[URL]]);
  });

  it("skips the browser cache when its copy is refused", async () => {
    const mock = mockFetch(
      new TypeError("Failed to fetch"),
      new Response("song"),
    );
    expect((await fetchAudio(URL)).byteLength).toBe(4);
    expect(mock.mock.calls).toEqual([[URL], [URL, { cache: "reload" }]]);
  });

  it("fails when the network does not answer either", async () => {
    mockFetch(new TypeError("Failed to fetch"), new TypeError("offline"));
    await expect(fetchAudio(URL)).rejects.toThrow("offline");
  });

  it("fails on an HTTP error, without a second download", async () => {
    const mock = mockFetch(new Response("", { status: 404 }));
    await expect(fetchAudio(URL)).rejects.toThrow("404");
    expect(mock).toHaveBeenCalledTimes(1);
  });
});
