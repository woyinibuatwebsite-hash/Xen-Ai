/* =====================================
   XIN TRANSLATOR - FRONTEND
===================================== */

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("translateInput");
  const from = document.getElementById("translateFrom");
  const to = document.getElementById("translateTo");
  const button = document.getElementById("translateButton");
  const result = document.getElementById("translateResult");
  const status = document.getElementById("translatorStatus");
  const copyButton = document.getElementById("copyTranslation");
  const swapButton = document.getElementById("swapLanguages");
  const counter = document.getElementById("translateCount");

  if (!input || !from || !to || !button || !result) {
    console.error("XIN Translator: Elemen HTML tidak lengkap.");
    return;
  }

  const initialResult = "Your translation will appear here...";
  const setStatus = (message) => { if (status) status.textContent = message; };

  input.addEventListener("input", () => {
    if (counter) counter.textContent = input.value.length + "/5000";
  });

  button.addEventListener("click", async () => {
    const text = input.value.trim();
    if (!text) { setStatus("PLEASE ENTER YOUR TEXT"); input.focus(); return; }
    if (from.value !== "auto" && from.value === to.value) {
      setStatus("SOURCE AND TARGET ARE THE SAME"); return;
    }

    button.disabled = true;
    button.innerHTML = "TRANSLATING...";
    result.textContent = "Translating your text...";
    setStatus("CONNECTING TO XIN TRANSLATOR...");

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, source: from.value, target: to.value })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Server error ${response.status}`);
      if (!data.translation) throw new Error("Translation result is empty.");
      result.textContent = data.translation;
      setStatus("TRANSLATION COMPLETE");
    } catch (error) {
      console.error("XIN TRANSLATOR ERROR:", error);
      result.textContent = "Translation failed. Please try again.";
      setStatus("ERROR: " + error.message);
    } finally {
      button.disabled = false;
      button.innerHTML = "<span>✦</span> TRANSLATE NOW";
    }
  });

  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      const text = result.textContent.trim();
      if (!text || text === initialResult || text === "Translating your text..." || text.startsWith("Translation failed")) {
        setStatus("NO TRANSLATION TO COPY"); return;
      }
      try { await navigator.clipboard.writeText(text); setStatus("TRANSLATION COPIED!"); }
      catch { setStatus("COPY FAILED"); }
    });
  }

  if (swapButton) {
    swapButton.addEventListener("click", () => {
      if (from.value === "auto") { setStatus("SELECT A SOURCE LANGUAGE FIRST"); return; }
      const oldFrom = from.value;
      from.value = to.value;
      to.value = oldFrom;
      const oldInput = input.value;
      const oldResult = result.textContent;
      if (oldResult && oldResult !== initialResult && oldResult !== "Translating your text..." && !oldResult.startsWith("Translation failed")) {
        input.value = oldResult;
        result.textContent = oldInput || initialResult;
        if (counter) counter.textContent = input.value.length + "/5000";
      }
      setStatus("LANGUAGES SWAPPED");
    });
  }

  console.log("XIN TRANSLATOR READY");
});
