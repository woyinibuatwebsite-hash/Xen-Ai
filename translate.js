
/* ==========================================
   XIN TRANSLATOR - FRONTEND ENGINE
   Connected to /api/translate
========================================== */

(() => {
  "use strict";

  function initTranslator() {
    const from = document.getElementById("translateFrom");
    const to = document.getElementById("translateTo");
    const input = document.getElementById("translateInput");
    const button = document.getElementById("translateButton");
    const result = document.getElementById("translateResult");
    const status = document.getElementById("translatorStatus");
    const counter = document.getElementById("translateCount");
    const copyButton = document.getElementById("copyTranslation");
    const swapButton = document.getElementById("swapLanguages");

    if (!from || !to || !input || !button || !result) {
      console.error("XIN TRANSLATOR: Element not found.");
      return;
    }

    let isTranslating = false;

    // Update character counter
    input.addEventListener("input", () => {
      if (counter) {
        counter.textContent = `${input.value.length}/5000`;
      }
    });

    // Translate button
    button.addEventListener("click", async () => {
      const text = input.value.trim();

      if (isTranslating) return;

      if (!text) {
        result.textContent = "Please enter text to translate.";
        if (status) status.textContent = "TEXT REQUIRED";
        return;
      }

      isTranslating = true;
      button.disabled = true;
      button.textContent = "TRANSLATING...";
      result.textContent = "Translating your text...";
      if (status) status.textContent = "CONNECTING TO XIN TRANSLATOR...";

      try {
        const session = window.xinCurrentSession || null;
        if (!session?.access_token) throw new Error("Login dulu untuk menggunakan Translator.");
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + session.access_token
          },
          body: JSON.stringify({
            text,
            source: from.value,
            target: to.value
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || `Server error: ${response.status}`);
        }

        if (!data.translation) {
          throw new Error("Translation result is empty.");
        }

        result.textContent = data.translation;

        if (status) {
          status.textContent = "TRANSLATION COMPLETED";
        }

      } catch (error) {
        console.error("XIN TRANSLATOR ERROR:", error);

        result.textContent = "Translation failed: " + error.message;

        if (status) {
          status.textContent = "TRANSLATION ERROR";
        }

      } finally {
        isTranslating = false;
        button.disabled = false;
        button.innerHTML = "<span>✦</span> TRANSLATE NOW";
      }
    });

    // Copy translation
    if (copyButton) {
      copyButton.addEventListener("click", async () => {
        const translated = result.textContent.trim();

        if (!translated || translated === "Your translation will appear here...") {
          if (status) status.textContent = "NOTHING TO COPY";
          return;
        }

        try {
          await navigator.clipboard.writeText(translated);
          if (status) status.textContent = "COPIED SUCCESSFULLY";
          copyButton.textContent = "COPIED";

          setTimeout(() => {
            copyButton.textContent = "COPY";
          }, 1500);

        } catch {
          if (status) status.textContent = "COPY FAILED";
        }
      });
    }

    // Swap languages
    if (swapButton) {
      swapButton.addEventListener("click", () => {
        if (from.value === "auto") {
          if (status) status.textContent = "DETECT LANGUAGE CANNOT BE SWAPPED";
          return;
        }

        const previous = from.value;
        from.value = to.value;
        to.value = previous;

        if (status) status.textContent = "LANGUAGES SWAPPED";
      });
    }

    console.log("XIN TRANSLATOR READY");
    if (status) status.textContent = "XIN TRANSLATOR READY";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTranslator, { once: true });
  } else {
    initTranslator();
  }
})();
