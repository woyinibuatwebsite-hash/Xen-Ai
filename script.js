(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { icon, toast, go, download, assemble, closePop } = window.XenUI;
  const chat = document.getElementById("chat");
  const promptInput = document.getElementById("prompt");
  const sendBtn = document.getElementById("send");
  const xenSupabase = window.supabaseClient || null;
  const xenAttachmentInput = document.getElementById("xenAttachmentInput");
  const xenAttachButton = document.getElementById("xenAttachButton");
  const xenAttachmentPreview = document.getElementById("xenAttachmentPreview");
  let xenPendingAttachments = [];
  const xenExternalLibraries = {};
  function xenLoadLibrary(name, url, readyCheck) {
    if (readyCheck()) return Promise.resolve();
    if (xenExternalLibraries[name]) return xenExternalLibraries[name];
    xenExternalLibraries[name] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.async = true;
      script.onload = () => (readyCheck() ? resolve() : reject(new Error("Library " + name + " gagal dimuat.")));
      script.onerror = () => reject(new Error("Gagal memuat pemroses " + name + "."));
      document.head.appendChild(script);
    }).catch(e => {delete xenExternalLibraries[name]; throw e;});
    return xenExternalLibraries[name];
  }
  async function xenConvertAacToWav(file) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass || !window.OfflineAudioContext)
      throw new Error("Browser tidak mendukung konversi AAC.");
    const decoder = new AudioContextClass();
    try {
      const decoded = await decoder.decodeAudioData(await file.arrayBuffer());
      const sampleRate = 16000;
      const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * sampleRate), sampleRate);
      const source = offline.createBufferSource();
      source.buffer = decoded;
      source.connect(offline.destination);
      source.start(0);
      const rendered = await offline.startRendering();
      const samples = rendered.getChannelData(0);
      const buffer = new ArrayBuffer(44 + samples.length * 2);
      const view = new DataView(buffer);
      const write = (offset, value) => {
        for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
      };
      write(0, "RIFF");
      view.setUint32(4, 36 + samples.length * 2, true);
      write(8, "WAVE");
      write(12, "fmt ");
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      write(36, "data");
      view.setUint32(40, samples.length * 2, true);
      for (let i = 0; i < samples.length; i++) {
        const value = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(44 + i * 2, value < 0 ? value * 32768 : value * 32767, true);
      }
      return new File([buffer], file.name.replace(/\.aac$/i, ".wav"), { type: "audio/wav" });
    } finally {
      await decoder.close().catch(() => {});
    }
  }
  async function xenReadPdf(file) {
    const pdfjs = await import("./vendor/pdf-4.10.38.js");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf-worker-4.10.38.js",document.baseURI).href;
    const pdf = await pdfjs.getDocument({data: await file.arrayBuffer(), isEvalSupported: false}).promise;
    try {
    const pages = [];
    for (let pageNo = 1; pageNo <= Math.min(pdf.numPages, 25); pageNo++) {
      const page = await pdf.getPage(pageNo);
      const content = await page.getTextContent();
      const text = content.items.map((item) => item.str || "").join(" ").trim();
      if (text) pages.push("Halaman " + pageNo + " · " + text);
      page.cleanup();
    }
    if (!pages.length) throw Error("PDF tidak berisi teks yang dapat dibaca. Gunakan gambar untuk halaman hasil pindai.");
    return (
      "PDF · " +
      pdf.numPages +
      " pages" +
      (pdf.numPages > 25 ? " (first 25 pages extracted)" : "") +
      "\n" +
      pages.join("\n")
    );
    } finally { await pdf.destroy(); }
  }
  async function xenReadDocx(file) {
    await xenLoadLibrary(
      "mammoth",
      "vendor/mammoth-1.13.1.js",
      () => !!window.mammoth,
    );
    const doc = await readZip(file);
    if (!doc.file("word/document.xml")) throw Error("Struktur DOCX tidak lengkap.");
    const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer(), externalFileAccess: false });
    return result.value || "";
  }
  async function readZip(file) {
    await xenLoadLibrary(
      "jszip",
      "vendor/jszip-3.10.1.js",
      () => !!window.JSZip,
    );
    const archive = await window.JSZip.loadAsync(file, { checkCRC32: false });
    const names = Object.keys(archive.files);
    if (names.length > 2000 || names.reduce((n, key) => n + (archive.files[key]._data?.uncompressedSize || 0), 0) > 64 * 1024 * 1024)
      throw Error("Arsip terlalu besar setelah diekstrak.");
    return archive;
  }
  async function xenReadArchive(file) {
    const archive = await readZip(file);
    const names = Object.keys(archive.files);
    const output = [
      "ARCHIVE CONTENTS (" + names.length + " entries):",
      ...names.slice(0, 250).map((name) => "- " + name),
    ];
    let total = 0,
      readCount = 0;
    const textExt =
      /\.(txt|md|csv|json|xml|html|css|js|ts|jsx|tsx|py|lua|java|c|cpp|h|hpp|cs|php|rb|go|rs|sql|sh|bat|yml|yaml|toml|ini|log|svg|properties|gradle|kt|java)$/i;
    for (const name of names) {
      const entry = archive.files[name];
      if (entry.dir || !textExt.test(name) || entry._data?.uncompressedSize > 300000) continue;
      if (readCount >= 20 || total >= 50000) break;
      try {
        const content = await entry.async("string");
        const piece = content.slice(0, Math.max(0, 50000 - total));
        if (piece.trim()) {
          output.push("\nFILE: " + name + "\n" + piece);
          total += piece.length;
          readCount++;
        }
      } catch (_) {}
    }
    if (/\.apk$/i.test(file.name)) {
      output.push("\nAPK STATIC STRINGS (not executable code):");
      for (const name of names
        .filter((n) => /(^|\/)(AndroidManifest\.xml|classes\d*\.dex|resources\.arsc)$/i.test(n))
        .slice(0, 12)) {
        try {
          const bytes = await archive.files[name].async("uint8array");
          let run = "",
            found = [];
          for (const byte of bytes) {
            if (byte >= 32 && byte <= 126) run += String.fromCharCode(byte);
            else {
              if (run.length >= 5) found.push(run);
              run = "";
            }
            if (found.length >= 400) break;
          }
          if (run.length >= 5) found.push(run);
          output.push("\n" + name + " strings:\n" + found.slice(0, 180).join("\n"));
        } catch (_) {}
      }
      output.push(
        "\nAPK note: static file listing and readable strings only; this does not run the app or fully decode binary Android resources.",
      );
    }
    return output.join("\n").slice(0, 60000);
  }

  async function xenExtractVideoFrames(file, count = 3) {
    const source = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.src = source;
    try {
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error("Video tidak dapat dibaca oleh browser."));
      });
      if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error("Durasi video tidak valid.");
      const width = video.videoWidth,
        height = video.videoHeight;
      if (!width || !height) throw new Error("Resolusi video tidak terbaca.");
      const scale = Math.min(1, 960 / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext("2d");
      const frames = [];
      for (let i = 0; i < count; i++) {
        const time = count === 1 ? video.duration / 2 : video.duration * (0.08 + (0.84 * i) / (count - 1));
        await new Promise((resolve, reject) => {
          video.onseeked = resolve;
          video.onerror = () => reject(new Error("Gagal membaca frame video."));
          video.currentTime = Math.min(time, Math.max(0, video.duration - 0.05));
        });
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.78));
        if (blob) frames.push({ blob, time });
      }
      return frames;
    } finally {
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(source);
    }
  }

  const parsed = new WeakMap();
  const imageTypes = { jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png", webp:"image/webp", gif:"image/gif" };
  const fileExt = file => file.name.split(".").pop().toLowerCase();
  const fileMime = file => imageTypes[fileExt(file)] || file.type || "application/octet-stream";
  const videoFile = file => /^video\//.test(file.type) || /\.(mp4|webm|mov)$/i.test(file.name);
  async function inspect(file) {
    if (parsed.has(file)) return parsed.get(file);
    const ext = fileExt(file);
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const magic = String.fromCharCode(...header);
    const checks = {
      pdf: magic.startsWith("%PDF-"), docx: magic.startsWith("PK\x03\x04"),
      zip: magic.startsWith("PK"), apk: magic.startsWith("PK"),
      png: magic.startsWith("\x89PNG\r\n\x1a\n"),
      jpg: magic.startsWith("\xff\xd8\xff"), jpeg: magic.startsWith("\xff\xd8\xff"),
      webp: magic.startsWith("RIFF") && magic.slice(8,12) === "WEBP", gif: /^GIF8[79]a/.test(magic)
    };
    if (checks[ext] === false) throw Error("Isi " + file.name + " tidak sesuai formatnya.");
    let text = "";
    const image = imageTypes[ext];
    if (image) {
      if (file.size > 20 * 1024 * 1024 || (file.type.startsWith("image/") && file.type !== image))
        throw Error("Periksa tipe gambar dan batas 20 MB.");
      const src = URL.createObjectURL(file);
      const pic = new Image();
      try { pic.src = src; await pic.decode(); }
      catch { throw Error("Gambar tidak dapat dibuka."); }
      finally { URL.revokeObjectURL(src); }
    } else if (ext === "pdf") text = await xenReadPdf(file);
    else if (ext === "docx") text = await xenReadDocx(file);
    else if (["zip","apk"].includes(ext)) text = await xenReadArchive(file);
    else if (/^(txt|md|markdown|csv|json|xml|html|css|js|ts|jsx|tsx|py|lua|java|c|cpp|h|hpp|cs|php|rb|go|rs|sql|sh|bat|yml|yaml|toml|ini|log|svg)$/.test(ext) || file.type.startsWith("text/")) {
      if (file.size > 300 * 1024) throw Error("Berkas teks maksimal 300 KB.");
      text = await file.text();
      if (text.includes("\0")) throw Error("Berkas perlu berupa teks UTF-8.");
    } else if (videoFile(file) || /^(mp3|m4a|mpeg|mpga|wav|ogg|aac|flac)$/.test(ext) || file.type.startsWith("audio/")) {
      const media = document.createElement(videoFile(file) ? "video" : "audio");
      const url = URL.createObjectURL(file);
      try {
        await new Promise((resolve,reject) => {
          const fail = () => reject(Error("Audio atau video rusak atau codec belum didukung."));
          const timer = setTimeout(fail, 9000);
          media.onloadedmetadata = () => { clearTimeout(timer); resolve(); };
          media.onerror = () => { clearTimeout(timer); fail(); };
          media.preload = "metadata";
          media.src = url;
        });
      } finally { media.removeAttribute("src"); URL.revokeObjectURL(url); }
    } else throw Error("Format belum didukung. Gunakan gambar, dokumen, arsip, media atau kode.");
    if (!image && !videoFile(file) && !file.type.startsWith("audio/") && !/^(mp3|m4a|mpeg|mpga|wav|ogg|aac|flac)$/.test(ext) && !text.trim())
      throw Error("Tidak ada teks yang bisa dibaca di " + file.name);
    if (text.length > 24000) text = text.slice(0,23950) + "\n[Terpotong pada batas 24.000 karakter]";
    parsed.set(file,text);
    return text;
  }

  async function previewFile(file) {
    const dialog = node("dialog","x5-dialog");
    const note = node("p","","Memeriksa berkas…");
    const close = action("Tutup","x",() => dialog.close(), true);
    let url;
    dialog.append(node("strong","",file.name),note,close);
    document.body.append(dialog);
    dialog.onclose = () => { if (url) URL.revokeObjectURL(url); dialog.remove(); };
    dialog.showModal();
    try {
      const text = await inspect(file);
      if (!dialog.open) return;
      note.textContent = Math.ceil(file.size / 1024) + " KB" + (videoFile(file) ? " · AI menerima cuplikan dan transkrip jika tersedia." : "");
      if (text) close.before(node("pre","",text));
      else {
        const media = node(imageTypes[fileExt(file)] ? "img" : videoFile(file) ? "video" : "audio");
        media.src = url = URL.createObjectURL(file);
        media.controls = true;
        media.alt = file.name;
        close.before(media);
      }
    } catch (e) {note.textContent = e.message || "Berkas gagal dibaca.";}
  }

  async function upload(files, session, signal) {
    const before = files.filter(f => imageTypes[fileExt(f)]);
    if (before.length + files.filter(videoFile).length > 3 || before.reduce((n,f) => n + f.size, 0) > 20 * 1024 * 1024)
      throw Error("Maksimal tiga gambar atau video, total gambar 20 MB.");
    for (const file of files) {
      signal.throwIfAborted();
      await inspect(file);
    }
    const uploadedAttachments = [];
    for (const file of files) {
      signal.throwIfAborted();
      const safeName = file.name.replace(/[^a-zA-Z0-9_.-]+/g, "_");
      const storagePath =
        session.user.id + "/" + Date.now() + "-" + Math.random().toString(36).slice(2) + "-" + safeName;
      const upload = await xenSupabase.storage
        .from("xen-attachments")
        .upload(storagePath, file, { contentType: fileMime(file), upsert: false });
      if (upload.error) throw new Error("Upload " + file.name + " gagal: " + upload.error.message);
      signal.throwIfAborted();
      const signed = imageTypes[fileExt(file)] ? await xenSupabase.storage.from("xen-attachments").createSignedUrl(storagePath, 600) : {data: {}};
      if (signed.error) throw new Error("Link lampiran gagal dibuat: " + signed.error.message);
      const extractedText = parsed.get(file);
      uploadedAttachments.push({
        name: file.name,
        type: fileMime(file),
        size: file.size,
        url: signed.data.signedUrl,
        storagePath,
        ...(extractedText ? { text: extractedText } : {}),
      });
      if (
        /\.(mp3|m4a|mp4|mpeg|mpga|wav|ogg|webm|aac)$/i.test(file.name) ||
        file.type.startsWith("audio/") || /\.flac$/i.test(file.name)
      ) {
        try {
          signal.throwIfAborted();
          let transcriptionPath = storagePath;
          let transcriptionName = file.name;
          if (/\.aac$/i.test(file.name) || file.type === "audio/aac") {
            const wavFile = await xenConvertAacToWav(file);
            if (wavFile.size > 25 * 1024 * 1024) throw new Error("Hasil konversi AAC melebihi 25 MB.");
            transcriptionPath =
              session.user.id +
              "/" +
              Date.now() +
              "-aac-transcode-" +
              Math.random().toString(36).slice(2) +
              ".wav";
            const wavUpload = await xenSupabase.storage
              .from("xen-attachments")
              .upload(transcriptionPath, wavFile, { contentType: "audio/wav", upsert: false });
            if (wavUpload.error) throw new Error("Konversi AAC gagal diunggah: " + wavUpload.error.message);
            transcriptionName = wavFile.name;
          }
          const transcriptionResponse = await fetch("/api/transcribe", {
            method: "POST",
            signal,
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
            body: JSON.stringify({ storagePath: transcriptionPath, fileName: transcriptionName }),
          });
          const transcriptionData = await transcriptionResponse.json().catch(() => ({}));
          if (!transcriptionResponse.ok) throw new Error(transcriptionData.error || "Transkripsi gagal.");
          if (transcriptionData.text)
            uploadedAttachments[uploadedAttachments.length - 1].text =
              "TRANSKRIP AUDIO/VIDEO:\n" + transcriptionData.text.slice(0, 24000);
        } catch (transcriptionError) {
          if (!videoFile(file)) throw transcriptionError;
          uploadedAttachments[uploadedAttachments.length - 1].text =
            "File audio/video berhasil diunggah, tetapi transkripsi gagal: " + transcriptionError.message;
        }
      }
      if (/\.(mp4|webm|mov)$/i.test(file.name) || (file.type || "").startsWith("video/")) {
        signal.throwIfAborted();
        let frames = [];
        try {
          const videos = files.filter(videoFile);
          frames = await xenExtractVideoFrames(file, Math.floor((3 - before.length) / videos.length));
        } catch (frameError) {
          if (!uploadedAttachments.at(-1).text?.startsWith("TRANSKRIP")) throw new Error("Video gagal dibaca. Coba format MP4.");
          uploadedAttachments[uploadedAttachments.length - 1].text =
            (uploadedAttachments[uploadedAttachments.length - 1].text || "") +
            "\nFrame video tidak dapat diekstrak di browser ini: " +
            frameError.message;
        }
        for (let frameIndex = 0; frameIndex < frames.length; frameIndex++) {
          signal.throwIfAborted();
          const frame = frames[frameIndex];
          const frameName = "video-frame-" + (frameIndex + 1) + ".jpg";
          const framePath =
            session.user.id + "/" + Date.now() + "-" + Math.random().toString(36).slice(2) + "-" + frameName;
          const frameUpload = await xenSupabase.storage
            .from("xen-attachments")
            .upload(framePath, frame.blob, { contentType: "image/jpeg", upsert: false });
          if (frameUpload.error) throw new Error("Gagal memproses cuplikan video: " + frameUpload.error.message);
          const frameSigned = await xenSupabase.storage.from("xen-attachments").createSignedUrl(framePath, 600);
          if (frameSigned.error) throw new Error("Gagal membuat tautan cuplikan video.");
          uploadedAttachments.push({
            name: file.name + " · frame " + (frameIndex + 1) + " (" + frame.time.toFixed(1) + "s)",
            type: "image/jpeg",
            size: frame.blob.size,
            url: frameSigned.data.signedUrl,
          });
        }
      }
    }

    signal.throwIfAborted();
    return uploadedAttachments;
  }
  // DIRECT CLAUDE CONNECTIVITY TEST (does not change the primary provider)
  const xenTestClaudeButton = document.createElement("button");
  xenTestClaudeButton.type = "button";
  xenTestClaudeButton.id = "xenTestClaude";
  xenTestClaudeButton.textContent = "✦ TEST CLAUDE";
  xenTestClaudeButton.style.cssText =
    "display:block;margin:10px 0 0 auto;padding:9px 14px;border:1px solid rgba(180,120,255,.55);border-radius:8px;background:rgba(90,45,140,.18);color:#d9b8ff;font:600 11px Rajdhani,sans-serif;letter-spacing:1px;cursor:pointer";
  const xenTestClaudeStatus = document.createElement("span");
  xenTestClaudeStatus.id = "xenTestClaudeStatus";
  xenTestClaudeStatus.setAttribute("role", "status");
  xenTestClaudeStatus.style.cssText =
    "display:block;margin-top:6px;text-align:right;color:#aab4c5;font:11px Rajdhani,sans-serif";
  const xenInputWrapper = document.querySelector(".ai-input-wrapper");
  if (xenInputWrapper) {
    xenInputWrapper.appendChild(xenTestClaudeButton);
    xenInputWrapper.appendChild(xenTestClaudeStatus);
  }

  function showProviderTest(allowed) {
    xenTestClaudeButton.hidden = xenTestClaudeStatus.hidden = !allowed;
    if (!allowed) xenTestClaudeStatus.textContent = "";
  }
  showProviderTest(false);
  window.addEventListener("xin-admin-access", e => showProviderTest(e.detail === true));

  xenTestClaudeButton.addEventListener("click", async () => {
    if (!xenSupabase) {
      xenTestClaudeStatus.textContent = "Supabase belum tersedia.";
      return;
    }

    xenTestClaudeButton.disabled = true;
    xenTestClaudeButton.textContent = "TESTING CLAUDE...";
    xenTestClaudeStatus.textContent = "Menghubungi Claude melalui TokenMurah…";

    try {
      let session = window.xinCurrentSession || null;
      if (!session?.access_token) {
        const { data, error } = await xenSupabase.auth.getSession();
        if (error) throw error;
        session = data?.session || null;
      }
      if (!session?.access_token) throw new Error("Login dulu untuk mengetes Claude.");

      const response = await fetch("/api/test-claude", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({ test: true }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail ? data.error + ": " + data.detail : data.error || "HTTP " + response.status);
      }

      xenTestClaudeStatus.textContent =
        "✓ Claude terhubung. " + (data.reply || "Groq tetap menjadi provider utama.");
    } catch (error) {
      xenTestClaudeStatus.textContent = "✕ Tes gagal: " + (error.message || "Koneksi gagal.");

      console.error("XEN CLAUDE TEST ERROR:", error);
    } finally {
      xenTestClaudeButton.disabled = false;
      xenTestClaudeButton.textContent = "✦ TEST CLAUDE";
    }
  });

  const modeNames = { casual: "Santai", professional: "Profesional" };
  let mode = "casual";
  const panel = $("historyPanel"),
    list = $("historyList"),
    hint = $("historyHint"),
    search = $("findHistory");
  const note = document.querySelector(".history-note");
  const blank = () => ({ messages: [], id: null, title: "Chat baru", dirty: false, saving: false });
  let thread = blank(),
    rows = [],
    userId = null,
    epoch = 0,
    listVersion = 0,
    pending = null,
    recognition = null;
  let follow = true, editing = null;
  const draftKey = () => userId && "xen:draft:" + userId + ":" + (thread.id || "new");
  function cacheDraft(value) {
    try {
      const key = draftKey();
      if (key && editing === null) {
        if (value) sessionStorage.setItem(key, value.slice(0,4000));
        else sessionStorage.removeItem(key);
      }
    } catch {}
  }
  function restoreDraft() {
    if (!userId) return;
    try {
      const draft = sessionStorage.getItem(draftKey());
      if (draft) fill(draft);
    } catch {}
  }
  function endEdit() {
    editing = null;
    $("editBranch").hidden = true;
  }
  $("cancelEdit").onclick = () => {
    if (pending) return;
    endEdit();
    resetDraft();
    restoreDraft();
  };
  function node(tag, cls = "", text = "") {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function action(label, symbol, fn, show = false) {
    const b = node("button", show ? "text-action" : "icbtn");
    b.type = "button";
    b.title = label;
    b.setAttribute("aria-label", label);
    b.innerHTML = icon(symbol);
    if (show) b.append(document.createTextNode(label));
    b.onclick = fn;
    return b;
  }
  function setMode(value) {
    mode = Object.hasOwn(modeNames, value) ? value : "casual";
    $("modeName").textContent = modeNames[mode];
    $("modeBtn").setAttribute("aria-label", "Gaya jawaban · " + modeNames[mode]);
    document.querySelectorAll("[data-personality]").forEach((b) => {
      b.classList.toggle("active", b.dataset.personality === mode);
      b.setAttribute("aria-pressed", String(b.dataset.personality === mode));
    });
    try {
      localStorage.setItem("xin-ai-personality", mode);
    } catch {}
  }
  try {
    mode = localStorage.getItem("xin-ai-personality");
  } catch {}
  setMode(mode);
  document
    .querySelectorAll("[data-personality]")
    .forEach((b) => (b.onclick = () => setMode(b.dataset.personality)));
  function notice(message = "") {
    $("requestInfo").textContent = message;
    $("requestInfo").hidden = !message;
  }
  function resize() {
    promptInput.style.height = "0px";
    promptInput.style.height = promptInput.scrollHeight + "px";
    const n = promptInput.value.length;
    const save = !!promptInput.value.trim();
    $("shelfCompose").classList.toggle("has-text", save);
    $("shelfCompose").title = save ? "Simpan prompt" : "Ruang prompt";
    $("shelfCompose").setAttribute("aria-label",$("shelfCompose").title);
    $("charCount").textContent = n + "/4000";
    $("charCount").hidden = n < 3400;
  }
  function fill(value, focus = false) {
    promptInput.value = value;
    resize();
    if (focus) {
      promptInput.focus();
      promptInput.setSelectionRange(value.length, value.length);
    }
  }
  function renderFiles() {
    xenAttachmentPreview.replaceChildren();
    xenPendingAttachments.forEach((file, i) => {
      const chip = node("div", "file-chip");
      chip.innerHTML = icon(file.type.startsWith("image/") ? "image" : "file");
      const name = node("button", "x5-preview-file", file.name);
      name.type = "button";
      name.onclick = () => previewFile(file);
      name.title = "Pratinjau " + file.name;
      const remove = action("Lepas " + file.name, "x", () => {
        xenPendingAttachments.splice(i, 1);
        renderFiles();
      });
      chip.append(name, remove);
      xenAttachmentPreview.append(chip);
    });
  }
  function attach(files) {
    if (pending) return;
    for (const f of files) {
      if (xenPendingAttachments.length >= 5) {
        toast("Maksimal 5 lampiran sekali kirim.");
        break;
      }
      if (f.size > 25 * 1024 * 1024) {
        toast(f.name + " melebihi 25 MB.");
        continue;
      }
      if (!f.size) {
        toast("File ini kosong.");
        continue;
      }
      xenPendingAttachments.push(f);
    }
    renderFiles();
  }
  xenAttachButton.onclick = () => xenAttachmentInput.click();
  xenAttachmentInput.onchange = () => {
    attach(xenAttachmentInput.files);
    xenAttachmentInput.value = "";
  };
  promptInput.addEventListener("paste", (e) => {
    if (e.clipboardData.files.length) {
      e.preventDefault();
      attach(e.clipboardData.files);
    }
  });
  $("compose").ondragover = (e) => {
    if (e.dataTransfer.types.includes("Files")) {
      e.preventDefault();
      $("compose").classList.add("dropping");
    }
  };
  $("compose").ondragleave = () => $("compose").classList.remove("dropping");
  $("compose").ondrop = (e) => {
    if (e.dataTransfer.files.length) {
      e.preventDefault();
      $("compose").classList.remove("dropping");
      attach(e.dataTransfer.files);
    }
  };
  document.querySelectorAll("[data-template]").forEach((b) => {
    b.onclick = () => {
      const prefill = b.dataset.template.replaceAll("\\n", "\n");
      const draft = promptInput.value;
      if (draft && !draft.startsWith(prefill) && draft.length + prefill.length > 4000) {
        promptInput.focus();
        return;
      }
      fill(draft.startsWith(prefill) ? draft : prefill + draft, true);
    };
  });
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  $("speak").hidden = !Speech;
  $("speak").onclick = () => {
    if (recognition) {
      recognition.stop();
      return;
    }
    const mic = new Speech();
    recognition = mic;
    mic.lang = window.getXinLanguage?.().code || "id-ID";
    mic.onresult = (e) => {
      if (recognition === mic && !pending)
        fill((promptInput.value + " " + e.results[0][0].transcript).trim().slice(0, 4000), true);
    };
    mic.onerror = (e) => {
      if (e.error !== "aborted") toast("Dikte gagal. Cek izin mikrofon dan koneksi.");
    };
    mic.onend = () => {
      if (recognition === mic) recognition = null;
      $("speak").classList.remove("recording");
      $("speak").setAttribute("aria-label", "Dikte suara");
    };
    try {
      mic.start();
      $("speak").classList.add("recording");
      $("speak").setAttribute("aria-label", "Berhenti merekam");
    } catch {
      mic.onend();
      toast("Dikte belum tersedia di browser ini.");
    }
  };
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Disalin");
    } catch {
      const tmp = node("textarea");
      tmp.value = text;
      document.body.append(tmp);
      tmp.select();
      try {
        toast(document.execCommand("copy") ? "Disalin" : "Pilih dan salin teks secara manual.");
      } catch {
        toast("Pilih dan salin teks secara manual.");
      }
      tmp.remove();
    }
  }
  let md;
  function renderAnswer(el, content) {
    if (!window.markdownit) {
      el.textContent = content;
      xenLoadLibrary("markdown","vendor/markdown-it.js",() => !!window.markdownit)
        .then(() => {if (el.isConnected) renderAnswer(el,content);})
        .catch(() => {});
      return;
    }
    if (!md) {
      md = window.markdownit({html:false, breaks:true, linkify:false});
      md.renderer.rules.image = (tokens,i) => md.utils.escapeHtml(tokens[i].content || "[gambar]");
    }
    // Raw HTML is disabled. Generated pages only run on explicit request in sandboxed frames.
    el.innerHTML = md.render(content);
    el.querySelectorAll("a").forEach((a) => {
      a.target = "_blank";
      a.rel = "noopener noreferrer nofollow";
    });
    const code = { html: "", css: "", js: "" };
    el.querySelectorAll("pre > code").forEach((block) => {
      const lang = (block.className.split("language-")[1] || "").toLowerCase();
      const value = block.textContent;
      if (["html", "htm"].includes(lang) || (!lang && /^\s*<(!doctype|html|body)\b/i.test(value)))
        code.html += value + "\n";
      if (lang === "css") code.css += value + "\n";
      if (["js", "javascript"].includes(lang)) code.js += value + "\n";
      const bar = node("div", "code-bar");
      bar.append(
        node("span", "", lang || "Kode"),
        action("Salin", "copy", () => copy(value), true),
      );
      block.parentElement.before(bar);
      XenUI.highlight(block, value);
    });
    el.querySelectorAll("table").forEach((table) => {
      const wrapper = node("div", "scroll-table");
      table.before(wrapper);
      wrapper.append(table);
    });
    if (code.html.trim()) {
      const bar = node("div", "run-bar");
      const preview = node("div", "html-output");
      const open = action(
        "Pratinjau",
        "circle-play",
        () => {
          if (preview.childElementCount) {
            preview.replaceChildren();
            open.lastChild.textContent = "Pratinjau";
            return;
          }
          const frame = node("iframe");
          frame.title = "Pratinjau HTML";
          frame.setAttribute("sandbox", "allow-scripts");
          frame.referrerPolicy = "no-referrer";
          frame.srcdoc = assemble(code);
          preview.append(frame);
          open.lastChild.textContent = "Tutup pratinjau";
        },
        true,
      );
      bar.append(
        open,
        action("Code Studio", "code-xml", () => XenUI.editCode(code), true),
      );
      el.append(bar, preview);
    }
  }
  function atEnd() {
    follow = true;
    chat.scrollTop = chat.scrollHeight;
    $("toLatest").hidden = true;
  }
  $("toLatest").onclick = atEnd;
  chat.addEventListener(
    "scroll",
    () => {
      follow = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 65;
      $("toLatest").hidden = follow;
    },
    { passive: true },
  );
  function syncView(active = thread.messages.length > 0 || !!pending) {
    document.body.classList.toggle("in-chat", active);
    $("welcome").hidden = $("starters").hidden = active;
    $("threadTop").hidden = $("quickNew").hidden = chat.hidden = !active;
    $("threadTitle").textContent = thread.title;
    if (!active) $("toLatest").hidden = true;
    note.replaceChildren();
    if (thread.saving) note.textContent = "Menyimpan…";
    else if (thread.dirty) note.append(action("Simpan lagi", "rotate-ccw", saveThread, true));
    else if (thread.id) note.textContent = "Tersimpan";
    $("exportChat").disabled = !thread.messages.length;
  }
  function drawMessage(m, index) {
    const user = m.role === "user";
    const row = node("article", user ? "msg user-message" : "msg ai-message");
    if (!user) {
      const by = node("div", "ai-label");
      const logo = node("img");
      logo.src = "assets/xen.svg";
      logo.alt = "";
      logo.width = 22;
      logo.height = 22;
      by.append(logo, node("strong", "", "Xen"));
      if (m.source?.provider) by.append(node("small", "", m.source.provider + " · " + (m.source.model || "")));
      row.append(by);
    }
    const el = node("div", "msg-text");
    el.dir = "auto";
    row.append(el);
    if (user) el.textContent = m.content;
    else if (m.waiting) {
      el.classList.add("waiting");
      el.setAttribute("aria-label", "Xen sedang menjawab");
      el.append(node("span", "", m.waiting), node("i"), node("i"), node("i"));
    } else renderAnswer(el, m.content);
    if (index !== undefined) {
      const bar = node("div", "msg-actions");
      bar.append(action("Salin pesan", "copy", () => copy(m.content)));
      if (user) {
        bar.append(action("Simpan prompt", "bookmark", () => XenUI.savePrompt(m.content.split("\n📎 ")[0])));
        bar.append(action("Edit sebagai chat baru", "pencil", () => {
          if (pending || thread.saving || thread.dirty) return toast("Selesaikan penyimpanan dulu.");
          if (xenPendingAttachments.length) return toast("Lepaskan lampiran draf sebelum mengedit.");
          editing = index;
          $("editBranch").hidden = false;
          fill(m.content.split("\n📎 ")[0].slice(0, 4000), true);
          if (m.files) toast("Lampirkan ulang berkas yang diperlukan.");
        }));
        bar.append(
          action("Pakai lagi", "rotate-ccw", () => {
            if (pending) return;
            if (!promptInput.value || confirm("Ganti draf saat ini dengan pesan ini?"))
              fill(m.content.slice(0, 4000), true);
          }),
        );
      } else if (
        index === thread.messages.length - 1 &&
        thread.messages[index - 1]?.role === "user" &&
        !thread.messages[index - 1].files
      ) {
        bar.append(action("Jawab ulang", "rotate-ccw", () => sendMessage(true)));
      }
      bar.append(
        action("Hapus pesan", "trash-2", () => {
          if (editing !== null || pending || thread.saving || !confirm("Hapus pesan ini dari obrolan?")) return;
          thread.messages.splice(index, 1);
          thread.dirty = true;
          render(false);
          saveThread();
        }),
      );
      row.append(bar);
    }
    chat.append(row);
    return el;
  }
  function render(scroll = true) {
    const top = chat.scrollTop;
    chat.replaceChildren();
    thread.messages.forEach((m, i) => drawMessage(m, i));
    window.dispatchEvent(new Event("xin-thread-render"));
    syncView();
    if (scroll) atEnd();
    else chat.scrollTop = top;
  }
  function exportChat() {
    if (!thread.messages.length) return;
    const body = thread.messages
      .map((m) => "## " + (m.role === "user" ? "Kamu" : "Xen") + "\n\n" + m.content)
      .join("\n\n");
    download(
      "Xen-" + thread.title.replace(/[\\/:*?"<>|]/g, "-").slice(0, 60) + ".md",
      "# " + thread.title + "\n\n" + body,
      "text/markdown",
    );
  }
  $("exportChat").onclick = exportChat;

  async function historyRequest(method = "GET", body, id = "") {
    const token = window.xinCurrentSession?.access_token;
    if (!token) throw new Error("Masuk untuk membuka riwayat.");
    const query = id ? "?id=" + encodeURIComponent(id) : method === "GET" ? "?summary=1" : "";
    const res = await fetch("/api/conversations" + query, {
      method,
      cache: "no-store",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(18000),
    });
    if (res.status === 409) throw Object.assign(new Error("Obrolan berubah di tab lain."), {conflict: true});
    if (!res.ok)
      throw new Error(
        res.status === 401 ? "Sesi kedaluwarsa. Masuk lagi." : "Riwayat belum bisa diakses. Coba lagi.",
      );
    return await res.json();
  }
  async function saveThread() {
    const target = thread;
    if (!userId || !target.dirty || target.saving || pending) return;
    target.saving = true;
    syncView();
    try {
      const saved = await historyRequest("POST", {
        id: target.id,
        version: target.version,
        title: target.title,
        messages: target.messages,
      });
      if (!saved?.id) throw new Error("Obrolan belum tersimpan.");
      target.id = saved.id;
      target.version = saved.updated_at;
      if (target === thread) cacheDraft(promptInput.value);
      target.title = saved.title || target.title;
      target.dirty = false;
    } catch (error) {
      if (target === thread && error.conflict) {
        target.id = null;
        target.version = null;
        target.title = ("Salinan · " + target.title).slice(0, 90);
        toast("Versi lain tersimpan. Tekan Simpan lagi untuk membuat salinan.");
      } else if (target === thread) toast("Riwayat belum tersimpan. Tekan Simpan lagi.");
    } finally {
      target.saving = false;
      if (target === thread) syncView();
    }
  }
  function canLeave() {
    if (pending) {
      toast("Hentikan balasan dulu untuk berganti obrolan.");
      return false;
    }
    if (thread.saving) {
      toast("Tunggu sampai obrolan tersimpan.");
      return false;
    }
    return !thread.dirty || confirm("Obrolan ini belum tersimpan. Tetap tinggalkan?");
  }
  function resetDraft() {
    fill("");
    xenPendingAttachments = [];
    renderFiles();
    notice();
  }
  function newThread() {
    if (!canLeave()) return;
    if (
      (promptInput.value || xenPendingAttachments.length) &&
      !window.confirm("Buka chat baru dan hapus draf saat ini?")
    )
      return;
    ++epoch;
    cacheDraft("");
    thread = blank();
    endEdit();
    resetDraft();
    cacheDraft("");
    panel.close();
    render();
    go("ai");
    if (matchMedia("(pointer:fine)").matches)
      requestAnimationFrame(() => promptInput.focus({ preventScroll: true }));
  }
  $("newConversation").onclick = $("quickNew").onclick = newThread;
  function setThread(data) {
    endEdit();
    resetDraft();
    thread = {
      version: data.updated_at,
      ...blank(),
      id: data.id,
      title: data.title || "Chat baru",
      messages: (Array.isArray(data.messages) ? data.messages : []).filter(
        (m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string",
      ),
    };
    restoreDraft();
    render();
  }
  async function openThread(id, restore = false) {
    if (!restore && !canLeave()) return;
    const version = ++epoch;
    if (!restore) hint.textContent = "Membuka…";
    try {
      const data = await historyRequest("GET", null, id);
      if (
        version !== epoch ||
        pending ||
        (restore && (promptInput.value || xenPendingAttachments.length || panel.open))
      )
        return;
      if (!data?.id) throw new Error("Obrolan tidak ditemukan.");
      if (!restore) {
        panel.close();
        go("ai");
      }
      notice();
      setThread(data);
    } catch (e) {
      if (version === epoch && !restore) hint.textContent = e.message;
    }
  }
  async function modifyThread(item, remove) {
    if (pending || thread.saving || panel.dataset.working) return;
    const version = epoch;
    let title = "";
    if (remove) {
      if (!confirm("Hapus obrolan “" + item.title + "” dari riwayat?")) return;
    } else {
      title = window.prompt("Judul obrolan", item.title)?.trim().slice(0, 90);
      if (!title || title === item.title) return;
    }
    panel.dataset.working = "true";
    hint.textContent = "Menyimpan…";
    try {
      const saved = await historyRequest(remove ? "DELETE" : "PATCH", remove ? null : { title }, item.id);
      if (version !== epoch) return;
      if (remove) {
        rows = rows.filter((r) => r.id !== item.id);
        if (item.id === thread.id) {
          cacheDraft("");
          thread = blank();
          endEdit();
          resetDraft();
          render();
        }
      } else {
        if (!saved?.id) throw new Error("Judul belum tersimpan.");
        item.title = saved.title || title;
        if (item.id === thread.id) {
          thread.title = item.title;
          thread.version = saved.updated_at;
          syncView();
        }
      }
      drawList();
    } catch (e) {
      if (version === epoch) hint.textContent = e.message;
    } finally {
      delete panel.dataset.working;
    }
  }
  function drawList() {
    list.replaceChildren();
    const q = search.value.toLocaleLowerCase().trim();
    const visible = rows.filter((r) => String(r.title).toLocaleLowerCase().includes(q));
    hint.textContent = visible.length ? "" : q ? "Tidak ada judul yang cocok." : "Belum ada obrolan tersimpan.";
    for (const item of visible) {
      const row = node("div", "hist-row" + (item.id === thread.id ? " active" : ""));
      const b = action(item.title || "Chat baru", "message-square", () => {
        if (!panel.dataset.working) openThread(item.id);
      });
      b.className = "hist-open";
      const inner = node("span", "", item.title || "Chat baru");
      const d = new Date(item.updated_at || item.created_at);
      if (!Number.isNaN(d.valueOf()))
        inner.append(
          node("small", "", d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })),
        );
      b.append(inner);
      row.append(
        b,
        action("Ubah judul", "pencil", () => modifyThread(item, false)),
        action("Hapus obrolan", "trash-2", () => modifyThread(item, true)),
      );
      list.append(row);
    }
  }
  search.oninput = drawList;
  async function showHistory() {
    if (panel.open || pending || thread.saving) {
      if (!panel.open) toast("Tunggu sampai balasan selesai atau hentikan dulu.");
      return;
    }
    if (!userId) {
      $("authLoginBtn").click();
      return;
    }
    const seq = ++listVersion;
    rows = [];
    ++epoch;
    search.value = "";
    list.replaceChildren();
    hint.textContent = "Memuat obrolan…";
    list.append(node("div","x5-skeleton"));
    panel.showModal();
    search.focus();
    try {
      const result = await historyRequest();
      if (seq !== listVersion || !panel.open) return;
      rows = Array.isArray(result) ? result : [];
      drawList();
    } catch (e) {
      if (seq === listVersion) { list.replaceChildren(); hint.textContent = e.message; }
    }
  }
  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-closehist]") || e.target === panel) panel.close();
  });
  panel.addEventListener("close", () => {
    ++listVersion;
    ++epoch;
  });
  $("historyToggle").onclick = showHistory;
  if ($("quickHistory")) $("quickHistory").onclick = showHistory;
  async function syncSession(session) {
    const next = session?.user?.id || null;
    if (next === userId) return;
    const previous = userId;
    endEdit();
    if (previous) {
      try {
        for (const key of Object.keys(sessionStorage)) {
          if (key.startsWith("xen:draft:" + previous + ":")) sessionStorage.removeItem(key);
        }
      } catch {}
    }
    userId = next;
    $("rememberXen").checked = true;
    try { if (next) $("rememberXen").checked = localStorage.getItem("xen:memory:" + next) !== "off"; } catch {}
    const version = ++epoch;
    ++listVersion;
    pending?.abort();
    pending = null;
    recognition?.abort();
    recognition = null;
    closePop();
    panel.close();
    rows = [];
    list.replaceChildren();
    hint.textContent = "";
    thread = blank();
    setBusy(false);
    if (previous) resetDraft();
    if (!promptInput.value) restoreDraft();
    render();
    if (!userId || promptInput.value || xenPendingAttachments.length) return;
    try {
      const results = await historyRequest();
      if (version === epoch && results?.[0]?.id && !promptInput.value && !pending && !panel.open)
        await openThread(results[0].id, true);
    } catch {
      /* History is optional. A fresh chat stays available. */
    }
  }
  $("rememberXen").onchange = () => {
    try { if (userId) localStorage.setItem("xen:memory:" + userId, $("rememberXen").checked ? "on" : "off"); } catch {}
    toast($("rememberXen").checked ? "Memori akun aktif." : "Memori akun dijeda. Riwayat chat tetap disimpan.");
  };
  window.addEventListener("xin-auth-session", (e) => syncSession(e.detail?.session));

  async function readReply(response, onText) {
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) $("authLoginBtn").click();
      throw new Error(
        response.status === 429
          ? "Terlalu banyak permintaan. Coba lagi sebentar."
          : data.error || "Balasan belum tersedia. Coba lagi.",
      );
    }
    if (!response.headers.get("content-type")?.includes("application/x-ndjson")) {
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || data.reply;
      if (!content) throw new Error("Balasan kosong. Coba lagi.");
      return { role: "assistant", content, source: data._xenProvider };
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let content = "",
      buffer = "";
    try {
      while (true) {
        const part = await reader.read();
        buffer += decoder.decode(part.value, { stream: !part.done });
        const lines = buffer.split("\n");
        buffer = part.done ? "" : lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          const packet = JSON.parse(line);
          if (packet.error) throw new Error(packet.error);
          if (typeof packet.delta === "string") {
            content += packet.delta;
            onText(content);
          }
          if (packet.done && content.trim()) {
            if (packet.finishReason === "length")
              toast("Balasan mencapai batas panjang. Kamu bisa minta Xen melanjutkan.");
            return { role: "assistant", content, source: packet._xenProvider };
          }
        }
        if (part.done) break;
      }
    } finally {
      reader.releaseLock();
    }
    throw new Error("Koneksi terputus saat Xen menjawab. Coba kirim lagi.");
  }
  function setBusy(busy) {
    promptInput.readOnly = busy;
    sendBtn.classList.toggle("busy", busy);
    sendBtn.title = busy ? "Hentikan balasan" : "Kirim pesan";
    sendBtn.setAttribute("aria-label", sendBtn.title);
    chat.setAttribute("aria-busy", String(busy));
    $("speak").disabled = xenAttachButton.disabled = $("modeBtn").disabled = busy;
  }
  async function sendMessage(retry = false) {
    if (pending) {
      pending.abort();
      return;
    }
    if (thread.saving) {
      toast("Tunggu sampai obrolan tersimpan.");
      return;
    }
    const draft = promptInput.value;
    const files = retry ? [] : [...xenPendingAttachments];
    const message = draft.trim();
    if (!retry) {
      if (!message && !files.length) {
        promptInput.focus();
        return;
      }
      const command = { "/santai": "casual", "/professional": "professional" }[
        message.toLowerCase()
      ];
      if (typeof command === "string") {
        setMode(command);
        fill("", true);
        toast("Mode " + modeNames[mode] + " aktif");
        return;
      }
    }
    const session = window.xinCurrentSession;
    if (!session?.access_token || !session.user?.id) {
      $("authLoginBtn").click();
      return;
    }
    if (!navigator.onLine) {
      notice("Kamu sedang offline. Draf tetap ada di sini.");
      return;
    }
    recognition?.abort();
    recognition = null;
    const controller = new AbortController();
    const signal = controller.signal;
    const target = thread;
    const previousTitle = thread.title;
    ++epoch;
    pending = controller;
    if (retry) endEdit();
    const fork = editing !== null;
    const history = retry ? thread.messages.slice(0, -1) : thread.messages.slice(0, editing ?? thread.messages.length);
    if (!retry)
      history.push({
        role: "user",
        content:
          (message || "Tolong periksa lampiran ini.") +
          (files.length ? "\n📎 " + files.map((f) => f.name).join(", ") : ""),
        ...(files.length ? { files: true } : {}),
      });
    if (!thread.id && !thread.messages.length) thread.title = history[0].content.replace(/\s+/g, " ").slice(0, 55);
    notice();
    closePop();
    setBusy(true);
    if (!retry) resetDraft();
    $("ai").scrollTop = 0;
    syncView(true);
    if (fork) {
      chat.replaceChildren();
      history.slice(0,-1).forEach(m => drawMessage(m));
    }
    if (retry) chat.lastElementChild?.remove();
    else drawMessage(history.at(-1));
    const output = drawMessage({
      role: "assistant",
      waiting: files.length ? "Menyiapkan lampiran" : "Xen mengetik",
    });
    atEnd();
    let paint = 0,
      lastText = "",
      success = false;
    const timer = setTimeout(
      () => controller.abort(new DOMException("Timeout", "TimeoutError")),
      files.length ? 240000 : 158000,
    );
    const stopped = new Promise((_, reject) =>
      signal.addEventListener("abort", () => reject(signal.reason), { once: true }),
    );
    try {
      const attachments = await Promise.race([upload(files, session, signal), stopped]);
      signal.throwIfAborted();
      output.firstElementChild.textContent = "Xen mengetik";
      const response = await fetch("/api/chat", {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({
          messages: history.slice(-30).map(({ role, content }) => ({ role, content })),
          memory: $("rememberXen").checked,
          personality: mode,
          language: window.getXinLanguage?.().name || "Indonesian",
          attachments,
          stream: true,
        }),
      });
      const answer = await readReply(response, (text) => {
        lastText = text;
        if (!paint)
          paint = requestAnimationFrame(() => {
            output.className = "msg-text streaming";
            output.textContent = lastText;
            if (follow) atEnd();
            paint = 0;
          });
      });
      signal.throwIfAborted();
      if (thread !== target) return;
      if (fork) {
        thread.id = null;
        thread.version = null;
        thread.title = history.at(-1).content.replace(/\s+/g, " ").slice(0,55);
        endEdit();
        toast("Pesan diedit di chat baru. Obrolan asli tetap ada.");
      } else if (!retry) cacheDraft("");
      thread.messages = [...history, answer];
      thread.dirty = true;
      success = true;
    } catch (e) {
      if (thread !== target) return;
      thread.title = previousTitle;
      if (!retry) {
        fill(draft);
        xenPendingAttachments = files;
        renderFiles();
      }
      if (signal.aborted)
        notice(
          signal.reason?.name === "TimeoutError" ? "Waktu tunggu habis. Coba kirim lagi." : "Balasan dihentikan.",
        );
      else
        notice(
          e instanceof TypeError || e instanceof SyntaxError
            ? "Koneksi ke Xen terganggu. Coba kirim lagi."
            : e.message || "Pesan belum terkirim.",
        );
      if (!signal.aborted || signal.reason?.name === "TimeoutError")
        $("requestInfo").append(action("Coba lagi", "rotate-ccw", () => sendMessage(retry), true));
      if (lastText) $("requestInfo").append(action("Salin bagian yang diterima", "copy", () => copy(lastText), true));
    } finally {
      cancelAnimationFrame(paint);
      clearTimeout(timer);
      if (controller === pending) {
        pending = null;
        setBusy(false);
        render(follow);
        resize();
        if (success) saveThread();
      }
    }
  }
  $("compose").onsubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };
  promptInput.addEventListener("input", () => {
    cacheDraft(promptInput.value);
    resize();
    notice();
  });
  promptInput.addEventListener("keydown", (e) => {
    if (
      !e.isComposing &&
      e.key === "Enter" &&
      !e.shiftKey &&
      (e.ctrlKey || e.metaKey || matchMedia("(pointer:fine)").matches)
    ) {
      e.preventDefault();
      if (!pending) sendMessage();
    }
  });
  window.addEventListener("resize", () => {
    resize();
    if (follow && !chat.hidden) atEnd();
  });
  window.addEventListener("xin-route", (e) => {
    if (e.detail === "ai") {
      resize();
      if (follow) atEnd();
    }
  });
  window.sendMessage = () => sendMessage();
  window.clearChat = newThread;
  window.exportChat = exportChat;
  syncSession(window.xinCurrentSession);
  resize();
})();
