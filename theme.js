(() => {
  "use strict";
  const STORAGE_KEY = "xin-theme-settings-v1";
  const root = document.documentElement;
  const panel = document.getElementById("xinThemePanel");
  const openButton = document.getElementById("xinThemeOpen");
  const closeButton = document.getElementById("xinThemeClose");
  const accentInput = document.getElementById("xinThemeAccent");
  const wallpaperInput = document.getElementById("xinThemeWallpaper");
  const wallpaperApply = document.getElementById("xinThemeWallpaperApply");
  const defaultButton = document.getElementById("xinThemeDefault");
  const status = document.getElementById("xinThemeStatus");
  if (!panel || !openButton) return;

  const presets = {
    midnight: { accent: "#55eaff", blue: "#5378ff" },
    crimson: { accent: "#ff4b64", blue: "#b51f42" },
    "cyber-blue": { accent: "#49a8ff", blue: "#315bff" },
    purple: { accent: "#c18aff", blue: "#7651e8" },
    amoled: { accent: "#65f5d0", blue: "#20a987" }
  };

  function validHex(value) {
    return /^#[0-9a-f]{6}$/i.test(value || "");
  }

  function setAccent(accent, blue) {
    if (!validHex(accent)) return;
    root.style.setProperty("--cyan", accent);
    root.style.setProperty("--xin-accent", accent);
    root.style.setProperty("--blue", validHex(blue) ? blue : accent);
    if (accentInput) accentInput.value = accent;
  }

  function setWallpaper(url) {
    const clean = String(url || "").trim();
    if (!clean) {
      root.style.removeProperty("--xin-wallpaper");
      root.removeAttribute("data-xin-wallpaper-active");
      if (wallpaperInput) wallpaperInput.value = "";
      return true;
    }
    try {
      const parsed = new URL(clean);
      if (parsed.protocol !== "https:") return false;
      root.style.setProperty("--xin-wallpaper", 'url("' + parsed.href.replace(/["\\]/g, "") + '")');
      root.setAttribute("data-xin-wallpaper-active", "true");
      if (wallpaperInput) wallpaperInput.value = parsed.href;
      return true;
    } catch (_) {
      return false;
    }
  }

  function save(settings) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); }
    catch (_) { if (status) status.textContent = "Penyimpanan browser tidak tersedia."; }
  }

  function applyTheme(name, persist = true) {
    if (!presets[name]) return;
    root.dataset.xinTheme = name;
    setAccent(presets[name].accent, presets[name].blue);
    const currentWallpaper = root.dataset.xinWallpaper || "";
    setWallpaper(currentWallpaper);
    if (persist) save({ theme: name, accent: accentInput?.value || presets[name].accent, wallpaper: currentWallpaper });
    panel.querySelectorAll("[data-xin-theme-choice]").forEach(button => {
      const active = button.dataset.xinThemeChoice === name;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (status) status.textContent = name === "midnight" ? "Anime BG original aktif." : name.replace("-", " ") + " aktif.";
  }

  function load() {
    let settings = null;
    try { settings = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch (_) {}
    if (!settings || !presets[settings.theme]) {
      root.dataset.xinTheme = "midnight";
      root.dataset.xinWallpaper = "";
      applyTheme("midnight", false);
      return;
    }
    root.dataset.xinWallpaper = settings.wallpaper || "";
    applyTheme(settings.theme, false);
    if (validHex(settings.accent)) setAccent(settings.accent, presets[settings.theme].blue);
    setWallpaper(settings.wallpaper || "");
    if (status) status.textContent = "Tema terakhir berhasil dipulihkan.";
  }

  function openPanel() {
    panel.hidden = false;
    document.body.classList.add("xin-theme-open");
    closeButton?.focus();
  }
  function closePanel() {
    panel.hidden = true;
    document.body.classList.remove("xin-theme-open");
    openButton.focus();
  }

  openButton.addEventListener("click", openPanel);
  closeButton?.addEventListener("click", closePanel);
  panel.addEventListener("click", event => { if (event.target === panel) closePanel(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !panel.hidden) closePanel(); });

  panel.querySelectorAll("[data-xin-theme-choice]").forEach(button => {
    button.addEventListener("click", () => {
      root.dataset.xinWallpaper = root.dataset.xinWallpaper || "";
      applyTheme(button.dataset.xinThemeChoice);
    });
  });

  accentInput?.addEventListener("input", () => {
    const theme = presets[root.dataset.xinTheme] ? root.dataset.xinTheme : "midnight";
    setAccent(accentInput.value, presets[theme].blue);
    save({ theme, accent: accentInput.value, wallpaper: root.dataset.xinWallpaper || "" });
    if (status) status.textContent = "Warna aksen diperbarui.";
  });

  wallpaperApply?.addEventListener("click", () => {
    const value = wallpaperInput?.value.trim() || "";
    if (!setWallpaper(value)) {
      if (status) status.textContent = "Gunakan URL gambar HTTPS yang valid.";
      return;
    }
    root.dataset.xinWallpaper = value;
    const theme = presets[root.dataset.xinTheme] ? root.dataset.xinTheme : "midnight";
    save({ theme, accent: accentInput?.value || presets[theme].accent, wallpaper: value });
    if (status) status.textContent = value ? "Background berhasil diterapkan." : "Background custom dihapus.";
  });

  defaultButton?.addEventListener("click", () => {
    root.dataset.xinTheme = "midnight";
    root.dataset.xinWallpaper = "";
    root.style.removeProperty("--xin-wallpaper");
    root.removeAttribute("data-xin-wallpaper-active");
    root.style.removeProperty("--cyan");
    root.style.removeProperty("--blue");
    root.style.removeProperty("--xin-accent");
    if (accentInput) accentInput.value = presets.midnight.accent;
    if (wallpaperInput) wallpaperInput.value = "";
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    panel.querySelectorAll("[data-xin-theme-choice]").forEach(button => {
      const active = button.dataset.xinThemeChoice === "midnight";
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (status) status.textContent = "Anime BG dan tampilan asli website dipulihkan.";
  });

  load();
})();