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

    let isTranslating = false, lastTranslation = "", activeRequest;
    const save = document.getElementById("downloadTranslation");
    save.onclick = () => {
      if (lastTranslation) XenUI.download("terjemahan-xen.txt", lastTranslation, "text/plain");
    };
    const invalidate = () => {
      if (lastTranslation) result.textContent = "Hasil terjemahan muncul di sini.";
      lastTranslation = "";
      save.disabled = true;
      activeRequest?.abort();
    };
    for (const element of [from,to,input]) element.addEventListener("input", invalidate);
    let uid = window.xinCurrentSession?.user?.id;
    window.addEventListener("xin-auth-session", (e) => {
      const next = e.detail?.session?.user?.id;
      if (uid && uid !== next) {
        invalidate(); input.value = ""; result.textContent = ""; counter.textContent = "0/5000";
      }
      uid = next;
    });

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
        result.textContent = "Tulis teks dulu untuk diterjemahkan.";
        if (status) status.textContent = "Teks masih kosong";
        return;
      }

      if (!window.xinCurrentSession?.access_token) {
        document.getElementById("authLoginBtn").click();
        return;
      }
      save.disabled = true;
      isTranslating = true;
      lastTranslation = "";
      activeRequest = new AbortController();
      const timer = setTimeout(() => activeRequest?.abort("timeout"), 45000);
      button.disabled = true;
      button.textContent = "Menerjemahkan…";
      result.textContent = "Sedang menerjemahkan teks…";
      if (status) status.textContent = "Menghubungkan ke penerjemah…";

      try {
        const session = window.xinCurrentSession || null;
        if (!session?.access_token) throw new Error("Login dulu untuk menggunakan Translator.");
        const response = await fetch("/api/translate", {
          method: "POST",
          signal: activeRequest.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + session.access_token,
          },
          body: JSON.stringify({
            text,
            source: from.value,
            target: to.value,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || `Server error: ${response.status}`);
        }

        if (!data.translation) {
          throw new Error("Translation result is empty.");
        }

        if (activeRequest.signal.aborted) return;
        lastTranslation = result.textContent = data.translation;
        save.disabled = !lastTranslation;

        if (status) {
          status.textContent = "Terjemahan selesai";
        }
      } catch (error) {
        if (activeRequest.signal.aborted) {
          result.textContent = activeRequest.signal.reason === "timeout" ? "Waktu tunggu habis. Coba lagi." : "";
          if (status) status.textContent = "Terjemahan dihentikan";
          return;
        }

        result.textContent = "Terjemahan gagal. " + error.message;

        if (status) {
          status.textContent = "Terjemahan gagal";
        }
      } finally {
        clearTimeout(timer);
        activeRequest = null;
        isTranslating = false;
        button.disabled = false;
        button.innerHTML = "<span>✦</span> Terjemahkan";
      }
    });

    // Copy translation
    if (copyButton) {
      copyButton.addEventListener("click", async () => {
        const translated = lastTranslation.trim();

        if (!translated || translated === "Hasil terjemahan muncul di sini.") {
          if (status) status.textContent = "Belum ada hasil untuk disalin";
          return;
        }

        try {
          await navigator.clipboard.writeText(translated);
          if (status) status.textContent = "Terjemahan disalin";
          copyButton.textContent = "Disalin";

          setTimeout(() => {
            copyButton.textContent = "Salin";
          }, 1500);
        } catch {
          if (status) status.textContent = "Gagal menyalin";
        }
      });
    }

    // Swap languages
    if (swapButton) {
      swapButton.addEventListener("click", () => {
        if (from.value === "auto") {
          if (status) status.textContent = "Pilih bahasa sumber sebelum menukar bahasa";
          return;
        }

        const previousText = lastTranslation;
        invalidate();
        if (previousText && previousText.length <= input.maxLength) {
          input.value = previousText;
          input.dispatchEvent(new Event("input"));
        }
        const previous = from.value;
        from.value = to.value;
        to.value = previous;

        if (status) status.textContent = "Bahasa ditukar";
      });
    }

    console.log("Siap menerjemahkan");
    if (status) status.textContent = "Siap menerjemahkan";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTranslator, { once: true });
  } else {
    initTranslator();
  }
})();
