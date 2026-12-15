(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const form = $("xenBuilderForm");
  if (!form) return;
  const prompt = $("xenBuilderPrompt"), status = $("xenBuilderStatus"), button = $("xenBuilderGenerate");
  const workspace = $("xenBuilderWorkspace"), preview = $("xenBuilderPreview");
  let generated = null;
  function setStatus(message, error = false) { status.textContent = message; status.style.color = error ? "#ff9aaa" : "#9db6c9"; }
  function renderPreview() {
    if (!generated) return;
    const safeHtml = generated.html.replace(/<\/script/gi, "<\\/script");
    const safeCss = generated.css.replace(/<\/style/gi, "<\\/style");
    const safeJs = generated.js.replace(/<\/script/gi, "<\\/script");
    const src = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + safeCss + '</style></head><body>' + safeHtml + '<script>' + safeJs + '<\/script></body></html>';
    preview.srcdoc = src;
    $("xenBuilderPreviewStatus").textContent = "PREVIEW UPDATED";
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const session = window.xinCurrentSession || null;
    if (!session || !session.access_token) { setStatus("Login dulu untuk menggunakan Xen Website Builder.", true); return; }
    const idea = prompt.value.trim();
    if (!idea) { setStatus("Tulis deskripsi website terlebih dahulu.", true); return; }
    button.disabled = true; button.textContent = "GENERATING...";
    setStatus("Xen sedang merancang website dan menulis kode. Tunggu sebentar...");
    try {
      const response = await fetch("/api/website-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ prompt: idea, type: $("xenBuilderType").value, style: $("xenBuilderStyle").value })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Xen gagal membuat website.");
      if (!data.code || !["html", "css", "js"].every(key => typeof data.code[key] === "string")) throw new Error("Kode website dari Xen tidak lengkap.");
      generated = data.code;
      workspace.hidden = false;
      renderPreview();
      setStatus("Website berhasil dibuat! Kamu bisa preview, mengeditnya di Code Studio, atau mengunduh HTML.");
      workspace.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) { setStatus(error.message || "Terjadi kesalahan.", true); }
    finally { button.disabled = false; button.textContent = "✦ GENERATE WEBSITE"; }
  });
  $("xenBuilderRun").addEventListener("click", renderPreview);
  $("xenBuilderUse").addEventListener("click", () => {
    if (!generated) return;
    const editors = { html: $("xinCodeHtml"), css: $("xinCodeCss"), js: $("xinCodeJs") };
    if (!editors.html || !editors.css || !editors.js) { setStatus("Code Studio belum tersedia di halaman ini.", true); return; }
    Object.keys(editors).forEach(key => { editors[key].value = generated[key]; editors[key].dispatchEvent(new Event("input", { bubbles: true })); });
    document.querySelector('[data-code-tab="html"]')?.click();
    document.getElementById("xinCodeRun")?.click();
    location.hash = "xin-code-studio";
    setStatus("Kode sudah dikirim ke Code Studio. Kamu bisa lanjut mengedit di sana.");
  });
  $("xenBuilderDownload").addEventListener("click", () => {
    if (!generated) return;
    const safeHtml = generated.html.replace(/<\/script/gi, "<\\/script");
    const safeCss = generated.css.replace(/<\/style/gi, "<\\/style");
    const safeJs = generated.js.replace(/<\/script/gi, "<\\/script");
    const documentText = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Website by Xen</title><style>' + safeCss + '</style></head><body>' + safeHtml + '<script>' + safeJs + '<\/script></body></html>';
    const url = URL.createObjectURL(new Blob([documentText], { type: "text/html;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "xen-generated-website.html"; document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
})();
