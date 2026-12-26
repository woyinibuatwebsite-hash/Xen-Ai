import { readFile, writeFile, cp, mkdir, readdir } from "node:fs/promises";
import { transform } from "esbuild";
import { createHash } from "node:crypto";

const out = "dist";
await mkdir(out, { recursive: true });
for (const path of ["assets", "vendor", "xen-drive", "xen-city"]) {
  await cp(path, out + "/" + path, { recursive: true });
}
// File readers and QR generator stay out of the startup bundle and off third-party CDNs.
const vendor = {
  "mammoth/mammoth.browser.min.js": "mammoth-1.13.1.js",
  "mammoth/LICENSE": "mammoth-license.txt",
  "jszip/dist/jszip.min.js": "jszip-3.10.1.js",
  "jszip/LICENSE.markdown": "jszip-license.txt",
  "pdfjs-dist/build/pdf.min.mjs": "pdf-4.10.38.js",
  "pdfjs-dist/build/pdf.worker.min.mjs": "pdf-worker-4.10.38.js",
  "pdfjs-dist/LICENSE": "pdf-license.txt",
  "qrcode-generator/dist/qrcode.mjs": "qr-2.0.4.js",
};
for (const [src, name] of Object.entries(vendor)) await cp("node_modules/" + src, out + "/vendor/" + name);
let html = await readFile("index.html", "utf8");
const source = new Map();
for (const path of await readdir(".")) {
  if (!/\.(css|js)$/.test(path)) continue;
  const { code, warnings } = await transform(await readFile(path, "utf8"), {
    minify: true,
    loader: path.split(".").pop(),
    sourcefile: path,
    legalComments: "inline",
    target: ["chrome100", "safari15.4", "firefox100"],
  });
  for (const w of warnings) console.warn(path, w.text);
  source.set(path, code);
  // Preserve direct links and older cached HTML.
  await writeFile(out + "/" + path, code);
}
async function combine(pattern, ext) {
  const items = [...html.matchAll(pattern)];
  if (!items.length || items.some((m) => !source.has(m[1]))) throw Error("Unresolved " + ext + " entry");
  const code = items.map((m) => source.get(m[1])).join(ext === "js" ? ";\n" : "\n");
  const hash = createHash("sha256").update(code).digest("hex").slice(0, 12);
  const name = "xen-" + hash + "." + ext;
  let first = true;
  html = html.replace(pattern, (tag, file) => {
    if (!first) return "";
    first = false;
    return tag.replace(file, name);
  });
  await writeFile(out + "/" + name, code);
  console.log(name, Buffer.byteLength(code), "bytes");
}
// Legacy portfolio / studio rules are not needed to paint the initial chat.
// Keep the original feature layer intact and let it load at lower priority.
const views = source.get("style.css");
const viewsHash = createHash("sha256").update(views).digest("hex").slice(0, 12);
const viewsName = "features-" + viewsHash + ".css";
await writeFile(out + "/" + viewsName, views);
html = html.replace(
  '<link rel="stylesheet" href="style.css" />',
  `<link id="viewStyles" rel="stylesheet" href="${viewsName}" media="print" />`,
);
// Retain the Supabase SDK before its inline bootstrap. Keep DOMContentLoaded order.
await combine(/<link rel="stylesheet" href="([\w.-]+\.css)" \/>/g, "css");
await combine(/<script src="([\w.-]+\.js)"><\/script>/g, "js");
await writeFile(out + "/index.html", html.replace(/\n +(?=<)/g, "\n"));
