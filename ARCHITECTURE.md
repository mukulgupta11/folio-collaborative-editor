# Architecture Note

## Product Slice

I prioritized the shortest complete loop that demonstrates product and
full-stack judgment:

1. A user can create or import a useful document.
2. Rich formatting survives save and refresh.
3. An owner can grant access with an explicit role.
4. A second user can find the shared document and is constrained by that role.

Features outside that loop were deferred even when they were attractive. In
particular, real-time cursors would add visible polish but would not improve the
core sharing contract as much as reliable persistence and authorization.

## System Shape

```mermaid
flowchart LR
    Browser["Browser SPA<br/>HTML, CSS, JavaScript"]
    Router["Shared API router<br/>validation and routing"]
    Store["DocumentStore<br/>permissions and domain rules"]
    Local["Local Node server"]
    Function["Netlify Function"]
    File["JSON file<br/>local development"]
    Blobs["Netlify Blobs<br/>deployed persistence"]

    Browser -->|"JSON over /api"| Local
    Browser -->|"deployed /api"| Function
    Local --> Router
    Function --> Router
    Router --> Store
    Store --> File
    Store --> Blobs
```

Locally, the app runs as one Node 20 service that serves the browser application
and JSON endpoints. On Netlify, the same domain logic runs in a serverless
Function while static files are served from the CDN. Both paths use the same
platform-neutral API router.

## Data Model

- `users`: seeded identities used by the simulated auth switcher.
- `documents`: title, sanitized HTML content, owner, share entries, and
  timestamps.
- `shares`: a document-local list of `{ userId, role }` records.

`owner`, `editor`, and `viewer` permissions are calculated by the store for
every read and write. The browser disables controls for viewers, but the server
is the enforcement boundary.

## Persistence

For local use, `DocumentStore` loads one JSON document into memory and
serializes mutations through a promise queue. Each write goes to a unique
temporary file and is then renamed over the active file.

On Netlify, `BlobDocumentStore` stores the same data model in a site-wide
Netlify Blob using strong reads. Site-wide Blobs survive new deploys. This
simple whole-document model is appropriate for assessment traffic; a
high-concurrency production system should move to row-level database records
with optimistic transactions.

## Content Safety

The editor stores an allowlisted HTML subset. The server removes active and
embedded content, strips attributes from formatting tags, and only preserves
HTTP(S) or `mailto:` links. Imported plain text is escaped before conversion;
Markdown is converted through a constrained parser and sanitized again.

This sanitizer is appropriate for the supported editor output, not a general
purpose HTML security library. In production I would use a maintained parser
and sanitizer such as DOMPurify with jsdom or sanitize-html.

## API Surface

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/bootstrap` | Users and accessible document summaries |
| `GET` | `/api/documents/:id` | Open an accessible document |
| `POST` | `/api/documents` | Create a document |
| `PUT` | `/api/documents/:id` | Rename or save as owner/editor |
| `POST` | `/api/documents/:id/share` | Grant or update access as owner |
| `DELETE` | `/api/documents/:id/share/:userId` | Revoke access as owner |
| `POST` | `/api/import` | Create from text or Markdown |
| `GET` | `/api/health` | Deployment health check |

## Reliability and UX Decisions

- Autosave is debounced to reduce writes and exposes saving, saved, and error
  states.
- In-flight saves are serialized; edits made during a save trigger another save.
- Unsaved navigation flushes pending work, and closing the tab shows the
  browser warning when a save is active.
- The dashboard makes ownership and role visible before a document is opened.
- File type and size are checked in both browser and server code.
- API tests cover behavior across the HTTP boundary, not only helper functions.

## Deliberate Tradeoffs

- **Simulated users over authentication:** enough to demonstrate access behavior
  without spending the timebox on login plumbing.
- **Native contenteditable over a large editor dependency:** supports the
  requested formatting and keeps startup zero-install. A mature editor library
  would be the production choice.
- **Polling-free collaboration:** permission sharing is complete; concurrent
  editing is not claimed.
- **Netlify Blobs over a separate database:** keeps deployment self-contained
  while providing persistence beyond serverless function lifetimes.
- **No document deletion:** protects the demo from accidental data loss and
  leaves time for deeper validation of the core loop.
