// Run after npm run build, with Playwright and Chromium installed.
// Credentials, network responses and email flows stay on the test machine.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const rules = require("../vercel.json");
const root = path.resolve("dist");
const TYPES = {
  html: "text/html",
  js: "application/javascript",
  css: "text/css",
  svg: "image/svg+xml",
  webp: "image/webp",
  woff2: "font/woff2",
  json: "application/json",
};
const server = http.createServer(async (req, res) => {
  try {
    let file = new URL(req.url, "http://localhost").pathname;
    file = rules.rewrites.find((rule) => rule.source === file)?.destination || file;
    if (file.endsWith("/")) file += "index.html";
    const dest = path.resolve(root, "." + file);
    if (!dest.startsWith(root + path.sep)) throw Error();
    for (const { key, value } of rules.headers[0].headers) res.setHeader(key, value);
    res.setHeader("Content-Type", TYPES[path.extname(file).slice(1)] || "application/octet-stream");
    res.end(await fs.readFile(dest));
  } catch {
    res.writeHead(404).end();
  }
});
let origin;
const user = {
  id: randomUUID(),
  email: "browser@example.invalid",
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: { display_name: "Tester" },
};
const session = () => ({
  user,
  access_token: randomUUID(),
  refresh_token: randomUUID(),
  expires_in: 3600,
  token_type: "bearer",
});
const body = (o) => JSON.stringify(o);
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
function audioSample() {
  const out = Buffer.alloc(44 + 96000);
  out.write("RIFF");
  out.writeUInt32LE(out.length - 8, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(8000, 24);
  out.writeUInt32LE(16000, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(out.length - 44, 40);
  return out;
}
async function app(browser, mobile) {
  const width = mobile ? 390 : 1366;
  const p = await browser.newPage({
    viewport: { width, height: 880 },
    isMobile: mobile,
    hasTouch: mobile,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(6000);
  const errors = [],
    history = [],
    seen = [];
  let failure = "",
    uploads = 0;
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept(d.type() === "prompt" ? "Nama baru" : undefined));
  await p.routeWebSocket("**/*", () => {});
  await p.route("**/*", async (r) => {
    const q = r.request(),
      url = new URL(q.url()),
      route = url.pathname;
    const json = (o, status = 200) => r.fulfill({ json: o, status });
    if (route.startsWith("/auth/v1/")) {
      seen.push(route);
      if (route.endsWith("settings")) return json({ external: { google: true } });
      if (route.endsWith("/signup")) return json(user);
      if (route.endsWith("/token")) return json(session());
      if (route.endsWith("/user")) return json(user);
      return json({});
    }
    if (route.startsWith("/storage/v1/object/")) {
      uploads++;
      return json({ Key: "fixture.txt" });
    }
    if (route.endsWith(".mp3")) return r.fulfill({ contentType: "audio/wav", body: audioSample() });
    if (route.endsWith(".mp4")) return r.abort();
    if (url.origin !== origin) return r.abort();
    if (!route.startsWith("/api/")) return r.continue();
    const input = q.postDataJSON() || {};
    if (route === "/api/admin")
      return json({
        currentUserId: user.id,
        isSuperAdmin: true,
        stats: { totalUsers: 2, signedInWeek: 1 },
        activity: { conversations: 7, checkedAt: new Date().toISOString(), usage: [], audit: [] },
        users: [
          { ...user, role: "SUPER ADMIN" },
          { email: "test@example.invalid", role: "USER", id: "abc", displayName: "Reader" },
        ],
      });
    if (route === "/api/conversations") {
      const id = url.searchParams.get("id");
      const i = history.findIndex((t) => t.id === (id || input.id));
      if (q.method() === "GET") return json(id ? history[i] || null : history);
      if (q.method() === "DELETE") {
        history.splice(i, 1);
        return json({ success: true });
      }
      if (i < 0) history.unshift({ ...input, id: randomUUID(), updated_at: new Date().toISOString() });
      else Object.assign(history[i], input, { updated_at: new Date().toISOString() });
      return json(history[Math.max(0, i)]);
    }
    if (route === "/api/chat") {
      if (failure === "once") {
        failure = "";
        return json({ error: "Tes koneksi" }, 502);
      }
      if (failure === "wait") {
        failure = "";
        await delay(1000);
      }
      const reply = "**Halo**\n\n```js\nconst x = 3;\n```";
      return r
        .fulfill({
          contentType: "application/x-ndjson",
          body:
            body({ delta: reply }) +
            "\n" +
            body({ done: true, _xenProvider: { provider: "groq", model: "fixture" } }) +
            "\n",
        })
        .catch(() => {});
    }
    if (route === "/api/website-builder")
      return json({ code: { html: "<p>Contoh situs</p>", css: "p{color:blue}", js: "" } });
    if (route === "/api/image" || route === "/api/video") return json({ error: "Batas simulasi" }, 429);
    if (route === "/api/translate") return json({ translation: "Hello" });
    return json({}, 404);
  });
  const click = (sel) => (mobile ? p.tap(sel) : p.click(sel));
  const go = async (id) => {
    await p.evaluate((id) => XenUI.go(id), id);
    await p.waitForSelector('[data-page="' + id + '"].is-current');
  };
  const wait = (selector) => p.waitForSelector(selector);
  const visible = (sel) => p.locator(sel).isVisible();
  const text = (sel) => p.locator(sel).innerText();
  try {
    await p.goto(origin);
    await wait("#prompt");
    await p.waitForFunction(() => {
      const styles = document.querySelector("#viewStyles");
      return styles?.sheet && styles.media === "all";
    });
    const shelf = "#xenFavoritePrompts";
    const openShelf = () => click(mobile ? '#dock [data-dock="promptShelf"]' : "#promptShelf");
    await p.evaluate(() => localStorage.setItem("xen.favoritePrompts.v1", JSON.stringify(["Prompt lama"])));
    await openShelf();
    assert.match(await text(shelf), /Prompt lama/);
    await click(shelf + " .nova-tabs button:first-child");
    assert.equal(await p.locator(shelf + " article").count(), 8);
    await p.fill(shelf + ' input[type="search"]', "kuis");
    await click(shelf + " article .nova-action");
    assert.match(await p.inputValue("#prompt"), /kuis tentang/);
    assert.ok(!seen.includes("/api/chat"));
    const example = '<img src=x onerror="throw 1"> contoh';
    await p.fill("#prompt", example);
    await click("#shelfCompose");
    await p.fill(shelf + ' input[name="title"]', "Kode tes");
    await click(shelf + " [type=submit]");
    await wait(shelf + " article");
    assert.equal(await p.locator(shelf + " img").count(), 0);
    await click(shelf + " article:first-child [aria-label='Edit prompt']");
    await p.fill(shelf + " textarea", "Rancang taman bacaan.");
    await click(shelf + " [type=submit]");
    const exported = p.waitForEvent("download");
    await click(shelf + " footer button");
    const data = JSON.parse(await fs.readFile(await (await exported).path(), "utf8"));
    assert.equal(data[0].body, "Rancang taman bacaan.");
    assert.equal(data[1].body, "Prompt lama");
    await p.reload();
    await wait("#prompt");
    await openShelf();
    await p.fill(shelf + " input[type=search]", "taman baca");
    assert.equal(await p.locator(shelf + " article").count(), 1);
    await click(shelf + " article .nova-action");
    assert.equal(await p.inputValue("#prompt"), "Rancang taman bacaan.");
    await openShelf();
    await click(shelf + " article:first-child [aria-label='Hapus prompt']");
    assert.equal(await p.locator(shelf + " article").count(), 1);
    const uploadPrompts = (text) =>
      p.setInputFiles(shelf + " input[type=file]", {
        name: "prompts.json",
        mimeType: "application/json",
        buffer: Buffer.from(text),
      });
    await uploadPrompts("[");
    await p.getByText("Cadangan tidak valid.", { exact: false }).first().waitFor();
    await uploadPrompts(JSON.stringify(data));
    await p.getByText("1 prompt diimpor.", { exact: true }).waitFor();
    assert.equal(await p.locator(shelf + " article").count(), 2);
    await click(shelf + " header button");
    await p.fill("#prompt", "");
    if (mobile) {
      await p.locator("#prompt").blur();
      await click('#dock [data-dock="studio"]');
      await click('.studio-jump a[href="#xin-image-studio"]');
      await wait("#xin-image-studio.is-current");
      await click('#dock a[href="#ai"]');
      await wait("#ai.is-current");
    }
    for (const [route, field] of [
      ["xin-image-studio", "xinImagePrompt"],
      ["xin-video-studio", "xinVideoPrompt"],
      ["xin-website-builder", "xenBuilderPrompt"],
    ]) {
      await go(route);
      for (let i = 1; i <= 3; i++) {
        await click(".is-current .creative-presets button:nth-child(" + i + ")");
        assert.ok((await p.inputValue("#" + field)).length > 34);
        assert.ok(
          await p.locator(".is-current form select").evaluateAll((list) => list.every((el) => !!el.value)),
        );
      }
      await p.fill("#" + field, "");
    }
    await go("ai");
    console.log(
      width,
      "guest prompt migration, templates, edit, export/import, search, delete and 9 studio presets",
    );
    for (const id of [
      "home",
      "games",
      "xin-code-studio",
      "translator",
      "calculator",
      "xin-community",
      "xin-image-studio",
      "xin-website-builder",
      "xin-video-studio",
      "language",
      "ai",
    ]) {
      await go(id);
      const overflow = await p.evaluate(() => {
        const el = document.querySelector(".is-current[data-page]");
        return Math.max(el.scrollWidth - el.clientWidth, document.documentElement.scrollWidth - innerWidth);
      });
      assert.ok(overflow <= 1, id + " overflow " + overflow);
    }
    console.log(width, "routes");
    if (mobile) await click("#menuBtn");
    await click(mobile ? "#x5FindSmall" : "#x5Find");
    await p.fill(".x5-palette input", "kalkulator");
    await p.press(".x5-palette input", "Enter");
    await wait("#calculator.is-current");
    await p.keyboard.type("8/2+3");
    await p.keyboard.press("Enter");
    assert.equal(await p.inputValue("#calcDisplay"), "7");
    await p.keyboard.type("3+5=");
    await click("#calcLog button:last-child");
    assert.equal(await p.inputValue("#calcDisplay"), "7");
    await click("#clearLog");
    assert.equal(await p.locator("#calcLog button").count(), 0);
    await go("ai");
    await click("#moreTools");
    assert.equal(await p.locator(".xin-tool-tile").count(), 108);
    await p.selectOption("#categoryTool", { label: "Kode" });
    await p.fill("#findTool", "CSV → JSON");
    assert.equal(await p.locator(".xin-tool-tile:visible").count(), 1);
    await click('[data-tool="csvjson"]');
    await click("#pinTool");
    await click("#backXinTools");
    await p.fill("#findTool", "");
    await click("#pinnedOnly");
    assert.equal(await p.locator(".xin-tool-tile:visible").count(), 1);
    await click("#pinnedOnly");
    await click('[data-tool="csvjson"]');
    await p.fill("#xinInput", 'nama,kota\n"Xin, A",Bali');
    await click("#xinToolActions button:first-child");
    assert.equal(JSON.parse(await text("#xinToolResult"))[0].nama, "Xin, A");
    const download = p.waitForEvent("download");
    await click("#xinToolActions button:last-child");
    assert.match((await download).suggestedFilename(), /json$/);
    await click("#backXinTools");
    await p.fill("#findTool", "JSON Formatter");
    await click('[data-tool="json"]');
    await p.fill("#xinInput", "{");
    await click("#xinToolActions button:first-child");
    assert.match(await text("#xinToolResult"), /Invalid JSON/);
    await click("#backXinTools");
    await p.selectOption("#categoryTool", "");
    await p.fill("#findTool", "QR Code");
    await click('[data-tool="qr"]');
    await p.fill("#xinInput", "Halo Bali");
    await click("#xinToolActions button:first-child");
    await wait("#xinToolResult img");
    assert.match(await p.getAttribute("#xinToolResult img", "src"), /^data:image/);
    await click("#closeXinTools");
    await go("xin-code-studio");
    await click('[data-code-tab="js"]');
    await p.fill("#xinCodeJs", "");
    await p.press("#xinCodeJs", "Shift+BracketLeft");
    assert.equal(await p.inputValue("#xinCodeJs"), "{}");
    await p.press("#xinCodeJs", "Enter");
    assert.equal(await p.inputValue("#xinCodeJs"), "{\n  \n}");
    await p.fill("#xinCodeJs", 'document.body.textContent="Live OK"');
    await click("#xinCodeRun");
    const result = p.frameLocator("#xinCodePreview").locator("body");
    await p.frameLocator("#xinCodePreview").getByText("Live OK").waitFor();
    assert.equal(
      await result.evaluate((el) => {
        try {
          return !!el.ownerDocument.defaultView.parent.document;
        } catch {
          return false;
        }
      }),
      false,
    );
    await click("#xinCodeAuto");
    await p.fill("#xinCodeJs", 'document.body.textContent="Live 2"');
    await p.frameLocator("#xinCodePreview").getByText("Live 2").waitFor();
    await click("#xinCodeSize");
    assert.ok((await p.locator("#xinCodePreview").boundingBox()).width <= 375);
    await click("#codeVersions");
    await p.fill("#snapshots input", "Tes kode");
    await click("#snapshots [type=submit]");
    await wait("#snapshots article");
    await click("#snapshots header button");
    await p.fill("#xinCodeJs", "// Diubah");
    await p.reload();
    await wait("#xin-code-studio.is-current");
    await click("#codeVersions");
    await click("#snapshots article .nova-action");
    await p.frameLocator("#xinCodePreview").getByText("Live 2").waitFor();
    await click("#codeVersions");
    await click("#snapshots [aria-label='Hapus versi']");
    assert.equal(await p.locator("#snapshots article").count(), 0);
    await click("#snapshots header button");
    await click("#xinCodeReset");
    console.log(width, "tools, calculator, sandbox + live code");
    await go("ai");
    await click("#musicPanelOpen");
    await click("#xinMusicPlay");
    await p.waitForFunction(() => !document.querySelector("#xinMusic").paused);
    await click("#xinMusicNext");
    assert.equal(await text("#xinMusicTitle"), "ABOUT YOU");
    await click("#xinMusicPrev");
    await p.locator("#xinMusicVolume").evaluate((el) => {
      el.value = 24;
      el.dispatchEvent(new Event("input"));
    });
    assert.equal(await p.locator("#xinMusic").evaluate((a) => a.volume), 0.24);
    await click("#musicPanel [data-closepop]");
    await click("#authLoginBtn");
    await wait("#authGoogle");
    await click("#authForgot");
    await p.fill("#authEmail", user.email);
    await click("#authSubmit");
    await p.waitForFunction(() => document.querySelector("#authMessage").textContent.includes("terdaftar"));
    await click("#authSwitchBtn");
    await click("#authSwitchBtn");
    await p.fill("#authPassword", "simulation-only");
    await click("#authSubmit");
    await p.waitForFunction(() => document.querySelector("#authMessage").textContent.includes("konfirmasi"));
    await click("#authSwitchBtn");
    await p.fill("#authPassword", "simulation-only");
    await click("#authSubmit");
    await wait("#accountOpen");
    assert.ok(seen.includes("/auth/v1/signup") && seen.includes("/auth/v1/recover"));
    await p.reload();
    await wait("#accountOpen");
    assert.equal(await p.inputValue("#xinMusicVolume"), "24");
    await openShelf();
    assert.doesNotMatch(await text(shelf), /Prompt lama/);
    await click(shelf + " .nova-tabs button:nth-child(2)");
    assert.equal(await p.locator(shelf + " article").count(), 0);
    await click(shelf + " header button");
    await click("#moreTools");
    await click("#pinnedOnly");
    assert.equal(await p.locator(".xin-tool-tile:visible").count(), 0);
    await click("#closeXinTools");
    await go("xin-admin");
    await wait(".x5-insights strong");
    assert.match(await text(".x5-insights"), /Percakapan.*7/);
    await p.selectOption("#adminSort", "name");
    assert.match(await text("#adminMatchCount"), /2 \/ 2/);
    await p.fill("#xinAdminSearch", "Reader");
    assert.match(await text("#adminMatchCount"), /1 \/ 2/);
    assert.equal(await p.locator(".xin-admin-user").count(), 1);
    await click(".xin-admin-user-actions button:first-child");
    await wait(".x5-insights dialog[open]");
    await p.keyboard.press("Escape");
    console.log(width, "music, reset, registration, login, session, admin");
    await go("xin-website-builder");
    await p.fill("#xenBuilderPrompt", "Buat halaman contoh yang sederhana");
    await click("#xenBuilderGenerate");
    await p.frameLocator("#xenBuilderPreview").getByText("Contoh situs").waitFor();
    await click("#xenBuilderUse");
    await wait("#xin-code-studio.is-current");
    assert.equal(await p.inputValue("#xinCodeHtml"), "<p>Contoh situs</p>");
    for (const [mode, key] of [
      ["image", "Image"],
      ["video", "Video"],
    ]) {
      await go("xin-" + mode + "-studio");
      await p.fill("#xin" + key + "Prompt", "Contoh latar gunung saat fajar");
      await click("#xin" + key + "Generate");
      await p.getByText("Batas simulasi", { exact: true }).filter({ visible: true }).first().waitFor();
      assert.ok(!(await p.locator("#xin" + key + "Generate").isDisabled()));
    }
    console.log(width, "builder to editor, image and video errors");
    await go("translator");
    await p.fill("#translateInput", "Halo");
    await click("#translateButton");
    await p.waitForFunction(() => document.querySelector("#translateResult").textContent === "Hello");
    const translated = p.waitForEvent("download");
    await click("#downloadTranslation");
    assert.equal(await fs.readFile(await (await translated).path(), "utf8"), "Hello");
    await p.fill("#translateInput", "Teks lain");
    assert.equal(await p.isDisabled("#downloadTranslation"), true);
    await go("ai");
    await p.fill("#prompt", "draf uji");
    await p.reload();
    await wait("#accountOpen");
    await p.waitForFunction(() => document.querySelector("#prompt").value === "draf uji");
    await p.setInputFiles("#xenAttachmentInput", {
      name: "bad.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("rusak"),
    });
    await click(".x5-preview-file");
    await p.waitForFunction(() =>
      document.querySelector(".x5-dialog[open] p").textContent.includes("tidak sesuai"),
    );
    await p.keyboard.press("Escape");
    await click(".file-chip .icbtn");
    assert.equal(uploads, 0);
    const zip = new (require("jszip"))();
    zip.file(
      "[Content_Types].xml",
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>',
    );
    zip.file(
      "word/document.xml",
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Contoh teks</w:t></w:r></w:p></w:body></w:document>',
    );
    const samples = [
      { name: "data.csv", mimeType: "text/csv", buffer: Buffer.from("Contoh teks,1") },
      { name: "contoh.js", mimeType: "text/javascript", buffer: Buffer.from("// Contoh teks") },
      {
        name: "contoh.docx",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        buffer: await zip.generateAsync({ type: "nodebuffer" }),
      },
    ];
    if (process.env.TEST_PDF)
      samples.push({
        name: "contoh.pdf",
        mimeType: "application/pdf",
        buffer: await fs.readFile(process.env.TEST_PDF),
      });
    for (const sample of samples) {
      await p.setInputFiles("#xenAttachmentInput", sample);
      await click(".x5-preview-file");
      await wait(".x5-dialog[open] pre");
      assert.match(await text(".x5-dialog[open] pre"), /Contoh teks/);
      await p.keyboard.press("Escape");
      await click(".file-chip .icbtn");
    }
    await p.setInputFiles("#xenAttachmentInput", path.resolve("assets/city-card.webp"));
    await click(".x5-preview-file");
    await wait(".x5-dialog[open] img");
    await p.keyboard.press("Escape");
    await click(".file-chip .icbtn");
    assert.equal(uploads, 0);
    failure = "once";
    await click("#send");
    await click("#requestInfo button");
    await wait(".ai-message .hl-key");
    await wait('[title="Jawab ulang"]');
    assert.match(await text(".ai-label"), /groq/);
    await click("#searchThread");
    await p.fill("#threadFinder input", "tidak-ditemukan-721");
    assert.equal(await text("#threadFinder output"), "0 hasil");
    const first = (await text(".user-message .msg-text")).slice(0, 4);
    await p.fill("#threadFinder input", first);
    await wait(".user-message .found-msg");
    await click("#threadFinder button:last-child");
    await click('.user-message [title="Simpan prompt"]');
    assert.ok((await p.inputValue(shelf + " textarea")).startsWith(first));
    await click(shelf + " header button");
    console.log(width, "in-chat search, account separation, TXT download, pinning, calculator log, versions");
    await delay(100);
    await click('[title="Jawab ulang"]');
    await wait('[title="Edit sebagai chat baru"]');
    await delay(100);
    await click('[title="Edit sebagai chat baru"]');
    await p.fill("#prompt", "cabang");
    await click("#send");
    await wait("#chat .hl-key");
    await delay(150);
    assert.equal(history.length, 2);
    await click("#quickHistory");
    await p.fill("#findHistory", "cabang");
    await click('#historyList [title="Ubah judul"]');
    await p.fill("#findHistory", "");
    await p.getByText("Nama baru", { exact: true }).first().waitFor();
    await p.fill("#findHistory", "Nama baru");
    await click('#historyList [title="Hapus obrolan"]');
    await p.waitForFunction(() => document.querySelectorAll(".hist-row").length === 0);
    await p.keyboard.press("Escape");
    await p.fill("#prompt", "berhenti");
    failure = "wait";
    const waiting = p.waitForRequest("**/api/chat");
    await click("#send");
    await waiting;
    await click("#send");
    await p.waitForFunction(() => document.querySelector("#requestInfo").textContent.includes("dihentikan"));
    assert.equal(await p.inputValue("#prompt"), "berhenti");
    await p.setInputFiles("#xenAttachmentInput", {
      name: "halo.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("pesan"),
    });
    await click("#send");
    await wait("#chat .hl-key");
    assert.equal(uploads, 1);
    await click("#accountOpen");
    await click("#authLogoutBtn");
    await wait("#authLoginBtn");
    await p.waitForFunction(() => !document.querySelector("#chat .msg"));
    assert.ok(!(await visible(".x5-insights strong")));
    assert.equal(await p.inputValue("#xenBuilderPrompt"), "");
    console.log(width, "translator, uploads, chat, history, stop, retry, logout");
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error(
      "Page",
      width,
      errors,
      await p.evaluate(() => [
        location.hash,
        ...["requestInfo", "authMessage", "historyHint"].map((id) => document.getElementById(id)?.textContent),
      ]),
    );
    throw e;
  } finally {
    await p.close();
  }
}
async function games(browser) {
  const p = await browser.newPage({ viewport: { width: 880, height: 440 }, isMobile: true, hasTouch: true });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(origin + "/xen-city/tests/check.html");
  await p.waitForFunction(() => document.body.dataset.done === "true", null, { timeout: 30000 });
  console.log(
    "XEN CITY",
    await p.locator("#result").evaluate((el) => el.textContent.split("LULUS").length - 1),
    "checks",
  );
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
      return t.includes("webgl") ? null : get.call(this, t, ...a);
    };
  });
  for (const slug of ["/xen-city", "/xen-city/", "/xen-drive", "/xen-drive/"]) {
    await p.goto(origin + slug);
    await p.waitForSelector("#start", { timeout: 6000 });
    await p.tap("#backToXen", { timeout: 6000 });
    await p.waitForSelector("#games.is-current", { timeout: 6000 });
  }
  await p.goto(origin + "/xen-city");
  await p.tap("#start");
  await p.waitForSelector("#hud", { timeout: 8000 });
  await p.route("**/src/main.js", (r) => r.abort());
  await p.goto(origin + "/xen-drive");
  await p.waitForSelector("#loadFailure", { timeout: 5000 });
  await p.unroute("**/src/main.js");
  await p.tap("#retryLoad");
  await p.waitForSelector("#start");
  assert.deepEqual(errors, []);
  console.log("Both game URLs, return, city start, module failure + retry");
  await p.close();
}
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + server.address().port;
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
  });
  try {
    for (const fn of [() => app(b, false), () => app(b, true), () => games(b)]) {
      try {
        await fn();
      } catch (e) {
        console.error(e);
        process.exitCode = 1;
      }
    }
  } finally {
    await b.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
