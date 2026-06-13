# Folio

Folio is a lightweight collaborative document workspace built for the Ajaia
Full Stack Product Engineer assessment. It focuses on a small, complete product
slice: create rich-text documents, import existing notes, share access, and
reopen persisted work.

## Quick Start

**Requirement:** Node.js 20 or newer.

Install the Netlify Blobs dependency, then start the local server:

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

After dependencies are installed, the equivalent start command is:

```bash
node src/server.js
```

No Docker or external database setup is required.

The server creates `data/db.json` with demo content on first run.

## Demo Users

Authentication is intentionally simulated with the user switcher in the lower
left corner. This keeps the assessment focused on document workflows and access
logic.

| User | Seeded access |
| --- | --- |
| Maya Chen | Owns five product and leadership documents; has shared access to team work |
| Theo Brooks | Owns five research documents; can edit Maya's launch brief |
| Priya Shah | Owns five design documents; has editor and viewer examples |
| Jordan Lee | Owns five engineering documents; collaborates across product and design |
| Sofia Martinez | Owns five launch and content documents; shares work across the team |

Each demo user owns five seeded documents. Cross-user shares provide additional
editor and viewer examples, so every account opens with a populated workspace.

Recommended sharing demo:

1. Open "Product launch brief" as Maya.
2. Select **Share**, grant Priya editor or viewer access, then close the dialog.
3. Switch to Priya using the user selector.
4. Open the shared document and verify that the editor changes according to the
   selected role.

## Features

- Create, rename, edit, save, and reopen documents.
- Rich text: headings, bold, italic, underline, ordered lists, and bullet lists.
- Debounced autosave with visible save state and word count.
- Import `.txt`, `.md`, and `.markdown` files up to 1 MB.
- Markdown import supports headings, lists, emphasis, and HTTP links.
- Owner, editor, and viewer access roles.
- Owned and shared document filters with visible ownership.
- Search by title or document preview.
- Server-side validation and conservative HTML sanitization.
- JSON persistence with serialized, atomic file replacement.
- Responsive dashboard and editing layouts.

## Tests

```bash
npm test
```

The test suite verifies:

- Rich-text creation, sanitization, persistence, and reopening.
- Viewer write protection and editor write access.
- Markdown file import.
- Persistence through the Netlify Blob storage adapter.

## Data and Reset

Runtime data lives in `data/db.json`. To restore the seeded demo state, stop the
server, delete that file, and restart the app.

Set a custom storage path when needed:

```bash
DATA_PATH=/absolute/path/folio.json npm start
```

On PowerShell:

```powershell
$env:DATA_PATH = "D:\data\folio.json"
npm start
```

## Deployment

The repository is configured for Netlify using `netlify.toml`, a Netlify
Function, and Netlify Blobs for persisted document and sharing data.

1. Push this folder to a Git repository.
2. In Netlify, choose **Add new project > Import an existing project**.
3. Select the repository. Netlify reads `netlify.toml`; keep the detected build
   command (`npm test`) and publish directory (`public`).
4. Deploy the project and verify `/api/health` returns `{"status":"ok"}`.

Local development uses `data/db.json`. The deployed Netlify Function uses the
site-wide `folio-data` Blob store, so data survives function restarts and new
deploys. Netlify provisions access automatically for deployed Functions.

## Project Structure

```text
public/              Browser application and styles
netlify/functions/   Netlify serverless API entry point
src/app.js           HTTP routing and static serving
src/api.js           Platform-neutral API routing
src/blob-store.js    Netlify Blobs persistence adapter
src/content.js       Sanitization and import conversion
src/store.js         Persistence and access-control domain logic
src/server.js        Production entry point
test/app.test.js     HTTP integration tests
test/blob-store.test.js  Netlify persistence adapter test
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for design decisions and tradeoffs.

## Known Scope Boundaries

- Users are seeded rather than authenticated.
- Collaboration is permission-based, not simultaneous real-time editing.
- Imports are intentionally limited to plain text and Markdown.
- Local JSON persistence targets a single application instance; Netlify uses
  site-wide Blobs.
- No delete flow, comments, version history, or export was included.

With another 2-4 hours, the next step would be optimistic concurrency/version
checks followed by a small document history UI. This addresses conflicting
edits before adding the complexity of live cursors.
