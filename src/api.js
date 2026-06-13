import { AppError } from "./store.js";

function routeMatch(pathname, pattern) {
  const match = pathname.match(pattern);
  return match ? match.slice(1).map(decodeURIComponent) : null;
}

function result(status, body) {
  return { status, body };
}

export async function executeApi({ method, url, body = {} }, store) {
  const { pathname, searchParams } = url;
  const userId = searchParams.get("userId");

  if (method === "GET" && pathname === "/api/health") {
    return result(200, { status: "ok" });
  }

  if (method === "GET" && pathname === "/api/bootstrap") {
    return result(200, store.bootstrap(userId));
  }

  const documentRoute = routeMatch(pathname, /^\/api\/documents\/([^/]+)$/);
  if (method === "GET" && documentRoute) {
    return result(200, store.getDocument(documentRoute[0], userId));
  }

  if (method === "POST" && pathname === "/api/documents") {
    return result(201, await store.createDocument(body));
  }

  if (method === "PUT" && documentRoute) {
    return result(200, await store.updateDocument(documentRoute[0], body));
  }

  const shareRoute = routeMatch(
    pathname,
    /^\/api\/documents\/([^/]+)\/share$/,
  );
  if (method === "POST" && shareRoute) {
    return result(200, await store.shareDocument(shareRoute[0], body));
  }

  const collaboratorRoute = routeMatch(
    pathname,
    /^\/api\/documents\/([^/]+)\/share\/([^/]+)$/,
  );
  if (method === "DELETE" && collaboratorRoute) {
    return result(
      200,
      await store.removeShare(collaboratorRoute[0], {
        userId,
        targetUserId: collaboratorRoute[1],
      }),
    );
  }

  if (method === "POST" && pathname === "/api/import") {
    return result(201, await store.importDocument(body));
  }

  throw new AppError(404, "API route not found.", "NOT_FOUND");
}
