(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const editors = { html: $("xinCodeHtml"), css: $("xinCodeCss"), js: $("xinCodeJs") };
  const preview = $("xinCodePreview");
  const consoleBox = $("xinCodeConsole");
  if (!preview || !editors.html || !editors.css || !editors.js) return;

  const starter = {
    html: '<main class="card">\n  <h1>Hello, Xin!</h1>\n  <p>Selamat datang di XIN Code Studio.</p>\n  <button id="helloBtn">Click me</button>\n</main>',
    css: "body {\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  margin: 0;\n  background: #101827;\n  font-family: Arial, sans-serif;\n}\n.card {\n  padding: 32px;\n  border-radius: 18px;\n  background: white;\n  color: #142033;\n  text-align: center;\n}\nbutton { padding: 10px 16px; cursor: pointer; }",
    js: 'document.getElementById("helloBtn").addEventListener("click", () => {\n  document.querySelector(".card p").textContent = "Code Studio aktif!";\n});',
  };
  let active = "html";
  let lastError = "";
  let lastRun = 0;
  const status = $("xinCodeRunStatus");
  const message = $("xinCodeMessage");
  const fixButton = $("xinCodeFix");
  const explainButton = $("xinCodeExplain");

  function setMessage(text) {
    if (message) message.textContent = text;
  }
  function setConsole(text, isError = false) {
    consoleBox.textContent = text;
    consoleBox.classList.toggle("has-error", isError);
  }
  function currentCode() {
    return { html: editors.html.value, css: editors.css.value, js: editors.js.value };
  }
  function switchTab(tab) {
    active = tab;
    Object.entries(editors).forEach(([key, editor]) => {
      editor.parentElement.hidden = editor.hidden = key !== tab;
      if (key === tab) repaint(editor);
    });
    document
      .querySelectorAll("[data-code-tab]")
      .forEach((button) => button.classList.toggle("active", button.dataset.codeTab === tab));
    $("xinCodeEditorLabel").textContent = tab.toUpperCase() + " EDITOR";
    $("xinCodeEditorLabel").htmlFor = editors[tab].id;
    editors[tab].focus();
  }
  document
    .querySelectorAll("[data-code-tab]")
    .forEach((button) => button.addEventListener("click", () => switchTab(button.dataset.codeTab)));

  function runCode() {
    clearTimeout(timer);
    repaint(editors[active]);
    const code = currentCode();
    const id = ++lastRun;
    lastError = "";
    setConsole("Menjalankan kode...", false);
    if (status) status.textContent = "RUNNING";
    const bridge = `<script>
(() => {
  const runId = ${id};
  const send = (type, detail) => parent.postMessage({ source: "xin-code-studio", runId, type, detail: String(detail || "") }, "*");
  let budget = 100;
  for(const level of ["log","info","warn"]) {
    const original=console[level].bind(console);
    console[level]=(...args)=>{
      original(...args);
      if(budget--<=0)return;
      const detail=args.map(v=>{
        if(typeof v!=="object")return String(v);
        try{return JSON.stringify(v);}catch{return String(v);}
      }).join(" ");
      send("log",(level==="warn"?"⚠ ":"")+detail.slice(0,2500));
    };
  }
  const originalError = console.error.bind(console);
  console.error = (...args) => { originalError(...args); send("error", args.join(" ")); };
  window.addEventListener("error", event => send("error", event.message + (event.filename ? " (" + event.filename + ":" + event.lineno + ")" : "")));
  window.addEventListener("unhandledrejection", event => send("error", event.reason?.message || event.reason || "Unhandled promise rejection"));
  send("ready", "Preview berjalan.");
})();
<\/script>
`;
    preview.referrerPolicy = "no-referrer";
    preview.srcdoc = XenUI.assemble(code, bridge);
  }

  window.addEventListener("message", (event) => {
    if (
      event.source !== preview.contentWindow ||
      event.data?.source !== "xin-code-studio" ||
      event.data.runId !== lastRun
    )
      return;
    if (event.data.type === "log" && typeof event.data.detail === "string") {
      consoleBox.textContent = (consoleBox.textContent + "\n" + event.data.detail).slice(-30000);
      consoleBox.scrollTop = consoleBox.scrollHeight;
    } else if (event.data.type === "error") {
      lastError = typeof event.data.detail === "string" ? event.data.detail.slice(0,5000) : "Terjadi error JavaScript.";
      setConsole("✕ " + lastError, true);
      if (status) status.textContent = "ERROR";
      setMessage("Ada error. Klik Perbaiki untuk meminta bantuan Xen.");
    } else if (event.data.type === "ready" && !lastError) {
      setConsole("✓ " + event.data.detail);
      if (status) status.textContent = "SUCCESS";
      setMessage("Kode berhasil dijalankan.");
    }
  });

  async function askXen(mode) {
    const code = currentCode();
    if (!lastError && mode === "fix") {
      setMessage("Belum ada error. Jalankan kode terlebih dahulu.");
      return;
    }
    if (!window.xinCurrentSession?.access_token) {
      $("authLoginBtn").click();
      return;
    }
    const button = mode === "fix" ? fixButton : explainButton;
    button.disabled = true;
    button.textContent = mode === "fix" ? "FIXING..." : "THINKING...";
    setMessage("Mengirim kode dan detail error ke Xen AI...");
    try {
      // Reuse the session maintained by the main auth listener.
      // Avoid starting a separate getSession/token-refresh flow on Fix click.
      const session = window.xinCurrentSession || null;
      if (!session?.access_token) throw new Error("Sesi login belum siap. Tunggu sebentar lalu coba lagi.");
      const response = await fetch("/api/fix", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({
          mode,
          code,
          error: lastError || "Tidak ada error yang tertangkap. Periksa kode dan jelaskan potensi masalahnya.",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Xen AI gagal memproses kode.");
      if (mode === "fix") {
        const fixed = data.code;
        if (
          !fixed ||
          typeof fixed.html !== "string" ||
          typeof fixed.css !== "string" ||
          typeof fixed.js !== "string"
        )
          throw new Error("Format hasil perbaikan tidak valid.");
        if (Object.keys(editors).some((k) => editors[k].value !== code[k]) && !mayReplace()) {
          setMessage("Perubahanmu dipertahankan.");
          return;
        }
        editors.html.value = fixed.html;
        editors.css.value = fixed.css;
        editors.js.value = fixed.js;
        lastError = "";
        switchTab("html");
        setMessage("Kode diperbaiki oleh Xen AI. Klik Jalankan untuk menguji hasilnya.");
        setConsole("Perbaikan diterapkan. Jalankan ulang untuk memeriksa hasil.");
      } else {
        setMessage(data.explanation || "Tidak ada penjelasan yang diterima.");
        setConsole(data.explanation || "Tidak ada penjelasan yang diterima.");
      }
    } catch (error) {
      setMessage("Xen AI: " + error.message);
      setConsole("✕ " + error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = mode === "fix" ? "Perbaiki" : "Jelaskan error";
    }
  }

  const fileInput = $("xinCodeFileInput");
  const openFilesButton = $("xinCodeOpenFiles");
  const fileHint = $("xinCodeFileHint");
  const supportedExtensions = new Set([
    "html",
    "htm",
    "css",
    "js",
    "mjs",
    "cjs",
    "txt",
    "json",
    "xml",
    "svg",
    "md",
    "py",
    "lua",
    "ts",
    "jsx",
    "tsx",
    "php",
    "java",
    "c",
    "cpp",
    "h",
    "sql",
    "yml",
    "yaml",
    "toml",
    "sh",
    "csv",
  ]);
  function setFileHint(text, isError = false) {
    if (!fileHint) return;
    fileHint.textContent = text;
    fileHint.classList.toggle("has-error", isError);
  }
  async function importCodeFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length || !mayReplace()) return;
    const loaded = [],
      skipped = [],
      usedTabs = new Set();
    for (const file of files) {
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      if (!file.size || file.size > 2 * 1024 * 1024) {
        skipped.push(file.name + " (pilih berkas berisi teks hingga 2 MB)");
        continue;
      }
      if (!supportedExtensions.has(ext)) {
        skipped.push(file.name + " (format belum didukung editor teks)");
        continue;
      }

      const tab = ["html", "htm"].includes(ext)
        ? "html"
        : ext === "css"
          ? "css"
          : ["js", "mjs", "cjs"].includes(ext)
            ? "js"
            : active;
      if (usedTabs.has(tab)) {
        skipped.push(file.name + " (lebih dari satu file untuk tab " + tab.toUpperCase() + ")");
        continue;
      }
      try {
        const value = await file.text();
        if (value.includes("\0")) throw Error("Bukan teks");
        editors[tab].value = value;
        usedTabs.add(tab);
        loaded.push(file.name + " → " + tab.toUpperCase());
      } catch (_) {
        skipped.push(file.name + " (gagal dibaca)");
      }
    }
    if (usedTabs.has("html"))
      for (const key of ["css", "js"])
        if (!usedTabs.has(key) && editors[key].value === starter[key]) editors[key].value = "";
    if (loaded.length) {
      switchTab(loaded[0].split(" → ").pop().toLowerCase());
      lastError = "";
      if (status) status.textContent = "FILES LOADED";
      setConsole("File berhasil dimuat:\n" + loaded.join("\n"));
      setMessage("File masuk ke editor. Tekan RUN untuk melihat preview.");
    }
    setFileHint(
      (loaded.length ? "Dimuat: " + loaded.join(", ") : "Tidak ada file yang dimuat.") +
        (skipped.length ? " | Dilewati: " + skipped.join(", ") : ""),
      !loaded.length,
    );
  }
  if (openFilesButton && fileInput) {
    openFilesButton.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      await importCodeFiles(fileInput.files);
      fileInput.value = "";
    });
  }
  const editorDropZone = document.querySelector(".xin-code-editors");
  if (editorDropZone) {
    editorDropZone.addEventListener("dragover", (event) => {
      event.preventDefault();
      editorDropZone.classList.add("is-file-over");
    });
    editorDropZone.addEventListener("dragleave", (event) => {
      if (!editorDropZone.contains(event.relatedTarget)) editorDropZone.classList.remove("is-file-over");
    });
    editorDropZone.addEventListener("drop", async (event) => {
      event.preventDefault();
      editorDropZone.classList.remove("is-file-over");
      await importCodeFiles(event.dataTransfer?.files);
    });
  }

  function mayReplace() {
    const current = currentCode();
    return (
      Object.keys(starter).every((key) => current[key] === starter[key]) ||
      window.confirm("Ganti kode yang sedang kamu edit di Code Studio?")
    );
  }
  XenUI.restoreSnapshot = (code) => {
    Object.keys(starter).forEach((key) => (editors[key].value = code[key] || ""));
    switchTab("html");
    XenUI.go("xin-code-studio");
    runCode();
    return true;
  };
  XenUI.editCode = code => mayReplace() && XenUI.restoreSnapshot(code);
  $("xinCodeDownload").addEventListener("click", () =>
    XenUI.download("xen-studio.html", XenUI.assemble(currentCode())),
  );
  $("xinCodeRun").addEventListener("click", runCode);
  fixButton.addEventListener("click", () => askXen("fix"));
  explainButton.addEventListener("click", () => askXen("explain"));
  $("xinCodeReset").addEventListener("click", () => {
    if (!mayReplace()) return;
    Object.keys(starter).forEach((key) => (editors[key].value = starter[key]));
    lastError = "";
    switchTab("html");
    setConsole("Workspace direset ke contoh awal.");
    setMessage("Kode contoh berhasil dipulihkan.");
    if (status) status.textContent = "READY";
    runCode();
  });
  $("xinCodeClearConsole").addEventListener("click", () => setConsole("Console dibersihkan."));
  let live = false, timer;
  function repaint(editor) {
    const paint = editor.parentElement.firstElementChild;
    XenUI.highlight(paint,editor.value + "\n");
    paint.scrollTop = editor.scrollTop;
    paint.scrollLeft = editor.scrollLeft;
  }
  $("xinCodeAuto").onclick = (e) => {
    live = !live;
    e.currentTarget.setAttribute("aria-pressed",String(live));
    e.currentTarget.textContent = live ? "Live · aktif" : "Live · nonaktif";
    clearTimeout(timer);
    if (live) runCode();
  };
  $("xinCodeCopy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(editors[active].value);
      XenUI.toast(active.toUpperCase() + " disalin.");
    } catch {
      editors[active].select();
      XenUI.toast("Blok terpilih. Gunakan Salin pada perangkat.");
    }
  };
  $("xinCodeSize").onclick = (e) => {
    const small = preview.classList.toggle("x5-phone");
    e.currentTarget.setAttribute("aria-pressed",String(small));
    e.currentTarget.textContent = small ? "Lebar penuh" : "Simulasi HP";
  };
  for (const editor of Object.values(editors)) {
    const frame = document.createElement("div");
    frame.className = "x5-editor";
    frame.hidden = editor.hidden;
    const layer = document.createElement("pre");
    layer.setAttribute("aria-hidden","true");
    editor.before(frame);
    frame.append(layer,editor);
    editor.wrap = "off";
    editor.oninput = () => {
      repaint(editor);
      clearTimeout(timer);
      if (live) timer = setTimeout(runCode, 620);
    };
    editor.onscroll = () => {
      layer.scrollTop = editor.scrollTop;
      layer.scrollLeft = editor.scrollLeft;
    };
    editor.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault(); runCode(); return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const {selectionStart:a, selectionEnd:b, value} = editor;
      const pairs = {"(":")","[":"]","{":"}"};
      const pair = pairs[value[a-1]] && pairs[value[a-1]] === value[b];
      function insert(text, shift = text.length) {
        e.preventDefault();
        editor.setRangeText(text,a,b,"end");
        editor.setSelectionRange(a+shift,a+shift);
        editor.dispatchEvent(new Event("input",{bubbles:true}));
      }
      if (e.key === "Tab" && !e.shiftKey) insert("  ");
      else if (e.key === "Enter") {
        const indent = value.slice(0,a).split("\n").pop().match(/^\s*/)[0];
        const next = "\n" + indent + (pairs[value[a-1]] ? "  " : "");
        insert(next + (pair ? "\n" + indent : ""),next.length);
      } else if (Object.hasOwn(pairs,e.key)) {
        insert(e.key + value.slice(a,b) + pairs[e.key], b-a+1);
      } else if (a === b && e.key === value[b] && ")]}".includes(e.key)) {
        e.preventDefault();
        editor.setSelectionRange(b+1,b+1);
      } else if (a === b && e.key === "Backspace" && pair) {
        e.preventDefault();
        editor.setRangeText("",a-1,b+1,"end");
        editor.dispatchEvent(new Event("input",{bubbles:true}));
      }
    });
  }
  Object.keys(starter).forEach((key) => (editors[key].value = starter[key]));
  runCode();
})();
