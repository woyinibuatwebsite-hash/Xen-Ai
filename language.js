
/* ==========================================
   XIN TRANSLATOR
   LANGUAGE DATABASE - 100+ LANGUAGES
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
  ["wo", "Wolof"]
];

/* ==========================================
   AUTOMATIC DROPDOWN SETUP
========================================== */

document.addEventListener("DOMContentLoaded", () => {
  const from = document.getElementById("translateFrom");
  const to = document.getElementById("translateTo");

  if (!from || !to) {
    console.warn("XIN Translator: Dropdown tidak ditemukan.");
    return;
  }

  function loadLanguages(select, includeAuto, defaultCode) {
    select.innerHTML = "";

    window.XIN_LANGUAGES.forEach(([code, name]) => {
      if (code === "auto" && !includeAuto) return;

      const option = document.createElement("option");
      option.value = code;
      option.textContent = name;

      select.appendChild(option);
    });

    select.value = defaultCode;
  }

  loadLanguages(from, true, "auto");
  loadLanguages(to, false, "id");

  console.log(
    `XIN Translator loaded: ${window.XIN_LANGUAGES.length} languages`
  );
});
