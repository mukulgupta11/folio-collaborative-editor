# AI-Native Workflow Note

## Tools Used

- OpenAI Codex for scope decomposition, implementation, test generation,
  documentation structure, and iterative review.
- Local Node.js commands for syntax checks, integration tests, and server smoke
  checks.
- The Codex browser integration was attempted for rendered UX verification, but
  this execution environment blocked local loopback access. I did not treat the
  unavailable browser pass as successful verification.

## Where AI Accelerated the Work

AI materially reduced the time needed to:

- Turn the ambiguous Google Docs-style prompt into one complete product loop.
- Scaffold a small HTTP service and browser application in parallel.
- Enumerate role transitions and turn them into HTTP integration tests.
- Identify small reliability concerns such as serialized writes, save races,
  server-side permission enforcement, and content sanitization.
- Produce reviewer-oriented setup, architecture, and walkthrough material while
  the implementation context was fresh.

## Output I Changed or Rejected

- I rejected a heavier React/editor-library stack because dependency
  installation and build tooling did not improve the assessed core behavior.
- I rejected WebSocket collaboration as the first stretch feature. Permission
  correctness and persisted sharing were higher-value within the timebox.
- I tightened the generated HTML handling to an explicit allowlist instead of
  trusting content from `contenteditable`.
- I changed direct JSON writes to queued temporary-file replacement.
- I removed claims of completed visual browser verification after the local
  browser was blocked by environment policy.
- I kept auth explicitly simulated instead of dressing seeded identities up as
  production authentication.

## Verification

- Ran `node --check` on frontend and backend JavaScript.
- Ran the Node test suite against a real ephemeral HTTP server.
- Covered create/reopen, sanitization, Markdown import, viewer rejection, role
  upgrade, and editor save behavior.
- Started the actual server and checked HTML, health, and seeded bootstrap
  responses over HTTP.
- Reviewed responsive states, keyboard behavior, empty states, save states, and
  permission-dependent controls in source.

## Human Judgment

AI was used as an implementation multiplier, not as the product owner. The
important judgment calls were preserving a coherent end-to-end workflow,
keeping reviewer setup trivial, enforcing access on the server, and stating
scope boundaries plainly.
