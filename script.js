
/* =========================================
   XIN PERSONAL PORTFOLIO
   XEN AI + SUPABASE AUTH + MEMORY
========================================= */

// =========================================
// NAVBAR MENU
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
// XEN AI CHAT SYSTEM
// =========================================

const chat = document.getElementById("chat");
const promptInput = document.getElementById("prompt");
const sendBtn = document.getElementById("send");

let conversationHistory = [];
let isTyping = false;
let currentUserId = null;

// =========================================
// SUPABASE CONNECTION
// =========================================

// Menggunakan client dari index.html.
// Jangan deklarasikan ulang dengan nama supabaseClient.

const xenSupabase = window.supabaseClient || null;

async function getCurrentSession() {
  if (!xenSupabase) {
    throw new Error("Supabase belum berhasil dimuat.");
  }

  const { data, error } = await xenSupabase.auth.getSession();

  if (error) throw error;

  return data.session;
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
  content.classList.add("message-content");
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

  typing.classList.add("ai-message", "typing-message");

  const indicator = document.createElement("div");
  indicator.classList.add("typing-indicator");

  for (let i = 0; i < 3; i++) {
    indicator.appendChild(document.createElement("span"));
  }

  typing.appendChild(indicator);
  chat.appendChild(typing);

  chat.scrollTop = chat.scrollHeight;

  return typing;
}

// =========================================
// RESET CHAT
// =========================================

function resetChatDisplay() {
  if (!chat) return;

  chat.innerHTML = "";

  addMessage(
    "Halo! Aku Xen AI. Selamat datang di portfolio Xin!",
    "ai"
  );
}

// =========================================
// SEND MESSAGE
// =========================================

async function sendMessage() {
  if (!promptInput || !chat || isTyping) return;

  const message = promptInput.value.trim();

  if (!message) return;

  if (!xenSupabase) {
    addMessage(
      "Supabase belum terhubung. Silakan refresh halaman.",
      "ai"
    );
    return;
  }

  isTyping = true;

  if (sendBtn) sendBtn.disabled = true;

  let typing = null;

  try {
    // Ambil sesi terbaru
    const session = await getCurrentSession();

    if (!session || !session.access_token) {
      addMessage(
        "Silakan login terlebih dahulu untuk menggunakan Xen AI.",
        "ai"
      );

      document.getElementById("authOpenBtn")?.click();
      return;
    }

    // Tampilkan pesan
    addMessage(message, "user");
    promptInput.value = "";

    conversationHistory.push({
      role: "user",
      content: message
    });

    // Batasi riwayat percakapan
    const recentHistory = conversationHistory.slice(-30);

    typing = showTyping();

    // Prompt bahasa
    const messages = [
      ...(window.getXinLanguagePrompt
        ? [{
            role: "system",
            content: window.getXinLanguagePrompt()
          }]
        : []),

      ...recentHistory
    ];

    // Kirim ke backend Xen AI
    const response = await fetch("/api/chat", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`
      },

      body: JSON.stringify({
        messages: messages,
        accessToken: session.access_token
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || `Server error: ${response.status}`
      );
    }

    const aiReply =
      data.choices?.[0]?.message?.content ||
      data.reply ||
      "Maaf, Xen belum bisa menjawab.";

    typing?.remove();
    typing = null;

    addMessage(aiReply, "ai");

    conversationHistory.push({
      role: "assistant",
      content: aiReply
    });

  } catch (error) {
    typing?.remove();

    addMessage(
      `Xen AI error: ${error.message || "Koneksi gagal."}`,
      "ai"
    );

    console.error("XEN AI ERROR:", error);

  } finally {
    isTyping = false;

    if (sendBtn) sendBtn.disabled = false;

    promptInput.focus();
  }
}

// =========================================
// CHAT EVENTS
// =========================================

if (sendBtn) {
  sendBtn.addEventListener("click", sendMessage);
}

if (promptInput) {
  promptInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });
}

// =========================================
// CLEAR CHAT
// =========================================

function clearChat() {
  if (!chat) return;

  conversationHistory = [];
  resetChatDisplay();
}

// =========================================
// EXPORT CHAT
// =========================================

function exportChat() {
  if (!conversationHistory.length) {
    alert("Belum ada percakapan untuk diekspor.");
    return;
  }

  const content = conversationHistory
    .map(message => {
      return `${message.role.toUpperCase()}: ${message.content}`;
    })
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

// Akses fungsi dari HTML
window.clearChat = clearChat;
window.exportChat = exportChat;
window.sendMessage = sendMessage;

// =========================================
// SUPABASE AUTH STATE
// =========================================

if (xenSupabase) {
  xenSupabase.auth.onAuthStateChange((event, session) => {
    const newUserId = session?.user?.id || null;

    if (currentUserId !== newUserId) {
      currentUserId = newUserId;
      conversationHistory = [];

      resetChatDisplay();
    }
  });

  getCurrentSession()
    .then(session => {
      currentUserId = session?.user?.id || null;
    })
    .catch(error => {
      console.error("SUPABASE SESSION ERROR:", error);
    });
}

// =========================================
// INITIAL MESSAGE
// =========================================

if (chat && !chat.children.length) {
  addMessage(
    "Halo! Aku Xen AI. Selamat datang di portfolio Xin!",
    "ai"
  );
}

// =========================================
// XIN CALCULATOR ENGINE
// =========================================

(() => {
  const display = document.getElementById("calcDisplay");
  const history = document.getElementById("calcHistory");
  const buttons = document.querySelectorAll(".calc-buttons button");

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
        const current = expression.split(/[+\-*/]/).pop();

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
  const music = document.getElementById("xinMusic");
  const toggle = document.getElementById("musicToggle");
  const volume = document.getElementById("musicVolume");

  if (!music || !toggle || !volume) return;

  music.volume = Number(volume.value);

  toggle.addEventListener("click", async () => {
    if (music.paused) {
      try {
        await music.play();

        toggle.textContent = "Ⅱ";
        toggle.setAttribute("aria-label", "Pause music");

      } catch (error) {
        console.error("XIN MUSIC ERROR:", error);
        toggle.textContent = "▶";
      }

    } else {
      music.pause();

      toggle.textContent = "▶";
      toggle.setAttribute("aria-label", "Play music");
    }
  });

  volume.addEventListener("input", () => {
    music.volume = Number(volume.value);
  });

  music.addEventListener("ended", () => {
    toggle.textContent = "▶";
    toggle.setAttribute("aria-label", "Play music");
  });

  music.addEventListener("pause", () => {
    toggle.textContent = "▶";
  });

  music.addEventListener("play", () => {
    toggle.textContent = "Ⅱ";
  });
})();
