import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { executeApi } from "./api.js";
import { AppError } from "./store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PUBLIC_DIR = path.resolve(__dirname, "../public");
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(value));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 1_500_000) {
      throw new AppError(413, "Request body is too large.", "BODY_TOO_LARGE");
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    throw new AppError(400, "Request body must be valid JSON.", "INVALID_JSON");
  }
}

async function handleApi(request, response, url, store) {
  const body = ["POST", "PUT"].includes(request.method)
    ? await readJson(request)
    : {};
  const result = await executeApi(
    { method: request.method, url, body },
    store,
  );
  return sendJson(response, result.status, result.body);
}

async function serveStatic(response, pathname, publicDir) {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const safePath = path
    .normalize(requestedPath)
    .replace(/^(\.\.[/\\])+/, "")
    .replace(/^[/\\]+/, "");
  const filePath = path.resolve(publicDir, safePath);

  if (!filePath.startsWith(path.resolve(publicDir))) {
    throw new AppError(403, "Forbidden.", "FORBIDDEN");
  }

  try {
    const content = await fs.readFile(filePath);
    response.writeHead(200, {
      "Content-Type":
        MIME_TYPES[path.extname(filePath).toLowerCase()] ??
        "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    response.end(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      const index = await fs.readFile(path.join(publicDir, "index.html"));
      response.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache",
      });
      return response.end(index);
    }
    throw error;
  }
}

export function createApp(store, { publicDir = DEFAULT_PUBLIC_DIR } = {}) {
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      if (url.pathname.startsWith("/api/")) {
        await handleApi(request, response, url, store);
      } else {
        await serveStatic(response, url.pathname, publicDir);
      }
    } catch (error) {
      const status = error.status ?? 500;
      if (status >= 500) console.error(error);
      sendJson(response, status, {
        error: {
          code: error.code ?? "INTERNAL_ERROR",
          message:
            status >= 500 ? "Something went wrong on the server." : error.message,
        },
      });
    }
  });
}
