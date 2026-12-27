import "dotenv/config";

const getEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} in .env`);
  return value;
};

const getBaseUrl = () => getEnv("UMAMI_ENDPOINT").replace(/\/$/, "");

export async function getUmamiToken(): Promise<string> {
  const response = await fetch(`${getBaseUrl()}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      username: getEnv("UMAMI_USERNAME"),
      password: getEnv("UMAMI_PASSWORD"),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Umami login failed: ${response.status} ${response.statusText}. ${errorText}`
    );
  }

  const data = await response.json();
  if (!data.token) {
    throw new Error("Umami login response missing token");
  }

  return data.token;
}

/** Reads one of the statistics of the site, such as "stats". */
export async function fetchUmami<T>(
  token: string,
  path: string,
  params: Record<string, string | number>
): Promise<T> {
  const url = new URL(
    `${getBaseUrl()}/api/websites/${getEnv("UMAMI_WEBSITE_ID")}/${path}`
  );
  Object.entries(params).forEach(([name, value]) =>
    url.searchParams.set(name, String(value))
  );

  const response = await fetch(url, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(`Umami ${path} failed: ${response.status}`);
  }

  return response.json();
}
