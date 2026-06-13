import assert from "node:assert/strict";
import { test } from "node:test";

import { BlobDocumentStore } from "../src/blob-store.js";

class MemoryBlobStore {
  constructor() {
    this.values = new Map();
  }

  async get(key) {
    const value = this.values.get(key);
    return value ? structuredClone(value) : null;
  }

  async setJSON(key, value) {
    this.values.set(key, structuredClone(value));
    return { modified: true };
  }
}

test("persists seeded users and documents through the Netlify Blob adapter", async () => {
  const blobs = new MemoryBlobStore();
  const firstStore = new BlobDocumentStore(blobs);
  await firstStore.init();

  assert.equal(firstStore.data.users.length, 5);
  assert.equal(firstStore.data.documents.length, 25);
  const created = await firstStore.createDocument({
    userId: "sofia",
    title: "Persistent Netlify document",
    content: "<p>Stored in a Blob.</p>",
  });

  const restartedStore = new BlobDocumentStore(blobs);
  await restartedStore.init();
  const reopened = restartedStore.getDocument(created.id, "sofia");

  assert.equal(reopened.title, "Persistent Netlify document");
  assert.match(reopened.content, /Stored in a Blob/);
});
