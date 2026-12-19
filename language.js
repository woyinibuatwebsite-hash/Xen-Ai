/* ==========================================
   XIN LANGUAGE SYSTEM + TRANSLATOR DATABASE
   100+ LANGUAGES
========================================== */

window.XIN_LANGUAGES = [
  ["auto", "Detect Language"],
  ["af", "Afrikaans"],
  ["sq", "Albanian"],
  ["am", "Amharic"],
  ["ar", "Arabic"],
  ["hy", "Armenian"],
  ["az", "Azerbaijani"],
  ["eu", "Basque"],
  ["be", "Belarusian"],
  ["bn", "Bengali"],
  ["bs", "Bosnian"],
  ["bg", "Bulgarian"],
  ["my", "Burmese"],
  ["ca", "Catalan"],
  ["ceb", "Cebuano"],
  ["zh", "Chinese (Simplified)"],
  ["zh-TW", "Chinese (Traditional)"],
  ["co", "Corsican"],
  ["hr", "Croatian"],
  ["cs", "Czech"],
  ["da", "Danish"],
  ["nl", "Dutch"],
  ["en", "English"],
  ["eo", "Esperanto"],
  ["et", "Estonian"],
  ["fi", "Finnish"],
  ["fr", "French"],
  ["fy", "Frisian"],
  ["gl", "Galician"],
  ["ka", "Georgian"],
  ["de", "German"],
  ["el", "Greek"],
  ["gu", "Gujarati"],
  ["ht", "Haitian Creole"],
  ["ha", "Hausa"],
  ["haw", "Hawaiian"],
  ["he", "Hebrew"],
  ["hi", "Hindi"],
  ["hmn", "Hmong"],
  ["hu", "Hungarian"],
  ["is", "Icelandic"],
  ["ig", "Igbo"],
  ["id", "Indonesian"],
  ["ga", "Irish"],
  ["it", "Italian"],
  ["ja", "Japanese"],
  ["jv", "Javanese"],
  ["kn", "Kannada"],
  ["kk", "Kazakh"],
  ["km", "Khmer"],
  ["rw", "Kinyarwanda"],
  ["ko", "Korean"],
  ["ku", "Kurdish"],
  ["ky", "Kyrgyz"],
  ["lo", "Lao"],
  ["la", "Latin"],
  ["lv", "Latvian"],
  ["lt", "Lithuanian"],
  ["lb", "Luxembourgish"],
  ["mk", "Macedonian"],
  ["mg", "Malagasy"],
  ["ms", "Malay"],
  ["ml", "Malayalam"],
  ["mt", "Maltese"],
  ["mi", "Maori"],
  ["mr", "Marathi"],
  ["mn", "Mongolian"],
  ["ne", "Nepali"],
  ["no", "Norwegian"],
  ["ny", "Nyanja"],
  ["or", "Odia"],
  ["ps", "Pashto"],
  ["fa", "Persian"],
  ["pl", "Polish"],
  ["pt", "Portuguese"],
  ["pa", "Punjabi"],
  ["ro", "Romanian"],
  ["ru", "Russian"],
  ["sm", "Samoan"],
  ["gd", "Scots Gaelic"],
  ["sr", "Serbian"],
  ["st", "Sesotho"],
  ["sn", "Shona"],
  ["sd", "Sindhi"],
  ["si", "Sinhala"],
  ["sk", "Slovak"],
  ["sl", "Slovenian"],
  ["so", "Somali"],
  ["es", "Spanish"],
  ["su", "Sundanese"],
  ["sw", "Swahili"],
  ["sv", "Swedish"],
  ["tl", "Filipino"],
  ["tg", "Tajik"],
  ["ta", "Tamil"],
  ["tt", "Tatar"],
  ["te", "Telugu"],
  ["th", "Thai"],
  ["tr", "Turkish"],
  ["uk", "Ukrainian"],
  ["ur", "Urdu"],
  ["uz", "Uzbek"],
  ["vi", "Vietnamese"],
  ["cy", "Welsh"],
  ["xh", "Xhosa"],
  ["yi", "Yiddish"],
  ["yo", "Yoruba"],
  ["zu", "Zulu"],
  ["as", "Assamese"],
  ["ba", "Bashkir"],
  ["br", "Breton"],
  ["dv", "Dhivehi"],
  ["ee", "Ewe"],
  ["fo", "Faroese"],
  ["gn", "Guarani"],
  ["ilo", "Ilocano"],
  ["kri", "Krio"],
  ["ln", "Lingala"],
  ["mai", "Maithili"],
  ["mni", "Meitei"],
  ["om", "Oromo"],
  ["qu", "Quechua"],
  ["sa", "Sanskrit"],
  ["sc", "Sardinian"],
  ["ti", "Tigrinya"],
  ["ts", "Tsonga"],
  ["ug", "Uyghur"],
  ["wo", "Wolof"],
];

(() => {
  const languages = window.XIN_LANGUAGES.filter(([code]) => code !== "auto");
  const names = Object.fromEntries(languages);
  const byCode = new Map(languages.map(([code, name]) => [code, name]));

  function fillSelect(select, includeAuto, selected) {
    if (!select) return;
    select.innerHTML = "";

    if (includeAuto) {
      const auto = document.createElement("option");
      auto.value = "auto";
      auto.textContent = "Otomatis";
      select.appendChild(auto);
    }

    languages.forEach(([code, name]) => {
      const option = document.createElement("option");
      option.value = code;
      option.textContent = name;
      select.appendChild(option);
    });

    select.value = selected;
    if (select.value !== selected) select.selectedIndex = 0;
  }

  function initLanguageFeatures() {
    const from = document.getElementById("translateFrom");
    const to = document.getElementById("translateTo");
    const globalSelect = document.getElementById("xinLanguageSelect");
    const globalStatus = document.getElementById("languageStatus");

    fillSelect(from, true, "auto");
    fillSelect(to, false, "id");

    if (globalSelect) {
      let saved = "id";
      try {
        saved = localStorage.getItem("xin-global-language") || "id";
      } catch {}
      fillSelect(globalSelect, false, names[saved] ? saved : "id");

      function setGlobalLanguage(code) {
        const name = byCode.get(code) || "Indonesian";
        try {
          localStorage.setItem("xin-global-language", code);
        } catch {}
        document.getElementById("chat")?.setAttribute("lang", code);
        window.XIN_LANGUAGE = code;
        window.XIN_LANGUAGE_NAME = name;
        if (globalStatus)
          globalStatus.textContent =
            "Xen akan membalas dalam bahasa " + (code === "id" ? "Indonesia" : name) + ".";
      }

      globalSelect.addEventListener("change", () => setGlobalLanguage(globalSelect.value));
      setGlobalLanguage(globalSelect.value);
    }

    window.getXinLanguage = function () {
      const code = window.XIN_LANGUAGE || "id";
      return { code, name: byCode.get(code) || "Indonesian" };
    };

    window.getXinLanguagePrompt = function () {
      const current = window.getXinLanguage();
      return "Always respond in " + current.name + ".";
    };

    console.log("XIN LANGUAGE SYSTEM READY:", languages.length, "languages");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLanguageFeatures, { once: true });
  } else {
    initLanguageFeatures();
  }
})();
