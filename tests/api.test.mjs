import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

Object.assign(process.env, {
  SUPABASE_URL: "https://unit.invalid",
  SUPABASE_ANON_KEY: "unit",
  SUPABASE_SERVICE_ROLE_KEY: "unit",
  GROQ_API_KEY: "unit",
  TOKENMURAH_API_KEY: "unit",
  XIN_SUPER_ADMIN_EMAIL: "owner@example.invalid",
  POLLINATIONS_API_KEY: "unit",
});
const uid = randomUUID(),
  cid = randomUUID();
const owner = { id: uid, email: process.env.XIN_SUPER_ADMIN_EMAIL, email_confirmed_at: "2026-01-01" };
const other = { id: randomUUID(), email: "other@example.invalid", email_confirmed_at: "2026-01-01" };
const original = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = original;
});
const json = (o, status = 200) => Response.json(o, { status });
const ai = (str) => json({ choices: [{ message: { content: str, reasoning: "private" } }] });
const SSE = (text, end = true) =>
  new Response(
    "data: " +
      JSON.stringify({ choices: [{ delta: { content: text } }] }) +
      "\n\n" +
      (end ? "data: [DONE]\n" : ""),
    { headers: { "Content-Type": "text/event-stream" } },
  );
const question = { messages: [{ role: "user", content: "halo" }], memory: false, stream: true };
async function invoke(endpoint, options = {}) {
  const handler = (await import("../api/" + endpoint + ".js")).default;
  const req = {
    headers: { authorization: "Bearer fixture-" + randomUUID() },
    query: {},
    method: "POST",
    body: {},
    ...options,
  };
  const res = {
    headers: {},
    packets: [],
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(n) {
      this.code = n;
      return this;
    },
    json(value) {
      this.data = value;
    },
    write(line) {
      this.packets.push(JSON.parse(line));
      this.headersSent = true;
    },
    end() {
      this.done = true;
    },
  };
  await handler(req, res);
  return res;
}
function mock(network, user = other) {
  const events = [];
  globalThis.fetch = async (url, options = {}) => {
    const u = new URL(url);
    if (u.pathname === "/auth/v1/user") return json(user);
    if (u.pathname === "/rest/v1/xen_activity_v5" && options.method === "POST") {
      events.push(JSON.parse(options.body));
      return new Response(null, { status: 201 });
    }
    return network(u, options);
  };
  return events;
}
test("10 API reject missing sessions and malformed data before upstream requests", async () => {
  let called = 0;
  globalThis.fetch = async () => {
    called++;
    throw Error();
  };
  for (const endpoint of [
    "chat",
    "admin",
    "conversations",
    "transcribe",
    "translate",
    "video",
    "image",
    "website-builder",
    "test-claude",
    "fix",
  ]) {
    const invalid = await invoke(endpoint, { body: "{" });
    assert.equal(invalid.code, 400, endpoint);
    const result = await invoke(endpoint, { headers: {} });
    assert.equal(result.code, 401, endpoint);
    assert.equal(result.headers["Cache-Control"], "private, no-store");
  }
  assert.equal(called, 0);
});
test("reject cross-site POST, restrict bursts within an instance", async () => {
  const headers = { authorization: "Bearer local-burst" };
  let r = await invoke("chat", { headers: { "sec-fetch-site": "cross-site" } });
  assert.equal(r.code, 403);
  for (let n = 0; n < 19; n++) r = await invoke("chat", { headers });
  assert.equal(r.code, 429);
  assert.ok(Number(r.headers["Retry-After"]) > 0);
});
test("Groq stream completes, only one call, bounded context, no prompts stored in usage data", async () => {
  const calls = [];
  const events = mock((url, options) => {
    calls.push([url.host, JSON.parse(options.body)]);
    return SSE("Pagi 🌅");
  });
  const r = await invoke("chat", { body: { ...question, messages: Array(35).fill(question.messages[0]) } });
  assert.equal(r.code, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "api.groq.com");
  assert.equal(calls[0][1].messages.length, 31);
  assert.equal(r.packets[0].delta, "Pagi 🌅");
  assert.equal(r.packets.at(-1).done, true);
  assert.deepEqual(events, [{ kind: "answer", provider: "groq" }]);
});
test("Claude fallback after Groq models are unavailable, raw provider data excluded", async () => {
  const hosts = [];
  mock((url) => {
    hosts.push(url.host);
    return url.host === "api.groq.com" ? json({}, 429) : ai("oke");
  });
  const r = await invoke("chat", { body: { ...question, stream: false } });
  assert.deepEqual(hosts, ["api.groq.com", "api.groq.com", "tokenmurah.net"]);
  assert.equal(r.data._xenProvider.provider, "tokenmurah");
  assert.equal(r.data.choices[0].message.content, "oke");
  assert.ok(!JSON.stringify(r.data).includes("private"));
});
test("partial stream is never joined to a second provider", async () => {
  let n = 0;
  const events = mock(() => {
    n++;
    return SSE("parsial", false);
  });
  const r = await invoke("chat", { body: question });
  assert.equal(n, 1);
  assert.ok(r.done && r.packets.at(-1).error);
  assert.equal(events[0].kind, "failure");
});
test("upstream limits and timeouts are reported without response details", async () => {
  mock(() => json({ error: "private upstream data" }, 429));
  const r = await invoke("chat", { body: question });
  assert.equal(r.code, 429);
  assert.ok(!r.data.error.includes("private"));
  mock(() => {
    throw new DOMException("private", "TimeoutError");
  });
  const unavailable = await invoke("chat", { body: question });
  assert.equal(unavailable.code, 502);
});
test("an image must have a signed link in the same user's folder and goes to Groq vision", async () => {
  const img = {
    name: "pic.png",
    type: "image/png",
    size: 1024,
    url: "https://unit.invalid/storage/v1/object/sign/xen-attachments/" + uid + "/file.png?token=unit",
  };
  let input;
  mock((u, o) => {
    input = JSON.parse(o.body);
    return ai("gambar");
  });
  const run = () => invoke("chat", { body: { ...question, attachments: [img] } });
  assert.equal((await run()).code, 400);
  img.url = img.url.replace(uid, other.id);
  assert.equal((await run()).code, 200);
  assert.equal(input.model, "qwen/qwen3.8-27b");
  assert.equal(input.messages.at(-1).content[1].type, "image_url");
});
test("history is owner-scoped, preserves summaries and detects concurrent changes", async () => {
  const calls = [];
  mock((url, o) => {
    calls.push([url, o]);
    return json([]);
  });
  const summary = await invoke("conversations", { method: "GET", query: { summary: "1" } });
  assert.equal(summary.code, 200);
  assert.ok(!calls[0][0].searchParams.get("select").includes("messages"));
  const version = new Date().toISOString();
  const save = await invoke("conversations", { body: { id: cid, version, messages: question.messages } });
  assert.equal(save.code, 409);
  assert.equal(calls[1][0].searchParams.get("updated_at"), "eq." + version);
  for (const method of ["DELETE", "PATCH"]) {
    const res = await invoke("conversations", { method, query: { id: cid }, body: { title: "Jurnal" } });
    assert.equal(res.code, 404);
  }
  for (const [url] of calls) assert.equal(url.searchParams.get("user_id"), "eq." + other.id);
  assert.equal(
    (await invoke("conversations", { body: { messages: [{ role: "system", content: "hello" }] } })).code,
    400,
  );
  assert.equal((await invoke("conversations", { method: "DELETE", query: { id: "oops" } })).code, 400);
  assert.equal(calls.length, 4);
});
test("history inserts with server ID and excludes signed attachment data", async () => {
  let row;
  mock((u, o) => {
    row = JSON.parse(o.body);
    return json([{ ...row, id: cid }]);
  });
  const res = await invoke("conversations", {
    body: { user_id: uid, messages: [{ role: "user", content: "a", files: true, url: "not persisted" }] },
  });
  assert.equal(res.code, 201);
  assert.equal(row.user_id, other.id);
  assert.equal(row.messages[0].url, undefined);
});
test("server role checks reject unverified owner, user metadata and admin escalation", async () => {
  for (const user of [
    { ...owner, email_confirmed_at: null },
    { ...other, user_metadata: { xin_role: "admin" } },
  ]) {
    mock(() => json({}), user);
    assert.equal((await invoke("admin", { method: "GET" })).code, 403);
  }
  mock(() => json({ users: [other] }), { ...other, id: randomUUID(), app_metadata: { xin_role: "admin" } });
  assert.equal((await invoke("admin", { body: { action: "promote", email: other.email } })).code, 403);
});
test("owner revokes with explicit metadata null and journals only successful changes", async () => {
  let update;
  const events = mock((url, o) => {
    if (o.method === "PUT") {
      update = JSON.parse(o.body);
      return json({});
    }
    return json({ users: [owner, { ...other, app_metadata: { xin_role: "admin" } }] });
  }, owner);
  const action = (email) => invoke("admin", { body: { action: "revoke", email } });
  assert.equal((await action(owner.email)).code, 400);
  assert.equal((await action(other.email)).code, 200);
  assert.deepEqual(update, { app_metadata: { xin_role: null } });
  assert.deepEqual(events, [{ kind: "admin", actor_id: owner.id, target_id: other.id, action: "revoke" }]);
});
test("admin counts are exact or unavailable, never fabricated zeroes", async () => {
  mock((url, o) => {
    if (o.method === "HEAD") return new Response(null, { headers: { "content-range": "0-0/18" } });
    if (url.pathname.includes("/auth/")) return json({ users: [owner, other] });
    return json({}, 503);
  }, owner);
  const r = await invoke("admin", { method: "GET" });
  assert.equal(r.data.stats.totalUsers, 2);
  assert.equal(r.data.activity.conversations, 18);
  assert.equal(r.data.activity.usage, null);
});
test("transcription stays in the caller folder, translator validates fields", async () => {
  mock(() => json({}));
  assert.equal((await invoke("transcribe", { body: { storagePath: uid + "/f.wav" } })).code, 403);
  assert.equal((await invoke("translate", { body: { text: 12 } })).code, 400);
  const same = await invoke("translate", { body: { text: "pagi", source: "id", target: "id" } });
  assert.equal(same.data.translation, "pagi");
});

test("temporary Supabase auth rate limit does not invalidate admin access in the client", async () => {
  globalThis.fetch = async () => json({}, 429);
  const result = await invoke("admin", { method: "GET" });
  assert.equal(result.code, 503);
});
