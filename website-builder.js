(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const form = $("xenBuilderForm");
  if (!form) return;
  const prompt = $("xenBuilderPrompt"),
    status = $("xenBuilderStatus"),
    button = $("xenBuilderGenerate");
  const workspace = $("xenBuilderWorkspace"),
    preview = $("xenBuilderPreview");
  let generated = null, active;
  let owner = window.xinCurrentSession?.user?.id;
  window.addEventListener("xin-auth-session", e => {
    const next = e.detail?.session?.user?.id;
    if (owner && owner !== next) {
      active?.abort();
      generated = null;
      form.reset();
      preview.removeAttribute("srcdoc");
      workspace.hidden = true;
    }
    owner = next;
  });
  function updateAccess() {
    if (generated || button.disabled) return;
    setStatus(window.xinCurrentSession?.access_token ? "Siap membuat website." : "Masuk untuk membuat website.");
  }
  updateAccess();
  window.addEventListener("xin-auth-session", updateAccess);
  function setStatus(message, error = false) {
    status.textContent = message;
    status.style.color = error ? "var(--x5-error, #ff9aaa)" : "var(--secondary)";
  }
  function renderPreview() {
    if (!generated) return;
    preview.srcdoc = XenUI.assemble(generated);
    $("xenBuilderPreviewStatus").textContent = "PREVIEW UPDATED";
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const session = window.xinCurrentSession || null;
    if (!session || !session.access_token) {
      $("authLoginBtn").click();
      setStatus("Login dulu untuk menggunakan Xen Website Builder.", true);
      return;
    }
    const idea = prompt.value.trim();
    if (!idea) {
      setStatus("Tulis deskripsi website terlebih dahulu.", true);
      return;
    }
    if (active) return;
    active = new AbortController();
    const timer = setTimeout(() => active?.abort("timeout"),75000);
    button.disabled = true;
    button.textContent = "Sedang membuat…";
    setStatus("Xen sedang merancang website dan menulis kode. Tunggu sebentar...");
    try {
      const response = await fetch("/api/website-builder", {
        method: "POST",
        signal: active.signal,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ prompt: idea, type: $("xenBuilderType").value, style: $("xenBuilderStyle").value }),
      });
      const data = await response.json().catch(() => ({}));
      if (active.signal.aborted) return;
      if (!response.ok) throw new Error(data.error || "Xen gagal membuat website.");
      if (!data.code || !["html", "css", "js"].every((key) => typeof data.code[key] === "string"))
        throw new Error("Kode website dari Xen tidak lengkap.");
      generated = data.code;
      workspace.hidden = false;
      renderPreview();
      setStatus("Website berhasil dibuat! Kamu bisa preview, mengeditnya di Code Studio, atau mengunduh HTML.");
      workspace.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      if (active.signal.reason === "timeout") setStatus("Waktu tunggu habis. Coba lagi.",true);
      else if (!active.signal.aborted) setStatus(error.message || "Terjadi kesalahan.", true);
    } finally {
      clearTimeout(timer);
      const cancelled = active.signal.aborted && active.signal.reason !== "timeout";
      active = null;
      button.disabled = false;
      if (cancelled) updateAccess();
      button.textContent = "Buat website";
    }
  });
  $("xenBuilderRun").addEventListener("click", renderPreview);
  $("xenBuilderUse").addEventListener("click", () => {
    if (!generated) return;
    if (!XenUI.editCode(generated)) return;
    setStatus("Kode sudah dikirim ke Code Studio. Kamu bisa lanjut mengedit di sana.");
  });
  $("xenBuilderDownload").addEventListener("click", () => {
    if (!generated) return;
    XenUI.download("xen-generated-website.html", XenUI.assemble(generated));
  });
})();
