import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

import { createApp } from "../src/app.js";
import { DocumentStore } from "../src/store.js";

let baseUrl;
let directory;
let server;

async function request(pathname, options = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const body = await response.json();
  return { response, body };
}

before(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), "folio-test-"));
  const store = new DocumentStore(path.join(directory, "db.json"));
  await store.init();
  server = createApp(store);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await fs.rm(directory, { recursive: true, force: true });
});

test("creates, persists, and reopens a rich-text document", async () => {
  const workspace = await request("/api/bootstrap?userId=maya");
  assert.equal(workspace.body.users.length, 5);
  assert.ok(workspace.body.documents.length >= 5);

  for (const user of workspace.body.users) {
    const userWorkspace = await request(`/api/bootstrap?userId=${user.id}`);
    const ownedDocuments = userWorkspace.body.documents.filter(
      (document) => document.isOwned,
    );
    assert.equal(
      ownedDocuments.length,
      5,
      `${user.name} should own five seeded documents`,
    );
  }

  const created = await request("/api/documents", {
    method: "POST",
    body: JSON.stringify({
      userId: "maya",
      title: "  Launch   plan  ",
      content:
        '<h1>Launch</h1><p onclick="alert(1)">A <strong>bold</strong> idea<script>alert(1)</script></p>',
    }),
  });

  assert.equal(created.response.status, 201);
  assert.equal(created.body.title, "Launch plan");
  assert.match(created.body.content, /<strong>bold<\/strong>/);
  assert.doesNotMatch(created.body.content, /onclick|script|alert/);

  const reopened = await request(
    `/api/documents/${created.body.id}?userId=maya`,
  );
  assert.equal(reopened.response.status, 200);
  assert.equal(reopened.body.title, "Launch plan");
  assert.equal(reopened.body.permission, "owner");
});

test("enforces sharing roles for viewers and editors", async () => {
  const created = await request("/api/documents", {
    method: "POST",
    body: JSON.stringify({
      userId: "maya",
      title: "Shared strategy",
      content: "<p>Draft</p>",
    }),
  });
  const documentId = created.body.id;

  const shared = await request(`/api/documents/${documentId}/share`, {
    method: "POST",
    body: JSON.stringify({
      userId: "maya",
      targetUserId: "priya",
      role: "viewer",
    }),
  });
  assert.equal(shared.response.status, 200);

  const visible = await request(`/api/bootstrap?userId=priya`);
  assert.equal(
    visible.body.documents.find((document) => document.id === documentId)
      .permission,
    "viewer",
  );

  const blocked = await request(`/api/documents/${documentId}`, {
    method: "PUT",
    body: JSON.stringify({
      userId: "priya",
      content: "<p>I should not save</p>",
    }),
  });
  assert.equal(blocked.response.status, 403);

  await request(`/api/documents/${documentId}/share`, {
    method: "POST",
    body: JSON.stringify({
      userId: "maya",
      targetUserId: "priya",
      role: "editor",
    }),
  });
  const edited = await request(`/api/documents/${documentId}`, {
    method: "PUT",
    body: JSON.stringify({
      userId: "priya",
      content: "<p>Collaborative edit</p>",
    }),
  });
  assert.equal(edited.response.status, 200);
  assert.match(edited.body.content, /Collaborative edit/);
});

test("imports Markdown into an editable document", async () => {
  const imported = await request("/api/import", {
    method: "POST",
    body: JSON.stringify({
      userId: "theo",
      filename: "meeting-notes.md",
      content: "# Weekly sync\n\n- First decision\n- **Important** follow-up",
    }),
  });

  assert.equal(imported.response.status, 201);
  assert.equal(imported.body.title, "meeting notes");
  assert.match(imported.body.content, /<h1>Weekly sync<\/h1>/);
  assert.match(imported.body.content, /<ul>/);
  assert.match(imported.body.content, /<strong>Important<\/strong>/);
});
