
/* =================================
   XIN PERSONAL PORTFOLIO
   FULL SCRIPT JS + XEN AI
================================= */


/* =================================
   MOBILE NAVBAR
================================= */

const menuBtn = document.getElementById("menuBtn");
const navMenu = document.getElementById("navMenu");

if (menuBtn && navMenu) {

  menuBtn.addEventListener("click", () => {
    menuBtn.classList.toggle("active");
    navMenu.classList.toggle("open");
  });

  // Tutup menu setelah memilih halaman
  document.querySelectorAll("#navMenu a").forEach(link => {
    link.addEventListener("click", () => {
      menuBtn.classList.remove("active");
      navMenu.classList.remove("open");
    });
  });

}


/* =================================
   XEN AI CHAT SYSTEM
================================= */

const chat = document.getElementById("chat");
const promptInput = document.getElementById("prompt");
const sendButton = document.getElementById("send");
const welcome = document.getElementById("welcome");

// Menyimpan percakapan selama halaman terbuka
const messages = [];


// Membuat bubble chat
function addMessage(text, type) {

  const div = document.createElement("div");

  div.className = type;
  div.textContent = text;

  chat.appendChild(div);

  chat.scrollTop = chat.scrollHeight;

  return div;

}


// Membuat animasi loading
function createTypingIndicator() {

  const indicator = document.createElement("div");

  indicator.className = "ai-message";

  indicator.innerHTML = `
    <div class="typing-indicator">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;

  chat.appendChild(indicator);

  chat.scrollTop = chat.scrollHeight;

  return indicator;

}


/* =================================
   SEND MESSAGE
================================= */

async function sendMessage() {

  const text = promptInput.value.trim();

  if (!text || sendButton.disabled) return;

  // Hilangkan welcome screen setelah pesan pertama
  if (welcome) {
    welcome.remove();
  }

  // Tampilkan pesan pengguna
  addMessage(text, "user-message");

  promptInput.value = "";

  sendButton.disabled = true;

  messages.push({
    role: "user",
    content: text
  });

  // Tampilkan animasi berpikir
  const loading = createTypingIndicator();

  try {

    const response = await fetch("/api/chat", {

      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        messages: messages
      })

    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Gagal menghubungi server AI"
      );
    }

    // Ambil jawaban AI
    const reply =
      data.choices?.[0]?.message?.content;

    if (!reply) {
      throw new Error(
        "Jawaban AI tidak ditemukan. Periksa konfigurasi model API."
      );
    }

    // Tampilkan jawaban
    loading.remove();

    addMessage(reply, "ai-message");

    // Simpan jawaban ke riwayat percakapan
    messages.push({
      role: "assistant",
      content: reply
    });

  } catch (error) {

    loading.remove();

    addMessage(
      "Maaf, terjadi kesalahan: " + error.message,
      "ai-message"
    );

  } finally {

    sendButton.disabled = false;

    promptInput.focus();

    chat.scrollTop = chat.scrollHeight;

  }

}


/* =================================
   BUTTON EVENT
================================= */

if (sendButton) {
  sendButton.addEventListener("click", sendMessage);
}


/* =================================
   ENTER TO SEND
================================= */

if (promptInput) {

  promptInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {

      event.preventDefault();

      sendMessage();

    }

  });

}


/* =================================
   XEN AI ANIMATED PLACEHOLDER
================================= */

const placeholderTexts = [

  "Tanyakan Xen AI apa saja...",

  "Mau ngobrol tentang teknologi?",

  "Ada yang bisa Xen bantu?",

  "Ketik pertanyaanmu di sini..."

];

let textIndex = 0;
let charIndex = 0;
let deleting = false;


function animatePlaceholder() {

  if (!promptInput) return;

  // Jangan animasikan ketika pengguna sedang mengetik
  if (
    document.activeElement === promptInput ||
    promptInput.value.length > 0
  ) {

    setTimeout(animatePlaceholder, 500);

    return;

  }

  const currentText = placeholderTexts[textIndex];

  if (!deleting) {

    charIndex++;

  } else {

    charIndex--;

  }

  promptInput.placeholder =
    currentText.substring(0, charIndex);

  let delay = deleting ? 35 : 75;

  // Tunggu sebelum menghapus tulisan
  if (charIndex >= currentText.length) {

    deleting = true;

    delay = 1800;

  }

  // Pindah ke kalimat selanjutnya
  if (charIndex <= 0 && deleting) {

    deleting = false;

    textIndex =
      (textIndex + 1) % placeholderTexts.length;

    delay = 400;

  }

  setTimeout(animatePlaceholder, delay);

}


// Jalankan animasi
animatePlaceholder();


/* =================================
   XEN AI INITIALIZATION
================================= */

console.log("Xin Portfolio initialized.");
console.log("Xen AI interface initialized.");
