
/* =================================
   XIN PERSONAL PORTFOLIO
   FULL SCRIPT JS + XEN AI
================================= */

// ================================
// NAVBAR MENU
// ================================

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

// ================================
// XEN AI CHAT SYSTEM
// ================================

const chat = document.getElementById("chat");
const promptInput = document.getElementById("prompt");
const sendBtn = document.getElementById("send");

let conversationHistory = [];

let isTyping = false;

// ================================
// ADD MESSAGE
// ================================

function addMessage(text, sender) {
  if (!chat) return;

  const message = document.createElement("div");

  message.classList.add(sender === "user" ? "user-message" : "ai-message");

  const content = document.createElement("div");
  content.classList.add("message-content");

  content.textContent = text;

  message.appendChild(content);
  chat.appendChild(message);

  chat.scrollTop = chat.scrollHeight;

  return message;
}

// ================================
// TYPING INDICATOR
// ================================

function showTyping() {
  if (!chat) return null;

  const typing = document.createElement("div");

  typing.classList.add("ai-message", "typing-message");

  typing.innerHTML = `
    <div class="typing-indicator">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;

  chat.appendChild(typing);
  chat.scrollTop = chat.scrollHeight;

  return typing;
}

// ================================
// SEND MESSAGE
// ================================

async function sendMessage() {
  if (!promptInput || !chat || isTyping) return;

  const message = promptInput.value.trim();

  if (!message) return;

  // Tampilkan pesan user
  addMessage(message, "user");

  promptInput.value = "";

  isTyping = true;

  if (sendBtn) {
    sendBtn.disabled = true;
  }

  conversationHistory.push({
    role: "user",
    content: message
  });

  const typing = showTyping();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        messages: [
          ...(window.getXinLanguagePrompt ? [{ role: "system", content: window.getXinLanguagePrompt() }] : []),
          ...conversationHistory
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Server AI sedang bermasalah."
      );
    }

    const aiReply =
      data.choices?.[0]?.message?.content ||
      data.reply ||
      "Maaf, Xen belum bisa menjawab.";

    if (typing) typing.remove();

    addMessage(aiReply, "ai");

    conversationHistory.push({
      role: "assistant",
      content: aiReply
    });

  } catch (error) {
    if (typing) typing.remove();

    addMessage(
      `Xen AI error: ${error.message || "Koneksi gagal. Coba beberapa saat lagi ya."}`,
      "ai"
    );

    console.error("XEN AI ERROR:", error);

  } finally {
    isTyping = false;

    if (sendBtn) {
      sendBtn.disabled = false;
    }

    promptInput.focus();
  }
}

// ================================
// BUTTON EVENT
// ================================

if (sendBtn) {
  sendBtn.addEventListener("click", sendMessage);
}

// ================================
// ENTER TO SEND
// ================================

if (promptInput) {
  promptInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });
}

// ================================
// CLEAR CHAT
// ================================

function clearChat() {
  if (!chat) return;

  chat.innerHTML = "";

  conversationHistory = [];

  addMessage(
    "Halo! Aku Xen AI. Ada yang bisa aku bantu?",
    "ai"
  );
}

// ================================
// EXPORT CHAT
// ================================

function exportChat() {
  if (!conversationHistory.length) return;

  const content = conversationHistory
    .map(message => {
      return `${message.role.toUpperCase()}: ${message.content}`;
    })
    .join("\n\n");

  const blob = new Blob(
    [content],
    { type: "text/plain" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "Xen-AI-Chat.txt";

  link.click();

  URL.revokeObjectURL(url);
}

// ================================
// INITIAL MESSAGE
// ================================

if (chat && !chat.children.length) {
  addMessage(
    "Halo! Aku Xen AI. Selamat datang di portfolio Xin!",
    "ai"
  );
}


/* =================================
   XIN CALCULATOR ENGINE
================================= */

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
          expression = expression.slice(0, -match[0].length)
            + String(Number(match[0]) / 100);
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


/* =====================================
   XIN MUSIC PLAYER
===================================== */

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
