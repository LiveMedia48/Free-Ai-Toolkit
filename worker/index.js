const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGIN || "*").split(",").map((v) => v.trim()).filter(Boolean);
  const originAllowed = allowed.includes("*") || allowed.includes(origin);
  return {
    "Access-Control-Allow-Origin": originAllowed ? (allowed.includes("*") ? "*" : origin) : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function json(data, status, cors) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...cors } });
}
function endpoint(value, fallback, suffix) {
  const url = new URL(value || fallback);
  if (url.protocol !== "https:") throw new Error("Only HTTPS provider endpoints are allowed.");
  if (suffix && !url.pathname.replace(/\/$/, "").endsWith(suffix)) {
    url.pathname = url.pathname.replace(/\/$/, "") + suffix;
  }
  return url;
}
async function providerReply(response, provider) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || data?.message || "The AI provider rejected the request.";
    throw new Error(String(message).slice(0, 500));
  }
  if (provider === "anthropic") return (data.content || []).filter((part) => part.type === "text").map((part) => part.text).join("\n");
  if (provider === "gemini") return (data.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("\n");
  return data.choices?.[0]?.message?.content || "";
}

async function handleChat(body) {
  const { provider, model, apiKey, baseUrl, message } = body || {};
  if (!["openai", "groq", "openrouter", "gemini", "anthropic", "custom"].includes(provider)) throw new Error("Unsupported provider.");
  if (typeof apiKey !== "string" || apiKey.length < 8 || apiKey.length > 512) throw new Error("A valid API key is required.");
  if (typeof model !== "string" || !model.trim() || model.length > 160) throw new Error("A valid model name is required.");
  if (typeof message !== "string" || !message.trim() || message.length > 20000) throw new Error("Message must be between 1 and 20,000 characters.");

  const headers = { "Content-Type": "application/json" };
  let url, payload;
  if (provider === "anthropic") {
    url = endpoint(baseUrl, "https://api.anthropic.com/v1/messages", "/messages");
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
    payload = { model, max_tokens: 2048, messages: [{ role: "user", content: message }] };
  } else if (provider === "gemini") {
    url = endpoint(baseUrl, "https://generativelanguage.googleapis.com", "/v1beta/models/" + encodeURIComponent(model) + ":generateContent");
    headers["x-goog-api-key"] = apiKey;
    payload = { contents: [{ role: "user", parts: [{ text: message }] }] };
  } else {
    const fallback = provider === "groq" ? "https://api.groq.com/openai/v1/chat/completions"
      : provider === "openrouter" ? "https://openrouter.ai/api/v1/chat/completions"
      : "https://api.openai.com/v1/chat/completions";
    url = endpoint(baseUrl, fallback, "/chat/completions");
    headers.Authorization = "Bearer " + apiKey;
    payload = { model, messages: [{ role: "user", content: message }] };
  }
  const response = await fetch(url.toString(), {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(60000)
  });
  const reply = await providerReply(response, provider);
  if (!reply) throw new Error("No text response was returned. Check the selected model and provider API.");
  return reply;
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (url.pathname !== "/api/chat") return json({ error: "Not found" }, 404, cors);
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "*").split(",").map((v) => v.trim()).filter(Boolean);
    if (!allowed.includes("*") && !allowed.includes(origin)) return json({ error: "Origin not allowed." }, 403, cors);
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > 30000) return json({ error: "Request is too large." }, 413, cors);
    try {
      const body = await request.json();
      const reply = await handleChat(body);
      return json({ reply }, 200, cors);
    } catch (error) {
      return json({ error: error.message || "Request failed." }, 400, cors);
    }
  }
};