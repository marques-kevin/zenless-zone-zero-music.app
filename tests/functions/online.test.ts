import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = {
  UMAMI_ENDPOINT: "https://umami.test/",
  UMAMI_WEBSITE_ID: "site",
  UMAMI_USERNAME: "user",
  UMAMI_PASSWORD: "secret",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const store = new Map<string, Response>();
const fetch_mock = vi.fn();

const call = async (url = "https://zzz.test/api/online") => {
  const { onRequestGet } = await import("../../functions/api/online");
  const response = await onRequestGet({
    request: new Request(url),
    env,
    waitUntil: () => {},
  });
  return response.json();
};

const getPaths = () =>
  fetch_mock.mock.calls.map(([url]) => new URL(url).pathname);

beforeEach(() => {
  vi.resetModules();
  store.clear();
  fetch_mock.mockReset();
  vi.stubGlobal("fetch", fetch_mock);
  vi.stubGlobal("caches", {
    default: {
      match: async (key: string) => store.get(key)?.clone(),
      put: async (key: string, response: Response) => {
        store.set(key, response);
      },
    },
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("/api/online", () => {
  it("signs in and returns only the count", async () => {
    fetch_mock
      .mockResolvedValueOnce(json({ token: "abc", user: { id: "1" } }))
      .mockResolvedValueOnce(json({ visitors: 5, other: "private" }));

    expect(await call()).toEqual({ visitors: 5 });
    expect(getPaths()).toEqual(["/api/auth/login", "/api/websites/site/active"]);
  });

  it("asks Umami once for several visitors, whatever the query", async () => {
    fetch_mock
      .mockResolvedValueOnce(json({ token: "abc" }))
      .mockResolvedValueOnce(json({ visitors: 5 }));

    await call();
    expect(await call("https://zzz.test/api/online?a=1")).toEqual({
      visitors: 5,
    });
    expect(fetch_mock).toHaveBeenCalledTimes(2);
  });

  it("signs in again when the token is refused", async () => {
    fetch_mock
      .mockResolvedValueOnce(json({ token: "old" }))
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValueOnce(json({ token: "new" }))
      .mockResolvedValueOnce(json({ visitors: 2 }));

    expect(await call()).toEqual({ visitors: 2 });
  });

  it("returns no count when Umami fails, and does not insist", async () => {
    fetch_mock.mockResolvedValue(json({}, 500));

    expect(await call()).toEqual({ visitors: null });
    expect(await call()).toEqual({ visitors: null });
    expect(fetch_mock).toHaveBeenCalledTimes(1);
  });
});
