const JSON_HEADERS={"Content-Type":"application/json; charset=utf-8"};
function corsHeaders(request,env){
  const origin=request.headers.get("Origin")||"";
  const allowed=(env.ALLOWED_ORIGIN||"").split(",").map(v=>v.trim()).filter(Boolean);
  const ok=allowed.includes("*")||allowed.includes(origin);
  return {"Access-Control-Allow-Origin":ok?(allowed.includes("*")?"*":origin):"null","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400","Vary":"Origin"};
}
function json(data,status,cors){return new Response(JSON.stringify(data),{status,headers:{...JSON_HEADERS,...cors}});}
function makeUrl(value,fallback,suffix){
  const url=new URL(value||fallback);
  if(url.protocol!=="https:")throw new Error("Only HTTPS provider endpoints are allowed.");
  if(suffix&&!url.pathname.replace(/\/$/,"").endsWith(suffix))url.pathname=url.pathname.replace(/\/$/,"")+suffix;
  return url;
}
async function getReply(response,provider){
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(String(data?.error?.message||data?.message||"The AI provider rejected the request.").slice(0,500));
  if(provider==="anthropic")return(data.content||[]).filter(p=>p.type==="text").map(p=>p.text).join("\n");
  if(provider==="gemini")return(data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("\n");
  return data.choices?.[0]?.message?.content||"";
}
async function analyzeImage(body){
  const {apiKey,image,question="Describe this image and its important details."}=body||{};
  if(typeof apiKey!=="string"||apiKey.length<8||apiKey.length>512)throw new Error("A valid OpenAI API key is required.");
  if(typeof image!=="string"||!/^data:image\/(jpeg|png|webp);base64,/.test(image)||image.length>8500000)throw new Error("Invalid image data or image exceeds the 6 MB encoded limit.");
  if(typeof question!=="string"||question.length>4000)throw new Error("Question must be at most 4,000 characters.");
  const upstream=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+apiKey},body:JSON.stringify({model:"gpt-4o-mini",max_tokens:1200,messages:[{role:"user",content:[{type:"text",text:question||"Describe this image and its important details."},{type:"image_url",image_url:{url:image,detail:"high"}}]}]}),signal:AbortSignal.timeout(90000)});
  const data=await upstream.json().catch(()=>({}));
  if(!upstream.ok)throw new Error(String(data?.error?.message||"Vision provider rejected the request.").slice(0,500));
  const reply=data?.choices?.[0]?.message?.content;
  if(typeof reply!=="string"||!reply.trim())throw new Error("No image analysis returned.");
  return reply;
}
async function handleChat(body){
  const {provider,model,apiKey,baseUrl}=body||{};
  const messages=Array.isArray(body?.messages)?body.messages:[{role:"user",content:body?.message||""}];
  const supported=["openai","groq","openrouter","gemini","anthropic","custom","mistral","deepseek","xai","cerebras","together","fireworks","perplexity"];
  if(!supported.includes(provider))throw new Error("Unsupported provider.");
  if(typeof apiKey!=="string"||apiKey.length<8||apiKey.length>512)throw new Error("A valid API key is required.");
  if(typeof model!=="string"||!model.trim()||model.length>200)throw new Error("A valid model name is required.");
  if(!messages.length||messages.length>20||messages.some(m=>!["user","assistant"].includes(m.role)||typeof m.content!=="string"||m.content.length>20000))throw new Error("Invalid conversation messages.");
  const headers={"Content-Type":"application/json"};let url,payload;
  if(provider==="anthropic"){
    url=makeUrl(baseUrl,"https://api.anthropic.com/v1/messages","/messages");headers["x-api-key"]=apiKey;headers["anthropic-version"]="2023-06-01";
    payload={model,max_tokens:2048,messages};
  }else if(provider==="gemini"){
    url=makeUrl(baseUrl,"https://generativelanguage.googleapis.com","/v1beta/models/"+encodeURIComponent(model)+":generateContent");
    headers["x-goog-api-key"]=apiKey;payload={contents:messages.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}))};
  }else{
    const endpoints={
      openai:"https://api.openai.com/v1/chat/completions",groq:"https://api.groq.com/openai/v1/chat/completions",
      openrouter:"https://openrouter.ai/api/v1/chat/completions",mistral:"https://api.mistral.ai/v1/chat/completions",
      deepseek:"https://api.deepseek.com/chat/completions",xai:"https://api.x.ai/v1/chat/completions",
      cerebras:"https://api.cerebras.ai/v1/chat/completions",together:"https://api.together.xyz/v1/chat/completions",
      fireworks:"https://api.fireworks.ai/inference/v1/chat/completions",perplexity:"https://api.perplexity.ai/chat/completions",
      custom:"https://api.openai.com/v1/chat/completions"
    };
    url=makeUrl(baseUrl,endpoints[provider],"/chat/completions");headers.Authorization="Bearer "+apiKey;
    payload={model,messages};
  }
  const response=await fetch(url.toString(),{method:"POST",headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(60000)});
  const reply=await getReply(response,provider);
  if(!reply)throw new Error("No text response. Check your model and provider account.");
  return reply;
}
export default{
  async fetch(request,env){
    const cors=corsHeaders(request,env);
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
    const url=new URL(request.url);
    if(!["/api/chat","/api/image","/api/vision"].includes(url.pathname))return json({error:"Not found"},404,cors);
    if(request.method!=="POST")return json({error:"Method not allowed"},405,cors);
    const origin=request.headers.get("Origin")||"",allowed=(env.ALLOWED_ORIGIN||"").split(",").map(v=>v.trim()).filter(Boolean);
    if(origin&&!allowed.includes("*")&&!allowed.includes(origin))return json({error:"Origin not allowed."},403,cors);
    try{
      const raw=await request.text();
      if(new TextEncoder().encode(raw).byteLength>(url.pathname==="/api/vision"?9000000:60000))return json({error:url.pathname==="/api/vision"?"Image request too large (9 MB maximum).":"Request too large (60 KB maximum)."},413,cors);
      const body=JSON.parse(raw);
      if(url.pathname==="/api/vision"){return json({reply:await analyzeImage(body)},200,cors);}\n      if(url.pathname==="/api/image"){
        if(typeof body.apiKey!=="string"||body.apiKey.length<8||body.apiKey.length>512)throw new Error("A valid OpenAI API key is required.");
        if(typeof body.prompt!=="string"||!body.prompt.trim()||body.prompt.length>4000)throw new Error("Image prompt must be 1–4,000 characters.");
        const size=body.size||"1024x1024";
        if(!["1024x1024","1536x1024","1024x1536"].includes(size))throw new Error("Unsupported image size.");
        const upstream=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+body.apiKey},body:JSON.stringify({model:"gpt-image-1",prompt:body.prompt.trim(),size,n:1}),signal:AbortSignal.timeout(120000)});
        const data=await upstream.json().catch(()=>({}));
        if(!upstream.ok)throw new Error(String(data?.error?.message||"Image provider rejected the request.").slice(0,500));
        const image=data?.data?.[0]?.b64_json;
        if(typeof image!=="string"||!image)throw new Error("Image provider returned no image data.");
        return json({image},200,cors);
      }
      return json({reply:await handleChat(body)},200,cors);
    }catch(error){return json({error:error.message||"Request failed."},400,cors);}
  }
};
