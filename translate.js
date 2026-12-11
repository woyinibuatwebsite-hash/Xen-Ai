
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

  if (!input || !from || !to || !button || !result) {
    console.error("XIN Translator: Elemen HTML tidak ditemukan.");
    return;
  }

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  button.addEventListener("click", async () => {
    const text = input.value.trim();

    if (!text) {
      setStatus("Masukkan teks terlebih dahulu.");
      return;
    }

    button.disabled = true;
    button.textContent = "Translating...";
    result.textContent = "Sedang menerjemahkan...";
    setStatus("Menghubungkan ke Xen Translator...");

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
        throw new Error(data.error || "Translation failed.");
      }

      if (!data.translation) {
        throw new Error("Hasil terjemahan kosong.");
      }

      result.textContent = data.translation;
      setStatus("Terjemahan berhasil!");

    } catch (error) {
      console.error("XIN TRANSLATOR ERROR:", error);
      result.textContent = "";
      setStatus("Error: " + error.message);

    } finally {
      button.disabled = false;
      button.textContent = "Translate";
    }
  });

  // COPY RESULT
  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      const text = result.textContent.trim();

      if (!text) {
        setStatus("Belum ada hasil terjemahan.");
        return;
      }

      try {
        await navigator.clipboard.writeText(text);
        setStatus("Berhasil disalin!");
      } catch {
        setStatus("Gagal menyalin teks.");
      }
    });
  }

  // SWAP LANGUAGE
  if (swapButton) {
    swapButton.addEventListener("click", () => {
      if (from.value === "auto") {
        setStatus("Pilih bahasa sumber terlebih dahulu.");
        return;
      }

      const oldFrom = from.value;
      from.value = to.value;
      to.value = oldFrom;

      const oldInput = input.value;
      input.value = result.textContent;
      result.textContent = oldInput;

      setStatus("Bahasa berhasil ditukar!");
    });
  }
});
