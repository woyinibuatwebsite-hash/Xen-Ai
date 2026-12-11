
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

  message.classList.add("chat-message", sender);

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

  typing.classList.add("chat-message", "ai");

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
        messages: conversationHistory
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
      "Koneksi ke Xen AI gagal. Coba beberapa saat lagi ya.",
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
