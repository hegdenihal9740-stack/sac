import { spawn } from "node:child_process";
import { createServer, request as createRequest } from "node:http";
import { resolve } from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const sacRoot = fileURLToPath(new URL(".", import.meta.url));
const workerEntry = resolve(sacRoot, "app-worker-server.mjs");
const apiOrigin = process.env.PHP_API_ORIGIN || "http://127.0.0.1:8090";
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || "0.0.0.0";
const sacPort = Number(process.env.SAC_INTERNAL_PORT || 18083);
const appthonPort = Number(process.env.APPTHON_INTERNAL_PORT || 18084);
const hopByHopHeaders = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);
const children = [];
let stopping = false;
let gatewayServer;

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  if (gatewayServer?.listening) gatewayServer.close();
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());

function startWorker(kind, workerPort) {
  const child = spawn(process.execPath, [workerEntry], {
    cwd: sacRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      COMBINED_APP_KIND: kind,
      HOST: "127.0.0.1",
      PHP_API_ORIGIN: apiOrigin,
      PORT: String(workerPort),
    },
  });
  children.push(child);
  child.on("error", (error) => {
    console.error(`Could not start the ${kind} app: ${error.message}`);
    stop(1);
  });
  child.on("exit", (code, signal) => {
    if (!stopping) {
      console.error(`${kind} app exited with ${signal ?? `code ${code}`}.`);
      stop(code ?? 1);
    }
  });
  return child;
}

function waitForWorker(workerPort) {
  return new Promise((resolveReady, rejectReady) => {
    const deadline = Date.now() + 15_000;
    const check = () => {
      const request = createRequest({
        hostname: "127.0.0.1",
        port: workerPort,
        path: "/_combined/health",
        method: "GET",
      }, (response) => {
        response.resume();
        if (response.statusCode === 200) resolveReady();
        else retry();
      });
      request.on("error", retry);
      request.end();
    };
    const retry = () => {
      if (Date.now() >= deadline) {
        rejectReady(new Error(`The application on port ${workerPort} did not become ready.`));
      } else {
        setTimeout(check, 200);
      }
    };
    check();
  });
}

function proxyToWorker(incoming, outgoing, workerPort) {
  const upstream = createRequest({
    hostname: "127.0.0.1",
    port: workerPort,
    method: incoming.method,
    path: incoming.url || "/",
    headers: { ...incoming.headers, host: `127.0.0.1:${workerPort}` },
  });
  upstream.on("error", (error) => {
    console.error(`Application proxy failed: ${error.message}`);
    if (!outgoing.headersSent) {
      outgoing.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
      outgoing.end("The application could not complete this request.");
    } else {
      outgoing.destroy(error);
    }
  });
  upstream.on("response", (response) => {
    outgoing.writeHead(response.statusCode || 502, response.statusMessage, response.headers);
    response.pipe(outgoing);
  });
  incoming.pipe(upstream);
}

function webRequest(incoming, url) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers)) {
    if (value === undefined || name.toLowerCase() === "host" || hopByHopHeaders.has(name.toLowerCase())) continue;
    for (const item of Array.isArray(value) ? value : [value]) headers.append(name, item);
  }
  const method = incoming.method || "GET";
  const body = method === "GET" || method === "HEAD" ? undefined : incoming;
  return new Request(url, {
    method,
    headers,
    ...(body ? { body: Readable.toWeb(body), duplex: "half" } : {}),
  });
}

function sendWebResponse(outgoing, response) {
  const headers = {};
  response.headers.forEach((value, name) => {
    if (name !== "set-cookie") headers[name] = value;
  });
  const cookies = response.headers.getSetCookie?.() ?? [];
  if (cookies.length) headers["set-cookie"] = cookies;
  outgoing.writeHead(response.status, headers);
  if (!response.body) {
    outgoing.end();
    return;
  }
  Readable.fromWeb(response.body).pipe(outgoing);
}

function proxyToApi(incoming, outgoing, url) {
  void (async () => {
    const target = new URL(`${url.pathname}${url.search}`, apiOrigin);
    const response = await fetch(webRequest(incoming, target), { redirect: "manual" });
    sendWebResponse(outgoing, response);
  })().catch((error) => {
    console.error(`PHP API proxy failed: ${error.message}`);
    if (!outgoing.headersSent) {
      outgoing.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
      outgoing.end("The shared PHP API is unavailable.");
    } else {
      outgoing.destroy(error);
    }
  });
}

async function main() {
  startWorker("sac", sacPort);
  startWorker("appthon", appthonPort);
  await Promise.all([waitForWorker(sacPort), waitForWorker(appthonPort)]);
  if (stopping) return;

  gatewayServer = createServer((incoming, outgoing) => {
    const requestUrl = new URL(incoming.url || "/", `http://${incoming.headers.host || "localhost"}`);
    if (requestUrl.pathname === "/api" || requestUrl.pathname.startsWith("/api/")) {
      proxyToApi(incoming, outgoing, requestUrl);
      return;
    }
    if (requestUrl.pathname === "/appthon") {
      outgoing.writeHead(308, { location: `/appthon/${requestUrl.search}` });
      outgoing.end();
      return;
    }
    proxyToWorker(incoming, outgoing, requestUrl.pathname.startsWith("/appthon/") ? appthonPort : sacPort);
  });

  gatewayServer.on("error", (error) => {
    console.error(`Combined server failed: ${error.message}`);
    stop(1);
  });
  gatewayServer.listen(port, host, () => {
    console.log(`Combined SAC + Appthon site: http://${host}:${port}/`);
    console.log(`SAC: http://${host}:${port}/`);
    console.log(`Appthon: http://${host}:${port}/appthon/`);
    console.log(`Shared PHP API proxy: ${apiOrigin}`);
  });
}

main().catch((error) => {
  console.error(`Could not start the combined site: ${error.message}`);
  stop(1);
});
