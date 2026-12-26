(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { icon, closePop, download, assemble, localKey } = XenUI;
  const viewport = window.visualViewport;
  if (viewport) {
    const keyboard = () =>
      document.body.classList.toggle(
        "soft-keyboard",
        viewport.height < window.innerHeight - 130 && !!document.activeElement?.matches("input,textarea"),
      );
    viewport.addEventListener("resize", keyboard);
    document.addEventListener("focusout", () => requestAnimationFrame(keyboard));
  }
  const dock = $("dock");
  const studios = [...document.querySelectorAll(".studio-tile")];
  const studioMenu = document.createElement("dialog");
  studioMenu.className = "nova-dialog studio-jump";
  studioMenu.setAttribute("aria-label", "Studio kreatif");
  studioMenu.innerHTML = `<header><h2>Studio kreatif</h2><button aria-label="Tutup studio" class="icbtn">${icon("x")}</button></header>`;
  const links = document.createElement("div");
  links.className = "studio-tiles";
  for (const card of studios) links.append(card.cloneNode(true));
  studioMenu.append(links);
  studioMenu.addEventListener("click", (e) => {
    if (e.target.closest("a,button")) studioMenu.close();
  });
  document.body.append(studioMenu);
  dock.addEventListener("click", (event) => {
    const target = event.target.closest("[data-dock]")?.dataset.dock;
    closePop();
    if (target === "studio") return studioMenu.showModal();
    if (target) $(target).click();
  });
  const markRoute = () => {
    const route = document.body.dataset.route;
    for (const link of dock.children) {
      const active =
        link.hash === "#" + route ||
        (link.dataset.dock === "studio" && studios.some((a) => a.hash === "#" + route));
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  };
  markRoute();
  window.addEventListener("xin-route", markRoute);

  // Search rendered messages only. Keep the Markdown tree and stream untouched.
  const chat = $("chat"),
    finder = $("threadFinder"),
    toggle = $("searchThread");
  const field = finder.querySelector("input"),
    count = finder.querySelector("output");
  const [prev, next, close] = finder.querySelectorAll("button");
  let hits = [],
    pos = 0,
    selected = null;
  function move(step, scroll = true) {
    selected?.classList.remove("found-msg");
    selected = null;
    prev.disabled = next.disabled = hits.length < 2;
    if (!hits.length) {
      count.textContent = field.value.trim() ? "0 hasil" : "";
      return;
    }
    pos = (pos + step + hits.length) % hits.length;
    count.textContent = pos + 1 + " / " + hits.length;
    selected = hits[pos];
    selected.classList.add("found-msg");
    if (scroll) {
      const box = selected.getBoundingClientRect(),
        view = chat.getBoundingClientRect();
      chat.scrollTop += box.top - view.top - Math.max(12, (view.height - box.height) / 2);
    }
  }
  function query(scroll = true) {
    const q = field.value.trim().toLocaleLowerCase("id");
    hits = q
      ? [...chat.querySelectorAll(".msg-text:not(.waiting)")].filter((el) =>
          el.textContent.toLocaleLowerCase("id").includes(q),
        )
      : [];
    pos = scroll ? 0 : Math.max(0, hits.indexOf(selected));
    move(0, scroll);
  }
  const observer = new MutationObserver(() => {
    if (chat.hidden) hide();
    else if (field.value.trim()) query(false);
  });
  function hide() {
    observer.disconnect();
    field.value = "";
    query(false);
    finder.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  }
  toggle.onclick = () => {
    if (!finder.hidden) return hide();
    finder.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    query();
    field.focus();
    observer.observe(chat, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  };
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  close.onclick = () => {
    hide();
    toggle.focus();
  };
  field.oninput = () => query();
  field.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      move(e.shiftKey ? -1 : 1);
    }
    if (e.key === "Escape") {
      e.preventDefault();
      close.click();
    }
  };
  window.addEventListener("xin-owner-change", hide);
  window.addEventListener("xin-route", (e) => {
    if (e.detail !== "ai") hide();
  });
  window.addEventListener("xin-thread-render", () => {
    if (!finder.hidden) query(false);
  });

  // Explicit snapshots, never autosave imported code. Run only on an explicit restore.
  const dlg = document.createElement("dialog");
  dlg.id = "snapshots";
  dlg.className = "nova-dialog";
  dlg.setAttribute("aria-labelledby", "versionHeading");
  dlg.innerHTML = `<header><div><h2 id="versionHeading">${icon("history")}Versi kode</h2>
     <p>Simpan HTML, CSS, dan JS di browser ini.</p></div>
     <button class="icbtn" aria-label="Tutup versi">${icon("x")}</button></header>
     <form><input name="label" type="text" placeholder="Nama versi" required maxlength="64" aria-label="Nama versi">
       <button class="nova-action primary" type="submit">${icon("plus")}Simpan</button></form>
     <div class="nova-list"></div><footer><span role="status"></span></footer>`;
  document.body.append(dlg);
  const form = dlg.querySelector("form"),
    label = form.elements.namedItem("label");
  const note = dlg.querySelector("footer span"),
    list = dlg.querySelector(".nova-list");
  const fields = { html: $("xinCodeHtml"), css: $("xinCodeCss"), js: $("xinCodeJs") };
  function read() {
    try {
      const rows = JSON.parse(localStorage.getItem(localKey("versions")) || "[]");
      if (
        Array.isArray(rows) &&
        rows.every(
          (row) =>
            row &&
            typeof row.name === "string" &&
            typeof row.id === "string" &&
            Number.isFinite(row.time) &&
            Object.keys(fields).every((key) => typeof row.source?.[key] === "string"),
        )
      )
        return rows;
    } catch {}
    note.textContent = "Tidak dapat membaca penyimpanan versi.";
    return null;
  }
  function write(rows, message) {
    try {
      localStorage.setItem(localKey("versions"), JSON.stringify(rows));
    } catch {
      note.textContent = "Gagal menyimpan. Periksa izin atau ruang penyimpanan browser.";
      return;
    }
    render(message);
  }
  function render(message = "") {
    list.replaceChildren();
    const rows = read();
    if (!rows) return;
    note.textContent = message || "Versi disimpan hanya di perangkat ini.";
    label.value = "";
    if (!rows.length) list.textContent = "Belum ada versi. Beri nama kode yang sedang dibuka lalu simpan.";
    for (const row of rows) {
      const article = document.createElement("article"),
        title = document.createElement("strong");
      const info = document.createElement("p"),
        bar = document.createElement("div");
      bar.className = "nova-row";
      title.textContent = row.name;
      info.textContent =
        new Date(row.time).toLocaleString("id-ID") +
        " · " +
        Object.values(row.source).join("").length.toLocaleString("id-ID") +
        " karakter";
      bar.innerHTML = `<button class="nova-action">${icon("rotate-ccw")}Pulihkan</button>
        <button class="icbtn" aria-label="Unduh versi" title="Unduh versi">${icon("download")}</button>
        <button class="icbtn" aria-label="Hapus versi" title="Hapus versi">${icon("trash-2")}</button>`;
      const [restore, save, del] = bar.children;
      restore.onclick = () => {
        if (!confirm("Ganti isi editor dan jalankan versi “" + row.name + "” di pratinjau?")) return;
        dlg.close();
        XenUI.restoreSnapshot(row.source);
      };
      save.onclick = () => download("xen-" + row.name.replace(/[^\w.-]/g, "-") + ".html", assemble(row.source));
      del.onclick = () => {
        if (!confirm("Hapus versi “" + row.name + "”?")) return;
        const latest = read();
        if (latest)
          write(
            latest.filter((v) => v.id !== row.id),
            "Versi dihapus.",
          );
      };
      article.append(title, info, bar);
      list.append(article);
    }
  }
  function openVersions() {
    render();
    dlg.showModal();
    label.focus();
  }
  $("codeVersions").onclick = openVersions;
  dlg.querySelector("header button").onclick = () => dlg.close();
  dlg.onclose = () => {
    form.reset();
    list.replaceChildren();
  };
  window.addEventListener("xin-owner-change", () => dlg.close());
  form.onsubmit = (event) => {
    event.preventDefault();
    const rows = read(),
      name = label.value.trim();
    if (!rows) return;
    if (!name) {
      note.textContent = "Masukkan nama versi.";
      return;
    }
    const source = Object.fromEntries(Object.entries(fields).map(([key, el]) => [key, el.value]));
    if (JSON.stringify(source).length > 500000) {
      note.textContent = "Versi terlalu besar. Pakai Unduh HTML untuk kode ini.";
      return;
    }
    write([{ source, name, id: crypto.randomUUID(), time: Date.now() }, ...rows], "Versi disimpan.");
  };
  document.addEventListener("keydown", (e) => {
    if (
      !(e.metaKey || e.ctrlKey) ||
      e.key.toLowerCase() !== "s" ||
      e.altKey ||
      e.shiftKey ||
      document.body.dataset.route !== "xin-code-studio" ||
      document.querySelector(
        "dialog[open], .auth-modal.active, #xinToolsModal.active, #xinThemePanel:not([hidden])",
      )
    )
      return;
    e.preventDefault();
    openVersions();
  });
})();

(() => {
  "use strict";
  const { icon } = XenUI;
  // Set editable examples without sending requests, uploading files, or changing models.
  const presets = [
    [
      "xinImagePrompt",
      "xinImageRatio",
      "xinImageStyle",
      [
        [
          "Kota neon",
          "Ilustrasi kota futuristik setelah hujan, pantulan neon ungu di aspal, kereta melintas di atas pertokoan. Sudut lebar, suasana malam yang tenang.",
          "16:9",
          "Anime illustration",
        ],
        [
          "Danau pagi",
          "Kabut tipis di danau pegunungan saat fajar, pinus berlapis, ujung perahu kayu, cahaya keemasan yang lembut.",
          "9:16",
          "Photorealistic",
        ],
        [
          "Robot mini",
          "Robot mungil berbentuk kapsul, panel kaca ungu, bahan keramik doff, pencahayaan studio dan latar biru gelap.",
          "1:1",
          "3D render",
        ],
      ],
    ],
    [
      "xinVideoPrompt",
      "xinVideoRatio",
      "xinVideoDuration",
      [
        [
          "Orbit kamera",
          "Kamera mengorbit perlahan mengelilingi sebuah mobil konsep berwarna perak di ruang pamer futuristik. Cahaya biru memantul di bodi, gerakan mulus dalam satu pengambilan.",
          "16:9",
          "5",
        ],
        [
          "Senja di Bali",
          "Kamera bergerak rendah mengikuti ombak kecil ke pantai Jimbaran. Matahari tenggelam, bayangan perahu dan pantulan jingga di air.",
          "9:16",
          "5",
        ],
        [
          "Kereta malam",
          "Kamera diam di peron. Kereta malam masuk perlahan dari kanan, lampu memantul di lantai basah, kabut tipis melayang.",
          "16:9",
          "5",
        ],
      ],
    ],
    [
      "xenBuilderPrompt",
      "xenBuilderType",
      "xenBuilderStyle",
      [
        [
          "Portofolio",
          "Buat portofolio kreator dengan intro singkat, galeri karya yang bisa difilter, detail proyek saat diklik, serta kontak email yang mudah diedit.",
          "Portfolio",
          "Anime cyberpunk",
        ],
        [
          "Dashboard",
          "Buat dashboard pelacak tugas mingguan. Tambahkan input tugas, tenggat, status selesai, pencarian, dan penyimpanan lokal di browser.",
          "Dashboard",
          "Minimal clean",
        ],
        [
          "Katalog",
          "Buat katalog ilustrasi. Gunakan grid responsif, pencarian, filter kategori, dan tampilan detail yang bisa ditutup dengan Escape.",
          "Landing page",
          "Elegant premium",
        ],
      ],
    ],
  ];
  for (const [field, option, style, items] of presets) {
    const [area, a, b] = [field, option, style].map((id) => document.getElementById(id));
    const row = document.createElement("div");
    row.className = "creative-presets";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Pakai contoh deskripsi");
    for (const [title, text, first, second] of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = title;
      button.title = text;
      button.onclick = () => {
        if (area.disabled || area.readOnly) return;
        if (area.value.trim() && !confirm("Ganti deskripsi dan pilihan format dengan contoh ini?")) return;
        area.value = text;
        a.value = first;
        b.value = second;
        for (const el of [area, a, b]) {
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        }
        area.focus();
      };
      row.append(button);
    }
    area.after(row);
  }
  const colors = {
    Teks: ["text-align-start", "lilac"],
    Kode: ["code-xml", "azure"],
    Web: ["panels-top-left", "jade"],
    Hitung: ["calculator", "coral"],
    Warna: ["image", "coral"],
    Waktu: ["history", "azure"],
    Utilitas: ["blocks", "jade"],
  };
  for (const tile of document.querySelectorAll(".xin-tool-tile")) {
    const [name, tone] = colors[tile.dataset.category] || ["blocks", "lilac"];
    const mark = tile.querySelector(".tile-icon");
    mark.innerHTML = icon(name);
    mark.setAttribute("aria-hidden", "true");
    tile.dataset.tone = tone;
    const badge = document.createElement("span");
    badge.className = "tool-tag";
    badge.textContent = tile.dataset.category;
    badge.insertAdjacentHTML("beforeend", icon("star"));
    mark.after(badge);
  }
  const stats = ["users-round", "shield-check", "circle-alert", "check", "history"];
  document.querySelectorAll(".xin-admin-stats article").forEach((el, i) => {
    el.insertAdjacentHTML("afterbegin", icon(stats[i]));
  });
})();
