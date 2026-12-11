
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



/* =========================================
   XIN GLOBAL LANGUAGE SYSTEM
   100 LANGUAGES
========================================= */

(() => {
  const languageSelect = document.getElementById("xinLanguageSelect");
  const languageStatus = document.getElementById("languageStatus");

  if (!languageSelect) return;

  const LANGUAGES = {
    id: "Indonesian",
    en: "English",
    es: "Spanish",
    fr: "French",
    de: "German",
    it: "Italian",
    pt: "Portuguese",
    nl: "Dutch",
    ru: "Russian",
    ja: "Japanese",
    ko: "Korean",
    zh: "Chinese",
    ar: "Arabic",
    hi: "Hindi",
    bn: "Bengali",
    th: "Thai",
    vi: "Vietnamese",
    tr: "Turkish",
    pl: "Polish",
    uk: "Ukrainian",
    sv: "Swedish",
    no: "Norwegian",
    da: "Danish",
    fi: "Finnish",
    el: "Greek",
    he: "Hebrew",
    fa: "Persian",
    ur: "Urdu",
    ms: "Malay",
    tl: "Filipino",
    sw: "Swahili",
    af: "Afrikaans",
    sq: "Albanian",
    am: "Amharic",
    hy: "Armenian",
    az: "Azerbaijani",
    eu: "Basque",
    be: "Belarusian",
    bs: "Bosnian",
    bg: "Bulgarian",
    my: "Burmese",
    ca: "Catalan",
    ceb: "Cebuano",
    ny: "Chichewa",
    co: "Corsican",
    hr: "Croatian",
    cs: "Czech",
    et: "Estonian",
    gl: "Galician",
    ka: "Georgian",
    gu: "Gujarati",
    ht: "Haitian Creole",
    ha: "Hausa",
    haw: "Hawaiian",
    hu: "Hungarian",
    is: "Icelandic",
    ig: "Igbo",
    ga: "Irish",
    jw: "Javanese",
    kn: "Kannada",
    kk: "Kazakh",
    km: "Khmer",
    rw: "Kinyarwanda",
    ku: "Kurdish",
    ky: "Kyrgyz",
    lo: "Lao",
    la: "Latin",
    lv: "Latvian",
    lt: "Lithuanian",
    lb: "Luxembourgish",
    mk: "Macedonian",
    mg: "Malagasy",
    ml: "Malayalam",
    mt: "Maltese",
    mi: "Maori",
    mr: "Marathi",
    mn: "Mongolian",
    ne: "Nepali",
    ps: "Pashto",
    pa: "Punjabi",
    ro: "Romanian",
    sm: "Samoan",
    gd: "Scottish Gaelic",
    sr: "Serbian",
    st: "Sesotho",
    sn: "Shona",
    sd: "Sindhi",
    si: "Sinhala",
    sk: "Slovak",
    sl: "Slovenian",
    so: "Somali",
    su: "Sundanese",
    tg: "Tajik",
    ta: "Tamil",
    te: "Telugu",
    uz: "Uzbek",
    cy: "Welsh",
    xh: "Xhosa",
    yi: "Yiddish",
    yo: "Yoruba",
    zu: "Zulu"
  };

  const STORAGE_KEY = "xin-global-language";

  let currentLanguage =
    localStorage.getItem(STORAGE_KEY) || "id";

  // Pastikan pilihan tersimpan tersedia.
  if (!LANGUAGES[currentLanguage]) {
    currentLanguage = "id";
  }

  languageSelect.value = currentLanguage;

  // Status tampilan.
  function setStatus(message) {
    if (languageStatus) {
      languageStatus.textContent = message;
    }
  }

  // Simpan bahasa pilihan.
  function saveLanguage(language) {
    currentLanguage = language;
    localStorage.setItem(STORAGE_KEY, language);

    document.documentElement.setAttribute(
      "lang",
      language
    );

    window.XIN_LANGUAGE = language;
    window.XIN_LANGUAGE_NAME = LANGUAGES[language];

    setStatus(
      "LANGUAGE SELECTED: " +
      LANGUAGES[language].toUpperCase()
    );

    window.dispatchEvent(
      new CustomEvent("xin-language-change", {
        detail: {
          code: language,
          name: LANGUAGES[language]
        }
      })
    );
  }

  // Pilihan bahasa.
  languageSelect.addEventListener("change", function() {
    const selected = this.value;

    if (!LANGUAGES[selected]) return;

    saveLanguage(selected);
  });

  // Atur bahasa awal.
  saveLanguage(currentLanguage);

  // Fungsi untuk Xen AI membaca bahasa aktif.
  window.getXinLanguage = function() {
    return {
      code: currentLanguage,
      name: LANGUAGES[currentLanguage]
    };
  };

  // Fungsi untuk membuat instruksi bahasa Xen AI.
  window.getXinLanguagePrompt = function() {
    return (
      "Always respond in " +
      LANGUAGES[currentLanguage] +
      ". The user's selected website language is " +
      LANGUAGES[currentLanguage] +
      "."
    );
  };

  console.log(
    "XIN GLOBAL LANGUAGE SYSTEM ACTIVE",
    currentLanguage,
    LANGUAGES[currentLanguage]
  );
})();



/* =====================================
   XIN TRANSLATOR JAVASCRIPT
===================================== */

(() => {
  const from = document.getElementById("translateFrom");
  const to = document.getElementById("translateTo");
  const input = document.getElementById("translateInput");
  const result = document.getElementById("translateResult");
  const button = document.getElementById("translateButton");
  const copy = document.getElementById("copyTranslation");
  const swap = document.getElementById("swapLanguages");
  const status = document.getElementById("translatorStatus");
  const counter = document.getElementById("translateCount");

  if (!from || !to || !input || !button) return;

  const languages = {
    id:"Indonesian", en:"English", es:"Spanish",
    fr:"French", de:"German", it:"Italian",
    pt:"Portuguese", nl:"Dutch", ru:"Russian",
    ja:"Japanese", ko:"Korean", zh:"Chinese",
    ar:"Arabic", hi:"Hindi", bn:"Bengali",
    th:"Thai", vi:"Vietnamese", tr:"Turkish",
    pl:"Polish", uk:"Ukrainian", sv:"Swedish",
    no:"Norwegian", da:"Danish", fi:"Finnish",
    el:"Greek", he:"Hebrew", fa:"Persian",
    ur:"Urdu", ms:"Malay", tl:"Filipino",
    sw:"Swahili", af:"Afrikaans", sq:"Albanian",
    am:"Amharic", hy:"Armenian", az:"Azerbaijani",
    eu:"Basque", be:"Belarusian", bs:"Bosnian",
    bg:"Bulgarian", my:"Burmese", ca:"Catalan",
    ceb:"Cebuano", ny:"Chichewa", co:"Corsican",
    hr:"Croatian", cs:"Czech", et:"Estonian",
    gl:"Galician", ka:"Georgian", gu:"Gujarati",
    ht:"Haitian Creole", ha:"Hausa", haw:"Hawaiian",
    hu:"Hungarian", is:"Icelandic", ig:"Igbo",
    ga:"Irish", jw:"Javanese", kn:"Kannada",
    kk:"Kazakh", km:"Khmer", rw:"Kinyarwanda",
    ku:"Kurdish", ky:"Kyrgyz", lo:"Lao",
    la:"Latin", lv:"Latvian", lt:"Lithuanian",
    lb:"Luxembourgish", mk:"Macedonian", mg:"Malagasy",
    ml:"Malayalam", mt:"Maltese", mi:"Maori",
    mr:"Marathi", mn:"Mongolian", ne:"Nepali",
    ps:"Pashto", pa:"Punjabi", ro:"Romanian",
    sm:"Samoan", gd:"Scottish Gaelic", sr:"Serbian",
    st:"Sesotho", sn:"Shona", sd:"Sindhi",
    si:"Sinhala", sk:"Slovak", sl:"Slovenian",
    so:"Somali", su:"Sundanese", tg:"Tajik",
    ta:"Tamil", te:"Telugu", uz:"Uzbek",
    cy:"Welsh", xh:"Xhosa", yi:"Yiddish",
    yo:"Yoruba", zu:"Zulu"
  };

  Object.entries(languages).forEach(([code,name]) => {
    const option1 = document.createElement("option");
    option1.value = code;
    option1.textContent = name;
    from.appendChild(option1);

    const option2 = document.createElement("option");
    option2.value = code;
    option2.textContent = name;
    to.appendChild(option2);
  });

  from.value = "auto";
  to.value = "id";

  input.addEventListener("input", () => {
    counter.textContent = input.value.length + "/5000";
  });

  function setStatus(message) {
    status.textContent = message;
  }

  button.addEventListener("click", async () => {
    const text = input.value.trim();

    if (!text) {
      setStatus("PLEASE ENTER YOUR TEXT");
      input.focus();
      return;
    }

    if (from.value === to.value) {
      setStatus("SOURCE AND TARGET ARE THE SAME");
      return;
    }

    button.disabled = true;
    button.textContent = "TRANSLATING...";
    result.textContent = "Translating your text...";
    setStatus("CONNECTING TO XIN TRANSLATOR...");

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text,
          source: from.value,
          target: to.value
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Translation failed");
      }

      result.textContent = data.translation;
      setStatus("TRANSLATION COMPLETE");

    } catch (error) {
      console.error("XIN TRANSLATOR:", error);
      result.textContent = "Translation failed. Please try again.";
      setStatus("ERROR: " + error.message);

    } finally {
      button.disabled = false;
      button.innerHTML = "<span>✦</span> TRANSLATE NOW";
    }
  });

  copy.addEventListener("click", async () => {
    const text = result.textContent;

    if (
      !text ||
      text === "Your translation will appear here..." ||
      text === "Translating your text..." ||
      text === "Translation failed. Please try again."
    ) {
      setStatus("NO TRANSLATION TO COPY");
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      setStatus("TRANSLATION COPIED!");
    } catch {
      setStatus("COPY FAILED");
    }
  });

  swap.addEventListener("click", () => {
    if (from.value === "auto") {
      setStatus("SELECT A SOURCE LANGUAGE FIRST");
      return;
    }

    const oldFrom = from.value;
    from.value = to.value;
    to.value = oldFrom;

    setStatus("LANGUAGES SWAPPED");
  });

  console.log("XIN TRANSLATOR READY");
})();

