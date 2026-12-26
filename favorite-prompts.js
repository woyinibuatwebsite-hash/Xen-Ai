(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { icon, go, toast, closePop, download } = XenUI;
  const prompt = $("prompt");
  const examples = [
    [
      "Belajar",
      "Kuis interaktif",
      "Buat kuis tentang [topik] dengan 5 soal. Tanyakan satu per satu, tunggu jawabanku, lalu jelaskan letak kesalahanku. Beri ringkasan dan skor di akhir.",
    ],
    [
      "Coding",
      "Cari penyebab bug",
      "Bantu telusuri masalah di kode berikut. Tunjukkan penyebabnya, perubahan paling kecil untuk memperbaikinya, dan cara menguji perbaikan itu.\n\n[kode dan pesan error]",
    ],
    [
      "Menulis",
      "Poles tulisanku",
      "Bantu buat tulisan ini lebih jelas dan alami. Pertahankan gaya bahasaku dan semua fakta. Jelaskan tiga perubahan paling penting.\n\n[teks]",
    ],
    [
      "Ide",
      "Rancang game",
      "Buat tiga ide game browser bertema [tema] yang nyaman dimainkan di HP. Untuk setiap ide, jelaskan tujuan, kontrol sentuh, tantangan, dan fitur pertama yang bisa diuji.",
    ],
    [
      "Belajar",
      "Ringkas catatan",
      "Ubah materi di bawah jadi catatan belajar dengan 5 poin, satu contoh sehari-hari, serta tiga pertanyaan latihan. Pisahkan kunci jawabannya.\n\n[materi]",
    ],
    [
      "Coding",
      "Review tampilan",
      "Tinjau tampilan [halaman] ini dari sisi pengguna HP. Urutkan tiga masalah terpenting, lalu sarankan solusi yang bisa diuji tanpa mengubah fitur lain.",
    ],
    [
      "Menulis",
      "Susun presentasi",
      "Bantu susun presentasi 5 slide untuk [audiens] tentang [topik]. Sertakan satu judul, satu ide visual, dan catatan pembicara untuk setiap slide.",
    ],
    [
      "Ide",
      "Skenario video",
      "Tulis skenario video 30 detik tentang [topik]. Bagi jadi beberapa adegan lengkap dengan durasi, gerakan kamera, dan narasi singkat.",
    ],
  ].map(([group, title, body]) => ({ group, title, body }));
  const dlg = document.createElement("dialog");
  dlg.id = "xenFavoritePrompts";
  dlg.className = "nova-dialog";
  dlg.setAttribute("aria-labelledby", "shelfHeading");
  dlg.innerHTML = `<header><div><h2 id="shelfHeading">${icon("bookmark")}Ruang prompt</h2>
    <p></p></div><button class="icbtn" aria-label="Tutup ruang prompt">${icon("x")}</button></header>
    <div class="shelf-pane">
      <div class="nova-tabs">
        <button type="button" aria-pressed="true">Koleksi</button>
        <button type="button" aria-pressed="false">Tersimpan</button>
        <button type="button" id="addPrompt" aria-label="Simpan prompt baru" class="nova-action primary">${icon("plus")}<span>Simpan</span></button>
      </div>
      <label class="finder">${icon("search")}<input type="search" placeholder="Cari judul, kategori, atau isi…" aria-label="Cari prompt" /></label>
      <div class="nova-list"></div>
    </div>
    <form hidden>
      <label>Judul<input name="title" placeholder="Misalnya, Latihan Bahasa Inggris" required maxlength="72" autocomplete="off"></label>
      <label>Prompt<textarea name="body" required rows="7" placeholder="Apa yang ingin kamu tanyakan ke Xen?" maxlength="4000"></textarea></label>
      <div class="nova-row"><button class="nova-action" type="button">Batal</button>
        <button class="nova-action primary" type="submit">${icon("bookmark")}Simpan prompt</button></div>
    </form>
    <footer><span role="status"></span><div class="nova-row">
      <button class="nova-action" title="Unduh prompt tersimpan sebagai JSON">${icon("download")}Ekspor</button>
      <button class="nova-action" id="importPrompts" title="Buka cadangan prompt JSON">${icon("upload-cloud")}Impor</button>
      <input type="file" hidden accept=".json,application/json" aria-label="Berkas prompt JSON">
    </div></footer>`;
  document.body.append(dlg);
  const pane = dlg.querySelector(".shelf-pane"),
    form = dlg.querySelector("form");
  const search = dlg.querySelector("input"),
    list = dlg.querySelector(".nova-list");
  const title = form.elements.namedItem("title"),
    body = form.elements.namedItem("body");
  const [templates, mine, add] = dlg.querySelectorAll(".nova-tabs button");
  const status = dlg.querySelector('[role="status"]'),
    backup = dlg.querySelector("footer button");
  const upload = dlg.querySelector('[type="file"]'),
    restore = $("importPrompts");
  let saved = false,
    editing = null,
    unavailable = false;
  const MAX_ITEMS = 200;
  const legacy = "xen.favoritePrompts.v1";
  const caption = (text) => text.trim().replace(/\s+/g, " ").slice(0, 54);
  function read() {
    unavailable = false;
    try {
      const raw = localStorage.getItem(XenUI.localKey("prompts"));
      // The original shelf was shared on this device. Keep it in guest mode only.
      if (raw === null && !window.xinCurrentSession?.user?.id) {
        return JSON.parse(localStorage.getItem(legacy) || "[]")
          .filter((x) => typeof x === "string" && x.trim())
          .map((body, i) => ({ title: caption(body), body, id: "legacy-" + i }));
      }
      const data = JSON.parse(raw || "[]");
      if (
        !Array.isArray(data) ||
        !data.every((v) => v && ["id", "title", "body"].every((k) => typeof v[k] === "string"))
      )
        throw Error();
      return data;
    } catch {
      unavailable = true;
      status.textContent = "Penyimpanan tidak bisa dibaca. Koleksi bawaan tetap bisa dipakai.";
      return [];
    }
  }
  function write(data) {
    if (unavailable) return false;
    try {
      localStorage.setItem(XenUI.localKey("prompts"), JSON.stringify(data));
      return true;
    } catch {
      status.textContent = "Gagal menyimpan. Cek izin dan ruang penyimpanan browser.";
      return false;
    }
  }
  function action(label, symbol, run, show = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = show ? "nova-action" : "icbtn";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.innerHTML = icon(symbol);
    if (show) button.append(label);
    button.onclick = run;
    return button;
  }
  function insert(text) {
    if (prompt.readOnly) {
      status.textContent = "Tunggu sampai Xen selesai menjawab.";
      return;
    }
    if (prompt.value.trim() && prompt.value !== text && !confirm("Ganti isi draf dengan prompt ini?")) return;
    dlg.close();
    if (document.body.dataset.route !== "ai") go("ai");
    prompt.value = text;
    prompt.dispatchEvent(new Event("input", { bubbles: true }));
    const field = /\[[^\]\n]+\]/.exec(text);
    const focus = () => {
      prompt.focus({ preventScroll: true });
      prompt.setSelectionRange(
        field?.index ?? text.length,
        field ? field.index + field[0].length : text.length,
      );
      prompt.scrollIntoView({ block: "nearest" });
    };
    if (document.body.dataset.route === "ai") focus();
    else window.addEventListener("xin-route", focus, { once: true });
  }
  function render(note = "") {
    status.textContent = note;
    const items = read(),
      data = saved ? items : examples;
    mine.textContent = "Tersimpan · " + items.length;
    templates.setAttribute("aria-pressed", String(!saved));
    mine.setAttribute("aria-pressed", String(saved));
    restore.hidden = !form.hidden || !saved;
    backup.hidden = !form.hidden || !items.length || !saved;
    list.replaceChildren();
    const query = search.value.trim().toLocaleLowerCase("id");
    data
      .filter((v) => [v.title, v.group, v.body].join(" ").toLocaleLowerCase("id").includes(query))
      .forEach((item) => {
        const card = document.createElement("article"),
          top = document.createElement("div"),
          label = document.createElement("strong"),
          text = document.createElement("p"),
          controls = document.createElement("div");
        controls.className = "nova-row";
        label.textContent = item.title;
        text.textContent = item.body;
        if (item.group) {
          const badge = document.createElement("small");
          badge.textContent = item.group;
          top.append(badge);
        }
        top.append(label);
        controls.append(
          action("Pakai", "arrow-up-right", () => insert(item.body), true),
          action("Salin prompt", "copy", async () => {
            try {
              await navigator.clipboard.writeText(item.body);
              status.textContent = "Prompt disalin.";
            } catch {
              status.textContent = "Izin salin ditolak. Pilih teks untuk menyalin.";
            }
          }),
        );
        if (saved) {
          controls.append(
            action("Edit prompt", "pencil", () => editor(item)),
            action("Hapus prompt", "trash-2", () => {
              if (!confirm("Hapus prompt “" + item.title + "” dari perangkat ini?")) return;
              const latest = read();
              if (write(latest.filter((v) => v.id !== item.id))) render("Prompt dihapus.");
            }),
          );
        } else controls.append(action("Simpan ke koleksi", "bookmark", () => editor(item)));
        card.append(top, text, controls);
        list.append(card);
      });
    if (!list.childElementCount)
      list.textContent = query
        ? "Tidak ada prompt yang cocok."
        : "Belum ada prompt. Klik Simpan untuk menambahkan prompt pertamamu.";
    if (!status.textContent)
      status.textContent = saved
        ? "Tersimpan di browser ini."
        : "Ganti bagian dalam [kurung] sebelum mengirim.";
  }
  function browse(showSaved, note) {
    saved = showSaved;
    editing = null;
    form.reset();
    form.hidden = true;
    pane.hidden = false;
    search.value = "";
    render(note);
    list.scrollTop = 0;
  }
  function editor(item) {
    pane.hidden = backup.hidden = restore.hidden = true;
    form.hidden = false;
    editing = item.id ? item : null;
    title.value = item.title || caption(item.body);
    body.value = item.body;
    status.textContent = "Hanya teks yang disimpan di perangkat ini.";
    title.focus();
    title.select();
  }
  function open(text) {
    closePop();
    dlg.querySelector("header p").textContent = window.xinCurrentSession?.user?.id
      ? "Koleksi lokal untuk akun ini."
      : "Mode tamu · Bisa dilihat pengguna browser ini.";
    browse(read().length > 0);
    dlg.showModal();
    if (typeof text === "string") editor({ body: text.slice(0, 4000) });
    else if (matchMedia("(pointer:fine)").matches) search.focus();
  }
  $("promptShelf").onclick = () => open();
  $("shelfCompose").onclick = () => open(prompt.value.trim() || undefined);
  XenUI.savePrompt = open;
  dlg.querySelector("header button").onclick = () => dlg.close();
  templates.onclick = () => browse(false);
  mine.onclick = () => browse(true);
  add.onclick = () => editor({ body: prompt.value.trim() });
  search.oninput = () => render();
  form.querySelector("button").onclick = () => browse(saved);
  form.onsubmit = (event) => {
    event.preventDefault();
    const value = body.value.trim(),
      name = title.value.trim();
    if (!name || !value) {
      status.textContent = "Judul dan prompt wajib diisi.";
      return;
    }
    const items = read();
    if (unavailable) return;
    if (items.some((i) => i.body === value && i.id !== editing?.id)) {
      status.textContent = "Prompt ini sudah ada di Tersimpan.";
      return;
    }
    if (
      editing &&
      !items.some((i) => i.id === editing.id && i.body === editing.body && i.title === editing.title)
    ) {
      status.textContent = "Prompt sudah diubah di tab lain. Buka ulang koleksimu.";
      return;
    }
    if (!editing && items.length >= MAX_ITEMS) {
      status.textContent = "Koleksi penuh. Ekspor lalu hapus prompt yang sudah tidak dipakai.";
      return;
    }
    const entry = { title: name, body: value, id: editing?.id || crypto.randomUUID() };
    if (write([entry, ...items.filter((i) => i.id !== entry.id)])) browse(true, "Prompt disimpan.");
  };
  backup.onclick = () => {
    const items = read();
    if (!unavailable && items.length)
      download("xen-prompts.json", JSON.stringify(items, null, 2), "application/json");
  };
  restore.onclick = () => upload.click();
  upload.onchange = async () => {
    const file = upload.files?.[0],
      key = XenUI.localKey("prompts");
    upload.value = "";
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      status.textContent = "Maksimal 4 MB.";
      return;
    }
    try {
      const batch = JSON.parse(await file.text());
      if (!dlg.open || !form.hidden || key !== XenUI.localKey("prompts")) return;
      if (!Array.isArray(batch) || !batch.length || batch.length > MAX_ITEMS) throw Error();
      const current = read();
      if (unavailable) return;
      const seen = new Set(current.map((item) => item.body));
      const additions = [];
      for (const item of batch) {
        if (
          typeof item?.title !== "string" ||
          typeof item.body !== "string" ||
          !item.title.trim() ||
          !item.body.trim() ||
          item.title.length > 72 ||
          item.body.length > 4000
        )
          throw Error();
        const body = item.body.trim();
        if (seen.has(body)) continue;
        seen.add(body);
        additions.push({ title: item.title.trim(), body, id: crypto.randomUUID() });
      }
      if (!additions.length) {
        status.textContent = "Semua prompt sudah tersimpan.";
        return;
      }
      if (current.length + additions.length > MAX_ITEMS) {
        status.textContent = "Impor dibatalkan. Koleksi maksimal " + MAX_ITEMS + " prompt.";
        return;
      }
      if (write([...additions, ...current])) browse(true, additions.length + " prompt diimpor.");
    } catch {
      status.textContent = "Cadangan tidak valid. Gunakan JSON dari Ruang prompt.";
    }
  };
  dlg.addEventListener("close", () => {
    form.reset();
    editing = null;
    list.replaceChildren();
    search.value = "";
  });
  window.addEventListener("xin-owner-change", () => dlg.close());
})();
