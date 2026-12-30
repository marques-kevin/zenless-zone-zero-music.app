/**
 * The local site over HTTPS, for a phone on the same Wi-Fi: browsers only share
 * files and encode videos on a secure page. Run it next to `yarn start`. The
 * certificate is made here: the phone warns about it once.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { DEV_MUSICS_PATH } from "../src/utils/get-cdn-url";

const PORT = 28475;
const SITE_PORT = 28473;
const MUSICS_PORT = 28474;

const addresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter(({ family, internal }) => family === "IPv4" && !internal)
  .map(({ address }) => address);

const folder = join(process.cwd(), "node_modules/.cache/serve-phone");
mkdirSync(folder, { recursive: true });
const key = join(folder, "key.pem");
const cert = join(folder, "cert.pem");
const names = ["DNS:localhost", ...addresses.map((ip) => `IP:${ip}`)];
execFileSync(
  "openssl",
  [
    ...["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "30"],
    ...["-keyout", key, "-out", cert, "-subj", "/CN=localhost"],
    ...["-addext", `subjectAltName=${names.join(",")}`],
  ],
  { stdio: "ignore" },
);

const forward = (request: http.IncomingMessage) => {
  const url = request.url ?? "/";
  const is_music = url.startsWith(`${DEV_MUSICS_PATH}/`);
  return http.request({
    host: "localhost",
    port: is_music ? MUSICS_PORT : SITE_PORT,
    path: is_music ? url.slice(DEV_MUSICS_PATH.length) : url,
    method: request.method,
    headers: request.headers,
  });
};

https
  .createServer(
    { key: readFileSync(key), cert: readFileSync(cert) },
    (request, response) => {
      const proxied = forward(request);
      proxied.on("response", (answer) => {
        response.writeHead(answer.statusCode ?? 502, answer.headers);
        answer.pipe(response);
      });
      proxied.on("error", () => {
        if (!response.headersSent) response.writeHead(502);
        response.end("Is `yarn start` running?");
      });
      request.pipe(proxied);
    },
  )
  .listen(PORT, "0.0.0.0", () => {
    addresses.forEach((ip) =>
      console.log(`https://${ip}:${PORT}/games/two-lanes/`),
    );
  });
