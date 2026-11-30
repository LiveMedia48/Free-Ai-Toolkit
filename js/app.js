(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const defaults = {
    openai:{model:"gpt-4o-mini"},groq:{model:"llama-3.3-70b-versatile"},openrouter:{model:"openai/gpt-4o-mini"},
    gemini:{model:"gemini-2.0-flash"},anthropic:{model:"claude-3-5-haiku-latest"},mistral:{model:"mistral-small-latest"},
    deepseek:{model:"deepseek-chat"},xai:{model:"grok-2-latest"},cerebras:{model:"llama3.1-8b"},
    together:{model:"meta-llama/Llama-3.3-70B-Instruct-Turbo"},fireworks:{model:"accounts/fireworks/models/llama-v3p3-70b-instruct"},
    perplexity:{model:"sonar"},custom:{model:""}
  };
  function isValidBackendUrl(value){try{const u=new URL(value);return u.protocol==="https:"||(u.protocol==="http:"&&(u.hostname==="localhost"||u.hostname==="127.0.0.1"||u.hostname==="[::1]"));}catch{return false;}}
  const state={provider:"openai",model:"gpt-4o-mini",apiKey:"",endpoint:"",baseUrl:"",busy:false,messages:[],visionData:""};
  const modal=$("settingsModal");
  const templates={
    writing:"Act as an expert editor. Improve clarity, grammar, tone and structure while preserving the original meaning. Return the revised version first, then concise notes. Text:\n\n",
    coding:"Act as a senior software engineer. Analyze the code, explain its behavior, identify bugs and security issues, then provide a corrected solution with complete code where appropriate. Code/context:\n\n",
    study:"Create a structured learning guide with prerequisites, learning objectives, clear explanations, worked examples, a short recap, flashcards and a 5-question quiz. Topic:\n\n",
    image:"Help me plan an image task. Ask whether I need image analysis, prompt writing, or generation; then provide a detailed, model-ready prompt or analysis checklist. Image/task description:\n\n",
    pdf:"Analyze the following document. Start with an executive summary, then key points, important dates/numbers, action items and unanswered questions. Document text:\n\n"
  };
  function openSettings(){
    $("providerSelect").value=state.provider;$("modelInput").value=state.model;$("apiKeyInput").value=state.apiKey;
    $("workerInput").value=state.endpoint;$("baseUrlInput").value=state.baseUrl;updateBaseLabel();
    $("settingsStatus").textContent="";$("settingsStatus").className="settings-status";modal.hidden=false;$("apiKeyInput").focus();
  }
  function closeSettings(){modal.hidden=true;}
  function updateBaseLabel(){
    $("baseUrlLabel").innerHTML=state.provider==="custom"?"Provider API base URL <span>(required for custom provider)</span>":"Provider API base URL <span>(optional override)</span>";
  }
  function updateHint(){
    const ready=Boolean(state.apiKey&&state.endpoint);
    $("providerHint").textContent=ready?state.provider.toUpperCase()+" · Session ready":"Add your API key and your own API endpoint";
    document.querySelector(".key-indicator").classList.toggle("ready",ready);$("sendButton").disabled=state.busy;
  }
  function clearConversation(){state.messages=[];$("conversation").replaceChildren();const welcome=document.createElement("div");welcome.className="welcome-message";welcome.id="welcomeMessage";const icon=document.createElement("div");icon.className="welcome-icon";icon.textContent="✳";const title=document.createElement("strong");title.textContent="Your next idea starts here.";const subtitle=document.createElement("span");subtitle.textContent="Choose a suggestion or type a message below.";welcome.append(icon,title,subtitle);$("conversation").append(welcome);}
  function addMessage(role,text,isError=false){
    $("welcomeMessage")?.remove();const item=document.createElement("div");item.className="message "+role+(isError?" error":"");
    const avatar=document.createElement("div");avatar.className="message-avatar";avatar.textContent=role==="user"?"●":"✳";
    const body=document.createElement("div");body.className="message-body";const label=document.createElement("div");
    label.className="message-label";label.textContent=role==="user"?"You":(isError?"Request error":"AI assistant");
    const content=document.createElement("div");content.textContent=text;body.append(label,content);item.append(avatar,body);
    $("conversation").append(item);$("conversation").scrollTop=$("conversation").scrollHeight;return content;
  }
  async function sendMessage(message){
    if(state.busy)return;
    if(message.length>20000){addMessage("assistant","Please keep each message under 20,000 characters.",true);return;}
    if(!state.apiKey||!state.endpoint){openSettings();$("settingsStatus").textContent="Enter your API key and the URL of your own backend."; $("settingsStatus").classList.add("error");return;}
    state.busy=true;updateHint();state.messages.push({role:"user",content:message});addMessage("user",message);const output=addMessage("assistant","Thinking…");
    try{
      const response=await fetch(state.endpoint.replace(/\/$/,"")+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({provider:state.provider,model:state.model.trim(),apiKey:state.apiKey,baseUrl:state.baseUrl.trim(),messages:(()=>{const selected=[];let size=0;for(const item of state.messages.slice(-20).reverse()){const n=item.content.length;if(size+n>45000)continue;selected.unshift(item);size+=n;}return selected;})()})});
      const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Request failed ("+response.status+")");
      const reply=typeof data.reply==="string"&&data.reply.trim()?data.reply:"The provider returned an empty response.";
      output.textContent=reply;state.messages.push({role:"assistant",content:reply});
    }catch(error){state.messages.pop();output.textContent=error.message||"Could not reach your API endpoint.";output.parentElement.parentElement.classList.add("error");}
    finally{state.busy=false;updateHint();}
  }
  function setTool(tool){
    document.querySelectorAll(".nav-item[data-view],.nav-item[data-tool]").forEach(b=>b.classList.toggle("active",b.dataset.view==="chat"&&tool==="chat"||b.dataset.tool===tool));
    const local=$("localTools");local.hidden=tool!=="pdf";$("imageTools").hidden=tool!=="image";
    if(tool==="chat"){ $("localTools").hidden=true;$("imageTools").hidden=true; $("localToolsTitle").textContent="Document tools"; }
    else{
      const names={writing:"Writing assistant",pdf:"PDF & document tools",image:"Image assistant",coding:"Coding assistant",study:"Study tools"};
      $("localToolsTitle").textContent=names[tool]||"AI tools";
      if(tool!=="pdf"){ $("localTools").hidden=true;if(tool==="image"){$("imagePrompt").focus();}else{const p=templates[tool];$("promptInput").value=p||"";$("promptInput").focus();} }
      else $("fileInput").focus();
    }
  }
  $("openSettings").addEventListener("click",openSettings);$("closeSettings").addEventListener("click",closeSettings);
  modal.addEventListener("click",e=>{if(e.target===modal)closeSettings();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)closeSettings();});
  $("providerSelect").addEventListener("change",e=>{state.provider=e.target.value;$("modelInput").value=defaults[state.provider].model;$("baseUrlInput").value="";updateBaseLabel();});
  $("toggleKey").addEventListener("click",()=>{const input=$("apiKeyInput");input.type=input.type==="password"?"text":"password";$("toggleKey").textContent=input.type==="password"?"Show":"Hide";});
  $("clearKey").addEventListener("click",()=>{$("apiKeyInput").value="";state.apiKey="";clearConversation();updateHint();$("settingsStatus").textContent="API key cleared from this page.";});
  $("saveSettings").addEventListener("click",()=>{
    const provider=$("providerSelect").value,key=$("apiKeyInput").value.trim(),endpoint=$("workerInput").value.trim().replace(/\/$/,"");
    const model=$("modelInput").value.trim(),base=$("baseUrlInput").value.trim();
    if(!key)return showError("Enter your API key.");if(!endpoint||!isValidBackendUrl(endpoint))return showError("Enter your own HTTPS backend endpoint, or http://localhost for local testing.");
    if(!model)return showError("Enter a model name.");if(provider==="custom"&&!base)return showError("Enter the provider API base URL.");
    if(base&&!/^https:\/\//i.test(base))return showError("Provider API base URL must start with https://");
    state.provider=provider;state.apiKey=key;state.endpoint=endpoint;state.model=model;state.baseUrl=base;clearConversation();updateHint();
    $("settingsStatus").textContent="Saved for this page session only. Your key is not persisted.";$("settingsStatus").className="settings-status";setTimeout(closeSettings,700);
  });
  function showError(message){$("settingsStatus").textContent=message;$("settingsStatus").className="settings-status error";}
  $("testConnection").addEventListener("click",async()=>{
    const provider=$("providerSelect").value,key=$("apiKeyInput").value.trim();
    const endpoint=$("workerInput").value.trim().replace(/\/$/,"");
    const model=$("modelInput").value.trim(),baseUrl=$("baseUrlInput").value.trim();
    if(!key)return showError("Enter your provider API key first.");
    if(!endpoint||!isValidBackendUrl(endpoint))return showError("Enter your own HTTPS backend endpoint.");
    if(!model)return showError("Enter a model name.");
    if(provider==="custom"&&!baseUrl)return showError("Enter the custom provider base URL.");
    const btn=$("testConnection");btn.disabled=true;$("settingsStatus").className="settings-status";$("settingsStatus").textContent="Testing connection…";
    try{
      const response=await fetch(endpoint+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({provider,model,apiKey:key,baseUrl,messages:[{role:"user",content:"Reply with exactly: connection ok"}]})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Connection failed ("+response.status+").");
      if(typeof data.reply!=="string"||!data.reply.trim())throw new Error("Backend responded, but no AI reply was returned.");
      $("settingsStatus").textContent="Connection successful · "+provider+" · "+model;
    }catch(error){showError(error.message||"Could not connect. Check backend URL, CORS and provider key.");}
    finally{btn.disabled=false;}
  });
  $("chatForm").addEventListener("submit",e=>{e.preventDefault();const value=$("promptInput").value.trim();if(!value)return;$("promptInput").value="";sendMessage(value);});
  document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>{$("promptInput").value=b.dataset.prompt+" ";$("promptInput").focus();}));
  document.querySelectorAll(".tool-chip").forEach(b=>b.addEventListener("click",()=>{$("promptInput").value=b.dataset.template;$("promptInput").focus();}));
  document.querySelectorAll(".nav-item[data-tool]").forEach(b=>b.addEventListener("click",()=>setTool(b.dataset.tool)));
  document.querySelector('.nav-item[data-view="chat"]').addEventListener("click",()=>setTool("chat"));
  $("promptInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("chatForm").requestSubmit();}});
  $("fileInput").addEventListener("change",async e=>{
    const file=e.target.files?.[0];if(!file)return;
    $("fileStatus").textContent="Reading "+file.name+"…";
    try{
      if(file.size>15*1024*1024)throw new Error("File exceeds the 15 MB browser processing limit.");
      let text;
      if(file.type==="application/pdf"||file.name.toLowerCase().endsWith(".pdf")){
        text=await extractPdf(file);
      }else{text=await file.text();}
      $("documentText").value=text;$("fileStatus").textContent="Loaded "+file.name+" · "+text.length.toLocaleString()+" characters. Content remains in this browser until you choose to send it.";
    }catch(err){$("fileStatus").textContent=err.message;}
  });
  async function extractPdf(file){
    const lib=window.pdfjsLib;
    if(!lib)throw new Error("PDF.js is not loaded. Use a text file or paste document text for now.");
    lib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const pdf=await lib.getDocument({data:await file.arrayBuffer()}).promise;let pages=[];
    for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const content=await page.getTextContent();pages.push(content.items.map(x=>x.str).join(" "));}
    return pages.join("\n\n");
  }
  $("copyDocument").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("documentText").value);$("fileStatus").textContent="Document text copied.";}catch{$("fileStatus").textContent="Clipboard access is unavailable in this browser.";}});
  $("visionFile").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith("image/")){$("visionStatus").textContent="Choose a valid image file.";return;}if(file.size>20*1024*1024){$("visionStatus").textContent="Choose an image smaller than 20 MB.";return;}try{const bitmap=await createImageBitmap(file);const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();state.visionData=canvas.toDataURL("image/jpeg",0.82);$("visionPreview").src=state.visionData;$("visionPreview").hidden=false;$("visionStatus").textContent="Image ready · resized to "+canvas.width+" × "+canvas.height+" pixels.";}catch(err){state.visionData="";$("visionStatus").textContent="Could not read this image in the browser.";}});
  $("analyzeImage").addEventListener("click",async()=>{const question=$("visionQuestion").value.trim()||"Describe this image and its important details.";if(!state.visionData){$("visionStatus").textContent="Choose an image first.";return;}if(!state.apiKey||!state.endpoint){openSettings();$("visionStatus").textContent="Configure your own backend and OpenAI API key in API settings.";return;}if(state.provider!=="openai"){$("visionStatus").textContent="Select OpenAI in API settings for image analysis.";return;}const btn=$("analyzeImage");btn.disabled=true;$("visionStatus").textContent="Analyzing image…";try{const res=await fetch(state.endpoint.replace(/\/$/,"")+"/api/vision",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({apiKey:state.apiKey,image:state.visionData,question})});const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"Image analysis failed.");$("visionAnswer").textContent=data.reply||"No analysis returned.";$("visionStatus").textContent="Analysis complete.";}catch(err){$("visionStatus").textContent=err.message||"Image analysis failed.";}finally{btn.disabled=false;}});
  $("generateImage").addEventListener("click",async()=>{const prompt=$("imagePrompt").value.trim();if(!prompt){$("imageStatus").textContent="Enter an image description first.";return;}if(!state.apiKey||!state.endpoint){openSettings();$("imageStatus").textContent="Configure your own backend and OpenAI API key in API settings.";return;}if(state.provider!=="openai"){ $("imageStatus").textContent="Select OpenAI in API settings and use your own OpenAI API key for image generation.";return;}const btn=$("generateImage");btn.disabled=true;$("imageStatus").textContent="Generating… this may take a minute.";$("imageResult").replaceChildren();try{const res=await fetch(state.endpoint.replace(/\/$/,"")+"/api/image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({apiKey:state.apiKey,prompt,size:$("imageSize").value})});const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"Image request failed.");if(!data.image)throw new Error("Provider returned no image data.");const img=document.createElement("img");img.alt="AI-generated image";img.src="data:image/png;base64,"+data.image;img.className="generated-image";const download=document.createElement("a");download.href=img.src;download.download="free-ai-toolkit-image.png";download.textContent="Download generated image";download.className="image-download";$("imageResult").append(img,download);$("imageStatus").textContent="Image generated. It is displayed in this browser session."; }catch(err){$("imageStatus").textContent=err.message||"Image generation failed.";}finally{btn.disabled=false;}});
  $("sendDocument").addEventListener("click",()=>{const text=$("documentText").value.trim();if(!text){$("fileStatus").textContent="Choose a file or paste document text first.";return;}$("localTools").hidden=true;sendMessage(templates.pdf+text.slice(0,19000));});
  updateHint();
})();