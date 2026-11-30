import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { spawn } from "node:child_process";

let child;
let base;
const allowedOrigin = "https://frontend.example";
const disallowedOrigin = "https://other.example";

async function freePort() {
  const probe = createServer();
  await new Promise((resolve, reject) => probe.once("error", reject).listen(0, "127.0.0.1", resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  return port;
}
async function waitForServer(url) {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw new Error("Backend exited before startup.");
    try { await fetch(url); return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error("Backend startup timed out.");
}
before(async () => {
  const port = await freePort();
  base = "http://127.0.0.1:" + port;
  child = spawn(process.execPath, ["server.mjs"], {
    cwd: new URL("../", import.meta.url),
    env: { ...process.env, PORT: String(port), ALLOWED_ORIGIN: allowedOrigin },
    stdio: "ignore"
  });
  await waitForServer(base + "/");
});
after(() => { if (child && child.exitCode === null) child.kill("SIGTERM"); });


test("local app serves frontend from the same Node process", async () => {
  const res = await fetch(base + "/", { headers: { Origin: base } });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /text\/html/);
  assert.equal(res.headers.get("access-control-allow-origin"), base);
  assert.match(await res.text(), /Free AI Toolkit/);
});
test("local server does not expose backend source files", async () => {
  const res = await fetch(base + "/server/server.mjs", { headers: { Origin: base } });
  assert.equal(res.status, 404);
});

test("unknown route returns 404", async () => {
  const res = await fetch(base + "/missing");
  assert.equal(res.status, 404);
});
test("chat route rejects GET", async () => {
  const res = await fetch(base + "/api/chat");
  assert.equal(res.status, 405);
});
test("CORS preflight allows configured origin", async () => {
  const res = await fetch(base + "/api/chat", {
    method: "OPTIONS", headers: { Origin: allowedOrigin, "Access-Control-Request-Method": "POST" }
  });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), allowedOrigin);
});
test("CORS rejects unconfigured browser origin", async () => {
  const res = await fetch(base + "/api/chat", {
    method: "POST", headers: { Origin: disallowedOrigin, "Content-Type": "application/json" }, body: "{}"
  });
  assert.equal(res.status, 403);
});
test("malformed JSON returns a controlled error", async () => {
  const res = await fetch(base + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" });
  assert.equal(res.status, 400);
});
test("chat validates provider and key without contacting an AI provider", async () => {
  const res = await fetch(base + "/api/chat", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider: "not-a-provider", model: "test", apiKey: "fake-test-key", messages: [{ role: "user", content: "test" }] })
  });
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /Unsupported provider/);
});
test("image endpoint rejects unsupported size before upstream request", async () => {
  const res = await fetch(base + "/api/image", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: "fake-test-key", prompt: "test image", size: "bad-size" })
  });
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /Unsupported image size/);
});
test("vision endpoint rejects invalid image data before upstream request", async () => {
  const res = await fetch(base + "/api/vision", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: "fake-test-key", image: "not-an-image", question: "test" })
  });
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /Invalid image data/);
});
