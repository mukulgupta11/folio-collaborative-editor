import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

import {
  markdownToHtml,
  plainTextFromHtml,
  sanitizeHtml,
  textToHtml,
} from "./content.js";

export class AppError extends Error {
  constructor(status, message, code = "REQUEST_FAILED") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function now() {
  return new Date().toISOString();
}

function seedTimestamp(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

function seedDocument({
  id,
  title,
  content,
  ownerId,
  shares = [],
  minutesAgo,
}) {
  const timestamp = seedTimestamp(minutesAgo);
  return {
    id,
    title,
    content,
    ownerId,
    shares,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function seedData() {
  return {
    users: [
      {
        id: "maya",
        name: "Maya Chen",
        email: "maya@ajaia.example",
        initials: "MC",
        color: "#E36B45",
      },
      {
        id: "theo",
        name: "Theo Brooks",
        email: "theo@ajaia.example",
        initials: "TB",
        color: "#4A7C73",
      },
      {
        id: "priya",
        name: "Priya Shah",
        email: "priya@ajaia.example",
        initials: "PS",
        color: "#8267A8",
      },
      {
        id: "jordan",
        name: "Jordan Lee",
        email: "jordan@ajaia.example",
        initials: "JL",
        color: "#3E78A0",
      },
      {
        id: "sofia",
        name: "Sofia Martinez",
        email: "sofia@ajaia.example",
        initials: "SM",
        color: "#B65D78",
      },
    ],
    documents: [
      seedDocument({
        id: "welcome-to-folio",
        title: "Product launch brief",
        content:
          "<h1>Product launch brief</h1><p>A shared starting point for the team.</p><h2>Goals</h2><ul><li>Align on the customer problem</li><li>Capture decisions in one place</li><li>Move from draft to action quickly</li></ul><p><strong>Tip:</strong> Try switching users to see how sharing works.</p>",
        ownerId: "maya",
        shares: [
          { userId: "theo", role: "editor" },
          { userId: "priya", role: "viewer" },
        ],
        minutesAgo: 12,
      }),
      seedDocument({
        id: "maya-quarterly-roadmap",
        title: "Quarterly product roadmap",
        content:
          "<h1>Quarterly product roadmap</h1><p>Priorities for the next twelve weeks.</p><h2>Now</h2><ul><li>Improve onboarding completion</li><li>Ship shared workspace controls</li></ul><h2>Next</h2><p>Validate reporting needs with operations teams.</p>",
        ownerId: "maya",
        shares: [{ userId: "jordan", role: "editor" }],
        minutesAgo: 48,
      }),
      seedDocument({
        id: "maya-executive-update",
        title: "Executive weekly update",
        content:
          "<h1>Executive weekly update</h1><h2>Highlights</h2><ul><li>Beta retention increased</li><li>Three design partners activated</li></ul><h2>Decisions needed</h2><ol><li>Confirm launch cohort size</li><li>Approve support coverage</li></ol>",
        ownerId: "maya",
        shares: [{ userId: "sofia", role: "viewer" }],
        minutesAgo: 180,
      }),
      seedDocument({
        id: "maya-launch-checklist",
        title: "Launch readiness checklist",
        content:
          "<h1>Launch readiness</h1><p><strong>Target:</strong> Complete all critical checks before release.</p><ul><li>Product QA complete</li><li>Support guide reviewed</li><li>Analytics events verified</li><li>Status page prepared</li></ul>",
        ownerId: "maya",
        shares: [
          { userId: "theo", role: "editor" },
          { userId: "sofia", role: "editor" },
        ],
        minutesAgo: 360,
      }),
      seedDocument({
        id: "maya-one-on-one-notes",
        title: "Team one-on-one themes",
        content:
          "<h1>Team one-on-one themes</h1><p>Aggregated themes without personal details.</p><h2>What is working</h2><p>Clearer ownership and faster reviews.</p><h2>Where to improve</h2><p>Reduce meeting load and document decisions earlier.</p>",
        ownerId: "maya",
        shares: [],
        minutesAgo: 720,
      }),
      seedDocument({
        id: "research-notes",
        title: "Customer research notes",
        content:
          "<h1>Customer research</h1><p>Early themes from discovery interviews.</p><blockquote>Teams want less process around the process.</blockquote><h2>Emerging patterns</h2><ol><li>Context gets fragmented</li><li>Ownership is often unclear</li><li>Small decisions disappear</li></ol>",
        ownerId: "theo",
        shares: [
          { userId: "maya", role: "viewer" },
          { userId: "priya", role: "editor" },
        ],
        minutesAgo: 25,
      }),
      seedDocument({
        id: "theo-interview-guide",
        title: "Customer interview guide",
        content:
          "<h1>Customer interview guide</h1><h2>Opening</h2><p>Tell me about the last shared project your team completed.</p><h2>Core questions</h2><ol><li>Where did context get lost?</li><li>How were decisions recorded?</li><li>What created the most rework?</li></ol>",
        ownerId: "theo",
        shares: [{ userId: "maya", role: "editor" }],
        minutesAgo: 75,
      }),
      seedDocument({
        id: "theo-usability-findings",
        title: "Usability test findings",
        content:
          "<h1>Usability test findings</h1><p>Summary from five moderated sessions.</p><h2>Strong signals</h2><ul><li>Users understood sharing roles</li><li>Autosave increased confidence</li></ul><h2>Friction</h2><p>Import file limits need to be visible earlier.</p>",
        ownerId: "theo",
        shares: [{ userId: "jordan", role: "viewer" }],
        minutesAgo: 210,
      }),
      seedDocument({
        id: "theo-persona-draft",
        title: "Operations lead persona",
        content:
          "<h1>Operations lead persona</h1><p><strong>Primary goal:</strong> Keep cross-functional work moving without chasing updates.</p><h2>Pain points</h2><ul><li>Scattered decisions</li><li>Unclear document ownership</li><li>Repeated status questions</li></ul>",
        ownerId: "theo",
        shares: [{ userId: "sofia", role: "editor" }],
        minutesAgo: 420,
      }),
      seedDocument({
        id: "theo-research-repository-plan",
        title: "Research repository plan",
        content:
          "<h1>Research repository plan</h1><p>A lightweight convention for making evidence reusable.</p><ol><li>Tag notes by workflow</li><li>Link findings to source interviews</li><li>Review themes monthly</li></ol>",
        ownerId: "theo",
        shares: [],
        minutesAgo: 900,
      }),
      seedDocument({
        id: "priya-design-system-notes",
        title: "Design system working notes",
        content:
          "<h1>Design system working notes</h1><p>Principles for a calm and coherent product surface.</p><h2>Foundations</h2><ul><li>Warm neutral canvas</li><li>High-contrast typography</li><li>Consistent focus states</li></ul>",
        ownerId: "priya",
        shares: [{ userId: "maya", role: "editor" }],
        minutesAgo: 35,
      }),
      seedDocument({
        id: "priya-editor-ux-review",
        title: "Editor UX review",
        content:
          "<h1>Editor UX review</h1><h2>What feels strong</h2><p>The writing canvas is focused and familiar.</p><h2>Opportunities</h2><ol><li>Clarify view-only mode</li><li>Improve toolbar feedback</li><li>Add keyboard shortcut help</li></ol>",
        ownerId: "priya",
        shares: [{ userId: "theo", role: "viewer" }],
        minutesAgo: 110,
      }),
      seedDocument({
        id: "priya-onboarding-copy",
        title: "Onboarding copy options",
        content:
          "<h1>Onboarding copy options</h1><h2>Workspace headline</h2><blockquote>Good work starts with a clear page.</blockquote><h2>Empty state</h2><p>Create a document or import notes to begin.</p>",
        ownerId: "priya",
        shares: [{ userId: "sofia", role: "editor" }],
        minutesAgo: 260,
      }),
      seedDocument({
        id: "priya-accessibility-audit",
        title: "Accessibility audit",
        content:
          "<h1>Accessibility audit</h1><p>Initial keyboard and screen-reader review.</p><ul><li>Visible focus states: pass</li><li>Toolbar labels: pass</li><li>Color contrast: review muted metadata</li><li>Dialog focus return: next iteration</li></ul>",
        ownerId: "priya",
        shares: [{ userId: "jordan", role: "editor" }],
        minutesAgo: 510,
      }),
      seedDocument({
        id: "priya-mobile-layout",
        title: "Mobile layout decisions",
        content:
          "<h1>Mobile layout decisions</h1><ol><li>Collapse sidebar into the top bar</li><li>Keep primary actions full width</li><li>Allow horizontal toolbar scrolling</li><li>Use the full viewport for the document canvas</li></ol>",
        ownerId: "priya",
        shares: [],
        minutesAgo: 980,
      }),
      seedDocument({
        id: "jordan-api-contract",
        title: "Document API contract",
        content:
          "<h1>Document API contract</h1><p>Stable endpoints used by local Node and Netlify Functions.</p><h2>Core operations</h2><ul><li>Bootstrap workspace</li><li>Create and update documents</li><li>Grant and revoke access</li><li>Import text content</li></ul>",
        ownerId: "jordan",
        shares: [{ userId: "maya", role: "viewer" }],
        minutesAgo: 55,
      }),
      seedDocument({
        id: "jordan-release-runbook",
        title: "Release runbook",
        content:
          "<h1>Release runbook</h1><ol><li>Run automated tests</li><li>Verify health endpoint</li><li>Deploy production branch</li><li>Test create, save, and share</li><li>Review function logs</li></ol>",
        ownerId: "jordan",
        shares: [
          { userId: "maya", role: "editor" },
          { userId: "sofia", role: "viewer" },
        ],
        minutesAgo: 140,
      }),
      seedDocument({
        id: "jordan-storage-options",
        title: "Persistence options",
        content:
          "<h1>Persistence options</h1><h2>Selected for assessment</h2><p>Local JSON for one-command development and Netlify Blobs for deployed persistence.</p><h2>Production evolution</h2><p>Move to relational records when concurrency and querying increase.</p>",
        ownerId: "jordan",
        shares: [{ userId: "theo", role: "editor" }],
        minutesAgo: 300,
      }),
      seedDocument({
        id: "jordan-security-review",
        title: "Security review notes",
        content:
          "<h1>Security review notes</h1><ul><li>Permissions enforced server-side</li><li>Rich HTML allowlisted</li><li>Request size limited</li><li>URLs constrained to safe schemes</li></ul><p><strong>Next:</strong> Replace simulated identity with authenticated sessions.</p>",
        ownerId: "jordan",
        shares: [{ userId: "priya", role: "viewer" }],
        minutesAgo: 600,
      }),
      seedDocument({
        id: "jordan-test-strategy",
        title: "Test strategy",
        content:
          "<h1>Test strategy</h1><p>Prioritize behavior at system boundaries.</p><ol><li>Exercise the HTTP API</li><li>Verify role enforcement</li><li>Confirm sanitization</li><li>Test storage adapters</li></ol>",
        ownerId: "jordan",
        shares: [],
        minutesAgo: 1100,
      }),
      seedDocument({
        id: "sofia-launch-messaging",
        title: "Launch messaging",
        content:
          "<h1>Launch messaging</h1><p><strong>Core promise:</strong> Keep shared work clear, editable, and easy to hand off.</p><h2>Proof points</h2><ul><li>Focused writing experience</li><li>Simple access roles</li><li>Fast import from existing notes</li></ul>",
        ownerId: "sofia",
        shares: [{ userId: "maya", role: "editor" }],
        minutesAgo: 65,
      }),
      seedDocument({
        id: "sofia-help-center-draft",
        title: "Help center draft",
        content:
          "<h1>Getting started with Folio</h1><ol><li>Create a new document or import a file</li><li>Use the toolbar to format content</li><li>Share with a teammate as viewer or editor</li><li>Return to the dashboard to find saved work</li></ol>",
        ownerId: "sofia",
        shares: [{ userId: "priya", role: "editor" }],
        minutesAgo: 155,
      }),
      seedDocument({
        id: "sofia-campaign-brief",
        title: "Early access campaign brief",
        content:
          "<h1>Early access campaign brief</h1><h2>Audience</h2><p>Small product and operations teams coordinating shared projects.</p><h2>Call to action</h2><p>Bring one active document and invite one teammate.</p>",
        ownerId: "sofia",
        shares: [{ userId: "theo", role: "viewer" }],
        minutesAgo: 330,
      }),
      seedDocument({
        id: "sofia-faq",
        title: "Product FAQ",
        content:
          "<h1>Product FAQ</h1><h2>Does Folio save automatically?</h2><p>Yes. Editable documents save after a short pause.</p><h2>Which files can I import?</h2><p>Plain text and Markdown files up to 1 MB.</p>",
        ownerId: "sofia",
        shares: [{ userId: "jordan", role: "editor" }],
        minutesAgo: 690,
      }),
      seedDocument({
        id: "sofia-content-calendar",
        title: "Content calendar",
        content:
          "<h1>Content calendar</h1><ul><li>Week 1: Problem story</li><li>Week 2: Product walkthrough</li><li>Week 3: Customer workflow</li><li>Week 4: Behind the build</li></ul>",
        ownerId: "sofia",
        shares: [],
        minutesAgo: 1300,
      }),
    ],
  };
}

export function mergeSeedData(data) {
  const seeded = seedData();
  let changed = false;
  const existingUserIds = new Set(data.users.map((user) => user.id));
  const missingUsers = seeded.users.filter(
    (user) => !existingUserIds.has(user.id),
  );
  if (missingUsers.length) {
    data.users.push(...missingUsers);
    changed = true;
  }

  const existingDocumentIds = new Set(
    data.documents.map((document) => document.id),
  );
  const missingDocuments = seeded.documents.filter(
    (document) => !existingDocumentIds.has(document.id),
  );
  if (missingDocuments.length) {
    data.documents.push(...missingDocuments);
    changed = true;
  }

  return changed;
}

function normalizeTitle(title) {
  const clean = String(title ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return clean || "Untitled document";
}

export class DocumentStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = null;
    this.writeQueue = Promise.resolve();
  }

  async init() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      this.data = JSON.parse(await fs.readFile(this.filePath, "utf8"));
      if (mergeSeedData(this.data)) {
        await this.persist();
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      this.data = seedData();
      await this.persist();
    }
  }

  async persist() {
    const payload = JSON.stringify(this.data, null, 2);
    const tempPath = `${this.filePath}.${crypto.randomUUID()}.tmp`;
    this.writeQueue = this.writeQueue.then(async () => {
      await fs.writeFile(tempPath, payload, "utf8");
      await fs.rename(tempPath, this.filePath);
    });
    return this.writeQueue;
  }

  requireUser(userId) {
    const user = this.data.users.find((candidate) => candidate.id === userId);
    if (!user) throw new AppError(401, "Choose a valid user.", "INVALID_USER");
    return user;
  }

  findDocument(documentId) {
    const document = this.data.documents.find(
      (candidate) => candidate.id === documentId,
    );
    if (!document) {
      throw new AppError(404, "Document not found.", "DOCUMENT_NOT_FOUND");
    }
    return document;
  }

  permissionFor(document, userId) {
    if (document.ownerId === userId) return "owner";
    return (
      document.shares.find((share) => share.userId === userId)?.role ?? null
    );
  }

  requireAccess(document, userId, allowed) {
    this.requireUser(userId);
    const permission = this.permissionFor(document, userId);
    if (!allowed.includes(permission)) {
      throw new AppError(
        403,
        "You do not have permission to perform this action.",
        "FORBIDDEN",
      );
    }
    return permission;
  }

  documentView(document, userId, includeContent = false) {
    const owner = this.requireUser(document.ownerId);
    const permission = this.permissionFor(document, userId);
    const text = plainTextFromHtml(document.content);
    const view = {
      id: document.id,
      title: document.title,
      owner: {
        id: owner.id,
        name: owner.name,
        initials: owner.initials,
        color: owner.color,
      },
      permission,
      isOwned: permission === "owner",
      collaborators: document.shares.map((share) => {
        const user = this.requireUser(share.userId);
        return {
          id: user.id,
          name: user.name,
          initials: user.initials,
          color: user.color,
          role: share.role,
        };
      }),
      preview: text.slice(0, 150),
      wordCount: text ? text.split(/\s+/).length : 0,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
    if (includeContent) view.content = document.content;
    return view;
  }

  bootstrap(userId) {
    this.requireUser(userId);
    const documents = this.data.documents
      .filter((document) => this.permissionFor(document, userId))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((document) => this.documentView(document, userId));

    return {
      users: this.data.users,
      currentUserId: userId,
      documents,
    };
  }

  getDocument(documentId, userId) {
    const document = this.findDocument(documentId);
    this.requireAccess(document, userId, ["owner", "editor", "viewer"]);
    return this.documentView(document, userId, true);
  }

  async createDocument({ userId, title, content = "<p><br></p>" }) {
    this.requireUser(userId);
    const timestamp = now();
    const document = {
      id: crypto.randomUUID(),
      title: normalizeTitle(title),
      content: sanitizeHtml(content).slice(0, 500_000),
      ownerId: userId,
      shares: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.data.documents.push(document);
    await this.persist();
    return this.documentView(document, userId, true);
  }

  async updateDocument(documentId, { userId, title, content }) {
    const document = this.findDocument(documentId);
    this.requireAccess(document, userId, ["owner", "editor"]);

    if (title !== undefined) {
      const normalized = normalizeTitle(title);
      if (normalized.length > 120) {
        throw new AppError(
          400,
          "Document titles must be 120 characters or fewer.",
          "TITLE_TOO_LONG",
        );
      }
      document.title = normalized;
    }
    if (content !== undefined) {
      if (String(content).length > 500_000) {
        throw new AppError(
          413,
          "Document content is too large.",
          "CONTENT_TOO_LARGE",
        );
      }
      document.content = sanitizeHtml(content);
    }
    document.updatedAt = now();
    await this.persist();
    return this.documentView(document, userId, true);
  }

  async shareDocument(documentId, { userId, targetUserId, role }) {
    const document = this.findDocument(documentId);
    this.requireAccess(document, userId, ["owner"]);
    this.requireUser(targetUserId);

    if (targetUserId === document.ownerId) {
      throw new AppError(
        400,
        "The owner already has full access.",
        "OWNER_SHARE",
      );
    }
    if (!["viewer", "editor"].includes(role)) {
      throw new AppError(400, "Choose viewer or editor access.", "INVALID_ROLE");
    }

    const existing = document.shares.find(
      (share) => share.userId === targetUserId,
    );
    if (existing) existing.role = role;
    else document.shares.push({ userId: targetUserId, role });
    document.updatedAt = now();
    await this.persist();
    return this.documentView(document, userId, true);
  }

  async removeShare(documentId, { userId, targetUserId }) {
    const document = this.findDocument(documentId);
    this.requireAccess(document, userId, ["owner"]);
    const previousLength = document.shares.length;
    document.shares = document.shares.filter(
      (share) => share.userId !== targetUserId,
    );
    if (document.shares.length === previousLength) {
      throw new AppError(404, "Collaborator not found.", "SHARE_NOT_FOUND");
    }
    document.updatedAt = now();
    await this.persist();
    return this.documentView(document, userId, true);
  }

  async importDocument({ userId, filename, content }) {
    this.requireUser(userId);
    const extension = path.extname(String(filename ?? "")).toLowerCase();
    if (![".txt", ".md", ".markdown"].includes(extension)) {
      throw new AppError(
        400,
        "Supported file types are .txt, .md, and .markdown.",
        "UNSUPPORTED_FILE",
      );
    }
    if (Buffer.byteLength(String(content ?? ""), "utf8") > 1_000_000) {
      throw new AppError(
        413,
        "Imported files must be smaller than 1 MB.",
        "FILE_TOO_LARGE",
      );
    }

    const title = path.basename(filename, extension).replace(/[-_]+/g, " ");
    const html =
      extension === ".txt" ? textToHtml(content) : markdownToHtml(content);
    return this.createDocument({ userId, title, content: html });
  }
}
