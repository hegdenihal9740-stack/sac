import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Readable } from "node:stream";

const sacRoot = fileURLToPath(new URL(".", import.meta.url));
const appKind = process.env.COMBINED_APP_KIND;
if (appKind !== "sac" && appKind !== "appthon") {
  throw new Error("COMBINED_APP_KIND must be either 'sac' or 'appthon'.");
}

const projectRoot = appKind === "sac"
  ? sacRoot
  : resolve(sacRoot, "..", "appthon-main-local", "appthon-main");
const publicRoot = resolve(projectRoot, ".output", "public");
const assetPrefix = appKind === "appthon" ? "/appthon" : "";
const port = Number(process.env.PORT || (appKind === "sac" ? 8083 : 8084));
const host = process.env.HOST || "127.0.0.1";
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
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function webRequest(incoming, url) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers)) {
    if (value === undefined || hopByHopHeaders.has(name.toLowerCase())) continue;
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

function sendResponse(outgoing, response) {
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

async function findAsset(request) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url).pathname);
  } catch {
    return new Response("Invalid asset path", { status: 400 });
  }
  if (assetPrefix && (pathname === assetPrefix || pathname.startsWith(`${assetPrefix}/`))) {
    pathname = pathname.slice(assetPrefix.length) || "/";
  }

  const root = resolve(publicRoot);
  const filePath = resolve(root, `.${pathname}`);
  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    return new Response("Invalid asset path", { status: 400 });
  }

  let fileInfo;
  try {
    fileInfo = await stat(filePath);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
    throw error;
  }
  if (!fileInfo.isFile()) return null;

  const headers = {
    "cache-control": "public, max-age=3600",
    "content-length": String(fileInfo.size),
    "content-type": mimeTypes[extname(filePath).toLowerCase()] || "application/octet-stream",
  };
  if (request.method === "HEAD") return new Response(null, { headers });
  return new Response(Readable.toWeb(createReadStream(filePath)), { headers });
}

async function main() {
  const entry = resolve(projectRoot, ".output", "server", "index.mjs");
  const module = await import(pathToFileURL(entry).href);
  if (typeof module.default?.fetch !== "function") {
    throw new Error(`The built application at ${entry} does not export a fetch handler.`);
  }
  const worker = module.default;
  const env = {
    ASSETS: {
      fetch(request) {
        return findAsset(request).then((response) => response || new Response("Not found", { status: 404 }));
      },
    },
  };
  const context = {
    passThroughOnException() {},
    waitUntil(promise) {
      Promise.resolve(promise).catch((error) => console.error("Background task failed:", error));
    },
  };

  const server = createServer((incoming, outgoing) => {
    if (incoming.url === "/_combined/health") {
      outgoing.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
      outgoing.end("ok");
      return;
    }
    void (async () => {
      const url = new URL(incoming.url || "/", `http://${incoming.headers.host || "localhost"}`);
      const request = webRequest(incoming, url);
      const asset = await findAsset(request);
      if (asset) {
        sendResponse(outgoing, asset);
        return;
      }
      sendResponse(outgoing, await worker.fetch(request, env, context));
    })().catch((error) => {
      console.error(`${appKind} request failed:`, error);
      if (!outgoing.headersSent) {
        outgoing.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
        outgoing.end("The application could not render this page.");
      } else {
        outgoing.destroy(error);
      }
    });
  });
  server.listen(port, host);
  server.on("error", (error) => {
    console.error(`${appKind} server failed: ${error.message}`);
    process.exitCode = 1;
  });
}

main().catch((error) => {
  console.error(`Could not start ${appKind}: ${error.message}`);
  process.exitCode = 1;
});
