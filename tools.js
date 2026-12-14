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
grid.innerHTML=tools.map((t,i)=>'<button class="xin-tool-tile" type="button" data-tool="'+t[3]+'"><span class="tile-icon">'+t[2]+'</span><strong>'+String(i+1).padStart(2,"0")+' / '+t[0].toUpperCase()+'</strong><small>'+t[1]+'</small></button>').join("");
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
const source=input("xinInput","Enter text here...");
switch(key){
case "qr": button("GENERATE QR",()=>{if(!val("xinInput").trim())return output("Enter text first.");const img=document.createElement("img");img.alt="QR code";img.width=190;img.style.cssText="display:block;margin:10px auto;background:white;padding:8px";img.src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data="+encodeURIComponent(val("xinInput"));result.replaceChildren(img)});break;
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
const css=val("xinCssInput").replace(/<\\/style/gi,"<\\\\/style");
const js=val("xinJsInput").replace(/<\\/script/gi,"<\\\\/script");
frame.srcdoc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style></head><body>'+html+'<script>'+js+'<\\/script></body></html>';
result.replaceChildren(frame);
};
button("RUN PREVIEW",preview);
button("RESET",()=>{$("xinInput").value=defaultHtml;$("xinCssInput").value=defaultCss;$("xinJsInput").value=defaultJs;output("Reset complete. Click RUN PREVIEW.");preview()});
preview();
break;
}
case "css": case "js": button("FORMAT",()=>{let s=val("xinInput").replace(/\s*([{};])\s*/g,"$1\n").split("\n").map(x=>x.trim()).filter(Boolean),level=0,out=[];s.forEach(line=>{if(line.startsWith("}"))level=Math.max(0,level-1);out.push("  ".repeat(level)+line);if(line.endsWith("{"))level++});output(out.join("\n"))});break;
case "timestamp": button("CURRENT TIMESTAMP",()=>output(Math.floor(Date.now()/1000)));button("TO DATE",()=>{const n=Number(val("xinInput"));output(Number.isFinite(n)?new Date(n*(String(val("xinInput")).length<=10?1000:1)).toLocaleString():"Invalid timestamp")});break;
case "units": fields.innerHTML='<input id="unitValue" type="number" placeholder="Value"><select id="unitType"><option value="m">Meters → Feet</option><option value="ft">Feet → Meters</option><option value="kg">Kilograms → Pounds</option><option value="lb">Pounds → Kilograms</option><option value="km">Kilometers → Miles</option><option value="mi">Miles → Kilometers</option></select>';button("CONVERT",()=>{const n=Number($("unitValue").value),t=$("unitType").value,f={m:3.28084,ft:1/3.28084,kg:2.20462,lb:1/2.20462,km:.621371,mi:1/.621371};output(Number.isFinite(n)?(n*f[t]).toFixed(4):"Enter a number")});break;
case "words": button("COUNT",()=>{const s=val("xinInput"),w=s.trim()?s.trim().split(/\s+/).length:0;output("Words: "+w+"\nCharacters: "+s.length+"\nNo spaces: "+s.replace(/\s/g,"").length+"\nLines: "+(s? s.split(/\r?\n/).length:0))});break;
case "reverse": button("REVERSE",()=>output(Array.from(val("xinInput")).reverse().join("")));break;
case "spaces": button("CLEAN",()=>output(val("xinInput").split(/\r?\n/).map(x=>x.trim().replace(/\s+/g," ")).filter(Boolean).join("\n")));break;
case "duplicates": button("REMOVE DUPLICATES",()=>output([...new Set(val("xinInput").split(/\r?\n/))].join("\n")));break;
case "slug": button("GENERATE SLUG",()=>output(val("xinInput").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")));break;
case "sort": button("SORT A–Z",()=>output(val("xinInput").split(/\r?\n/).sort((a,b)=>a.localeCompare(b)).join("\n")));button("SORT Z–A",()=>output(val("xinInput").split(/\r?\n/).sort((a,b)=>b.localeCompare(a)).join("\n")));break;
}
if(!["color","units","password"].includes(key))button("COPY RESULT",()=>copy(result.textContent));
}
document.addEventListener("click",e=>{const tile=e.target.closest("#xinToolsGrid [data-tool]");if(tile){e.preventDefault();renderTool(tile.dataset.tool)}},true);
})();