import { executeApi } from "../../src/api.js";
import { BlobDocumentStore } from "../../src/blob-store.js";

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

async function readJson(request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 1_500_000) {
    return { error: "Request body is too large.", status: 413 };
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > 1_500_000) {
    return { error: "Request body is too large.", status: 413 };
  }

  try {
    return { body: JSON.parse(text || "{}") };
  } catch {
    return { error: "Request body must be valid JSON.", status: 400 };
  }
}

export default async (request) => {
  try {
    const store = new BlobDocumentStore();
    await store.init();

    let body = {};
    if (["POST", "PUT"].includes(request.method)) {
      const parsed = await readJson(request);
      if (parsed.error) {
        return jsonResponse(parsed.status, {
          error: {
            code: parsed.status === 413 ? "BODY_TOO_LARGE" : "INVALID_JSON",
            message: parsed.error,
          },
        });
      }
      body = parsed.body;
    }

    const response = await executeApi(
      {
        method: request.method,
        url: new URL(request.url),
        body,
      },
      store,
    );
    return jsonResponse(response.status, response.body);
  } catch (error) {
    const status = error.status ?? 500;
    if (status >= 500) console.error(error);
    return jsonResponse(status, {
      error: {
        code: error.code ?? "INTERNAL_ERROR",
        message:
          status >= 500 ? "Something went wrong on the server." : error.message,
      },
    });
  }
};

export const config = {
  path: "/api/*",
};
