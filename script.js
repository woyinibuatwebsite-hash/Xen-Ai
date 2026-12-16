
/* =========================================
   XIN PERSONAL PORTFOLIO
   XEN AI + SUPABASE + CHAT HISTORY
   REQUEST / SESSION LOOP FIX
========================================= */

// NAVBAR
const menuBtn = document.getElementById("menuBtn");
const navMenu = document.getElementById("navMenu");

if (menuBtn && navMenu) {
  menuBtn.addEventListener("click", () => {
    menuBtn.classList.toggle("active");
    navMenu.classList.toggle("open");
  });

  document.querySelectorAll("#navMenu a").forEach(link => {
    link.addEventListener("click", () => {
      menuBtn.classList.remove("active");
      navMenu.classList.remove("open");
    });
  });
}

// XEN AI ELEMENTS
const chat = document.getElementById("chat");
const promptInput = document.getElementById("prompt");
const sendBtn = document.getElementById("send");
const xenSupabase = window.supabaseClient || null;
const xenAttachmentInput = document.getElementById("xenAttachmentInput");
const xenAttachButton = document.getElementById("xenAttachButton");
const xenAttachmentPreview = document.getElementById("xenAttachmentPreview");
let xenPendingAttachments = [];
const xenExternalLibraries = {};
function xenLoadLibrary(name, url, readyCheck) {
  if (readyCheck()) return Promise.resolve();
  if (xenExternalLibraries[name]) return xenExternalLibraries[name];
  xenExternalLibraries[name] = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url; script.async = true;
    script.onload = () => readyCheck() ? resolve() : reject(new Error("Library " + name + " gagal dimuat."));
    script.onerror = () => reject(new Error("Gagal memuat pemroses " + name + "."));
    document.head.appendChild(script);
  });
  return xenExternalLibraries[name];
}
async function xenConvertAacToWav(file) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass || !window.OfflineAudioContext) throw new Error("Browser tidak mendukung konversi AAC.");
  const decoder = new AudioContextClass();
  try {
    const decoded = await decoder.decodeAudioData(await file.arrayBuffer());
    const sampleRate = 16000;
    const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * sampleRate), sampleRate);
    const source = offline.createBufferSource(); source.buffer = decoded; source.connect(offline.destination); source.start(0);
    const rendered = await offline.startRendering();
    const samples = rendered.getChannelData(0);
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const write = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
    write(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); write(8, "WAVE"); write(12, "fmt ");
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, "data"); view.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) { const value = Math.max(-1, Math.min(1, samples[i])); view.setInt16(44 + i * 2, value < 0 ? value * 32768 : value * 32767, true); }
    return new File([buffer], file.name.replace(/\.aac$/i, ".wav"), { type: "audio/wav" });
  } finally { await decoder.close().catch(() => {}); }
}
async function xenReadPdf(file) {
  await xenLoadLibrary("pdfjs", "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", () => !!window.pdfjsLib);
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let pageNo = 1; pageNo <= Math.min(pdf.numPages, 25); pageNo++) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    pages.push("PAGE " + pageNo + ": " + content.items.map(item => item.str || "").join(" "));
  }
  return "PDF · " + pdf.numPages + " pages" + (pdf.numPages > 25 ? " (first 25 pages extracted)" : "") + "\n" + pages.join("\n");
}
async function xenReadDocx(file) {
  await xenLoadLibrary("mammoth", "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js", () => !!window.mammoth);
  const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value || "";
}
async function xenReadArchive(file) {
  await xenLoadLibrary("jszip", "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js", () => !!window.JSZip);
  const archive = await window.JSZip.loadAsync(file, { checkCRC32: false });
  const names = Object.keys(archive.files);
  const output = ["ARCHIVE CONTENTS (" + names.length + " entries):", ...names.slice(0, 250).map(name => "- " + name)];
  let total = 0, readCount = 0;
  const textExt = /\.(txt|md|csv|json|xml|html|css|js|ts|jsx|tsx|py|lua|java|c|cpp|h|hpp|cs|php|rb|go|rs|sql|sh|bat|yml|yaml|toml|ini|log|svg|properties|gradle|kt|java)$/i;
  for (const name of names) {
    const entry = archive.files[name];
    if (entry.dir || !textExt.test(name) || entry._data?.uncompressedSize > 300000) continue;
    if (readCount >= 20 || total >= 50000) break;
    try {
      const content = await entry.async("string");
      const piece = content.slice(0, Math.max(0, 50000 - total));
      if (piece.trim()) { output.push("\nFILE: " + name + "\n" + piece); total += piece.length; readCount++; }
    } catch (_) {}
  }
  if (/\.apk$/i.test(file.name)) {
    output.push("\nAPK STATIC STRINGS (not executable code):");
    for (const name of names.filter(n => /(^|\/)(AndroidManifest\.xml|classes\d*\.dex|resources\.arsc)$/i.test(n)).slice(0, 12)) {
      try {
        const bytes = await archive.files[name].async("uint8array");
        let run = "", found = [];
        for (const byte of bytes) {
          if (byte >= 32 && byte <= 126) run += String.fromCharCode(byte);
          else { if (run.length >= 5) found.push(run); run = ""; }
          if (found.length >= 400) break;
        }
        if (run.length >= 5) found.push(run);
        output.push("\n" + name + " strings:\n" + found.slice(0, 180).join("\n"));
      } catch (_) {}
    }
    output.push("\nAPK note: static file listing and readable strings only; this does not run the app or fully decode binary Android resources.");
  }
  return output.join("\n").slice(0, 60000);
}

function renderXenAttachments() {
  if (!xenAttachmentPreview) return;
  xenAttachmentPreview.replaceChildren();
  xenPendingAttachments.forEach((file, index) => {
    const chip = document.createElement("span"); chip.className = "xen-attachment-chip";
    chip.append(document.createTextNode(((file.type || "").startsWith("image/") ? "🖼 " : (file.type || "").startsWith("video/") ? "🎬 " : "📎 ") + file.name));
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "×";
    remove.addEventListener("click", () => { xenPendingAttachments.splice(index, 1); renderXenAttachments(); });
    chip.appendChild(remove); xenAttachmentPreview.appendChild(chip);
  });
}
xenAttachButton?.addEventListener("click", () => xenAttachmentInput?.click());
xenAttachmentInput?.addEventListener("change", () => {
  for (const file of Array.from(xenAttachmentInput.files || [])) {
    if (file.size > 25 * 1024 * 1024) { addMessage("Ukuran " + file.name + " melebihi batas 25 MB per file.", "ai"); continue; }
    if (xenPendingAttachments.length >= 5) { addMessage("Maksimal 5 lampiran per pesan.", "ai"); break; }
    if (xenPendingAttachments.some(item => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified)) continue;
    xenPendingAttachments.push(file);
  }
  renderXenAttachments(); xenAttachmentInput.value = "";
});

let conversationHistory = [];
let currentConversationId = null;
let currentUserId = null;
let isTyping = false;
let isSaving = false;
let saveQueue = Promise.resolve();
let authSyncVersion = 0;
let lastAuthEventUserId = undefined;

// XIN PERSONALITY SWITCH
const XIN_PERSONALITIES = {
  professional: { label: "Professional", hint: "Rapi · Terstruktur & serius" },
  casual: { label: "Santai", hint: "Santai · Natural & ramah" },
  toxic: { label: "Toxic", hint: "Sarkas · Ceplas-ceplos & pedas" }
};
let xinPersonality = localStorage.getItem("xin-ai-personality") || "casual";
if (!XIN_PERSONALITIES[xinPersonality]) xinPersonality = "casual";

function setXinPersonality(mode) {
  if (!XIN_PERSONALITIES[mode]) return;
  xinPersonality = mode;
  localStorage.setItem("xin-ai-personality", mode);
  document.querySelectorAll("[data-personality]").forEach(button => {
    const active = button.dataset.personality === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const hint = document.getElementById("xinPersonalityHint");
  if (hint) hint.textContent = XIN_PERSONALITIES[mode].hint;
  const model = document.querySelector(".ai-model");
  if (model) model.textContent = "XEN · " + XIN_PERSONALITIES[mode].label.toUpperCase();
}

function handleXenModeCommand(rawMessage) {
  const command = rawMessage.trim().toLowerCase();
  const commands = {
    "/professional": "professional",
    "/santai": "casual",
    "/toxic": "toxic"
  };
  const mode = commands[command];
  if (!mode) return false;

  setXinPersonality(mode);
  if (promptInput) promptInput.value = "";
  promptInput?.focus();
  return true;
}

document.querySelectorAll("[data-personality]").forEach(button => {
  button.addEventListener("click", () => setXinPersonality(button.dataset.personality));
});
setXinPersonality(xinPersonality);

// SESSION
// Supabase handles token refresh automatically.
// Avoid manually refreshing on every request.
async function getCurrentSession() {
  if (!xenSupabase) throw new Error("Supabase belum berhasil dimuat.");
  const session = window.xinCurrentSession || null;
  if (!session?.access_token || !session?.user?.id) {
    throw new Error("Sesi login belum siap atau sudah berakhir. Coba login kembali.");
  }
  return session;
}

// HISTORY STYLE
const historyStyle = document.createElement("style");

historyStyle.textContent = `
.ai-history-toolbar {
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:10px;
  padding:12px 16px;
  border-bottom:1px solid rgba(255,255,255,.09);
}
.ai-history-toolbar button,
.ai-history-actions button {
  background:#172033;
  border:1px solid rgba(255,255,255,.1);
  color:#e2e8f0;
  padding:8px 12px;
  border-radius:7px;
  cursor:pointer;
  font:inherit;
  font-size:12px;
}
.ai-history-toolbar button:hover,
.ai-history-actions button:hover {
  border-color:#55eaff;
  color:#55eaff;
}
.ai-history-panel {
  display:none;
  padding:14px;
  background:#0b1222;
  border-bottom:1px solid rgba(255,255,255,.1);
  max-height:320px;
  overflow-y:auto;
}
.ai-history-panel.active {
  display:block;
}
.ai-history-heading {
  color:#94a3b8;
  font-size:11px;
  letter-spacing:1px;
  margin-bottom:10px;
  font-weight:700;
}
.ai-history-item {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  padding:10px;
  margin-bottom:7px;
  border-radius:8px;
  background:#111c30;
  border:1px solid transparent;
}
.ai-history-item.active {
  border-color:#55eaff;
}
.ai-history-open {
  flex:1;
  min-width:0;
  color:#e2e8f0;
  background:none;
  border:0;
  text-align:left;
  cursor:pointer;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
  font:inherit;
  font-size:13px;
}
.ai-history-actions {
  display:flex;
  gap:5px;
}
.ai-history-actions button {
  padding:5px 7px;
}
.ai-history-empty {
  color:#94a3b8;
  font-size:13px;
  padding:12px 0;
}
.ai-history-status {
  color:#94a3b8;
  font-size:11px;
  padding:5px 16px 10px;
}
`;

document.head.appendChild(historyStyle);


const xenLivePreviewStyle = document.createElement("style");
xenLivePreviewStyle.textContent = `
.xen-live-preview{margin-top:14px;border:1px solid rgba(85,234,255,.25);border-radius:13px;overflow:hidden;background:#08111f}
.xen-live-preview-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:#101d30;color:#bcefff;font-size:11px;letter-spacing:.8px}
.xen-live-preview-actions{display:flex;gap:6px;flex-wrap:wrap}
.xen-live-preview button{border:1px solid rgba(85,234,255,.28);background:#13253a;color:#dffaff;border-radius:7px;padding:7px 10px;font:inherit;font-size:11px;cursor:pointer}
.xen-live-preview button:hover{background:#17405a}
.xen-live-preview-frame{display:block;width:100%;height:420px;border:0;background:#fff}
.xen-live-preview-frame.mobile{width:min(390px,100%);height:680px;margin:12px auto;border:1px solid #55eaff;border-radius:16px}
.xen-live-preview-status{padding:7px 12px;color:#91a6ba;font-size:11px}
`;
document.head.appendChild(xenLivePreviewStyle);


// HISTORY ELEMENTS
let historyPanel = document.getElementById("historyPanel");
let historyList = document.getElementById("historyList");
let historyStatus = null;

const container = chat?.closest(".ai-container");

if (container) {
  const header = container.querySelector(".ai-header");

  let historyToggle = document.getElementById("historyToggle");
  let newChatButton = document.getElementById("newConversation");

  if (!historyToggle || !newChatButton) {
    const toolbar = document.createElement("div");
    toolbar.className = "ai-history-toolbar";

    toolbar.innerHTML = `
      <button type="button" id="historyToggle">
        ☰ Riwayat
      </button>

      <button type="button" id="newConversation">
        ＋ Chat Baru
      </button>
    `;

    if (header) {
      header.insertAdjacentElement("afterend", toolbar);
    }

    historyToggle = toolbar.querySelector("#historyToggle");
    newChatButton = toolbar.querySelector("#newConversation");
  }

  if (!historyPanel) {
    historyPanel = document.createElement("div");
    historyPanel.id = "historyPanel";
    historyPanel.className = "ai-history-panel";

    historyPanel.innerHTML = `
      <div class="ai-history-heading">
        RIWAYAT PERCAKAPAN
      </div>

      <div id="historyList"></div>
    `;

    historyToggle?.parentElement?.insertAdjacentElement(
      "afterend",
      historyPanel
    );
  }

  historyPanel?.classList.add("ai-history-panel");

  if (!historyList && historyPanel) {
    historyList = document.createElement("div");
    historyList.id = "historyList";
    historyPanel.appendChild(historyList);
  }

  historyStatus = document.querySelector(".ai-history-status");

  if (!historyStatus) {
    historyStatus = document.createElement("div");
    historyStatus.className = "ai-history-status";

    historyPanel?.insertAdjacentElement(
      "afterend",
      historyStatus
    );
  }

  historyToggle?.addEventListener("click", async () => {
    const opening = !historyPanel?.classList.contains("active");

    historyPanel?.classList.toggle("active");

    if (opening && currentUserId) {
      await loadHistoryList();
    }
  });

  newChatButton?.addEventListener("click", newConversation);
}

// HISTORY API
async function historyRequest(method, body = {}, id = "") {
  const session = await getCurrentSession();

  if (!session?.access_token) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  const url = id
    ? `/api/conversations?id=${encodeURIComponent(id)}`
    : "/api/conversations";

  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`
    },
    ...(method === "GET" || method === "DELETE"
      ? {}
      : { body: JSON.stringify(body) })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || "Gagal mengakses riwayat percakapan."
    );
  }

  return data;
}

// LOAD HISTORY
async function loadHistoryList() {
  if (!historyList || !currentUserId) return [];

  try {
    const data = await historyRequest("GET");

    historyList.innerHTML = "";

    if (!Array.isArray(data) || data.length === 0) {
      historyList.innerHTML = `
        <div class="ai-history-empty">
          Belum ada riwayat percakapan.
        </div>
      `;

      return [];
    }

    data.forEach(item => {
      const row = document.createElement("div");
      row.className = "ai-history-item";

      if (item.id === currentConversationId) {
        row.classList.add("active");
      }

      const openButton = document.createElement("button");
      openButton.className = "ai-history-open";
      openButton.textContent = item.title || "Chat Baru";
      openButton.title = item.title || "Chat Baru";

      openButton.addEventListener("click", () => {
        openConversation(item.id);
      });

      const actions = document.createElement("div");
      actions.className = "ai-history-actions";

      const renameButton = document.createElement("button");
      renameButton.textContent = "✎";
      renameButton.title = "Ganti nama";

      renameButton.addEventListener("click", async () => {
        const newTitle = prompt(
          "Masukkan judul baru:",
          item.title || "Chat Baru"
        );

        if (!newTitle?.trim()) return;

        try {
          await historyRequest(
            "PATCH",
            { title: newTitle.trim() },
            item.id
          );

          await loadHistoryList();
        } catch (error) {
          alert(error.message);
        }
      });

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "×";
      deleteButton.title = "Hapus percakapan";

      deleteButton.addEventListener("click", async () => {
        if (!confirm(
          `Hapus percakapan "${item.title || "Chat Baru"}"?`
        )) return;

        try {
          await historyRequest("DELETE", {}, item.id);

          if (currentConversationId === item.id) {
            currentConversationId = null;
            conversationHistory = [];
            renderConversation();
          }

          await loadHistoryList();
        } catch (error) {
          alert(error.message);
        }
      });

      actions.append(renameButton, deleteButton);
      row.append(openButton, actions);
      historyList.appendChild(row);
    });

    return data;

  } catch (error) {
    console.error("LOAD HISTORY ERROR:", error);

    historyList.innerHTML = "";

    const errorMessage = document.createElement("div");
    errorMessage.className = "ai-history-empty";
    errorMessage.textContent = error.message;

    historyList.appendChild(errorMessage);

    return [];
  }
}

// SAVE CONVERSATION
// One save after AI response. No automatic history GET after every save.
async function saveConversation() {
  if (!currentUserId || (!conversationHistory.length && !currentConversationId)) return;

  const messagesToSave = conversationHistory.map(message => ({
    role: message.role,
    content: message.content
  }));

  const userIdAtSave = currentUserId;

  saveQueue = saveQueue.then(async () => {
    if (userIdAtSave !== currentUserId) return;

    isSaving = true;

    try {
      const firstUserMessage = messagesToSave.find(
        message => message.role === "user"
      );

      const title = firstUserMessage
        ? firstUserMessage.content.slice(0, 55)
        : "Chat Baru";

      const data = await historyRequest("POST", {
        id: currentConversationId,
        title,
        messages: messagesToSave
      });

      if (userIdAtSave !== currentUserId) return;

      if (data?.id) {
        currentConversationId = data.id;
      }

      if (historyStatus) {
        historyStatus.textContent = "✓ Percakapan tersimpan";
      }

      if (historyPanel?.classList.contains("active")) {
        await loadHistoryList();
      }

    } catch (error) {
      console.error("SAVE CONVERSATION ERROR:", error);

      if (historyStatus) {
        historyStatus.textContent =
          "Gagal menyimpan: " + error.message;
      }

    } finally {
      isSaving = false;
    }
  });

  return saveQueue;
}

// OPEN CONVERSATION
async function openConversation(id) {
  if (isTyping || isSaving) return;

  try {
    if (historyStatus) {
      historyStatus.textContent = "Membuka percakapan...";
    }

    const data = await historyRequest("GET", {}, id);

    if (!data) {
      throw new Error("Percakapan tidak ditemukan.");
    }

    currentConversationId = data.id;

    conversationHistory = Array.isArray(data.messages)
      ? data.messages
      : [];

    renderConversation();

    if (historyStatus) {
      historyStatus.textContent = "Percakapan berhasil dibuka.";
    }

    await loadHistoryList();

    historyPanel?.classList.remove("active");

  } catch (error) {
    console.error("OPEN CONVERSATION ERROR:", error);
    alert(error.message);
  }
}

// RENDER CONVERSATION
function renderConversation() {
  if (!chat) return;

  chat.innerHTML = "";

  if (!conversationHistory.length) {
    chat.innerHTML = `
      <div class="welcome-message" id="welcome">
        <div class="welcome-icon">✦</div>
        <h3>Hello, I'm Xen AI.</h3>
        <p>
          I'm ready to help you.
          What would you like to know today?
        </p>
      </div>
    `;

    return;
  }

  conversationHistory.forEach((message, index) => {
    addMessage(message.content, message.role, index);
  });
}

// NEW CHAT
function newConversation() {
  if (isTyping || isSaving) return;

  currentConversationId = null;
  conversationHistory = [];

  renderConversation();

  if (historyStatus) {
    historyStatus.textContent = "Chat baru siap dimulai.";
  }

  historyPanel?.classList.remove("active");
  promptInput?.focus();
}

// ADD MESSAGE
function addMessage(text, sender, messageIndex = null) {
  if (!chat) return null;

  const message = document.createElement("div");

  message.classList.add(
    sender === "user" ? "user-message" : "ai-message"
  );

  const content = document.createElement("div");
  content.className = "message-content";
  content.textContent = text;
  message.appendChild(content);

  if (sender === "user") {
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "xen-delete-message";
    deleteButton.textContent = "Hapus";
    deleteButton.setAttribute("aria-label", "Hapus pesan ini");
    deleteButton.addEventListener("click", async () => {
      if (isTyping || isSaving) return;
      let targetIndex = Number.isInteger(messageIndex) ? messageIndex : -1;
      if (targetIndex < 0 || !conversationHistory[targetIndex]) {
        targetIndex = conversationHistory.findIndex(item => item.role === "user" && (item.content === text || String(text).startsWith(String(item.content))));
      }
      if (targetIndex < 0) return;
      conversationHistory.splice(targetIndex, 1);
      renderConversation();
      await saveConversation();
    });
    message.appendChild(deleteButton);
  }

  if (sender !== "user" && typeof text === "string") {
    const blocks = [...text.matchAll(/```([\w-]*)\s*\n([\s\S]*?)```/g)];
    const pick = lang => blocks.find(match => match[1].toLowerCase() === lang);
    const htmlBlock = pick("html") || pick("htm");
    const cssBlock = pick("css");
    const jsBlock = pick("js") || pick("javascript");
    if (htmlBlock) {
      const previewCard = document.createElement("section");
      previewCard.className = "xen-live-preview";
      const bar = document.createElement("div");
      bar.className = "xen-live-preview-bar";
      const label = document.createElement("strong");
      label.textContent = "✦ XEN LIVE PREVIEW";
      const actions = document.createElement("div");
      actions.className = "xen-live-preview-actions";
      const run = document.createElement("button");
      run.type = "button";
      run.textContent = "▶ RUN";
      const size = document.createElement("button");
      size.type = "button";
      size.textContent = "▣ MOBILE";
      actions.append(run, size);
      bar.append(label, actions);
      const frame = document.createElement("iframe");
      frame.className = "xen-live-preview-frame";
      frame.title = "Interactive Xen code preview";
      frame.setAttribute("sandbox", "allow-scripts allow-forms");
      frame.setAttribute("referrerpolicy", "no-referrer");
      const statusLine = document.createElement("div");
      statusLine.className = "xen-live-preview-status";
      statusLine.textContent = "Preview siap dijalankan. Interaksi di dalam preview aktif.";
      const html = htmlBlock[2];
      const css = cssBlock ? cssBlock[2] : "";
      const js = jsBlock ? jsBlock[2] : "";
      const makeDocument = () => {
        const safeCss = css.replace(/<\/style/gi, "</sty"+"le>");
        const safeJs = js.replace(/<\/script/gi, "</scr"+"ipt>");
        const hasDocument = /<html[\s>]/i.test(html) || /<!doctype/i.test(html);
        if (hasDocument) {
          let doc = html;
          if (css && !/<style[\s>]/i.test(doc)) doc = doc.replace(/<\/head>/i, "<style>"+safeCss+"</style></head>");
          if (js && !/<script[\s>]/i.test(doc)) doc = doc.replace(/<\/body>/i, "<script>"+safeJs+"</scr"+"ipt></body>");
          return doc;
        }
        return "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><style>"+safeCss+"</style></head><body>"+html+"<script>"+safeJs+"</scr"+"ipt></body></html>";
      };
      const renderPreview = () => {
        frame.srcdoc = makeDocument();
        statusLine.textContent = "Preview aktif — tombol, input, animasi, dan JavaScript dapat dicoba langsung.";
      };
      run.addEventListener("click", renderPreview);
      size.addEventListener("click", () => {
        frame.classList.toggle("mobile");
        size.textContent = frame.classList.contains("mobile") ? "▣ DESKTOP" : "▣ MOBILE";
      });
      previewCard.append(bar, frame, statusLine);
      message.appendChild(previewCard);
      renderPreview();
    }
  }
  chat.appendChild(message);

  chat.scrollTop = chat.scrollHeight;

  return message;
}

// TYPING INDICATOR
function showTyping() {
  if (!chat) return null;

  const typing = document.createElement("div");

  typing.classList.add(
    "ai-message",
    "typing-message"
  );

  const indicator = document.createElement("div");
  indicator.className = "typing-indicator";

  for (let i = 0; i < 3; i++) {
    indicator.appendChild(document.createElement("span"));
  }

  typing.appendChild(indicator);
  chat.appendChild(typing);

  chat.scrollTop = chat.scrollHeight;

  return typing;
}

async function xenExtractVideoFrames(file, count = 3) {
  const source = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'metadata'; video.muted = true; video.playsInline = true; video.src = source;
  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(new Error('Video tidak dapat dibaca oleh browser.'));
    });
    if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('Durasi video tidak valid.');
    const width = video.videoWidth, height = video.videoHeight;
    if (!width || !height) throw new Error('Resolusi video tidak terbaca.');
    const scale = Math.min(1, 960 / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    const frames = [];
    for (let i = 0; i < count; i++) {
      const time = count === 1 ? 0 : video.duration * (0.08 + 0.84 * i / (count - 1));
      await new Promise((resolve, reject) => {
        video.onseeked = resolve;
        video.onerror = () => reject(new Error('Gagal membaca frame video.'));
        video.currentTime = Math.min(time, Math.max(0, video.duration - 0.05));
      });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.78));
      if (blob) frames.push({ blob, time });
    }
    return frames;
  } finally { video.removeAttribute('src'); video.load(); URL.revokeObjectURL(source); }
}
// SEND MESSAGE
async function sendMessage() {
  if (!promptInput || !chat || isTyping) return;

  const message = promptInput.value.trim();

  if (!message && xenPendingAttachments.length === 0) return;

  // Hidden slash commands switch personality locally; they never enter chat/history/API.
  if (handleXenModeCommand(message)) return;

  if (!xenSupabase) {
    addMessage("Supabase belum terhubung.", "ai");
    return;
  }

  isTyping = true;

  if (sendBtn) {
    sendBtn.disabled = true;
  }

  let typing = null;

  try {
    const session = await getCurrentSession();

    if (!session?.access_token || !session.user?.id) {
      addMessage(
        "Sesi login belum terbaca. Silakan login kembali.",
        "ai"
      );

      document.getElementById("authLoginBtn")?.click();
      return;
    }

    if (currentUserId !== session.user.id) {
      currentUserId = session.user.id;
      currentConversationId = null;
      conversationHistory = [];

      await loadHistoryList();
    }

    const uploadedAttachments = [];
    for (const file of xenPendingAttachments) {
      const safeName = file.name.split(" ").join("_");
      const storagePath = session.user.id + "/" + Date.now() + "-" + Math.random().toString(36).slice(2) + "-" + safeName;
      const upload = await xenSupabase.storage.from("xen-attachments").upload(storagePath, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (upload.error) throw new Error("Upload " + file.name + " gagal: " + upload.error.message);
      const signed = await xenSupabase.storage.from("xen-attachments").createSignedUrl(storagePath, 600);
      if (signed.error) throw new Error("Link lampiran gagal dibuat: " + signed.error.message);
      const textFile = /\.(txt|md|markdown|csv|json|xml|html|css|js|ts|jsx|tsx|py|lua|java|c|cpp|h|hpp|cs|php|rb|go|rs|sql|sh|bat|yml|yaml|toml|ini|log|svg)$/i.test(file.name) || (file.type || "").startsWith("text/");
      let extractedText;
      if (textFile) {
        if (file.size > 300 * 1024) throw new Error(file.name + " terlalu besar untuk dibaca langsung (maksimal 300 KB).");
        extractedText = await file.text();
        if (!extractedText.trim()) throw new Error(file.name + " kosong atau tidak berisi teks yang terbaca.");
        extractedText = extractedText.slice(0, 24000);
      }
      if (/\.pdf$/i.test(file.name)) {
        try { extractedText = await xenReadPdf(file); } catch (e) { extractedText = "PDF tidak dapat diekstrak: " + e.message; }
      } else if (/\.docx$/i.test(file.name)) {
        try { extractedText = await xenReadDocx(file); } catch (e) { extractedText = "DOCX tidak dapat diekstrak: " + e.message; }
      } else if (/\.(zip|apk)$/i.test(file.name)) {
        try { extractedText = await xenReadArchive(file); } catch (e) { extractedText = "Arsip tidak dapat dibaca: " + e.message; }
      }
      if (extractedText) extractedText = extractedText.slice(0, 60000);
      uploadedAttachments.push({ name: file.name, type: file.type || "", size: file.size, url: signed.data.signedUrl, storagePath, ...(extractedText ? { text: extractedText } : {}) });
      if (/\.(mp3|m4a|mp4|mpeg|mpga|wav|ogg|webm|aac)$/i.test(file.name) || ["audio/mpeg","audio/mp4","audio/wav","audio/ogg","audio/webm","audio/aac"].includes(file.type || "")) {
        try {
          let transcriptionPath = storagePath;
          let transcriptionName = file.name;
          if (/\.aac$/i.test(file.name) || file.type === "audio/aac") {
            const wavFile = await xenConvertAacToWav(file);
            if (wavFile.size > 25 * 1024 * 1024) throw new Error("Hasil konversi AAC melebihi 25 MB.");
            transcriptionPath = session.user.id + "/" + Date.now() + "-aac-transcode-" + Math.random().toString(36).slice(2) + ".wav";
            const wavUpload = await xenSupabase.storage.from("xen-attachments").upload(transcriptionPath, wavFile, { contentType: "audio/wav", upsert: false });
            if (wavUpload.error) throw new Error("Konversi AAC gagal diunggah: " + wavUpload.error.message);
            transcriptionName = wavFile.name;
          }
          const transcriptionResponse = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
            body: JSON.stringify({ storagePath: transcriptionPath, fileName: transcriptionName })
          });
          const transcriptionData = await transcriptionResponse.json().catch(() => ({}));
          if (!transcriptionResponse.ok) throw new Error(transcriptionData.error || "Transkripsi gagal.");
          if (transcriptionData.text) uploadedAttachments[uploadedAttachments.length - 1].text = "TRANSKRIP AUDIO/VIDEO:\n" + transcriptionData.text.slice(0, 24000);
        } catch (transcriptionError) {
          uploadedAttachments[uploadedAttachments.length - 1].text = "File audio/video berhasil diunggah, tetapi transkripsi gagal: " + transcriptionError.message;
        }
      }
      if (/\.(mp4|webm|mov)$/i.test(file.name) || (file.type || "").startsWith("video/")) {
        let frames = [];
        try { frames = await xenExtractVideoFrames(file, 3); }
        catch (frameError) { uploadedAttachments[uploadedAttachments.length - 1].text = (uploadedAttachments[uploadedAttachments.length - 1].text || "") + "\nFrame video tidak dapat diekstrak di browser ini: " + frameError.message; }
        for (let frameIndex = 0; frameIndex < frames.length; frameIndex++) {
          const frame = frames[frameIndex];
          const frameName = "video-frame-" + (frameIndex + 1) + ".jpg";
          const framePath = session.user.id + "/" + Date.now() + "-" + Math.random().toString(36).slice(2) + "-" + frameName;
          const frameUpload = await xenSupabase.storage.from("xen-attachments").upload(framePath, frame.blob, { contentType: "image/jpeg", upsert: false });
          if (frameUpload.error) throw new Error("Gagal memproses cuplikan video: " + frameUpload.error.message);
          const frameSigned = await xenSupabase.storage.from("xen-attachments").createSignedUrl(framePath, 600);
          if (frameSigned.error) throw new Error("Gagal membuat tautan cuplikan video.");
          uploadedAttachments.push({ name: file.name + " · frame " + (frameIndex + 1) + " (" + frame.time.toFixed(1) + "s)", type: "image/jpeg", size: frame.blob.size, url: frameSigned.data.signedUrl });
        }
      }
    }
    const hasVideo = uploadedAttachments.some(item => (item.type || "").startsWith("video/"));
    const userText = (message || "Tolong periksa lampiran yang saya kirim.") + (hasVideo ? " Video disertakan dengan beberapa cuplikan frame visual; analisis berdasarkan frame yang tersedia, bukan audionya." : "");
    addMessage(userText + (uploadedAttachments.length ? "\n📎 " + uploadedAttachments.map(item => item.name).join(", ") : ""), "user");
    promptInput.value = ""; xenPendingAttachments = []; renderXenAttachments();

    conversationHistory.push({ role: "user", content: userText });

    typing = showTyping();

    const messages = [
      ...(window.getXinLanguagePrompt
        ? [{
            role: "system",
            content: window.getXinLanguagePrompt()
          }]
        : []),

      ...conversationHistory.slice(-30)
    ];

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        messages,
        personality: xinPersonality,
        language: window.getXinLanguage?.().name || "",
        attachments: uploadedAttachments
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.detail
          ? `${data.error} (${data.stage || "Server"}): ${data.detail}`
          : data.error || `Server error: ${response.status}`
      );
    }

    const aiReply =
      data.choices?.[0]?.message?.content ||
      data.reply ||
      "Maaf, Xen belum bisa menjawab.";

    typing?.remove();
    typing = null;

    const assistantBubble = addMessage(aiReply, "assistant");
    const providerInfo = data._xenProvider || {};
    if (assistantBubble && providerInfo.provider) {
      const providerBadge = document.createElement("div");
      providerBadge.className = "xen-provider-badge";
      const providerName = String(providerInfo.provider || "unknown").toUpperCase();
      const modelName = String(providerInfo.model || "unknown").toUpperCase();
      providerBadge.textContent = `● ${providerName} ACTIVE · ${modelName}`;
      providerBadge.style.cssText = "display:inline-block;margin:8px 0 0 2px;padding:4px 8px;border:1px solid rgba(85,234,255,.35);border-radius:999px;color:#8defff;font:600 10px Rajdhani,sans-serif;letter-spacing:.7px;background:rgba(8,20,35,.75)";
      providerBadge.title = "Model: " + String(providerInfo.model || "unknown");
      assistantBubble.appendChild(providerBadge);
    }

    conversationHistory.push({
      role: "assistant",
      content: aiReply
    });

    await saveConversation();

  } catch (error) {
    typing?.remove();

    addMessage(
      `Xen AI error: ${error.message || "Koneksi gagal."}`,
      "ai"
    );

    console.error("XEN AI ERROR:", error);

  } finally {
    isTyping = false;

    if (sendBtn) {
      sendBtn.disabled = false;
    }

    promptInput?.focus();
  }
}

// DIRECT CLAUDE CONNECTIVITY TEST (does not change the primary provider)
const xenTestClaudeButton = document.createElement("button");
xenTestClaudeButton.type = "button";
xenTestClaudeButton.id = "xenTestClaude";
xenTestClaudeButton.textContent = "✦ TEST CLAUDE";
xenTestClaudeButton.style.cssText = "display:block;margin:10px 0 0 auto;padding:9px 14px;border:1px solid rgba(180,120,255,.55);border-radius:8px;background:rgba(90,45,140,.18);color:#d9b8ff;font:600 11px Rajdhani,sans-serif;letter-spacing:1px;cursor:pointer";
const xenTestClaudeStatus = document.createElement("span");
xenTestClaudeStatus.id = "xenTestClaudeStatus";
xenTestClaudeStatus.setAttribute("role", "status");
xenTestClaudeStatus.style.cssText = "display:block;margin-top:6px;text-align:right;color:#aab4c5;font:11px Rajdhani,sans-serif";
const xenInputWrapper = document.querySelector(".ai-input-wrapper");
if (xenInputWrapper) {
  xenInputWrapper.appendChild(xenTestClaudeButton);
  xenInputWrapper.appendChild(xenTestClaudeStatus);
}

const XEN_CLAUDE_TEST_OWNER = "nelzzzstore@gmail.com";
function updateClaudeTestVisibility(session) {
  const email = String(session?.user?.email || "").trim().toLowerCase();
  const allowed = email === XEN_CLAUDE_TEST_OWNER;
  xenTestClaudeButton.hidden = !allowed;
  xenTestClaudeStatus.hidden = !allowed;
}
updateClaudeTestVisibility(window.xinCurrentSession || null);
window.addEventListener("xin-auth-session", event => {
  updateClaudeTestVisibility(event.detail?.session || null);
});

xenTestClaudeButton.addEventListener("click", async () => {
  if (!xenSupabase) {
    xenTestClaudeStatus.textContent = "Supabase belum tersedia.";
    return;
  }

  xenTestClaudeButton.disabled = true;
  xenTestClaudeButton.textContent = "TESTING CLAUDE...";
  xenTestClaudeStatus.textContent = "Menghubungi TokenMurah · Claude Opus 5.5...";

  try {
    let session = window.xinCurrentSession || null;
    if (!session?.access_token) {
      const { data, error } = await xenSupabase.auth.getSession();
      if (error) throw error;
      session = data?.session || null;
    }
    if (!session?.access_token) throw new Error("Login dulu untuk mengetes Claude.");

    const response = await fetch("/api/test-claude", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + session.access_token
      },
      body: JSON.stringify({ test: true })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.detail ? (data.error + ": " + data.detail) : (data.error || ("HTTP " + response.status)));
    }

    const bubble = addMessage(data.reply || "Claude berhasil merespons.", "assistant");
    if (bubble) {
      const badge = document.createElement("div");
      badge.className = "xen-provider-badge";
      badge.textContent = "● TOKENMURAH ACTIVE · CLAUDE OPUS 5.5 · TEST";
      badge.style.cssText = "display:inline-block;margin:8px 0 0 2px;padding:4px 8px;border:1px solid rgba(180,120,255,.45);border-radius:999px;color:#d9b8ff;font:600 10px Rajdhani,sans-serif;letter-spacing:.7px;background:rgba(45,20,75,.55)";
      bubble.appendChild(badge);
    }
    xenTestClaudeStatus.textContent = "✓ Claude berhasil dihubungi. Provider utama Groq tidak berubah.";
  } catch (error) {
    xenTestClaudeStatus.textContent = "✕ Tes gagal: " + (error.message || "Koneksi gagal.");
    addMessage("Tes Claude gagal: " + (error.message || "Koneksi gagal."), "ai");
    console.error("XEN CLAUDE TEST ERROR:", error);
  } finally {
    xenTestClaudeButton.disabled = false;
    xenTestClaudeButton.textContent = "✦ TEST CLAUDE";
  }
});

// CHAT EVENTS
sendBtn?.addEventListener("click", sendMessage);

promptInput?.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

// CLEAR / EXPORT
function clearChat() {
  newConversation();
}

function exportChat() {
  if (!conversationHistory.length) {
    alert("Belum ada percakapan untuk diekspor.");
    return;
  }

  const content = conversationHistory
    .map(message =>
      `${message.role.toUpperCase()}: ${message.content}`
    )
    .join("\n\n");

  const blob = new Blob(
    [content],
    { type: "text/plain;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Xen-AI-Chat.txt";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

window.clearChat = clearChat;
window.exportChat = exportChat;
window.sendMessage = sendMessage;

// AUTH STATE + AUTO RESTORE
async function syncXenSession(session, restoreLatest = false) {
  const version = ++authSyncVersion;
  const newUserId = session?.user?.id || null;

  if (currentUserId !== newUserId) {
    currentUserId = newUserId;
    currentConversationId = null;
    conversationHistory = [];

    renderConversation();
  }

  if (!newUserId) {
    if (historyList) {
      historyList.innerHTML = `
        <div class="ai-history-empty">
          Login untuk melihat riwayat.
        </div>
      `;
    }

    if (historyStatus) {
      historyStatus.textContent = "Belum login.";
    }

    return;
  }

  if (historyStatus) {
    historyStatus.textContent = "Memuat riwayat...";
  }

  const conversations = await loadHistoryList();

  if (version !== authSyncVersion) return;
  if (currentUserId !== newUserId) return;

  if (
    restoreLatest &&
    !currentConversationId &&
    conversations.length > 0
  ) {
    await openConversation(conversations[0].id);

  } else if (historyStatus) {
    historyStatus.textContent = "Xen AI siap.";
  }
}

// CENTRAL AUTH EVENTS — index.html owns the only Supabase auth listener.
window.addEventListener("xin-auth-session", event => {
  const detail = event.detail || {};
  const session = detail.session || null;
  const eventName = detail.event || "SESSION_UPDATED";
  const userId = session?.user?.id || null;

  if (eventName === "INITIAL_SESSION" && lastAuthEventUserId !== undefined) return;
  if (eventName === "SIGNED_IN" && lastAuthEventUserId === userId) return;
  if (!["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "TOKEN_REFRESHED", "USER_UPDATED", "SESSION_UPDATED"].includes(eventName)) return;

  lastAuthEventUserId = userId;
  window.setTimeout(() => {
    syncXenSession(session, eventName === "INITIAL_SESSION" || eventName === "SIGNED_IN")
      .catch(error => console.error("XEN AUTH SYNC ERROR:", error));
  }, 0);
});

// Handle the case where the central auth controller restored the session
// before this module registered its event listener.
if (window.xinCurrentSession) {
  window.setTimeout(() => {
    syncXenSession(window.xinCurrentSession, true).catch(error => {
      console.error("XEN INITIAL SESSION SYNC ERROR:", error);
    });
  }, 0);
} else if (!xenSupabase && historyList) {
  historyList.innerHTML = '<div class="ai-history-empty">Supabase belum terhubung.</div>';
}

// INITIAL MESSAGE
if (chat && !chat.children.length) {
  renderConversation();
}
