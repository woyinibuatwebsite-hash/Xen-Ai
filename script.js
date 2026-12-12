
/* =========================================
   XIN PERSONAL PORTFOLIO
   XEN AI + SUPABASE + CHAT HISTORY
   SESSION RESTORE FIX
========================================= */

// =========================================
// NAVBAR
// =========================================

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

// =========================================
// XEN AI ELEMENTS
// =========================================

const chat = document.getElementById("chat");
const promptInput = document.getElementById("prompt");
const sendBtn = document.getElementById("send");

const xenSupabase = window.supabaseClient || null;

let conversationHistory = [];
let currentConversationId = null;
let currentUserId = null;

let isTyping = false;
let isSaving = false;
let saveQueue = Promise.resolve();
let authSyncVersion = 0;

// =========================================
// SUPABASE SESSION FIX
// =========================================

async function getCurrentSession() {
  if (!xenSupabase) {
    throw new Error("Supabase belum berhasil dimuat.");
  }

  const { data, error } =
    await xenSupabase.auth.getSession();

  if (error) {
    console.warn("GET SESSION ERROR:", error);
  }

  let session = data?.session || null;

  const expiresSoon =
    session?.expires_at &&
    session.expires_at * 1000 < Date.now() + 60000;

  if (!session?.access_token || expiresSoon) {
    try {
      const refreshed =
        await xenSupabase.auth.refreshSession();

      if (!refreshed.error && refreshed.data?.session) {
        session = refreshed.data.session;
      }
    } catch (refreshError) {
      console.warn("SESSION REFRESH ERROR:", refreshError);
    }
  }

  return session;
}

// =========================================
// HISTORY STYLE
// =========================================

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
.ai-history-panel.active { display:block; }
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
.ai-history-item.active { border-color:#55eaff; }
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
.ai-history-actions button { padding:5px 7px; }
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

// =========================================
// HISTORY ELEMENTS
// =========================================

let historyPanel = document.getElementById("historyPanel");
let historyList = document.getElementById("historyList");
let historyStatus = null;

const container = chat?.closest(".ai-container");

if (container) {
  const header = container.querySelector(".ai-header");

  let historyToggle =
    document.getElementById("historyToggle");

  let newChatButton =
    document.getElementById("newConversation");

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

    historyToggle =
      toolbar.querySelector("#historyToggle");

    newChatButton =
      toolbar.querySelector("#newConversation");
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

    const toolbar = historyToggle?.parentElement;

    if (toolbar) {
      toolbar.insertAdjacentElement(
        "afterend",
        historyPanel
      );
    }
  }

  historyPanel?.classList.add("ai-history-panel");

  if (!historyList && historyPanel) {
    historyList = document.createElement("div");
    historyList.id = "historyList";
    historyPanel.appendChild(historyList);
  }

  historyStatus =
    document.querySelector(".ai-history-status");

  if (!historyStatus) {
    historyStatus = document.createElement("div");
    historyStatus.className = "ai-history-status";

    historyPanel?.insertAdjacentElement(
      "afterend",
      historyStatus
    );
  }

  historyToggle?.addEventListener("click", () => {
    historyPanel?.classList.toggle("active");
  });

  newChatButton?.addEventListener("click", () => {
    newConversation();
  });
}

// =========================================
// HISTORY API
// =========================================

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

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Gagal mengakses riwayat percakapan."
    );
  }

  return data;
}

// =========================================
// LOAD HISTORY
// =========================================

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

      const openButton =
        document.createElement("button");

      openButton.className = "ai-history-open";
      openButton.textContent = item.title || "Chat Baru";
      openButton.title = item.title || "Chat Baru";

      openButton.addEventListener("click", () => {
        openConversation(item.id);
      });

      const actions = document.createElement("div");
      actions.className = "ai-history-actions";

      const renameButton =
        document.createElement("button");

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

      const deleteButton =
        document.createElement("button");

      deleteButton.textContent = "×";
      deleteButton.title = "Hapus percakapan";

      deleteButton.addEventListener("click", async () => {
        if (!confirm(
          `Hapus percakapan "${item.title}"?`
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

    const errorMessage =
      document.createElement("div");

    errorMessage.className = "ai-history-empty";
    errorMessage.textContent = error.message;

    historyList.appendChild(errorMessage);

    return [];
  }
}

// =========================================
// SAVE CONVERSATION
// =========================================

async function saveConversation() {
  if (!currentUserId || !conversationHistory.length) {
    return;
  }

  const messagesToSave =
    conversationHistory.map(message => ({
      role: message.role,
      content: message.content
    }));

  const userIdAtSave = currentUserId;

  saveQueue = saveQueue.then(async () => {
    if (userIdAtSave !== currentUserId) return;

    isSaving = true;

    try {
      const firstUserMessage =
        messagesToSave.find(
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
        historyStatus.textContent =
          "✓ Percakapan tersimpan";
      }

      await loadHistoryList();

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

// =========================================
// OPEN CONVERSATION
// =========================================

async function openConversation(id) {
  if (isTyping || isSaving) return;

  try {
    if (historyStatus) {
      historyStatus.textContent =
        "Membuka percakapan...";
    }

    const data = await historyRequest("GET", {}, id);

    if (!data) {
      throw new Error("Percakapan tidak ditemukan.");
    }

    currentConversationId = data.id;

    conversationHistory =
      Array.isArray(data.messages)
        ? data.messages
        : [];

    renderConversation();

    if (historyStatus) {
      historyStatus.textContent =
        "Percakapan berhasil dibuka.";
    }

    await loadHistoryList();

    historyPanel?.classList.remove("active");

  } catch (error) {
    console.error("OPEN CONVERSATION ERROR:", error);
    alert(error.message);
  }
}

// =========================================
// RENDER CONVERSATION
// =========================================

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

  conversationHistory.forEach(message => {
    addMessage(message.content, message.role);
  });
}

// =========================================
// NEW CHAT
// =========================================

function newConversation() {
  if (isTyping || isSaving) return;

  currentConversationId = null;
  conversationHistory = [];

  renderConversation();

  if (historyStatus) {
    historyStatus.textContent =
      "Chat baru siap dimulai.";
  }

  historyPanel?.classList.remove("active");

  loadHistoryList();
  promptInput?.focus();
}

// =========================================
// ADD MESSAGE
// =========================================

function addMessage(text, sender) {
  if (!chat) return null;

  const message = document.createElement("div");

  message.classList.add(
    sender === "user" ? "user-message" : "ai-message"
  );

  const content = document.createElement("div");
  content.className = "message-content";
  content.textContent = text;

  message.appendChild(content);
  chat.appendChild(message);

  chat.scrollTop = chat.scrollHeight;

  return message;
}

// =========================================
// TYPING INDICATOR
// =========================================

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
    indicator.appendChild(
      document.createElement("span")
    );
  }

  typing.appendChild(indicator);
  chat.appendChild(typing);

  chat.scrollTop = chat.scrollHeight;

  return typing;
}

// =========================================
// SEND MESSAGE
// =========================================

async function sendMessage() {
  if (!promptInput || !chat || isTyping) return;

  const message = promptInput.value.trim();

  if (!message) return;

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
    let session = await getCurrentSession();

    if (!session?.access_token) {
      addMessage(
        "Sesi login belum terbaca. Silakan login kembali.",
        "ai"
      );

      // Buka modal login satu kali saja.
      document.getElementById("authLoginBtn")?.click();

      return;
    }

    if (currentUserId !== session.user.id) {
      currentUserId = session.user.id;
      currentConversationId = null;
      conversationHistory = [];

      await loadHistoryList();
    }

    addMessage(message, "user");
    promptInput.value = "";

    conversationHistory.push({
      role: "user",
      content: message
    });

    await saveConversation();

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

    // Refresh dan ambil token terbaru sebelum request.
    session = await getCurrentSession();

    if (!session?.access_token) {
      throw new Error(
        "Sesi login terputus. Silakan login kembali."
      );
    }

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        messages,
        accessToken: session.access_token
      })
    });

    const data = await response.json();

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

    addMessage(aiReply, "assistant");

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

// =========================================
// CHAT EVENTS
// =========================================

sendBtn?.addEventListener("click", sendMessage);

promptInput?.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

// =========================================
// CLEAR / EXPORT
// =========================================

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

// =========================================
// AUTH STATE + AUTO RESTORE
// =========================================

async function syncXenSession(
  session,
  restoreLatest = false
) {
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

// =========================================
// SUPABASE AUTH LISTENER
// =========================================

if (xenSupabase) {
  xenSupabase.auth.onAuthStateChange(
    (event, session) => {
      const supportedEvents = [
        "INITIAL_SESSION",
        "SIGNED_IN",
        "SIGNED_OUT",
        "TOKEN_REFRESHED",
        "USER_UPDATED"
      ];

      if (!supportedEvents.includes(event)) return;

      const shouldRestore =
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN";

      // Jalankan setelah callback auth selesai.
      setTimeout(() => {
        syncXenSession(
          session,
          shouldRestore
        ).catch(error => {
          console.error("XEN AUTH SYNC ERROR:", error);
        });
      }, 0);
    }
  );

  getCurrentSession()
    .then(session => {
      syncXenSession(session, true).catch(error => {
        console.error("XEN INITIAL LOAD ERROR:", error);
      });
    })
    .catch(error => {
      console.error("SUPABASE SESSION ERROR:", error);
    });

} else if (historyList) {
  historyList.innerHTML = `
    <div class="ai-history-empty">
      Supabase belum terhubung.
    </div>
  `;
}

// =========================================
// INITIAL MESSAGE
// =========================================

if (chat && !chat.children.length) {
  renderConversation();
}

// =========================================
// XIN CALCULATOR
// =========================================

(() => {
  const display =
    document.getElementById("calcDisplay");

  const history =
    document.getElementById("calcHistory");

  const buttons =
    document.querySelectorAll(".calc-buttons button");

  if (!display || !history || !buttons.length) return;

  let expression = "";
  let finished = false;

  function update() {
    display.value = expression || "0";
  }

  function calculate() {
    if (!expression) return;

    try {
      if (!/^[0-9+\-*/().%\s]+$/.test(expression)) {
        throw new Error("Invalid");
      }

      const result = Function(
        '"use strict"; return (' + expression + ')'
      )();

      if (!Number.isFinite(result)) {
        throw new Error("Invalid");
      }

      history.textContent = expression + " =";

      expression = String(
        Number.parseFloat(result.toPrecision(12))
      );

      finished = true;
      update();

    } catch {
      history.textContent = "Invalid calculation";
      expression = "";
      display.value = "Error";
    }
  }

  buttons.forEach(button => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      const value = button.dataset.value;

      if (action === "clear") {
        expression = "";
        history.textContent = "";
        finished = false;
        update();
        return;
      }

      if (action === "delete") {
        expression = expression.slice(0, -1);
        finished = false;
        update();
        return;
      }

      if (action === "calculate") {
        calculate();
        return;
      }

      if (action === "percent") {
        const match = expression.match(/(\d+\.?\d*)$/);

        if (match) {
          expression =
            expression.slice(0, -match[0].length) +
            String(Number(match[0]) / 100);

          update();
        }

        return;
      }

      if (!value) return;

      if (finished && /[0-9.]/.test(value)) {
        expression = "";
        history.textContent = "";
      }

      finished = false;

      if (value === ".") {
        const current =
          expression.split(/[+\-*/]/).pop();

        if (current.includes(".")) return;
        if (!current) expression += "0";
      }

      expression += value;
      update();
    });
  });

  update();
})();

// =========================================
// XIN MUSIC PLAYER
// =========================================

(() => {
  const music =
    document.getElementById("xinMusic");

  const toggle =
    document.getElementById("musicToggle");

  const volume =
    document.getElementById("musicVolume");

  if (!music || !toggle || !volume) return;

  music.volume = Number(volume.value);

  toggle.addEventListener("click", async () => {
    if (music.paused) {
      try {
        await music.play();

        toggle.textContent = "Ⅱ";
        toggle.setAttribute(
          "aria-label",
          "Pause music"
        );

      } catch (error) {
        console.error("XIN MUSIC ERROR:", error);
        toggle.textContent = "▶";
      }

    } else {
      music.pause();

      toggle.textContent = "▶";
      toggle.setAttribute(
        "aria-label",
        "Play music"
      );
    }
  });

  volume.addEventListener("input", () => {
    music.volume = Number(volume.value);
  });

  music.addEventListener("ended", () => {
    toggle.textContent = "▶";
    toggle.setAttribute(
      "aria-label",
      "Play music"
    );
  });

  music.addEventListener("pause", () => {
    toggle.textContent = "▶";
  });

  music.addEventListener("play", () => {
    toggle.textContent = "Ⅱ";
  });
})();
