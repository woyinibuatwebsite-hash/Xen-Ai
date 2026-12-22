(() => {
"use strict";
const $=id=>document.getElementById(id);
const modal=$("xinToolsModal"), grid=$("xinToolsGrid"), workspace=$("xinToolWorkspace"), active=$("xinToolActive");
const tools=[
["QR Code Generator","Create a QR code from text or a URL","▦","qr"],
["Text Converter","Uppercase, lowercase and title case","Aa","case"],
["JSON Formatter","Format, minify and validate JSON","{}","json"],
["Base64 Converter","Encode and decode Base64 text","01","base64"],
["Password Generator","Generate a random password","✳","password"],
["URL Encoder / Decoder","Encode or decode URL components","↗","url"],
["UUID Generator","Create a random UUID","⌗","uuid"],
["Color Picker","Pick a color and copy HEX / RGB","◉","color"],
["Markdown Previewer","Preview basic Markdown text","M↓","markdown"],
["HTML + CSS Previewer","Preview HTML with custom CSS styling","</>","html"],
["CSS Formatter","Format CSS indentation","{ }","css"],
["JavaScript Formatter","Basic JavaScript indentation","JS","js"],
["Timestamp Converter","Convert Unix timestamp and date","◷","timestamp"],
["Unit Converter","Convert common length and weight units","⇄","units"],
["Word Counter","Count words, lines and characters","≡","words"],
["Text Reverser","Reverse text characters","↶","reverse"],
["Whitespace Cleaner","Trim lines and remove extra spaces","␠","spaces"],
["Duplicate Line Remover","Remove repeated lines","≋","duplicates"],
["Slug Generator","Create URL-friendly slugs","#","slug"],
["Text Sorter","Sort lines alphabetically","↕","sort"]
];
function open(){modal.classList.add("active");modal.setAttribute("aria-hidden","false");document.body.style.overflow="hidden"}
function close(){modal.classList.remove("active");modal.setAttribute("aria-hidden","true");document.body.style.overflow=""}
document.addEventListener("click",e=>{const trigger=e.target.closest("#openXinTools");if(trigger){e.preventDefault();open()}},true);
$("closeXinTools")?.addEventListener("click",close);
modal?.addEventListener("click",e=>{if(e.target===modal)close()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modal.classList.contains("active"))close()});
function showGrid(){grid.hidden=false;workspace.hidden=true}
$("backXinTools")?.addEventListener("click",showGrid);

const extraTools=[["Remove punctuation","Utility tool · TEXT","✦","extra0","punct"],["Remove symbols","Utility tool · TEXT","✦","extra1","symbols"],["Remove digits","Utility tool · TEXT","✦","extra2","digits"],["Keep letters only","Utility tool · TEXT","✦","extra3","letters"],["Keep numbers only","Utility tool · TEXT","✦","extra4","numbers"],["Reverse text","Utility tool · TEXT","✦","extra5","reverse"],["Uppercase text","Utility tool · TEXT","✦","extra6","upper"],["Lowercase text","Utility tool · TEXT","✦","extra7","lower"],["Title Case text","Utility tool · TEXT","✦","extra8","title"],["Alternating case","Utility tool · TEXT","✦","extra9","alt"],["Add line numbers","Utility tool · LINES","✦","extra10","lineno"],["Remove line numbers","Utility tool · LINES","✦","extra11","nolineno"],["Sort lines A–Z","Utility tool · LINES","✦","extra12","sortaz"],["Sort lines Z–A","Utility tool · LINES","✦","extra13","sortza"],["Remove blank lines","Utility tool · LINES","✦","extra14","blank"],["Trim each line","Utility tool · LINES","✦","extra15","trimlines"],["Unique lines","Utility tool · LINES","✦","extra16","unique"],["Join lines with commas","Utility tool · LINES","✦","extra17","joincomma"],["Split commas into lines","Utility tool · LINES","✦","extra18","splitcomma"],["Reverse line order","Utility tool · LINES","✦","extra19","reverselines"],["Count words","Utility tool · WORDS","✦","extra20","countwords"],["Count characters","Utility tool · WORDS","✦","extra21","countchars"],["Count sentences","Utility tool · WORDS","✦","extra22","countsent"],["Find longest word","Utility tool · WORDS","✦","extra23","longest"],["Find shortest word","Utility tool · WORDS","✦","extra24","shortest"],["Count vowels","Utility tool · WORDS","✦","extra25","vowels"],["Count consonants","Utility tool · WORDS","✦","extra26","consonants"],["Find word frequency","Utility tool · WORDS","✦","extra27","wordfreq"],["Remove repeated words","Utility tool · WORDS","✦","extra28","wordunique"],["Extract hashtags","Utility tool · WORDS","✦","extra29","hashtags"],["Extract emails","Utility tool · WEB","✦","extra30","emails"],["Extract URLs","Utility tool · WEB","✦","extra31","urls"],["Extract domains","Utility tool · WEB","✦","extra32","domains"],["Encode URL text","Utility tool · WEB","✦","extra33","urlencode"],["Decode URL text","Utility tool · WEB","✦","extra34","urldecode"],["Build URL slug","Utility tool · WEB","✦","extra35","slug"],["Decode URL slug","Utility tool · WEB","✦","extra36","slugdecode"],["Escape HTML","Utility tool · WEB","✦","extra37","escape"],["Unescape HTML","Utility tool · WEB","✦","extra38","unescape"],["Extract @mentions","Utility tool · WEB","✦","extra39","mentions"],["Pretty JSON","Utility tool · CODE","✦","extra40","jsonpretty"],["Minify JSON","Utility tool · CODE","✦","extra41","jsonmini"],["List JSON keys","Utility tool · CODE","✦","extra42","jsonkeys"],["Count JSON keys","Utility tool · CODE","✦","extra43","jsoncount"],["Text to binary","Utility tool · CODE","✦","extra44","binenc"],["Binary to text","Utility tool · CODE","✦","extra45","bindec"],["Text to HEX","Utility tool · CODE","✦","extra46","hexenc"],["HEX to text","Utility tool · CODE","✦","extra47","hexdec"],["ROT13 text","Utility tool · CODE","✦","extra48","rot13"],["Unicode code points","Utility tool · CODE","✦","extra49","unicode"],["Sum numbers","Utility tool · MATH","✦","extra50","sum"],["Average numbers","Utility tool · MATH","✦","extra51","average"],["Median numbers","Utility tool · MATH","✦","extra52","median"],["Minimum number","Utility tool · MATH","✦","extra53","minimum"],["Maximum number","Utility tool · MATH","✦","extra54","maximum"],["Percentage of value","Utility tool · MATH","✦","extra55","percent"],["Percentage change","Utility tool · MATH","✦","extra56","pctchange"],["Factorial","Utility tool · MATH","✦","extra57","factorial"],["Prime checker","Utility tool · MATH","✦","extra58","prime"],["Random integer","Utility tool · MATH","✦","extra59","random"],["Current ISO date","Utility tool · DATE","✦","extra60","iso"],["Date to Unix time","Utility tool · DATE","✦","extra61","dateunix"],["Unix to ISO date","Utility tool · DATE","✦","extra62","unixiso"],["Find weekday","Utility tool · DATE","✦","extra63","weekday"],["Days until date","Utility tool · DATE","✦","extra64","daysuntil"],["Add 7 days","Utility tool · DATE","✦","extra65","add7"],["Add 30 days","Utility tool · DATE","✦","extra66","add30"],["Add 1 day","Utility tool · DATE","✦","extra67","add1"],["Add 1 month","Utility tool · DATE","✦","extra68","addmonth"],["Add 1 year","Utility tool · DATE","✦","extra69","addyear"],["HEX to RGB","Utility tool · COLOR","✦","extra70","hexrgb"],["RGB to HEX","Utility tool · COLOR","✦","extra71","rgbhex"],["Lighten color","Utility tool · COLOR","✦","extra72","lighten"],["Darken color","Utility tool · COLOR","✦","extra73","darken"],["CSS gradient","Utility tool · COLOR","✦","extra74","gradient"],["Color contrast ratio","Utility tool · COLOR","✦","extra75","contrast"],["PX to REM","Utility tool · COLOR","✦","extra76","pxrem"],["REM to PX","Utility tool · COLOR","✦","extra77","rempx"],["Format CSS color","Utility tool · COLOR","✦","extra78","colorformat"],["Validate HEX color","Utility tool · COLOR","✦","extra79","hexvalid"]];
tools.push(...extraTools);
const secureTools=[["Lua Decrypt → TXT","Extract readable Lua text and strings from .lua / .luac files","📄","secure-lua-txt"],["AES Encrypt","Password-based AES-GCM encryption","🔐","secure-aes-encrypt"],["AES Decrypt","Decrypt XIN AES-GCM text","🔓","secure-aes-decrypt"],["XOR Encrypt","Simple reversible text obfuscation","⌁","secure-xor-encrypt"],["XOR Decrypt","Reverse XOR-obfuscated text","⌁","secure-xor-decrypt"],["JS Decompiler","Make minified JavaScript easier to read","JS","secure-js-decompiler"]];
tools.push(...secureTools);
tools.push(["CSV → JSON","Ubah data CSV menjadi JSON","↦","csvjson"],["Estimasi waktu baca","Hitung waktu baca teks Indonesia","◷","readtime"]);
grid.innerHTML=tools.map((t,i)=>'<button class="xin-tool-tile" type="button" data-tool="'+t[3]+'"><span class="tile-icon">'+t[2]+'</span><strong>'+String(i+1).padStart(2,"0")+' / '+t[0].toUpperCase()+'</strong><small>'+t[1]+'</small></button>').join("");
const categories = {TEXT:"Teks",WORDS:"Teks",LINES:"Teks",CODE:"Kode",WEB:"Web",MATH:"Hitung",COLOR:"Warna",DATE:"Waktu"};
[...grid.children].forEach((tile,i) => {
  const [, desc,,key] = tools[i];
  tile.dataset.category = categories[desc.split(" · ")[1]] ||
    (["json","csvjson","js","css","html","markdown"].includes(key) ? "Kode" :
    ["qr","url","base64","uuid"].includes(key) ? "Web" : key === "color" ? "Warna" :
    key === "timestamp" ? "Waktu" : key === "units" ? "Hitung" :
    key.startsWith("secure-") || key === "password" ? "Utilitas" : "Teks");
});
const extraActions={
punct:s=>s.replace(/[\p{P}]/gu,""),symbols:s=>s.replace(/[^\p{L}\p{N}\s]/gu,""),digits:s=>s.replace(/\d/g,""),letters:s=>s.replace(/[^\p{L}\s]/gu,""),numbers:s=>s.replace(/[^\d.\-]/g,""),reverse:s=>Array.from(s).reverse().join(""),upper:s=>s.toUpperCase(),lower:s=>s.toLowerCase(),title:s=>s.toLowerCase().replace(/\b\p{L}/gu,c=>c.toUpperCase()),alt:s=>Array.from(s).map((c,i)=>i%2?c.toLowerCase():c.toUpperCase()).join(""),
lineno:s=>s.split(/\r?\n/).map((x,i)=>(i+1)+". "+x).join("\n"),nolineno:s=>s.replace(/^\s*\d+[.)-]\s?/gm,""),sortaz:s=>s.split(/\r?\n/).sort((a,b)=>a.localeCompare(b)).join("\n"),sortza:s=>s.split(/\r?\n/).sort((a,b)=>b.localeCompare(a)).join("\n"),blank:s=>s.split(/\r?\n/).filter(x=>x.trim()).join("\n"),trimlines:s=>s.split(/\r?\n/).map(x=>x.trim()).join("\n"),unique:s=>[...new Set(s.split(/\r?\n/))].join("\n"),joincomma:s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).join(", "),splitcomma:s=>s.split(",").map(x=>x.trim()).join("\n"),reverselines:s=>s.split(/\r?\n/).reverse().join("\n"),
countwords:s=>"Words: "+(s.trim()?s.trim().split(/\s+/).length:0),countchars:s=>"Characters: "+s.length+"\nWithout spaces: "+s.replace(/\s/g,"").length,countsent:s=>"Sentences: "+(s.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[]).length,longest:s=>(s.match(/[\p{L}\p{N}]+/gu)||[]).sort((a,b)=>b.length-a.length)[0]||"No words",shortest:s=>(s.match(/[\p{L}\p{N}]+/gu)||[]).sort((a,b)=>a.length-b.length)[0]||"No words",vowels:s=>"Vowels: "+(s.match(/[aeiou]/gi)||[]).length,consonants:s=>"Consonants: "+(s.match(/[b-df-hj-np-tv-z]/gi)||[]).length,wordfreq:s=>{const m={};(s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).forEach(w=>m[w]=(m[w]||0)+1);return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(x=>x[0]+": "+x[1]).join("\n")},wordunique:s=>{const a=s.split(/\s+/),seen=new Set();return a.filter(w=>{const k=w.toLowerCase();if(seen.has(k))return false;seen.add(k);return true}).join(" ")},hashtags:s=>(s.match(/#[\p{L}\p{N}_]+/gu)||[]).join("\n")||"No hashtags",
emails:s=>(s.match(/[\w.+-]+@[\w.-]+\.[A-Z]{2,}/gi)||[]).join("\n")||"No emails",urls:s=>(s.match(/https?:\/\/[^\s]+/gi)||[]).join("\n")||"No URLs",domains:s=>(s.match(/https?:\/\/[^\s]+/gi)||[]).map(x=>{try{return new URL(x).hostname}catch{return ""}}).filter(Boolean).join("\n"),urlencode:s=>encodeURIComponent(s),urldecode:s=>decodeURIComponent(s),slug:s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),slugdecode:s=>s.replace(/[-_]+/g," ").replace(/\b\w/g,c=>c.toUpperCase()),escape:s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),unescape:s=>s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&amp;/g,"&"),mentions:s=>(s.match(/@[\w]+/g)||[]).join("\n")||"No mentions",
jsonpretty:s=>JSON.stringify(JSON.parse(s),null,2),jsonmini:s=>JSON.stringify(JSON.parse(s)),jsonkeys:s=>Object.keys(JSON.parse(s)).join("\n"),jsoncount:s=>"Keys: "+Object.keys(JSON.parse(s)).length,binenc:s=>Array.from(new TextEncoder().encode(s),b=>b.toString(2).padStart(8,"0")).join(" "),bindec:s=>new TextDecoder().decode(Uint8Array.from(s.trim().split(/\s+/),b=>{if(!/^[01]{8}$/.test(b))throw Error("Use 8-bit groups");return parseInt(b,2)})),hexenc:s=>Array.from(new TextEncoder().encode(s),b=>b.toString(16).padStart(2,"0")).join(" "),hexdec:s=>{const x=s.replace(/\s/g,"");if(x.length%2||!/^[\da-f]*$/i.test(x))throw Error("Invalid HEX");return new TextDecoder().decode(Uint8Array.from(x.match(/../g)||[],v=>parseInt(v,16)))},rot13:s=>s.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<="m"?13:-13))),unicode:s=>Array.from(s).map(c=>c+" U+"+c.codePointAt(0).toString(16).toUpperCase()).join("\n"),
sum:s=>(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number).reduce((a,b)=>a+b,0),average:s=>{const a=(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);return a.length?a.reduce((x,y)=>x+y,0)/a.length:"Enter numbers"},median:s=>{const a=(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number).sort((x,y)=>x-y);if(!a.length)return "Enter numbers";const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2},minimum:s=>{const a=(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);return a.length?Math.min(...a):"Enter numbers"},maximum:s=>{const a=(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);return a.length?Math.max(...a):"Enter numbers"},percent:s=>{const [p,n]=s.split(/[ ,]+/).map(Number);if(!Number.isFinite(p)||!Number.isFinite(n))throw Error("Enter percent, number");return p*n/100},pctchange:s=>{const [a,b]=s.split(/[ ,]+/).map(Number);if(!Number.isFinite(a)||!Number.isFinite(b)||!a)throw Error("Enter old value, new value");return ((b-a)/Math.abs(a)*100).toFixed(2)+"%"},factorial:s=>{const n=Number(s);if(!Number.isInteger(n)||n<0||n>170)throw Error("Enter integer 0-170");let r=1;for(let i=2;i<=n;i++)r*=i;return r},prime:s=>{const n=Number(s);if(!Number.isInteger(n)||n<2)return "Not prime";for(let i=2;i<=Math.sqrt(n);i++)if(n%i===0)return "Not prime";return "Prime"},random:s=>{const [a,b]=s.split(/[ ,]+/).map(Number);if(!Number.isInteger(a)||!Number.isInteger(b)||a>b)throw Error("Enter min, max");return Math.floor(Math.random()*(b-a+1))+a},
iso:()=>new Date().toISOString(),dateunix:s=>{const d=new Date(s);if(isNaN(d))throw Error("Invalid date");return Math.floor(d.getTime()/1000)},unixiso:s=>{if(!String(s).trim())throw Error("Enter a Unix timestamp");const n=Number(s);if(!Number.isFinite(n))throw Error("Invalid timestamp");const d=new Date(n*(String(s).trim().length<=10?1000:1));if(Number.isNaN(d.getTime()))throw Error("Timestamp out of range");return d.toISOString()},weekday:s=>{const d=new Date(s);if(isNaN(d))throw Error("Invalid date");return d.toLocaleDateString(undefined,{weekday:"long"})},daysuntil:s=>{const d=new Date(s);if(isNaN(d))throw Error("Invalid date");return Math.ceil((new Date(d.toDateString())-new Date(new Date().toDateString()))/86400000)+" days"},add7:s=>addDate(s,7),add30:s=>addDate(s,30),add1:s=>addDate(s,1),addmonth:s=>addCalendarDate(s,1),addyear:s=>addCalendarDate(s,12),
hexrgb:s=>{let h=s.trim().replace(/^#/,"");if(h.length===3)h=[...h].map(c=>c+c).join("");if(!/^[\da-f]{6}$/i.test(h))throw Error("Invalid HEX");return "rgb("+[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).join(", ")+")"},rgbhex:s=>{const a=s.match(/-?\d+/g)?.map(Number);if(!a||a.length!==3||a.some(x=>!Number.isInteger(x)||x<0||x>255))throw Error("Enter three RGB integers from 0 to 255");return "#"+a.map(x=>x.toString(16).padStart(2,"0")).join("").toUpperCase()},lighten:s=>mix(s,.25,true),darken:s=>mix(s,.25,false),gradient:s=>{const a=s.trim().split(/[ ,]+/);if(a.length<2)throw Error("Enter two HEX colors");return "background: linear-gradient(135deg, "+a[0]+", "+a[1]+");"},contrast:s=>{const a=s.trim().split(/[ ,]+/);if(a.length!==2)throw Error("Enter two HEX colors");const lum=h=>{h=h.replace(/^#/,"");if(h.length===3)h=[...h].map(c=>c+c).join("");if(!/^[0-9a-f]{6}$/i.test(h))throw Error("Invalid HEX color");const rgb=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};const x=lum(a[0]),y=lum(a[1]),ratio=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);return "Contrast ratio: "+ratio.toFixed(2)+":1\n"+(ratio>=7?"AAA (normal text)":ratio>=4.5?"AA (normal text)":ratio>=3?"AA (large text only)":"Fail WCAG AA") },pxrem:s=>parseFloat(s)/16+"rem",rempx:s=>parseFloat(s)*16+"px",colorformat:s=>s.trim().toLowerCase(),hexvalid:s=>/^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(s.trim())?"Valid HEX":"Invalid HEX"
};
function addDate(s,n){const d=new Date(s);if(isNaN(d))throw Error("Enter a valid date");d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}
function addCalendarDate(s,months){const d=new Date(s);if(isNaN(d))throw Error("Enter a valid date");const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+months);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return d.toISOString().slice(0,10)}
function mix(s,p,light){let h=s.trim().replace("#","");if(h.length===3)h=[...h].map(c=>c+c).join("");if(!/^[0-9a-f]{6}$/i.test(h))throw Error("Invalid HEX");return "#"+[0,2,4].map(i=>{const v=parseInt(h.slice(i,i+2),16);return Math.round(light?v+(255-v)*p:v*(1-p)).toString(16).padStart(2,"0")}).join("").toUpperCase()}

function renderTool(key){
const tool=tools.find(t=>t[3]===key);if(!tool)return;
grid.hidden=true;workspace.hidden=false;
active.innerHTML='<h3>'+tool[0]+'</h3><p>'+tool[1]+'</p><div id="xinToolFields"></div><div id="xinToolActions"></div><div class="xin-result" id="xinToolResult" aria-live="polite">Ready.</div>';
const fields=$("xinToolFields"),actions=$("xinToolActions"),result=$("xinToolResult");
const input=(id,placeholder,area=true)=>{fields.innerHTML=area?'<textarea id="'+id+'" placeholder="'+placeholder+'"></textarea>':'<input id="'+id+'" placeholder="'+placeholder+'">';return $(id)};
const button=(label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",fn);actions.appendChild(b)};
const val=id=>$(id)?.value||"";
const output=v=>{result.textContent=String(v)};
const copy=v=>{if(!navigator.clipboard?.writeText){output("Clipboard unavailable.");return}navigator.clipboard.writeText(String(v)).then(()=>output("Copied to clipboard.")).catch(()=>output("Clipboard unavailable."))};
const source=input("xinInput","Masukkan teks…");
source.maxLength=300000;
source.setAttribute("aria-label",tool[0]);
function csvToJson(value) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i=0; i<value.length; i++) {
    const char = value[i];
    if (char === '"') {
      if (quoted && value[i+1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && char === ",") {
      row.push(cell); cell = "";
    } else if (!quoted && (char === "\r" || char === "\n")) {
      if (row.length || cell) rows.push([...row,cell]);
      cell = ""; row = [];
      if (char === "\r" && value[i+1] === "\n") i++;
    } else cell += char;
  }
  if (quoted) throw Error("Tanda kutip CSV belum ditutup.");
  if (cell || row.length) rows.push([...row,cell]);
  const names = rows.shift()?.map(s=>s.trim());
  if (!names || !rows.length || names.some(s=>!s) || new Set(names).size !== names.length)
    throw Error("Gunakan judul kolom yang unik dan sedikitnya satu baris data.");
  return JSON.stringify(rows.map((cols,i) => {
    if (cols.length !== names.length) throw Error("Periksa jumlah kolom di baris " + (i+2));
    return Object.fromEntries(names.map((key,idx)=>[key,cols[idx]]));
  }),null,2);
}
function exportText(ext="txt") {
  const get = () => {
    if (result.textContent === "Ready." || (!result.textContent && !result.children.length)) {
      XenUI.toast("Jalankan alat terlebih dahulu."); return;
    }
    if (key === "html") return XenUI.assemble({html:val("xinInput"), css:val("xinCssInput"), js:val("xinJsInput")});
    return result.textContent;
  };
  button("SALIN", async () => {
    const content = get(); if (content == null) return;
    try { await navigator.clipboard.writeText(content); XenUI.toast("Hasil disalin."); }
    catch { XenUI.toast("Clipboard tidak tersedia. Pilih teks lalu salin."); }
  });
  button("UNDUH", () => {
    const content = get();
    if (content != null) XenUI.download("xen-" + key + "." + ext,content,
      (ext === "html" ? "text/html" : ext === "json" ? "application/json" : "text/plain") + ";charset=utf-8");
  });
}




if(key==="secure-lua-txt"){
  fields.innerHTML='<label for="luaFile">Upload Lua file (.lua / .luac / .txt)</label><input id="luaFile" type="file" accept=".lua,.luac,.txt,.bin,application/octet-stream,text/plain"><p class="xin-tool-hint">Extracts readable source and embedded strings. Compiled or VM-obfuscated files may not be fully recoverable.</p>';
  let extracted="";
  button("EXTRACT TO TEXT",async()=>{
    const file=$("luaFile").files?.[0];
    if(!file)return output("Choose a .lua or .luac file first.");
    try{
      const bytes=new Uint8Array(await file.arrayBuffer());
      const decoded=new TextDecoder("utf-8",{fatal:false}).decode(bytes);
      let text=decoded.replace(/^\uFEFF/,"");
      const sections=[];
      const trimmed=text.trim();
      if(trimmed && /^[A-Za-z0-9+/\s]+=*$/.test(trimmed) && trimmed.length>24){
        try{const b=atob(trimmed.replace(/\s/g,""));const candidate=new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0)));if(candidate.length)sections.push("-- Base64 decoded candidate --\n"+candidate)}catch{}
      }
      const hex=trimmed.replace(/\s|0x/gi,"");
      if(hex.length>16&&hex.length%2===0&&/^[0-9a-f]+$/i.test(hex)){
        try{const candidate=new TextDecoder().decode(Uint8Array.from(hex.match(/../g),x=>parseInt(x,16)));sections.push("-- HEX decoded candidate --\n"+candidate)}catch{}
      }
      if(text.includes("\0") || bytes[0]===0x1b){
        const printable=[];
        let run="";
        for(const b of bytes){
          if(b>=32&&b<=126){run+=String.fromCharCode(b)}
          else {if(run.length>=4)printable.push(run);run=""}
        }
        if(run.length>=4)printable.push(run);
        const unique=[...new Set(printable)];
        sections.unshift("-- Binary / bytecode string extraction --\n"+(unique.join("\n")||"No readable strings found."));
      }else{
        const unescaped=text.replace(/\\(\\|["'nrt])/g,(m,c)=>({"n":"\n","r":"\r","t":"\t"}[c]??c));
        sections.unshift("-- Readable source / text --\n"+unescaped);
        const quoted=[...text.matchAll(/(["'])(?:\\\\.|(?!\\1)[^\\\\])*?\\1/g)].map(m=>m[0]);
        if(quoted.length)sections.push("-- String literals found --\n"+quoted.join("\n"));
      }
      if(/LOL!/i.test(text))sections.unshift("-- Notice --\nDetected a LOL! style wrapper. This tool extracts visible strings and text; it does not emulate the wrapper VM or guarantee full source recovery.");
      extracted=sections.join("\n\n");
      output("Extraction complete: "+file.name+" ("+bytes.length+" bytes).\n\n"+extracted);
    }catch(e){extracted="";output("Could not read file: "+e.message)}
  });
  button("DOWNLOAD TXT",()=>{
    if(!extracted)return output("Run extraction first.");
    const blob=new Blob([extracted],{type:"text/plain;charset=utf-8"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="lua-extracted.txt";a.click();URL.revokeObjectURL(url);
    output("TXT export started.");
  });
  return;
}

if(key.startsWith("secure-")){
  if(key==="secure-aes-encrypt"||key==="secure-aes-decrypt"){
    fields.innerHTML='<label for="xinInput">Text / encrypted payload</label><textarea id="xinInput" spellcheck="false" placeholder="Enter text or XIN-AES1 payload..."></textarea><label for="xinCryptoPassword">Password</label><input id="xinCryptoPassword" type="password" autocomplete="off" placeholder="Enter password">';
    button(key==="secure-aes-encrypt"?"ENCRYPT WITH AES-GCM":"DECRYPT WITH AES-GCM",async()=>{
      const password=$("xinCryptoPassword").value, plain=val("xinInput");
      if(!password||!plain)return output("Enter both text and password.");
      try{
        const enc=new TextEncoder(), b64=bytes=>btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(""));
        if(key==="secure-aes-encrypt"){
          const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
          const material=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);
          const aes=await crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:210000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt"]);
          const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},aes,enc.encode(plain));
          output("XIN-AES1:"+b64(new Uint8Array([...salt,...iv,...new Uint8Array(cipher)])));
        }else{
          if(!plain.startsWith("XIN-AES1:"))throw Error("Payload must start with XIN-AES1:");
          const raw=Uint8Array.from(atob(plain.slice(9)),c=>c.charCodeAt(0));
          if(raw.length<45)throw Error("Invalid encrypted payload");
          const salt=raw.slice(0,16),iv=raw.slice(16,28),cipher=raw.slice(28);
          const material=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);
          const aes=await crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:210000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["decrypt"]);
          output(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},aes,cipher)));
        }
      }catch(e){output("Error: "+(e.name==="OperationError"?"Wrong password or damaged payload":e.message))}
    });
  }else if(key==="secure-xor-encrypt"||key==="secure-xor-decrypt"){
    fields.innerHTML='<label for="xinInput">Text</label><textarea id="xinInput" placeholder="Enter text..."></textarea><label for="xinXorKey">Key</label><input id="xinXorKey" placeholder="Enter a key">';
    button(key==="secure-xor-encrypt"?"ENCODE":"DECODE",()=>{
      const textValue=val("xinInput"),k=val("xinXorKey");
      if(!textValue||!k)return output("Enter text and key.");
      try{
        if(key==="secure-xor-encrypt"){
          const bytes=new TextEncoder().encode(textValue),keyBytes=new TextEncoder().encode(k);
          output("XIN-XOR1:"+btoa(Array.from(bytes,(b,i)=>String.fromCharCode(b^keyBytes[i%keyBytes.length])).join("")));
        }else{
          if(!textValue.startsWith("XIN-XOR1:"))throw Error("Invalid XIN-XOR1 payload");
          const bytes=Uint8Array.from(atob(textValue.slice(9)),c=>c.charCodeAt(0)),keyBytes=new TextEncoder().encode(k);
          output(new TextDecoder().decode(Uint8Array.from(bytes,(b,i)=>b^keyBytes[i%keyBytes.length])));
        }
      }catch(e){output("Error: "+e.message)}
    });
  }else if(key==="secure-js-decompiler"){
    button("DECOMPILE / BEAUTIFY",()=>{
      let code=val("xinInput");
      if(!code.trim())return output("Paste JavaScript source first.");
      try{
        code=code.replace(/\r\n?/g,"\n").replace(/\s*([{};])\s*/g,"$1\n").replace(/\s*,\s*/g,", ");
        let depth=0,lines=[];
        for(const raw of code.split("\n")){
          const line=raw.trim();if(!line)continue;
          if(line.startsWith("}")||line.startsWith("]")||line.startsWith(")"))depth=Math.max(0,depth-1);
          lines.push("  ".repeat(depth)+line);
          if(/[({[]$/.test(line))depth++;
        }
        output(lines.join("\n"));
      }catch(e){output("Could not format source: "+e.message)}
    });
  }
  button("COPY RESULT",()=>copy(result.textContent));
  return;
}

if (key.startsWith("extra")) {
  const row=extraTools.find(t=>t[3]===key);
  button("RUN TOOL",()=>{
    try {
      const text = val("xinInput");
      const out = extraActions[row[4]](text);
      if (typeof out==="number" && !Number.isFinite(out)) throw Error("Periksa angka masukan.");
      output(out);
    } catch(e) { output("Periksa masukan. " + e.message); }
  });
  exportText();
  return;
}
switch(key){
case "csvjson":
  source.placeholder = 'nama,kota\nXin,Bali';
  button("KONVERSI", () => {try {output(csvToJson(source.value));} catch(e){output(e.message);}});
  break;
case "readtime":
  button("HITUNG", () => {
    const text = source.value.trim();
    if (!text) return output("Masukkan teks terlebih dahulu.");
    const words = text.split(/\s+/u).length, seconds = Math.ceil(words*60/200);
    output(words + " kata · " + Math.floor(seconds/60) + " menit " + seconds%60 + " detik (200 kata/menit)");
  });
  break;
case "qr": {
  const encode = new TextEncoder();
  source.placeholder = "Teks atau tautan · diproses di perangkat ini";
  button("BUAT QR",async()=>{
    const value = val("xinInput").trim();
    if (!value) return output("Masukkan teks atau URL.");
    if (encode.encode(value).length > 2200) return output("Data terlalu panjang untuk QR ini.");
    try {
      const {qrcode} = await import("./vendor/qr-2.0.4.js");
      qrcode.stringToBytes = text => Array.from(encode.encode(text));
      const qr = qrcode(0,"M");
      qr.addData(value);
      qr.make();
      const img = document.createElement("img");
      img.src = qr.createDataURL(5,20);
      img.alt = "QR untuk teks masukan";
      img.width = Math.min(350, 5 * qr.getModuleCount() + 40);
      result.replaceChildren(img);
    } catch {output("QR belum bisa dibuat. Muat ulang dan coba teks lebih pendek.");}
  });
  button("UNDUH QR",()=>{
    const img=result.querySelector("img");
    if (!img) return XenUI.toast("Buat QR terlebih dahulu.");
    const link=document.createElement("a");
    link.download="xen-qr.gif";
    link.href=img.src;
    link.click();
  });
  break;
}
case "case": ["UPPERCASE","lowercase","Title Case"].forEach((x,i)=>button(x,()=>output([val("xinInput").toUpperCase(),val("xinInput").toLowerCase(),val("xinInput").toLowerCase().replace(/\b\p{L}/gu,c=>c.toUpperCase())][i])));break;
case "json": button("FORMAT",()=>{try{output(JSON.stringify(JSON.parse(val("xinInput")),null,2))}catch(e){output("Invalid JSON: "+e.message)}});button("MINIFY",()=>{try{output(JSON.stringify(JSON.parse(val("xinInput"))))}catch(e){output("Invalid JSON: "+e.message)}});break;
case "base64": button("ENCODE",()=>{try{output(btoa(Array.from(new TextEncoder().encode(val("xinInput")),b=>String.fromCharCode(b)).join("")))}catch(e){output(e.message)}});button("DECODE",()=>{try{const bin=atob(val("xinInput").replace(/\s/g,""));output(new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0))))}catch(e){output("Invalid Base64")}});break;
case "password": fields.innerHTML='<label>Length <input id="pwLength" type="number" min="8" max="64" value="16"></label><label><input id="pwSymbols" type="checkbox" checked> Include symbols</label>';button("GENERATE",()=>{const n=Math.max(8,Math.min(64,Number($("pwLength").value)||16));const chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"+($("pwSymbols").checked?"!@#$%^&*()-_=+?":"");const bytes=crypto.getRandomValues(new Uint32Array(n));output(Array.from(bytes,x=>chars[x%chars.length]).join(""))});break;
case "url": button("ENCODE",()=>output(encodeURIComponent(val("xinInput"))));button("DECODE",()=>{try{output(decodeURIComponent(val("xinInput")))}catch(e){output("Invalid URL encoding")}});break;
case "uuid": button("GENERATE UUID",()=>output(crypto.randomUUID()));break;
case "color": fields.innerHTML='<input id="colorPick" type="color" value="#55eaff"><input id="colorHex" value="#55eaff" readonly>';button("COPY HEX",()=>copy($("colorPick").value));$("colorPick").addEventListener("input",()=>{$("colorHex").value=$("colorPick").value;output("RGB: "+[1,3,5].map(i=>parseInt($("colorPick").value.slice(i,i+2),16)).join(", "))});break;
case "markdown": button("PREVIEW TEXT",()=>{const escaped=val("xinInput").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");output(escaped.replace(/^### (.*)$/gm,"▸ $1").replace(/^## (.*)$/gm,"◆ $1").replace(/^# (.*)$/gm,"━━ $1").replace(/\*\*(.*?)\*\*/g,"$1").replace(/\*(.*?)\*/g,"$1"))});break;
case "html": {
const defaultHtml='<h1>Hello, XIN!</h1>\\n<p>HTML + CSS + JavaScript preview.</p>\\n<button id="demoBtn">Click me</button>';
const defaultCss='body {\\n  font-family: Arial, sans-serif;\\n  background: #101827;\\n  color: white;\\n  padding: 30px;\\n}\\nh1 { color: #55eaff; }\\nbutton { background: #55eaff; color: #07111b; border: 0; padding: 10px 16px; border-radius: 8px; cursor: pointer; }';
const defaultJs='document.getElementById("demoBtn").addEventListener("click", () => {\\n  alert("Hello from XIN Code!");\\n});';
fields.innerHTML='<label for="xinInput">HTML</label><textarea id="xinInput" spellcheck="false" placeholder="Write your HTML here..."></textarea><label for="xinCssInput">CSS</label><textarea id="xinCssInput" spellcheck="false" placeholder="Write your CSS here..."></textarea><label for="xinJsInput">JavaScript</label><textarea id="xinJsInput" spellcheck="false" placeholder="Write your JavaScript here..."></textarea>';
$("xinInput").value=defaultHtml;
$("xinCssInput").value=defaultCss;
$("xinJsInput").value=defaultJs;
const preview=()=>{
const frame=document.createElement("iframe");
frame.setAttribute("sandbox","allow-scripts");
frame.title="HTML CSS JavaScript preview";
frame.style.cssText="width:100%;height:380px;background:white;border:1px solid rgba(85,234,255,.25);border-radius:10px";
const html=val("xinInput");
const css=val("xinCssInput").replaceAll("</style","<\\/style");
const js=val("xinJsInput").replaceAll("</script","<\\/script");
frame.referrerPolicy="no-referrer";
frame.srcdoc = XenUI.assemble({html,css,js});
result.replaceChildren(frame);
};
button("RUN PREVIEW",preview);
button("RESET",()=>{$("xinInput").value=defaultHtml;$("xinCssInput").value=defaultCss;$("xinJsInput").value=defaultJs;output("Reset complete. Click RUN PREVIEW.");preview()});
preview();
break;
}
case "css": case "js": button("FORMAT",()=>{let s=val("xinInput").replace(/\s*([{};])\s*/g,"$1\n").split("\n").map(x=>x.trim()).filter(Boolean),level=0,out=[];s.forEach(line=>{if(line.startsWith("}"))level=Math.max(0,level-1);out.push("  ".repeat(level)+line);if(line.endsWith("{"))level++});output(out.join("\n"))});break;
case "timestamp": button("CURRENT TIMESTAMP",()=>output(Math.floor(Date.now()/1000)));button("TO DATE",()=>{const n=Number(val("xinInput"));output(Number.isFinite(n)?new Date(n*(String(val("xinInput")).length<=10?1000:1)).toLocaleString():"Invalid timestamp")});break;
case "units": fields.innerHTML='<input id="unitValue" type="number" placeholder="Value"><select id="unitType"><option value="m">Meters → Feet</option><option value="ft">Feet → Meters</option><option value="kg">Kilograms → Pounds</option><option value="lb">Pounds → Kilograms</option><option value="km">Kilometers → Miles</option><option value="mi">Miles → Kilometers</option></select>';button("CONVERT",()=>{const raw=$("unitValue").value;if(!raw.trim())return output("Enter a number");const n=Number(raw),t=$("unitType").value,f={m:3.28084,ft:1/3.28084,kg:2.20462,lb:1/2.20462,km:.621371,mi:1/.621371};output(Number.isFinite(n)?(n*f[t]).toFixed(4):"Enter a valid number")});break;
case "words": button("COUNT",()=>{const s=val("xinInput"),w=s.trim()?s.trim().split(/\s+/).length:0;output("Words: "+w+"\nCharacters: "+s.length+"\nNo spaces: "+s.replace(/\s/g,"").length+"\nLines: "+(s? s.split(/\r?\n/).length:0))});break;
case "reverse": button("REVERSE",()=>output(Array.from(val("xinInput")).reverse().join("")));break;
case "spaces": button("CLEAN",()=>output(val("xinInput").split(/\r?\n/).map(x=>x.trim().replace(/\s+/g," ")).filter(Boolean).join("\n")));break;
case "duplicates": button("REMOVE DUPLICATES",()=>output([...new Set(val("xinInput").split(/\r?\n/))].join("\n")));break;
case "slug": button("GENERATE SLUG",()=>output(val("xinInput").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")));break;
case "sort": button("SORT A–Z",()=>output(val("xinInput").split(/\r?\n/).sort((a,b)=>a.localeCompare(b)).join("\n")));button("SORT Z–A",()=>output(val("xinInput").split(/\r?\n/).sort((a,b)=>b.localeCompare(a)).join("\n")));break;
}
if(!["color","password","qr"].includes(key)) exportText(["json","csvjson"].includes(key)?"json":key==="html"?"html":"txt");
}
document.addEventListener("click",e=>{const tile=e.target.closest("#xinToolsGrid [data-tool]");if(tile){e.preventDefault();renderTool(tile.dataset.tool)}},true);
})();
