const homeTab = document.getElementById("homeTab");
const historyTab = document.getElementById("historyTab");
const aboutTab = document.getElementById("aboutTab");

const homeSection = document.getElementById("homeSection");
const historySection = document.getElementById("historySection");
const aboutSection = document.getElementById("aboutSection");

const mdInput = document.getElementById("mdInput");
const mdPreview = document.getElementById("mdPreview");
const statusMsg = document.getElementById("statusMsg");

const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const DRAFT_KEY = "mdPreviewerDraft";
const HISTORY_KEY = "mdPreviewerHistory";

let historyItems = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");

function setActiveTab(tab) {
  homeSection.classList.toggle("hidden", tab !== "home");
  historySection.classList.toggle("hidden", tab !== "history");
  aboutSection.classList.toggle("hidden", tab !== "about");

  homeTab.classList.toggle("active", tab === "home");
  historyTab.classList.toggle("active", tab === "history");
  aboutTab.classList.toggle("active", tab === "about");

  if (tab === "history") {
    renderHistory();
  }
}

homeTab.addEventListener("click", () => setActiveTab("home"));
historyTab.addEventListener("click", () => setActiveTab("history"));
aboutTab.addEventListener("click", () => setActiveTab("about"));

function setStatus(message, isError = false) {
  statusMsg.textContent = message;
  statusMsg.style.color = isError ? "#cf222e" : "#0969da";
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseInline(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  return out;
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let inCodeBlock = false;
  let inList = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (inList) {
        html.push("</ul>");
        inList = false;
      }
      if (!inCodeBlock) {
        html.push("<pre><code>");
        inCodeBlock = true;
      } else {
        html.push("</code></pre>");
        inCodeBlock = false;
      }
      continue;
    }

    if (inCodeBlock) {
      html.push(`${escapeHtml(line)}\n`);
      continue;
    }

    if (/^###\s+/.test(line)) {
      if (inList) { html.push("</ul>"); inList = false; }
      html.push(`<h3>${parseInline(line.replace(/^###\s+/, ""))}</h3>`);
    } else if (/^##\s+/.test(line)) {
      if (inList) { html.push("</ul>"); inList = false; }
      html.push(`<h2>${parseInline(line.replace(/^##\s+/, ""))}</h2>`);
    } else if (/^#\s+/.test(line)) {
      if (inList) { html.push("</ul>"); inList = false; }
      html.push(`<h1>${parseInline(line.replace(/^#\s+/, ""))}</h1>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${parseInline(line.replace(/^[-*]\s+/, ""))}</li>`);
    } else if (line.trim() === "") {
      if (inList) { html.push("</ul>"); inList = false; }
    } else {
      if (inList) { html.push("</ul>"); inList = false; }
      html.push(`<p>${parseInline(line)}</p>`);
    }
  }

  if (inList) html.push("</ul>");
  if (inCodeBlock) html.push("</code></pre>");

  return html.join("");
}

function updatePreview() {
  const raw = mdInput.value;
  localStorage.setItem(DRAFT_KEY, raw);
  mdPreview.innerHTML = renderMarkdown(raw);
}

function saveHistory(raw) {
  if (!raw.trim()) {
    setStatus("Nothing to save.", true);
    return;
  }
  historyItems.unshift({
    id: Date.now(),
    raw,
    time: new Date().toLocaleString(),
  });
  historyItems = historyItems.slice(0, 15);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(historyItems));
  setStatus("Saved snapshot to History.");
}

function renderHistory() {
  historyList.innerHTML = "";

  if (historyItems.length === 0) {
    const empty = document.createElement("li");
    empty.className = "history-empty";
    empty.textContent = "No saved snapshots yet.";
    historyList.appendChild(empty);
    return;
  }

  historyItems.forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const meta = document.createElement("div");
    meta.className = "history-meta";
    meta.innerHTML = `<strong>Draft</strong><span>${item.time}</span>`;

    const preview = document.createElement("div");
    preview.className = "history-text";
    preview.textContent = item.raw;

    const actions = document.createElement("div");
    actions.className = "history-actions";

    const loadBtn = document.createElement("button");
    loadBtn.type = "button";
    loadBtn.textContent = "Load";
    loadBtn.addEventListener("click", () => {
      mdInput.value = item.raw;
      updatePreview();
      setActiveTab("home");
      setStatus("Loaded draft from History.");
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "secondary";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      historyItems = historyItems.filter((h) => h.id !== item.id);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(historyItems));
      renderHistory();
    });

    actions.append(loadBtn, delBtn);
    li.append(meta, preview, actions);
    historyList.appendChild(li);
  });
}

mdInput.addEventListener("input", updatePreview);

document.getElementById("saveSnapshotBtn").addEventListener("click", () => {
  saveHistory(mdInput.value);
});

document.getElementById("sampleBtn").addEventListener("click", () => {
  mdInput.value = [
    "# Day 06 Notes",
    "Building a **vanilla JS** Markdown previewer with `localStorage`.",
    "- Live HTML preview",
    "- Snapshot History",
    "- Clean light UI",
    "```js",
    "const day = 6;",
    "console.log(day);",
    "```",
  ].join("\n");
  updatePreview();
  setStatus("Sample loaded.");
});

document.getElementById("copyHtmlBtn").addEventListener("click", async () => {
  if (!mdPreview.innerHTML.trim()) {
    setStatus("Nothing to copy.", true);
    return;
  }
  await navigator.clipboard.writeText(mdPreview.innerHTML);
  setStatus("Rendered HTML copied.");
});

document.getElementById("resetBtn").addEventListener("click", () => {
  mdInput.value = "";
  updatePreview();
  setStatus("Cleared.");
  mdInput.focus();
});

clearHistoryBtn.addEventListener("click", () => {
  historyItems = [];
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

// Initial load
mdInput.value = localStorage.getItem(DRAFT_KEY) || "";
updatePreview();
