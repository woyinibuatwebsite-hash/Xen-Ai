(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { icon, closePop } = XenUI;

  // Highlight a bounded number of tokens. Never put model/user text into HTML.
  XenUI.highlight = function (element, code) {
    if (code.length > 75000) {
      element.textContent = code;
      return;
    }
    const token =
      /(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\`(?:\\.|[^\`\\])*\`)|<\/?[\w:-]+|#[\da-fA-F]{3,8}\b|\b(?:export|import|return|for|if|else|def|class|while|function|async|await|new|true|false|null|undefined|const|let|var|try|catch|throw|switch|case|break|from|in|of|select|where)\b|\b\d+(?:\.\d+)?(?:px|em|rem|vh|vw|s)?\b|[\w-]+(?=\s*[:(])/gi;
    const fragment = document.createDocumentFragment();
    let at = 0,
      n = 0;
    for (const match of code.matchAll(token)) {
      if (++n > 3600) break;
      const v = match[0],
        span = document.createElement("span");
      span.className = /^\/|^<!/.test(v)
        ? "hl-note"
        : /^['"\`]/.test(v)
          ? "hl-string"
          : /^[\d#]/.test(v)
            ? "hl-number"
            : /^</.test(v) || /^\s*[:(]/.test(code.slice(match.index + v.length, match.index + v.length + 6))
              ? "hl-tag"
              : "hl-key";
      span.textContent = v;
      fragment.append(code.slice(at, match.index), span);
      at = match.index + v.length;
    }
    fragment.append(code.slice(at));
    element.replaceChildren(fragment);
  };

  const opener = $("x5Find");
  const dialog = document.createElement("dialog");
  dialog.className = "x5-dialog x5-palette";
  dialog.setAttribute("aria-label", "Cari fitur");
  dialog.innerHTML =
    '<form method="dialog">' +
    icon("search") +
    '<input type="search" autofocus placeholder="Cari fitur, studio, atau game…" aria-label="Cari fitur" autocomplete="off">' +
    '<button class="icbtn" type="button" aria-label="Tutup">' +
    icon("x") +
    "</button></form><div></div>";
  document.body.append(dialog);
  const search = dialog.querySelector("input"),
    results = dialog.lastElementChild;
  function render() {
    results.replaceChildren();
    const options = [
      ["Chat baru", "square-pen", $("newConversation")],
      ["Riwayat percakapan", "history", $("historyToggle")],
      ...[...document.querySelectorAll("#navMenu a, #promptShelf, #openXinTools, #xinThemeOpen")]
        .filter((el) => !el.hidden)
        .map((el) => [
          el.querySelector("span")?.textContent || el.textContent,
          el.querySelector("use")?.getAttribute("href").split("#")[1] || "layout-grid",
          el,
        ]),
      ["XEN DRIVE", "circle-play", document.querySelector('a[href="/xen-drive"]')],
      ["XEN CITY", "circle-play", document.querySelector('a[href="/xen-city"]')],
    ];
    for (const [label, symbol, target] of options) {
      if (!target || !label.toLowerCase().includes(search.value.trim().toLowerCase())) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = icon(symbol) + "<span></span>" + icon("arrow-up-right");
      b.querySelector("span").textContent = label;
      b.onclick = () => {
        dialog.close();
        target.click();
      };
      results.append(b);
    }
    if (!results.children.length) results.textContent = "Fitur tidak ditemukan.";
  }
  search.oninput = render;
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    results.firstElementChild?.click();
  };
  dialog.onkeydown = (e) => {
    if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const all = [search, ...results.children];
    const at = all.indexOf(document.activeElement);
    all[(at + (e.key === "ArrowUp" ? -1 : 1) + all.length) % all.length].focus();
  };
  function find() {
    if (document.querySelector("dialog[open], .auth-modal.active, .xin-theme-open, #xinToolsModal.active"))
      return;
    closePop();
    search.value = "";
    render();
    dialog.showModal();
    search.focus();
  }
  opener.onclick = $("x5FindSmall").onclick = find;
  document.addEventListener("keydown", (e) => {
    if (
      e.defaultPrevented ||
      document.body.dataset.route === "calculator" ||
      e.key !== "/" ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.isComposing ||
      e.target.closest("input,textarea,select,[contenteditable]")
    )
      return;
    e.preventDefault();
    find();
  });
})();
