import { readFile, writeFile, cp, mkdir, readdir } from "node:fs/promises";
import { transform } from "esbuild";
import { createHash } from "node:crypto";

const out = "dist";
await mkdir(out, {recursive:true});
for (const path of ["assets", "vendor", "xen-drive", "xen-city"]) {
  await cp(path, out + "/" + path, {recursive:true});
}
let html = await readFile("index.html","utf8");
const source = new Map();
for (const path of await readdir(".")) {
  if (!/\.(css|js)$/.test(path)) continue;
  const {code,warnings} = await transform(await readFile(path, "utf8"), {
    minify:true, loader:path.split(".").pop(), sourcefile:path,
    legalComments:"inline", target:["chrome100","safari15.4","firefox100"],
  });
  for (const w of warnings) console.warn(path,w.text);
  source.set(path, code);
  // Preserve direct links and older cached HTML.
  await writeFile(out + "/" + path,code);
}
async function combine(pattern, ext) {
  const items = [...html.matchAll(pattern)];
  if (!items.length || items.some(m => !source.has(m[1]))) throw Error("Unresolved " + ext + " entry");
  const code = items.map(m=>source.get(m[1])).join(ext === "js" ? ";\n" : "\n");
  const hash = createHash("sha256").update(code).digest("hex").slice(0,12);
  const name = "xen-" + hash + "." + ext;
  let first = true;
  html = html.replace(pattern, (tag,file) => {
    if (!first) return "";
    first = false;
    return tag.replace(file,name);
  });
  await writeFile(out + "/" + name,code);
  console.log(name,Buffer.byteLength(code),"bytes");
}
// Retain the Supabase SDK before its inline bootstrap. Keep DOMContentLoaded order.
await combine(/<link rel="stylesheet" href="([\w.-]+\.css)" \/>/g, "css");
await combine(/<script src="([\w.-]+\.js)"><\/script>/g, "js");
await writeFile(out + "/index.html", html.replace(/\n +(?=<)/g, "\n"));
