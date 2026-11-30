(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const defaults = {
    openai: { model: "gpt-4o-mini", base: "" },
    groq: { model: "llama-3.3-70b-versatile", base: "" },
    openrouter: { model: "openai/gpt-4o-mini", base: "" },
    gemini: { model: "gemini-2.0-flash", base: "" },
    anthropic: { model: "claude-3-5-haiku-latest", base: "" },
    custom: { model: "", base: "" }
  };
  const state = { provider: "openai", model: "gpt-4o-mini", apiKey: "", workerUrl: "", baseUrl: "", busy: false };
  const modal = $("settingsModal");

  function openSettings() {
    $("providerSelect").value = state.provider;
    $("modelInput").value = state.model;
    $("apiKeyInput").value = state.apiKey;
    $("workerInput").value = state.workerUrl;
    $("baseUrlInput").value = state.baseUrl;
    updateBaseLabel();
    $("settingsStatus").textContent = "";
    $("settingsStatus").className = "settings-status";
    modal.hidden = false;
    $("apiKeyInput").focus();
  }
  function closeSettings() { modal.hidden = true; }
  function updateBaseLabel() {
    $("baseUrlLabel").innerHTML = state.provider === "custom"
      ? "Custom API base URL <span>(required for custom provider)</span>"
      : "API base URL <span>(optional override)</span>";
  }
  function updateHint() {
    const ready = Boolean(state.apiKey && state.workerUrl);
    $("providerHint").textContent = ready ? state.provider.toUpperCase() + " · API connected" : "Set up your API key and Worker URL to start";
    document.querySelector(".key-indicator").classList.toggle("ready", ready);
    $("sendButton").disabled = state.busy;
  }
  function addMessage(role, text, isError = false) {
    $("welcomeMessage")?.remove();
    const item = document.createElement("div");
    item.className = "message " + role + (isError ? " error" : "");
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "●" : "✳";
    const body = document.createElement("div");
    body.className = "message-body";
    const label = document.createElement("div");
    label.className = "message-label";
    label.textContent = role === "user" ? "You" : (isError ? "Request error" : "AI assistant");
    const content = document.createElement("div");
    content.textContent = text;
    body.append(label, content);
    item.append(avatar, body);
    $("conversation").append(item);
    $("conversation").scrollTop = $("conversation").scrollHeight;
    return content;
  }
  function providerPayload(message) {
    return {
      provider: state.provider,
      model: state.model.trim(),
      apiKey: state.apiKey,
      baseUrl: state.baseUrl.trim(),
      message
    };
  }
  async function sendMessage(message) {
    if (state.busy) return;
    if (!state.apiKey || !state.workerUrl) {
      openSettings();
      $("settingsStatus").textContent = "Enter your API key and Cloudflare Worker URL.";
      $("settingsStatus").classList.add("error");
      return;
    }
    state.busy = true;
    updateHint();
    addMessage("user", message);
    const output = addMessage("assistant", "Thinking…");
    try {
      const response = await fetch(state.workerUrl.replace(/\/$/, "") + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(providerPayload(message))
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Request failed (" + response.status + ")");
      output.textContent = data.reply || "The provider returned an empty response.";
    } catch (error) {
      output.textContent = error.message || "Could not reach the AI service.";
      output.parentElement.parentElement.classList.add("error");
    } finally {
      state.busy = false;
      updateHint();
    }
  }
  $("openSettings").addEventListener("click", openSettings);
  $("closeSettings").addEventListener("click", closeSettings);
  modal.addEventListener("click", (event) => { if (event.target === modal) closeSettings(); });
  $("providerSelect").addEventListener("change", (event) => {
    state.provider = event.target.value;
    const preset = defaults[state.provider];
    $("modelInput").value = preset.model;
    $("baseUrlInput").value = preset.base;
    updateBaseLabel();
  });
  $("toggleKey").addEventListener("click", () => {
    const input = $("apiKeyInput");
    input.type = input.type === "password" ? "text" : "password";
    $("toggleKey").textContent = input.type === "password" ? "Show" : "Hide";
  });
  $("clearKey").addEventListener("click", () => {
    $("apiKeyInput").value = "";
    state.apiKey = "";
    updateHint();
    $("settingsStatus").textContent = "API key cleared from this page.";
  });
  $("saveSettings").addEventListener("click", () => {
    const provider = $("providerSelect").value;
    const key = $("apiKeyInput").value.trim();
    const worker = $("workerInput").value.trim().replace(/\/$/, "");
    const model = $("modelInput").value.trim();
    const base = $("baseUrlInput").value.trim();
    if (!key) return showSettingsError("Enter an API key.");
    if (!worker || !/^https:\/\//i.test(worker)) return showSettingsError("Enter your HTTPS Cloudflare Worker URL.");
    if (!model) return showSettingsError("Enter a model name.");
    if (provider === "custom" && !base) return showSettingsError("Enter the custom API base URL.");
    if (base && !/^https:\/\//i.test(base)) return showSettingsError("API base URL must start with https://");
    state.provider = provider;
    state.apiKey = key;
    state.workerUrl = worker;
    state.model = model;
    state.baseUrl = base;
    updateHint();
    $("settingsStatus").textContent = "Settings are active in this page. The key is not saved to storage.";
    $("settingsStatus").className = "settings-status";
    setTimeout(closeSettings, 700);
  });
  function showSettingsError(message) {
    $("settingsStatus").textContent = message;
    $("settingsStatus").className = "settings-status error";
  }
  $("chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = $("promptInput").value.trim();
    if (!text) return;
    $("promptInput").value = "";
    sendMessage(text);
  });
  document.querySelectorAll(".suggestion").forEach((button) => {
    button.addEventListener("click", () => {
      $("promptInput").value = button.dataset.prompt + " ";
      $("promptInput").focus();
    });
  });
  $("promptInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      $("chatForm").requestSubmit();
    }
  });
  updateHint();
})();