/**
 * Cloudflare Pages Function, served at /api/online: how many people are on the
 * site right now. It runs on the server because Umami needs a sign-in, which
 * must never reach the browser. Only the count leaves this file.
 */
type Env = {
  UMAMI_ENDPOINT?: string;
  UMAMI_WEBSITE_ID?: string;
  UMAMI_USERNAME?: string;
  UMAMI_PASSWORD?: string;
};

type Context = {
  request: Request;
  env: Env;
  waitUntil: (promise: Promise<unknown>) => void;
};

/** Visitors share one answer, so that Umami gets few requests. */
const CACHE_S = 30;
const TIMEOUT_MS = 5000;

// Kept while Cloudflare reuses the same instance.
let token: string | null = null;

const signIn = async (base_url: string, env: Env): Promise<string> => {
  const response = await fetch(`${base_url}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: env.UMAMI_USERNAME,
      password: env.UMAMI_PASSWORD,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Umami login: ${response.status}`);

  const data = (await response.json()) as { token: string };
  return data.token;
};

const fetchVisitors = async (env: Env): Promise<number> => {
  const base_url = (env.UMAMI_ENDPOINT ?? "").replace(/\/$/, "");
  const fetchActive = (bearer: string) =>
    fetch(`${base_url}/api/websites/${env.UMAMI_WEBSITE_ID}/active`, {
      headers: { Authorization: `Bearer ${bearer}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  token ??= await signIn(base_url, env);
  let response = await fetchActive(token);
  if (response.status === 401) {
    token = await signIn(base_url, env);
    response = await fetchActive(token);
  }
  if (!response.ok) throw new Error(`Umami active: ${response.status}`);

  const { visitors } = (await response.json()) as { visitors: unknown };
  if (typeof visitors !== "number") throw new Error("Umami active: no count");
  return visitors;
};

export const onRequestGet = async ({ request, env, waitUntil }: Context) => {
  const cache = (caches as unknown as { default: Cache }).default;
  // Without the query, which could be used to get around the cache.
  const key = new URL("/api/online", request.url).toString();

  const cached = await cache.match(key);
  if (cached) return cached;

  let visitors: number | null = null;
  try {
    visitors = await fetchVisitors(env);
  } catch (error) {
    // Also cached: when Umami is down, visitors must not all call it.
    console.error(error);
  }

  const response = new Response(JSON.stringify({ visitors }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": `public, max-age=${CACHE_S}`,
    },
  });
  waitUntil(cache.put(key, response.clone()));
  return response;
};
