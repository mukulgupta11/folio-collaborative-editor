import path from "node:path";
import { fileURLToPath } from "node:url";

import { createApp } from "./app.js";
import { DocumentStore } from "./store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;
const dataPath =
  process.env.DATA_PATH || path.resolve(__dirname, "../data/db.json");

const store = new DocumentStore(dataPath);
await store.init();

const server = createApp(store);
server.listen(port, () => {
  console.log(`Folio is running at http://localhost:${port}`);
});
