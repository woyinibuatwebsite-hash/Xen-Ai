
/* ==========================================
   XIN GLOBAL LANGUAGE SYSTEM
   100 LANGUAGES - FIXED VERSION
========================================== */

(() => {
  "use strict";

  const select = document.getElementById("xinLanguageSelect");
  const status = document.getElementById("languageStatus");

  if (!select) {
    console.error("XIN GLOBAL: xinLanguageSelect tidak ditemukan.");
    return;
  }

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

  // Simpan fetch asli agar permintaan terjemahan
  // tidak ikut menerima instruksi bahasa Xen AI.
  const originalFetch = window.fetch.bind(window);

  let currentLanguage =
    localStorage.getItem(STORAGE_KEY) || "en";

  let translating = false;

  // Simpan teks asli setiap elemen.
  const originalTexts = new Map();

  // Tambahkan pilihan untuk mengembalikan bahasa asli.
  if (!select.querySelector('option[value="original"]')) {
    const option = document.createElement("option");
    option.value = "original";
    option.textContent = "🌐 Original Website";
    select.insertBefore(option, select.firstChild);
  }

  if (
    currentLanguage !== "original" &&
    !LANGUAGES[currentLanguage]
  ) {
    currentLanguage = "en";
  }

  select.value = currentLanguage;

  // Status sistem.
  function setStatus(message) {
    if (status) {
      status.textContent = message;
    }
  }

  // Ambil bahasa aktif.
  function getLanguageName(code) {
    return LANGUAGES[code] || "English";
  }

  // Ambil semua teks website yang bisa diterjemahkan.
  function getTextNodes() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const value = node.nodeValue.trim();

          if (!value) {
            return NodeFilter.FILTER_REJECT;
          }

          const parent = node.parentElement;

          if (!parent) {
            return NodeFilter.FILTER_REJECT;
          }

          if (
            parent.closest(
              "script, style, noscript, textarea, input, " +
              "select, option, code, pre, button, " +
              "#xinLanguageSelect, #languageStatus, " +
              "#calculator, .calculator, .calc-buttons, " +
              ".calc-display, #chatMessages, .chat-messages, " +
              ".chat-history, [contenteditable='true'], " +
              "[data-no-translate]"
            )
          ) {
            return NodeFilter.FILTER_REJECT;
          }

          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes = [];

    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
    }

    return nodes;
  }

  // Kembalikan semua teks ke versi awal.
  function restoreOriginal() {
    for (const [node, original] of originalTexts) {
      if (node.isConnected) {
        node.nodeValue = original;
      }
    }
  }

  // Ambil jawaban dari API Xen.
  function extractResponse(data) {
    return (
      data?.choices?.[0]?.message?.content ||
      data?.reply ||
      ""
    );
  }

  // Bersihkan hasil JSON dari AI.
  function parseTranslation(content, expectedLength) {
    let cleaned = content.trim();

    cleaned = cleaned
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "");

    let result;

    try {
      result = JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf("[");
      const end = cleaned.lastIndexOf("]");

      if (start === -1 || end === -1) {
        throw new Error("Format terjemahan tidak valid.");
      }

      result = JSON.parse(
        cleaned.substring(start, end + 1)
      );
    }

    if (
      !Array.isArray(result) ||
      result.length !== expectedLength
    ) {
      throw new Error("Jumlah hasil terjemahan tidak sesuai.");
    }

    return result;
  }

  // Proses satu kelompok terjemahan.
  async function translateBatch(texts, language) {
    const languageName = getLanguageName(language);

    const response = await originalFetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: [
          {
            role: "system",
            content:
              "You are a professional website translator. " +
              "Translate every string into " + languageName + ". " +
              "Return ONLY a valid JSON array of strings. " +
              "Keep the exact order and number of items. " +
              "Do not add explanations, markdown, or comments. " +
              "Preserve names, URLs, and technical terms."
          },
          {
            role: "user",
            content: JSON.stringify(texts)
          }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "API error " + response.status
      );
    }

    const content = extractResponse(data);

    if (!content) {
      throw new Error("API tidak memberikan hasil terjemahan.");
    }

    return parseTranslation(content, texts.length);
  }

  // Terjemahkan seluruh website.
  async function translateWebsite(language) {
    if (translating) return;

    if (
      language !== "original" &&
      !LANGUAGES[language]
    ) {
      return;
    }

    translating = true;
    select.disabled = true;

    try {
      // Simpan pilihan bahasa.
      currentLanguage = language;

      localStorage.setItem(STORAGE_KEY, language);

      window.XIN_LANGUAGE = language;
      window.XIN_LANGUAGE_NAME =
        language === "original"
          ? "Original"
          : getLanguageName(language);

      document.documentElement.lang =
        language === "original" ? "en" : language;

      // Bahasa asli website.
      if (language === "original") {
        restoreOriginal();
        setStatus("ORIGINAL WEBSITE RESTORED");
        return;
      }

      // English adalah bahasa asli website.
      if (language === "en") {
        restoreOriginal();
        setStatus("ENGLISH SELECTED");
        return;
      }

      setStatus("PREPARING TRANSLATION...");

      // Kembalikan dulu ke teks asli agar
      // terjemahan tidak bertumpuk.
      restoreOriginal();

      const nodes = getTextNodes();

      nodes.forEach(node => {
        if (!originalTexts.has(node)) {
          originalTexts.set(node, node.nodeValue);
        }
      });

      const texts = nodes.map(
        node => originalTexts.get(node)
      );

      const batchSize = 15;
      let completed = 0;

      if (texts.length === 0) {
        setStatus("NO TEXT FOUND");
        return;
      }

      for (
        let i = 0;
        i < texts.length;
        i += batchSize
      ) {
        const batchNodes = nodes.slice(
          i,
          i + batchSize
        );

        const batchTexts = texts.slice(
          i,
          i + batchSize
        );

        const translated = await translateBatch(
          batchTexts,
          language
        );

        batchNodes.forEach((node, index) => {
          if (
            node.isConnected &&
            typeof translated[index] === "string"
          ) {
            node.nodeValue = translated[index];
          }
        });

        completed += batchNodes.length;

        setStatus(
          "TRANSLATING " +
          completed +
          "/" +
          texts.length
        );
      }

      setStatus(
        getLanguageName(language).toUpperCase() +
        " TRANSLATION COMPLETE"
      );

    } catch (error) {
      console.error("XIN GLOBAL ERROR:", error);

      setStatus("ERROR: " + error.message);

      // Jangan biarkan website setengah diterjemahkan.
      restoreOriginal();

    } finally {
      translating = false;
      select.disabled = false;
    }
  }

  // Event pilihan bahasa.
  select.addEventListener("change", function() {
    translateWebsite(this.value);
  });

  // Integrasi bahasa ke Xen AI.
  window.getXinLanguage = function() {
    return {
      code: currentLanguage,
      name:
        currentLanguage === "original"
          ? "English"
          : getLanguageName(currentLanguage)
    };
  };

  window.getXinLanguagePrompt = function() {
    const language =
      currentLanguage === "original"
        ? "English"
        : getLanguageName(currentLanguage);

    return (
      "Always answer the user in " +
      language +
      ". Keep your answers natural and conversational."
    );
  };

  // Sisipkan instruksi bahasa ke request Xen AI.
  // Permintaan terjemahan di atas tidak melewati wrapper ini.
  window.fetch = function(resource, options = {}) {
    const url =
      typeof resource === "string"
        ? resource
        : resource?.url || "";

    if (
      url.includes("/api/chat") &&
      options.body &&
      currentLanguage !== "original"
    ) {
      try {
        const body = JSON.parse(options.body);

        const prompt = window.getXinLanguagePrompt();

        body.messages = [
          {
            role: "system",
            content: prompt
          },
          ...(Array.isArray(body.messages)
            ? body.messages
            : [])
        ];

        options = {
          ...options,
          body: JSON.stringify(body)
        };

      } catch (error) {
        console.warn("XIN AI language integration:", error);
      }
    }

    return originalFetch(resource, options);
  };

  // Terapkan bahasa tersimpan ketika website dibuka.
  if (currentLanguage !== "en") {
    translateWebsite(currentLanguage);
  } else {
    setStatus("SYSTEM READY");
  }

  console.log(
    "XIN GLOBAL LANGUAGE SYSTEM ACTIVE",
    currentLanguage
  );
})();
