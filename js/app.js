(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const defaults = {
    openai:{model:"gpt-4o-mini",base:""}, groq:{model:"llama-3.3-70b-versatile",base:""},
    openrouter:{model:"openai/gpt-4o-mini",base:""}, gemini:{model:"gemini-2.0-flash",base:""},
    anthropic:{model:"claude-3-5-haiku-latest",base:""}, mistral:{model:"mistral-small-latest",base:""},
    deepseek:{model:"deepseek-chat",base:""}, xai:{model:"grok-2-latest",base:""},
    cerebras:{model:"llama3.1-8b",base:""}, together:{model:"meta-llama/Llama-3.3-70B-Instruct-Turbo",base:""},
    fireworks:{model:"accounts/fireworks/models/llama-v3p3-70b-instruct",base:""},
    perplexity:{model:"sonar",base:""}, custom:{model:"",base:""}
  };
  const state={provider:"openai",model:"gpt-4o-mini",apiKey:"",endpoint:"",baseUrl:"",busy:false,messages:[]};
  const modal=$("settingsModal");
  function openSettings(){
    $("providerSelect").value=state.provider;$("modelInput").value=state.model;
    $("apiKeyInput").value=state.apiKey;$("workerInput").value=state.endpoint;
    $("baseUrlInput").value=state.baseUrl;updateBaseLabel();
    $("settingsStatus").textContent="";$("settingsStatus").className="settings-status";
    modal.hidden=false;$("apiKeyInput").focus();
  }
  function closeSettings(){modal.hidden=true;}
  function updateBaseLabel(){
    $("baseUrlLabel").innerHTML=state.provider==="custom"?"Provider API base URL <span>(required for custom provider)</span>":"Provider API base URL <span>(optional override)</span>";
  }
  function updateHint(){
    const ready=Boolean(state.apiKey&&state.endpoint);
    $("providerHint").textContent=ready?state.provider.toUpperCase()+" · Connected":"Add your API key and your own API endpoint";
    document.querySelector(".key-indicator").classList.toggle("ready",ready);
    $("sendButton").disabled=state.busy;
  }
  function addMessage(role,text,isError=false){
    $("welcomeMessage")?.remove();
    const item=document.createElement("div");item.className="message "+role+(isError?" error":"");
    const avatar=document.createElement("div");avatar.className="message-avatar";avatar.textContent=role==="user"?"●":"✳";
    const body=document.createElement("div");body.className="message-body";
    const label=document.createElement("div");label.className="message-label";label.textContent=role==="user"?"You":(isError?"Request error":"AI assistant");
    const content=document.createElement("div");content.textContent=text;body.append(label,content);item.append(avatar,body);
    $("conversation").append(item);$("conversation").scrollTop=$("conversation").scrollHeight;return content;
  }
  async function sendMessage(message){
    if(state.busy)return;
    if(!state.apiKey||!state.endpoint){openSettings();$("settingsStatus").textContent="Enter your API key and the URL of your own backend."; $("settingsStatus").classList.add("error");return;}
    state.busy=true;updateHint();state.messages.push({role:"user",content:message});
    addMessage("user",message);const output=addMessage("assistant","Thinking…");
    try{
      const response=await fetch(state.endpoint.replace(/\/$/,"")+"/api/chat",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({provider:state.provider,model:state.model.trim(),apiKey:state.apiKey,baseUrl:state.baseUrl.trim(),messages:state.messages.slice(-20)})
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Request failed ("+response.status+")");
      const reply=data.reply||"The provider returned an empty response.";
      output.textContent=reply;state.messages.push({role:"assistant",content:reply});
    }catch(error){
      state.messages.pop();output.textContent=error.message||"Could not reach your API endpoint.";
      output.parentElement.parentElement.classList.add("error");
    }finally{state.busy=false;updateHint();}
  }
  $("openSettings").addEventListener("click",openSettings);
  $("closeSettings").addEventListener("click",closeSettings);
  modal.addEventListener("click",e=>{if(e.target===modal)closeSettings();});
  $("providerSelect").addEventListener("change",e=>{
    state.provider=e.target.value;const preset=defaults[state.provider];
    $("modelInput").value=preset.model;$("baseUrlInput").value=preset.base;updateBaseLabel();
  });
  $("toggleKey").addEventListener("click",()=>{
    const input=$("apiKeyInput");input.type=input.type==="password"?"text":"password";
    $("toggleKey").textContent=input.type==="password"?"Show":"Hide";
  });
  $("clearKey").addEventListener("click",()=>{
    $("apiKeyInput").value="";state.apiKey="";state.messages=[];updateHint();
    $("settingsStatus").textContent="API key cleared from this page.";
  });
  $("saveSettings").addEventListener("click",()=>{
    const provider=$("providerSelect").value,key=$("apiKeyInput").value.trim();
    const endpoint=$("workerInput").value.trim().replace(/\/$/,"");
    const model=$("modelInput").value.trim(),base=$("baseUrlInput").value.trim();
    if(!key)return showError("Enter your API key.");
    if(!endpoint||!/^https:\/\//i.test(endpoint))return showError("Enter your own HTTPS backend endpoint.");
    if(!model)return showError("Enter a model name.");
    if(provider==="custom"&&!base)return showError("Enter the provider API base URL.");
    if(base&&!/^https:\/\//i.test(base))return showError("Provider API base URL must start with https://");
    state.provider=provider;state.apiKey=key;state.endpoint=endpoint;state.model=model;state.baseUrl=base;
    state.messages=[];updateHint();$("settingsStatus").textContent="Connected for this page session. Your key is not saved.";
    $("settingsStatus").className="settings-status";setTimeout(closeSettings,700);
  });
  function showError(message){$("settingsStatus").textContent=message;$("settingsStatus").className="settings-status error";}
  $("chatForm").addEventListener("submit",e=>{
    e.preventDefault();const value=$("promptInput").value.trim();if(!value)return;
    $("promptInput").value="";sendMessage(value);
  });
  document.querySelectorAll(".suggestion").forEach(button=>button.addEventListener("click",()=>{
    $("promptInput").value=button.dataset.prompt+" ";$("promptInput").focus();
  }));
  $("promptInput").addEventListener("keydown",e=>{
    if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("chatForm").requestSubmit();}
  });
  updateHint();
})();