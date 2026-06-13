const state = {
  currentUserId: localStorage.getItem("folio-user") || "maya",
  users: [],
  documents: [],
  activeDocument: null,
  filter: "all",
  search: "",
  saveTimer: null,
  saving: false,
  saveAgain: false,
  toastTimer: null,
};

const elements = {
  accessList: document.querySelector("#accessList"),
  allCount: document.querySelector("#allCount"),
  backButton: document.querySelector("#backButton"),
  blockFormat: document.querySelector("#blockFormat"),
  closeShare: document.querySelector("#closeShare"),
  collaboratorStack: document.querySelector("#collaboratorStack"),
  createButton: document.querySelector("#createButton"),
  currentAvatar: document.querySelector("#currentAvatar"),
  dashboardView: document.querySelector("#dashboardView"),
  documentContent: document.querySelector("#documentContent"),
  documentGrid: document.querySelector("#documentGrid"),
  documentTitle: document.querySelector("#documentTitle"),
  editorView: document.querySelector("#editorView"),
  emptyCreate: document.querySelector("#emptyCreate"),
  emptyMessage: document.querySelector("#emptyMessage"),
  emptyState: document.querySelector("#emptyState"),
  fileInput: document.querySelector("#fileInput"),
  importButton: document.querySelector("#importButton"),
  lastUpdated: document.querySelector("#lastUpdated"),
  loadingScreen: document.querySelector("#loadingScreen"),
  ownedCount: document.querySelector("#ownedCount"),
  permissionBadge: document.querySelector("#permissionBadge"),
  saveLine: document.querySelector(".save-line"),
  saveStatus: document.querySelector("#saveStatus"),
  searchInput: document.querySelector("#searchInput"),
  sectionSummary: document.querySelector("#sectionSummary"),
  sectionTitle: document.querySelector("#sectionTitle"),
  shareButton: document.querySelector("#shareButton"),
  shareDescription: document.querySelector("#shareDescription"),
  shareDialog: document.querySelector("#shareDialog"),
  shareForm: document.querySelector("#shareForm"),
  shareRole: document.querySelector("#shareRole"),
  shareUser: document.querySelector("#shareUser"),
  sharedCount: document.querySelector("#sharedCount"),
  sidebar: document.querySelector("#sidebar"),
  sidebarCreate: document.querySelector("#sidebarCreate"),
  toast: document.querySelector("#toast"),
  userSelect: document.querySelector("#userSelect"),
  wordCount: document.querySelector("#wordCount"),
};

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error?.message || "The request could not be completed.");
  }
  return body;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function avatarMarkup(user, className = "") {
  return `<span class="avatar ${className}" style="background:${escapeHtml(
    user.color,
  )}" title="${escapeHtml(user.name)}">${escapeHtml(user.initials)}</span>`;
}

function relativeDate(value) {
  const difference = Date.now() - new Date(value).getTime();
  const minutes = Math.max(0, Math.floor(difference / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function showToast(message, type = "success") {
  clearTimeout(state.toastTimer);
  elements.toast.textContent = message;
  elements.toast.className = `toast visible ${type === "error" ? "error" : ""}`;
  state.toastTimer = setTimeout(() => {
    elements.toast.classList.remove("visible");
  }, 3200);
}

function setSaveStatus(message, mode = "saved") {
  elements.saveStatus.textContent = message;
  elements.saveLine.classList.toggle("saving", mode === "saving");
  elements.saveLine.classList.toggle("error", mode === "error");
}

function currentUser() {
  return state.users.find((user) => user.id === state.currentUserId);
}

async function loadWorkspace() {
  const data = await api(
    `/api/bootstrap?userId=${encodeURIComponent(state.currentUserId)}`,
  );
  state.users = data.users;
  state.documents = data.documents;
  renderUserSwitcher();
  renderDashboard();
}

function renderUserSwitcher() {
  elements.userSelect.innerHTML = state.users
    .map(
      (user) =>
        `<option value="${escapeHtml(user.id)}" ${
          user.id === state.currentUserId ? "selected" : ""
        }>${escapeHtml(user.name)}</option>`,
    )
    .join("");
  const user = currentUser();
  if (user) {
    elements.currentAvatar.textContent = user.initials;
    elements.currentAvatar.style.background = user.color;
  }
}

function filteredDocuments() {
  return state.documents.filter((document) => {
    const inFilter =
      state.filter === "all" ||
      (state.filter === "owned" && document.isOwned) ||
      (state.filter === "shared" && !document.isOwned);
    const query = state.search.toLowerCase();
    const inSearch =
      !query ||
      document.title.toLowerCase().includes(query) ||
      document.preview.toLowerCase().includes(query);
    return inFilter && inSearch;
  });
}

function renderDashboard() {
  const owned = state.documents.filter((document) => document.isOwned).length;
  const shared = state.documents.length - owned;
  elements.allCount.textContent = state.documents.length;
  elements.ownedCount.textContent = owned;
  elements.sharedCount.textContent = shared;

  const titles = {
    all: "All documents",
    owned: "Owned by me",
    shared: "Shared with me",
  };
  const documents = filteredDocuments();
  elements.sectionTitle.textContent = titles[state.filter];
  elements.sectionSummary.textContent = `${documents.length} ${
    documents.length === 1 ? "document" : "documents"
  }`;

  elements.documentGrid.innerHTML = documents
    .map((document, index) => {
      const accentColors = ["#244b40", "#e36b45", "#8267a8", "#4a7c73"];
      const ownerLabel = document.isOwned ? "You" : document.owner.name;
      const collaboratorMarkup = document.collaborators
        .slice(0, 3)
        .map((user) => avatarMarkup(user))
        .join("");
      return `
        <article
          class="document-card"
          data-document-id="${escapeHtml(document.id)}"
          tabindex="0"
          role="button"
          aria-label="Open ${escapeHtml(document.title)}"
          style="--card-accent:${accentColors[index % accentColors.length]}"
        >
          <div class="card-topline">
            <span class="access-pill ${document.isOwned ? "" : "shared"}">
              ${document.isOwned ? "Owned" : `Shared / ${escapeHtml(document.permission)}`}
            </span>
            <span class="card-date">${relativeDate(document.updatedAt)}</span>
          </div>
          <h3>${escapeHtml(document.title)}</h3>
          <p class="preview">${escapeHtml(document.preview || "A clear page, ready for ideas.")}</p>
          <footer class="card-footer">
            <div class="owner-line">
              ${avatarMarkup(document.owner)}
              <span>${escapeHtml(ownerLabel)}</span>
            </div>
            ${
              collaboratorMarkup
                ? `<div class="mini-stack" aria-label="${document.collaborators.length} collaborators">${collaboratorMarkup}</div>`
                : `<span>${document.wordCount} words</span>`
            }
          </footer>
        </article>
      `;
    })
    .join("");

  elements.documentGrid.hidden = documents.length === 0;
  elements.emptyState.hidden = documents.length !== 0;
  elements.emptyMessage.textContent = state.search
    ? "Try a different search term."
    : state.filter === "shared"
      ? "Documents shared with you will appear here."
      : "Create a document to start writing.";
}

async function createDocument() {
  try {
    const document = await api("/api/documents", {
      method: "POST",
      body: JSON.stringify({
        userId: state.currentUserId,
        title: "Untitled document",
        content: "<h1>Untitled document</h1><p><br></p>",
      }),
    });
    await loadWorkspace();
    openDocument(document.id);
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function openDocument(documentId) {
  try {
    await flushSave();
    const document = await api(
      `/api/documents/${encodeURIComponent(documentId)}?userId=${encodeURIComponent(
        state.currentUserId,
      )}`,
    );
    state.activeDocument = document;
    renderEditor();
    elements.dashboardView.hidden = true;
    elements.editorView.hidden = false;
    history.replaceState(null, "", `/#${document.id}`);
  } catch (error) {
    showToast(error.message, "error");
    await loadWorkspace();
  }
}

function renderEditor() {
  const document = state.activeDocument;
  const canEdit = ["owner", "editor"].includes(document.permission);
  elements.documentTitle.value = document.title;
  elements.documentTitle.disabled = !canEdit;
  elements.documentContent.innerHTML = document.content || "<p><br></p>";
  elements.documentContent.contentEditable = String(canEdit);
  elements.documentContent.setAttribute(
    "aria-readonly",
    canEdit ? "false" : "true",
  );

  elements.permissionBadge.textContent =
    document.permission === "owner"
      ? "Owner"
      : document.permission === "editor"
        ? "Can edit"
        : "View only";
  elements.permissionBadge.classList.toggle(
    "viewer",
    document.permission === "viewer",
  );
  elements.shareButton.innerHTML =
    document.permission === "owner"
      ? `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7" cy="7" r="2.5"/><path d="M2.8 16c.4-3.2 1.8-5 4.2-5s3.8 1.8 4.2 5M14 5v6M11 8h6"/></svg>Share`
      : `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7" cy="7" r="2.5"/><circle cx="14" cy="8.5" r="2"/><path d="M2.8 16c.4-3.2 1.8-5 4.2-5s3.8 1.8 4.2 5"/></svg>Access`;

  elements.collaboratorStack.innerHTML = [
    avatarMarkup(document.owner),
    ...document.collaborators.map((user) => avatarMarkup(user)),
  ]
    .slice(0, 4)
    .join("");

  globalThis.document.querySelectorAll(".tool-button").forEach((button) => {
    button.disabled = !canEdit;
  });
  elements.blockFormat.disabled = !canEdit;
  updateWordCount();
  setSaveStatus(canEdit ? "All changes saved" : "Viewing only");
  elements.lastUpdated.textContent = `Updated ${relativeDate(document.updatedAt).toLowerCase()}`;
}

function markDirty() {
  if (!state.activeDocument) return;
  updateWordCount();
  setSaveStatus("Unsaved changes", "saving");
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(saveDocument, 700);
}

async function saveDocument() {
  clearTimeout(state.saveTimer);
  state.saveTimer = null;
  if (!state.activeDocument) return;
  if (!["owner", "editor"].includes(state.activeDocument.permission)) return;
  if (state.saving) {
    state.saveAgain = true;
    return;
  }

  state.saving = true;
  setSaveStatus("Saving...", "saving");
  const documentId = state.activeDocument.id;
  try {
    const saved = await api(
      `/api/documents/${encodeURIComponent(documentId)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          userId: state.currentUserId,
          title: elements.documentTitle.value,
          content: elements.documentContent.innerHTML,
        }),
      },
    );
    if (state.activeDocument?.id === documentId) {
      state.activeDocument = saved;
      elements.documentTitle.value = saved.title;
      setSaveStatus("All changes saved");
      elements.lastUpdated.textContent = "Updated just now";
    }
  } catch (error) {
    setSaveStatus("Could not save", "error");
    showToast(error.message, "error");
  } finally {
    state.saving = false;
    if (state.saveAgain) {
      state.saveAgain = false;
      await saveDocument();
    }
  }
}

async function flushSave() {
  if (state.saveTimer) await saveDocument();
  while (state.saving) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

async function returnToDashboard() {
  await flushSave();
  state.activeDocument = null;
  elements.editorView.hidden = true;
  elements.dashboardView.hidden = false;
  history.replaceState(null, "", "/");
  await loadWorkspace();
}

function updateWordCount() {
  const text = elements.documentContent.innerText.trim();
  const words = text ? text.split(/\s+/).length : 0;
  elements.wordCount.textContent = `${words} ${words === 1 ? "word" : "words"}`;
}

function executeCommand(command, value = null) {
  if (!["owner", "editor"].includes(state.activeDocument?.permission)) return;
  elements.documentContent.focus();
  globalThis.document.execCommand(command, false, value);
  markDirty();
  updateToolbarState();
}

function updateToolbarState() {
  globalThis.document.querySelectorAll(".tool-button[data-command]").forEach((button) => {
    const command = button.dataset.command;
    if (["bold", "italic", "underline"].includes(command)) {
      button.classList.toggle(
        "active",
        globalThis.document.queryCommandState(command),
      );
    }
  });
}

function openShareDialog() {
  if (!state.activeDocument) return;
  renderShareDialog();
  elements.shareDialog.showModal();
}

function renderShareDialog() {
  const document = state.activeDocument;
  const owner = document.owner;
  const isOwner = document.permission === "owner";
  const sharedIds = new Set(document.collaborators.map((user) => user.id));
  const availableUsers = state.users.filter(
    (user) => user.id !== owner.id && !sharedIds.has(user.id),
  );

  elements.shareForm.hidden = !isOwner || availableUsers.length === 0;
  elements.shareDescription.textContent = isOwner
    ? "Invite a teammate to view or edit this document."
    : "Only the document owner can change access.";
  elements.shareUser.innerHTML = availableUsers
    .map(
      (user) =>
        `<option value="${escapeHtml(user.id)}">${escapeHtml(user.name)}</option>`,
    )
    .join("");

  const ownerRow = accessRowMarkup(owner, "owner", false);
  const collaboratorRows = document.collaborators
    .map((user) => accessRowMarkup(user, user.role, isOwner))
    .join("");
  elements.accessList.innerHTML = ownerRow + collaboratorRows;
}

function accessRowMarkup(user, role, canRemove) {
  const fullUser = state.users.find((candidate) => candidate.id === user.id) || user;
  return `
    <div class="access-row">
      ${avatarMarkup(fullUser)}
      <div class="access-details">
        <strong>${escapeHtml(fullUser.name)}</strong>
        <span>${escapeHtml(fullUser.email || "")}</span>
      </div>
      <div class="access-role">
        <span>${role}</span>
        ${
          canRemove
            ? `<button class="remove-access" data-remove-user="${escapeHtml(
                fullUser.id,
              )}" aria-label="Remove ${escapeHtml(fullUser.name)}">
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>
              </button>`
            : ""
        }
      </div>
    </div>
  `;
}

async function shareDocument(event) {
  event.preventDefault();
  try {
    state.activeDocument = await api(
      `/api/documents/${encodeURIComponent(state.activeDocument.id)}/share`,
      {
        method: "POST",
        body: JSON.stringify({
          userId: state.currentUserId,
          targetUserId: elements.shareUser.value,
          role: elements.shareRole.value,
        }),
      },
    );
    renderEditor();
    renderShareDialog();
    showToast("Access updated.");
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function removeAccess(userId) {
  try {
    state.activeDocument = await api(
      `/api/documents/${encodeURIComponent(
        state.activeDocument.id,
      )}/share/${encodeURIComponent(userId)}?userId=${encodeURIComponent(
        state.currentUserId,
      )}`,
      { method: "DELETE" },
    );
    renderEditor();
    renderShareDialog();
    showToast("Access removed.");
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function importFile(file) {
  if (!file) return;
  const extension = file.name.toLowerCase().split(".").pop();
  if (!["txt", "md", "markdown"].includes(extension)) {
    showToast("Choose a .txt, .md, or .markdown file.", "error");
    return;
  }
  if (file.size > 1_000_000) {
    showToast("Imported files must be smaller than 1 MB.", "error");
    return;
  }

  try {
    elements.importButton.disabled = true;
    elements.importButton.textContent = "Importing...";
    const imported = await api("/api/import", {
      method: "POST",
      body: JSON.stringify({
        userId: state.currentUserId,
        filename: file.name,
        content: await file.text(),
      }),
    });
    await loadWorkspace();
    showToast(`${file.name} imported.`);
    openDocument(imported.id);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    elements.importButton.disabled = false;
    elements.importButton.innerHTML =
      '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M6 7l4-4 4 4M4 12v4h12v-4"/></svg>Import file';
    elements.fileInput.value = "";
  }
}

function bindEvents() {
  [elements.createButton, elements.sidebarCreate, elements.emptyCreate].forEach(
    (button) => button.addEventListener("click", createDocument),
  );
  elements.importButton.addEventListener("click", () => elements.fileInput.click());
  elements.fileInput.addEventListener("change", () =>
    importFile(elements.fileInput.files[0]),
  );
  elements.userSelect.addEventListener("change", async (event) => {
    await flushSave();
    state.currentUserId = event.target.value;
    localStorage.setItem("folio-user", state.currentUserId);
    if (state.activeDocument) {
      await returnToDashboard();
    } else {
      await loadWorkspace();
    }
    showToast(`Now viewing as ${currentUser().name}.`);
  });
  elements.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value.trim();
    renderDashboard();
  });
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      document.querySelectorAll(".nav-item").forEach((item) => {
        item.classList.toggle("active", item === button);
      });
      renderDashboard();
    });
  });
  elements.documentGrid.addEventListener("click", (event) => {
    const card = event.target.closest("[data-document-id]");
    if (card) openDocument(card.dataset.documentId);
  });
  elements.documentGrid.addEventListener("keydown", (event) => {
    const card = event.target.closest("[data-document-id]");
    if (card && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      openDocument(card.dataset.documentId);
    }
  });
  elements.backButton.addEventListener("click", returnToDashboard);
  elements.documentContent.addEventListener("input", markDirty);
  elements.documentContent.addEventListener("keyup", updateToolbarState);
  elements.documentContent.addEventListener("mouseup", updateToolbarState);
  elements.documentTitle.addEventListener("input", markDirty);
  elements.documentTitle.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      elements.documentContent.focus();
    }
  });
  document.querySelectorAll(".tool-button[data-command]").forEach((button) => {
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", () => executeCommand(button.dataset.command));
  });
  elements.blockFormat.addEventListener("change", () =>
    executeCommand("formatBlock", elements.blockFormat.value),
  );
  elements.shareButton.addEventListener("click", openShareDialog);
  elements.closeShare.addEventListener("click", () => elements.shareDialog.close());
  elements.shareDialog.addEventListener("click", (event) => {
    if (event.target === elements.shareDialog) elements.shareDialog.close();
  });
  elements.shareForm.addEventListener("submit", shareDocument);
  elements.accessList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-user]");
    if (button) removeAccess(button.dataset.removeUser);
  });
  window.addEventListener("beforeunload", (event) => {
    if (state.saveTimer || state.saving) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
}

async function init() {
  bindEvents();
  try {
    await loadWorkspace();
    const requestedDocument = location.hash.slice(1);
    if (requestedDocument) await openDocument(requestedDocument);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    elements.loadingScreen.classList.add("hidden");
    setTimeout(() => elements.loadingScreen.remove(), 300);
  }
}

init();
