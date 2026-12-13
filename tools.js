(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const setStatus = (id, message, error = false) => {
    const node = $(id);
    if (node) {
      node.textContent = message;
      node.style.color = error ? "#ff8795" : "";
    }
  };
  async function copyText(value, statusId) {
    if (!value) return setStatus(statusId, "NOTHING TO COPY", true);
    try {
      await navigator.clipboard.writeText(value);
      setStatus(statusId, "COPIED");
    } catch {
      setStatus(statusId, "COPY FAILED", true);
    }
  }

  $("qrGenerate")?.addEventListener("click", () => {
    const value = $("qrInput")?.value.trim();
    const result = $("qrResult");
    if (!result) return;
    if (!value) {
      result.textContent = "Enter text or a URL first.";
      return;
    }
    const image = document.createElement("img");
    image.alt = "Generated QR code";
    image.loading = "lazy";
    image.src = "https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=" + encodeURIComponent(value);
    image.onerror = () => { result.textContent = "QR service could not be reached. Try again."; };
    result.replaceChildren(image);
    const link = document.createElement("a");
    link.href = image.src;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "OPEN QR IMAGE";
    result.appendChild(link);
  });

  const textInput = $("textToolInput");
  textInput?.addEventListener("input", () => {
    const value = textInput.value;
    const words = value.trim() ? value.trim().split(/\s+/u).length : 0;
    if ($("textWordCount")) $("textWordCount").textContent = words + (words === 1 ? " word" : " words");
    if ($("textCharCount")) $("textCharCount").textContent = value.length + " characters";
  });
  document.querySelectorAll("[data-case]").forEach(button => {
    button.addEventListener("click", () => {
      const value = textInput?.value || "";
      const mode = button.dataset.case;
      let converted = value;
      if (mode === "upper") converted = value.toLocaleUpperCase();
      if (mode === "lower") converted = value.toLocaleLowerCase();
      if (mode === "title") converted = value.toLocaleLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu, (_, start, letter) => start + letter.toLocaleUpperCase());
      if ($("textToolOutput")) $("textToolOutput").value = converted;
    });
  });
  $("copyTextOutput")?.addEventListener("click", () => copyText($("textToolOutput")?.value || "", "textCharCount"));

  function processJson(minify) {
    const input = $("jsonInput")?.value || "";
    try {
      const parsed = JSON.parse(input);
      $("jsonOutput").value = JSON.stringify(parsed, null, minify ? 0 : 2);
      setStatus("jsonStatus", minify ? "JSON MINIFIED" : "VALID JSON");
    } catch (error) {
      $("jsonOutput").value = "";
      setStatus("jsonStatus", "INVALID JSON: " + error.message, true);
    }
  }
  $("jsonFormat")?.addEventListener("click", () => processJson(false));
  $("jsonMinify")?.addEventListener("click", () => processJson(true));
  $("copyJson")?.addEventListener("click", () => copyText($("jsonOutput")?.value || "", "jsonStatus"));

  function encodeBase64(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  function decodeBase64(value) {
    const binary = atob(value.replace(/\s+/g, ""));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  $("base64Encode")?.addEventListener("click", () => {
    try {
      $("base64Output").value = encodeBase64($("base64Input").value);
      setStatus("base64Status", "ENCODE COMPLETE");
    } catch (error) {
      setStatus("base64Status", error.message, true);
    }
  });
  $("base64Decode")?.addEventListener("click", () => {
    try {
      $("base64Output").value = decodeBase64($("base64Input").value);
      setStatus("base64Status", "DECODE COMPLETE");
    } catch {
      $("base64Output").value = "";
      setStatus("base64Status", "INVALID BASE64 OR TEXT ENCODING", true);
    }
  });
  $("copyBase64")?.addEventListener("click", () => copyText($("base64Output")?.value || "", "base64Status"));
})();