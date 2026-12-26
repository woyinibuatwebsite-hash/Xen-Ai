(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const body = document.body;
  const viewStyles = $("viewStyles");
  if (viewStyles) viewStyles.media = "all";
  const compact = matchMedia("(max-width:920px)");
  const root = document.documentElement;
  const video = document.querySelector(".bg-video");
  const pages = new Map(all("[data-page]").map((page) => [page.dataset.page, page]));
  let toastTimer;
  function toast(message) {
    $("toast").textContent = message;
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($("toast").hidden = true), 3100);
  }
  function download(filename, content, type = "text/html") {
    const url = URL.createObjectURL(new Blob([content], { type: type + ";charset=utf-8" }));
    const link = document.createElement("a");
    link.download = filename;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  // Retain complete documents and their inline scripts. Preview only in opaque-origin iframes.
  function assemble({ html = "", css = "", js = "" }, bridge = "") {
    const head =
      '<meta charset="utf-8"><meta name="referrer" content="no-referrer">' +
      (/<meta\s+[^>]*name=["']?viewport/i.test(html)
        ? ""
        : '<meta name="viewport" content="width=device-width,initial-scale=1">') +
      bridge;
    const style = css ? "<style>" + css.replace(/<\/style/gi, "<\\/style") + "</style>" : "";
    const script = js ? "<script>" + js.replace(/<\/script/gi, "<\\/script") + "\n</script>" : "";
    if (!/<(?:html|head|body)\b/i.test(html))
      return "<!doctype html><html><head>" + head + style + "</head><body>" + html + script + "</body></html>";
    let doc = html;
    if (/<head\b[^>]*>/i.test(doc)) doc = doc.replace(/<head\b[^>]*>/i, (tag) => tag + head);
    else if (/<html\b[^>]*>/i.test(doc))
      doc = doc.replace(/<html\b[^>]*>/i, (tag) => tag + "<head>" + head + "</head>");
    else doc = doc.replace(/<body\b/i, (tag) => "<head>" + head + "</head>" + tag);
    if (style)
      doc = /<\/head>/i.test(doc)
        ? doc.replace(/<\/head>/i, () => style + "</head>")
        : doc.replace(/<body\b/i, (tag) => style + tag);
    if (script) {
      const end = doc.toLowerCase().lastIndexOf("</body>");
      doc = end < 0 ? doc + script : doc.slice(0, end) + script + doc.slice(end);
    }
    return doc;
  }
  function syncVideo() {
    const active =
      !document.hidden &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !navigator.connection?.saveData &&
      !root.hasAttribute("data-xin-wallpaper-active") &&
      (body.dataset.route === "home" || root.dataset.xinTheme === "midnight");
    if (!active) {
      video.pause();
      return;
    }
    if (!video.src) video.src = video.dataset.src;
    video.play().catch(() => {});
  }
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", syncVideo);
  document.addEventListener("visibilitychange", syncVideo);
  new MutationObserver(syncVideo).observe(root, {
    attributes: true,
    attributeFilter: ["data-xin-theme", "data-xin-wallpaper-active"],
  });
  let mini = false;
  try {
    mini = localStorage.getItem("xin-mini") === "true";
  } catch {}
  function drawer(open) {
    const mobile = compact.matches;
    body.classList.toggle("rail-mini", !mobile && mini);
    body.classList.toggle("drawer-open", mobile && open);
    $("scrim").hidden = !(mobile && open);
    $("menuBtn").setAttribute("aria-expanded", String(mobile ? open : !mini));
    if (mobile && open) $("collapseRail").focus();
  }
  function toggleRail(open) {
    if (!compact.matches) {
      mini = !open;
      try {
        localStorage.setItem("xin-mini", String(mini));
      } catch {}
    }
    drawer(open);
    if (!open) $("menuBtn").focus();
  }
  $("menuBtn").onclick = () => toggleRail(true);
  $("collapseRail").onclick = $("scrim").onclick = () => toggleRail(false);
  compact.addEventListener("change", () => drawer(false));
  drawer(false);
  function closePop(except) {
    all("[data-pop]").forEach((b) => {
      if (b === except) return;
      $(b.dataset.pop).hidden = true;
      b.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-pop]");
    if (toggle) {
      closePop(toggle);
      const panel = $(toggle.dataset.pop);
      panel.hidden = !panel.hidden;
      toggle.setAttribute("aria-expanded", String(!panel.hidden));
    } else if (
      !event.target.closest(".pop") ||
      event.target.closest("a,[data-closepop],[data-personality],#authLogoutBtn")
    )
      closePop();
    if (event.target.closest("#sidebar button:not(#collapseRail), #sidebar a")) drawer(false);
  });
  function route() {
    const hash = location.hash.slice(1);
    let name = hash === "about" ? "home" : hash;
    if (!pages.has(name) || pages.get(name).hidden) name = "ai";
    body.dataset.route = name;
    for (const [id, el] of pages) el.classList.toggle("is-current", id === name);
    all("#sidebar a[href]").forEach((a) => {
      if (a.hash === "#" + name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    const label = document.querySelector('#sidebar a[href="#' + name + '"] span');
    $("routeName").textContent = name === "ai" ? "" : label?.textContent || "Bahasa jawaban";
    if (name === "home" && hash === "about") $("about").scrollIntoView({ block: "start" });
    else if (name === "games" || name === "home") pages.get(name).scrollTop = 0;
    else if (name === "ai" && !body.classList.contains("in-chat")) $("ai").scrollTop = 0;
    body.classList.toggle("is-scrolled", name === "ai" && $("ai").scrollTop > 32);
    syncVideo();
    closePop();
    drawer(false);
    window.dispatchEvent(new CustomEvent("xin-route", { detail: name }));
  }
  function go(name) {
    if (location.hash === "#" + name) route();
    else location.hash = name;
  }
  window.XenUI = {
    toast,
    go,
    assemble,
    download,
    closePop,
    icon: (name) => '<svg class="ico" aria-hidden="true"><use href="assets/icons.svg#' + name + '"/></svg>',
  };
  let owner = window.xinCurrentSession?.user?.id || "guest";
  XenUI.localKey = feature => "xen.local.v2:" + owner + ":" + feature;
  window.addEventListener("xin-auth-session", e => {
    const next = e.detail?.session?.user?.id || "guest";
    if (owner === next) return;
    owner = next;
    window.dispatchEvent(new Event("xin-owner-change"));
  });
  $("ai").addEventListener("scroll", () => body.classList.toggle("is-scrolled", $("ai").scrollTop > 32), {
    passive: true,
  });
  window.addEventListener("hashchange", route);
  new MutationObserver(() => {
    if (location.hash === "#xin-admin") route();
  }).observe($("xin-admin"), { attributes: true, attributeFilter: ["hidden"] });
  $("langLink").onclick = () => $("xinThemeClose").click();
  $("moreTools").onclick = () => $("openXinTools").click();
  all('a[href="#xin-tools-launch"]').forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        $("openXinTools").click();
      }),
  );
  document.querySelector(".skip-nav").onclick = (e) => {
    e.preventDefault();
    go("ai");
    requestAnimationFrame(() => $("prompt").focus());
  };
  function overlayOpen() {
    return document.querySelector(
      "dialog[open],.auth-modal.active,#xinToolsModal.active,#xinThemePanel:not([hidden])",
    );
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closePop();
      drawer(false);
      $("xinNotifyPanel").classList.remove("active");
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !overlayOpen()) {
      e.preventDefault();
      $("historyToggle").click();
    }
    if (e.key !== "Tab") return;
    const modal = overlayOpen() || (body.classList.contains("drawer-open") && $("sidebar"));
    if (!modal || modal.tagName === "DIALOG") return;
    const focusable = [
      ...modal.querySelectorAll("button:not(:disabled),a[href],input:not(:disabled),select,textarea"),
    ].filter((el) => el.getClientRects().length);
    if (!focusable.length) return;
    if (
      !modal.contains(document.activeElement) ||
      document.activeElement === focusable[e.shiftKey ? 0 : focusable.length - 1]
    ) {
      e.preventDefault();
      focusable[e.shiftKey ? focusable.length - 1 : 0].focus();
    }
  });
  function network() {
    $("networkStatus").classList.toggle("offline", !navigator.onLine);
    $("networkStatus").textContent = navigator.onLine ? "Online" : "Offline";
    $("connectionHint").textContent = navigator.onLine
      ? "Perangkat terhubung ke jaringan."
      : "Periksa Wi-Fi atau data seluler.";
  }
  window.addEventListener("online", network);
  window.addEventListener("offline", network);
  network();
  function language() {
    const name = window.getXinLanguage?.().name || "Indonesian";
    $("modeLanguage").textContent = $("themeLang").textContent = name === "Indonesian" ? "Indonesia" : name;
  }
  window.addEventListener("DOMContentLoaded", () => {
    route();
    language();
    $("xinLanguageSelect").addEventListener("change", language);
    const tiles = all(".xin-tool-tile");
    $("toolCount").textContent = tiles.length;
    const search = $("findTool");
    const category = $("categoryTool");
    const pinned = $("pinnedOnly"), pin = $("pinTool");
    let active = null;
    function readPins() {
      try {
        const keys = JSON.parse(localStorage.getItem(XenUI.localKey("tools")) || "[]");
        if (Array.isArray(keys)) return new Set(keys);
      } catch {}
      return new Set();
    }
    function markPins() {
      const pins = readPins();
      tiles.forEach(tile => tile.classList.toggle("is-pinned",pins.has(tile.dataset.tool)));
      const saved = active && pins.has(active.dataset.tool);
      pin.setAttribute("aria-pressed",String(!!saved));
      pin.querySelector("span").textContent = saved ? "Hapus dari favorit" : "Favorit";
      pinned.querySelector("span").textContent = "Favorit · " + pins.size;
    }
    $("xinToolsGrid").addEventListener("click", e => {
      active = e.target.closest(".xin-tool-tile");
      if (active) { markPins(); $("backXinTools").focus(); }
    });
    pin.onclick = () => {
      if (!active) return;
      const pins = readPins(), key = active.dataset.tool;
      if (pins.has(key)) pins.delete(key);
      else pins.add(key);
      try { localStorage.setItem(XenUI.localKey("tools"), JSON.stringify([...pins])); }
      catch { toast("Favorit gagal disimpan di browser ini."); return; }
      markPins();
      search.oninput();
    };
    pinned.onclick = () => {
      pinned.setAttribute("aria-pressed", String(pinned.getAttribute("aria-pressed") !== "true"));
      search.oninput();
    };
    window.addEventListener("xin-owner-change", () => {
      if ($("xinToolsModal").classList.contains("active")) $("closeXinTools").click();
      markPins();
    });
    markPins();
    for (const name of new Set(tiles.map(t => t.dataset.category))) category.add(new Option(name,name));
    category.onchange = () => search.oninput();
    search.oninput = () => {
      const q = search.value.trim().toLowerCase();
      const favorites = pinned.getAttribute("aria-pressed") === "true";
      for (const tile of tiles) {
        tile.hidden = (favorites && !tile.classList.contains("is-pinned")) ||
          (category.value && tile.dataset.category !== category.value) ||
          !tile.textContent.toLowerCase().includes(q);
      }
      $("toolEmpty").textContent = favorites && !q && !category.value ?
        "Buka alat lalu tekan Favorit untuk menyimpannya di sini." : "Tidak ada alat yang cocok.";
      const visible = tiles.filter(t => !t.hidden).length;
      $("toolEmpty").hidden = visible > 0;
      $("toolsSummary").textContent = $("xinToolsGrid").hidden ? active?.dataset.category || "Alat" :
        visible + " dari " + tiles.length + " alat" + (favorites ? " · Favorit" : "");
    };
    new MutationObserver(() => {
      $("toolFilter").hidden = $("xinToolsGrid").hidden;
      search.oninput();
    }).observe($("xinToolsGrid"), { attributes: true, attributeFilter: ["hidden"] });
    $("openXinTools").addEventListener("click", () => {
      $("backXinTools").click();
      category.value = search.value = "";
      pinned.setAttribute("aria-pressed","false");
      markPins();
      search.oninput();
      $("closeXinTools").focus();
    });
    if (location.hash === "#xin-tools-launch") $("openXinTools").click();
  });
})();
