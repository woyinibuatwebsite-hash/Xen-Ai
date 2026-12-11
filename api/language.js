
(() => {
  const LANGUAGES = [
    ["id", "🇮🇩 Indonesia"], ["en", "🇺🇸 English"],
    ["es", "🇪🇸 Spanish"], ["fr", "🇫🇷 French"],
    ["de", "🇩🇪 German"], ["it", "🇮🇹 Italian"],
    ["pt", "🇵🇹 Portuguese"], ["nl", "🇳🇱 Dutch"],
    ["ru", "🇷🇺 Russian"], ["ja", "🇯🇵 Japanese"],
    ["ko", "🇰🇷 Korean"], ["zh", "🇨🇳 Chinese"],
    ["ar", "🇸🇦 Arabic"], ["hi", "🇮🇳 Hindi"],
    ["bn", "🇧🇩 Bengali"], ["th", "🇹🇭 Thai"],
    ["vi", "🇻🇳 Vietnamese"], ["tr", "🇹🇷 Turkish"],
    ["pl", "🇵🇱 Polish"], ["uk", "🇺🇦 Ukrainian"],
    ["sv", "🇸🇪 Swedish"], ["no", "🇳🇴 Norwegian"],
    ["da", "🇩🇰 Danish"], ["fi", "🇫🇮 Finnish"],
    ["el", "🇬🇷 Greek"], ["he", "🇮🇱 Hebrew"],
    ["fa", "🇮🇷 Persian"], ["ur", "🇵🇰 Urdu"],
    ["ms", "🇲🇾 Malay"], ["tl", "🇵🇭 Filipino"],
    ["sw", "Swahili"], ["af", "Afrikaans"],
    ["sq", "Albanian"], ["am", "Amharic"],
    ["hy", "Armenian"], ["az", "Azerbaijani"],
    ["eu", "Basque"], ["be", "Belarusian"],
    ["bs", "Bosnian"], ["bg", "Bulgarian"],
    ["my", "Burmese"], ["ca", "Catalan"],
    ["ceb", "Cebuano"], ["ny", "Chichewa"],
    ["co", "Corsican"], ["hr", "Croatian"],
    ["cs", "Czech"], ["et", "Estonian"],
    ["gl", "Galician"], ["ka", "Georgian"],
    ["gu", "Gujarati"], ["ht", "Haitian Creole"],
    ["ha", "Hausa"], ["haw", "Hawaiian"],
    ["hu", "Hungarian"], ["is", "Icelandic"],
    ["ig", "Igbo"], ["ga", "Irish"],
    ["jw", "Javanese"], ["kn", "Kannada"],
    ["kk", "Kazakh"], ["km", "Khmer"],
    ["rw", "Kinyarwanda"], ["ku", "Kurdish"],
    ["ky", "Kyrgyz"], ["lo", "Lao"],
    ["la", "Latin"], ["lv", "Latvian"],
    ["lt", "Lithuanian"], ["lb", "Luxembourgish"],
    ["mk", "Macedonian"], ["mg", "Malagasy"],
    ["ml", "Malayalam"], ["mt", "Maltese"],
    ["mi", "Maori"], ["mr", "Marathi"],
    ["mn", "Mongolian"], ["ne", "Nepali"],
    ["ps", "Pashto"], ["pa", "Punjabi"],
    ["ro", "Romanian"], ["sm", "Samoan"],
    ["gd", "Scottish Gaelic"], ["sr", "Serbian"],
    ["st", "Sesotho"], ["sn", "Shona"],
    ["sd", "Sindhi"], ["si", "Sinhala"],
    ["sk", "Slovak"], ["sl", "Slovenian"],
    ["so", "Somali"], ["su", "Sundanese"],
    ["tg", "Tajik"], ["ta", "Tamil"],
    ["te", "Telugu"], ["uz", "Uzbek"],
    ["cy", "Welsh"], ["xh", "Xhosa"],
    ["yi", "Yiddish"], ["yo", "Yoruba"],
    ["zu", "Zulu"]
  ];

  const STORAGE_KEY = "xin-language";
  const originalFetch = window.fetch.bind(window);
  const originalTexts = new Map();

  let currentLanguage = localStorage.getItem(STORAGE_KEY) || "id";
  let translating = false;

  const style = document.createElement("style");
  style.textContent = `
    #xin-language {
      position: fixed;
      top: 18px;
      right: 18px;
      z-index: 99999;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 12px;
      background: rgba(5, 12, 28, .92);
      border: 1px solid #55eaff;
      border-radius: 12px;
      box-shadow: 0 0 18px rgba(85,234,255,.18);
      backdrop-filter: blur(12px);
      font-family: Arial, sans-serif;
    }

    #xin-language span {
      color: #55eaff;
      font-size: 12px;
      font-weight: bold;
    }

    #xin-language select {
      max-width: 155px;
      padding: 7px;
      color: white;
      background: #101c35;
      border: 1px solid #5378ff;
      border-radius: 7px;
      outline: none;
      font-size: 12px;
    }

    #xin-language-status {
      position: fixed;
      right: 18px;
      top: 68px;
      z-index: 99999;
      color: #55eaff;
      background: rgba(5,12,28,.9);
      padding: 7px 11px;
      border-radius: 8px;
      font: 12px Arial, sans-serif;
      display: none;
    }

    @media(max-width:600px) {
      #xin-language {
        top: 12px;
        right: 12px;
      }
    }
  `;
  document.head.appendChild(style);

  const panel = document.createElement("div");
  panel.id = "xin-language";
  panel.innerHTML = `
    <span>XIN GLOBAL</span>
    <select id="xin-language-select">
      <option value="original">Original Website</option>
    </select>
  `;
  document.body.appendChild(panel);

  const status = document.createElement("div");
  status.id = "xin-language-status";
  document.body.appendChild(status);

  const select = document.getElementById("xin-language-select");

  LANGUAGES.forEach(([code, name]) => {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = name;
    select.appendChild(option);
  });

  select.value = currentLanguage;

  function showStatus(message) {
    status.textContent = message;
    status.style.display = "block";
  }

  function hideStatus() {
    status.style.display = "none";
  }

  function getTextNodes() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const text = node.nodeValue.trim();
          if (!text) return NodeFilter.FILTER_REJECT;

          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;

          if (parent.closest(`
            script, style, noscript, textarea, input,
            select, option, code, pre, #xin-language,
            #xin-language-status, #calculator, .calculator,
            .calc-buttons, .calc-display, #chatMessages,
            .chat-messages, .chat-history, [contenteditable="true"]
          `)) {
            return NodeFilter.FILTER_REJECT;
          }

          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function restoreOriginal() {
    for (const [node, text] of originalTexts.entries()) {
      if (node.isConnected) node.nodeValue = text;
    }
  }

  function getResponseText(data) {
    return data?.choices?.[0]?.message?.content ||
      data?.reply ||
      "";
  }

  async function translateBatch(texts, language) {
    const languageName =
      LANGUAGES.find(item => item[0] === language)?.[1] || language;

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
              `You are a professional translator. Translate every text into ${languageName}. ` +
              `Return ONLY a valid JSON array of translated strings. ` +
              `Keep the same order and number of items. Do not add explanations.`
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
      throw new Error(data.error || "Translation API error");
    }

    let result = getResponseText(data).trim();
    result = result.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");

    const parsed = JSON.parse(result);

    if (!Array.isArray(parsed) || parsed.length !== texts.length) {
      throw new Error("Format hasil terjemahan tidak sesuai.");
    }

    return parsed;
  }

  async function translateWebsite(language) {
    if (translating) return;

    translating = true;
    select.disabled = true;

    try {
      if (language === "original" || language === "id") {
        restoreOriginal();
        currentLanguage = "id";
        localStorage.setItem(STORAGE_KEY, "id");
        showStatus("Original language restored");
        setTimeout(hideStatus, 1800);
        return;
      }

      showStatus("Translating website...");

      restoreOriginal();

      const nodes = getTextNodes();

      nodes.forEach(node => {
        if (!originalTexts.has(node)) {
          originalTexts.set(node, node.nodeValue);
        }
      });

      const sourceTexts = nodes.map(node => originalTexts.get(node));

      // Terjemahkan dalam kelompok kecil agar respons lebih stabil.
      const batchSize = 25;

      for (let i = 0; i < nodes.length; i += batchSize) {
        const batchNodes = nodes.slice(i, i + batchSize);
        const batchTexts = sourceTexts.slice(i, i + batchSize);

        const translated = await translateBatch(batchTexts, language);

        batchNodes.forEach((node, index) => {
          if (node.isConnected && typeof translated[index] === "string") {
            node.nodeValue = translated[index];
          }
        });

        showStatus(
          `Translating... ${Math.min(i + batchSize, nodes.length)}/${nodes.length}`
        );
      }

      currentLanguage = language;
      localStorage.setItem(STORAGE_KEY, language);
      showStatus("Translation complete!");
      setTimeout(hideStatus, 2200);

    } catch (error) {
      console.error("XIN LANGUAGE ERROR:", error);
      showStatus("Translation failed: " + error.message);
      setTimeout(hideStatus, 5000);

    } finally {
      translating = false;
      select.disabled = false;
    }
  }

  select.addEventListener("change", () => {
    translateWebsite(select.value);
  });

  // Sisipkan instruksi bahasa ke permintaan Xen AI.
  window.fetch = async function(resource, options = {}) {
    const url = typeof resource === "string"
      ? resource
      : resource?.url || "";

    if (
      url.includes("/api/chat") &&
      options.body &&
      currentLanguage !== "id"
    ) {
      try {
        const body = JSON.parse(options.body);
        const languageName =
          LANGUAGES.find(item => item[0] === currentLanguage)?.[1] ||
          currentLanguage;

        body.messages = [
          {
            role: "system",
            content: `Always respond to the user in ${languageName}.`
          },
          ...(Array.isArray(body.messages) ? body.messages : [])
        ];

        options = {
          ...options,
          body: JSON.stringify(body)
        };
      } catch (error) {
        console.warn("XIN language prompt error:", error);
      }
    }

    return originalFetch(resource, options);
  };

  if (currentLanguage !== "id") {
    translateWebsite(currentLanguage);
  }

  console.log("XIN GLOBAL LANGUAGE SYSTEM ACTIVE");
})();
