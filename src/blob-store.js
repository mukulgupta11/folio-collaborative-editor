import { getStore } from "@netlify/blobs";

import { DocumentStore, mergeSeedData, seedData } from "./store.js";

export class BlobDocumentStore extends DocumentStore {
  constructor(blobStore = getStore("folio-data")) {
    super("");
    this.blobStore = blobStore;
  }

  async init() {
    this.data = await this.blobStore.get("database", {
      consistency: "strong",
      type: "json",
    });

    if (!this.data) {
      this.data = seedData();
      await this.persist();
      return;
    }

    if (mergeSeedData(this.data)) {
      await this.persist();
    }
  }

  async persist() {
    const snapshot = structuredClone(this.data);
    this.writeQueue = this.writeQueue.then(() =>
      this.blobStore.setJSON("database", snapshot),
    );
    return this.writeQueue;
  }
}
