# Submission

## Included

- `README.md` - setup, demo users, features, tests, deployment, and known limits.
- `ARCHITECTURE.md` - system design, data model, security, and tradeoffs.
- `AI-WORKFLOW.md` - AI usage, rejected output, and verification approach.
- `WALKTHROUGH-SCRIPT.md` - a timed 3-5 minute recording outline.
- `WALKTHROUGH_URL.txt` - final video-link location.
- `LIVE_URL.txt` - final deployed-link location.
- `netlify.toml` - Netlify build, Functions, and SPA routing configuration.
- `netlify/functions/` - serverless API backed by Netlify Blobs.
- `public/` - responsive dashboard and rich-text editor.
- `src/` - HTTP API, persistence, permissions, validation, and import logic.
- `test/` - HTTP integration tests.

## Reviewer Quick Path

1. Run `npm install`, then `npm start`.
2. Open `http://localhost:3000`.
3. As Maya, open "Product launch brief" and edit it.
4. Share it with Priya as viewer, then switch to Priya and confirm read-only
   access.
5. Switch back to Maya, upgrade Priya to editor, then confirm she can save.
6. Import a Markdown file and verify its formatting.
7. Run `npm test`.

## Status

| Deliverable | Status |
| --- | --- |
| Source code | Complete |
| Local setup instructions | Complete |
| Architecture note | Complete |
| AI workflow note | Complete |
| Automated tests | Complete |
| Netlify deployment config | Complete |
| Live deployment URL | Add after deploying |
| Walkthrough video URL | Add after recording |

## Working and Incomplete

Working end to end: creation, rename, rich editing, autosave, reopening, text and
Markdown import, owner/editor/viewer sharing, persistence, search, filters,
validation, and tests.

Intentionally incomplete: real authentication, simultaneous editing, version
history, delete, comments, DOCX import, and export.

With another 2-4 hours I would add document revisions with an optimistic
version field, conflict detection, and a small restore-history panel.
