import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";


function showLiveMediaBanner() {
  if (process.stdout.isTTY) console.clear();
  console.log("\x1b[1;32m" + String.raw\` _     _             __  __          _ _        
| |   (_)_   _____  |  \\/  | ___  __| (_) __ _ 
| |   | \\\\ \\\\ / / _ \\\\ | |\\\\/| |/ _ \\\\/ _\` | |/ _\` |
| |___| |\\\\ V /  __/ | |  | |  __/ (_| | | (_| |
|_____|_| \\\\_/ \\\\___| |_|  |_|\\\\___|\\\\__,_|_|\\\\__,_|\` + "\x1b[0m");
  console.log("\x1b[0;91m" + String.raw\` _____       _            _        _                            _            
| ____|_ __ | |_ ___ _ __| |_ __ _(_)_ __  _ __ ___   ___ _ __ | |_ 
|  _| | '_ \\\\| __/ _ \\\\ '__| __/ _\` | | '_ \\\\| '_ \` _ \\\\ / _ \\\\ '_ \\\\| __|
| |___| | | | ||  __/ |  | || (_| | | | | | | | | | | |  __/ | | | |_ 
|_____|_| |_|\\\\__\\\\___|_|   \\\\__\\\\__,_|_|_| |_|_| |_| |_|\\\\___|_| |_|\\\\__|\` + "\x1b[0m");
  console.log("\x1b[0;90mDEVELOPMENT • AUTOMATION • OPEN SOURCE • AI INNOVATION • DIGITAL SOLUTIONS\x1b[0m\n");
}

const PORT=Number(process.env.PORT||8787);
const HOST=process.env.HOST||"127.0.0.1";
const PROJECT_ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const MIME={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".ico":"image/x-icon"};
function isLoopbackHost(host){return host==="localhost"||host==="127.0.0.1"||host==="[::1]";}
function localSameOrigin(origin,hostHeader){try{const u=new URL(origin);return u.protocol==="http:"&&isLoopbackHost(u.hostname)&&u.host===hostHeader;}catch{return false;}}
async function serveStatic(req,res,pathname){
  let decoded;try{decoded=decodeURIComponent(pathname);}catch{return send(res,400,{error:"Invalid URL path"},"");}
  if(decoded.includes("\\")||decoded.split("/").some(part=>part===".."||part.startsWith(".")))return send(res,403,{error:"Forbidden"},"");
  const relative=decoded==="/"?"index.html":decoded.replace(/^\/+/, "");
  if(!(relative==="index.html"||relative.startsWith("assets/")||relative.startsWith("js/")))return send(res,404,{error:"Not found"},"");
  const file=resolve(PROJECT_ROOT,relative);
  if(!file.startsWith(PROJECT_ROOT+sep))return send(res,403,{error:"Forbidden"},"");
  try{const data=await readFile(file);res.writeHead(200,{"Content-Type":MIME[extname(file).toLowerCase()]||"application/octet-stream","Content-Length":data.length,"X-Content-Type-Options":"nosniff","Cache-Control":"no-store"});return req.method==="HEAD"?res.end():res.end(data);}catch{return send(res,404,{error:"Not found"},"");}
}
const ALLOWED_ORIGINS=(process.env.ALLOWED_ORIGIN||"").split(",").map(v=>v.trim()).filter(Boolean);
const JSON_HEADERS={"Content-Type":"application/json; charset=utf-8"};
const providers={
  openai:"https://api.openai.com/v1/chat/completions",
  groq:"https://api.groq.com/openai/v1/chat/completions",
  openrouter:"https://openrouter.ai/api/v1/chat/completions",
  mistral:"https://api.mistral.ai/v1/chat/completions",
  deepseek:"https://api.deepseek.com/chat/completions",
  xai:"https://api.x.ai/v1/chat/completions",
  cerebras:"https://api.cerebras.ai/v1/chat/completions",
  together:"https://api.together.xyz/v1/chat/completions",
  fireworks:"https://api.fireworks.ai/inference/v1/chat/completions",
  perplexity:"https://api.perplexity.ai/chat/completions",
  custom:"https://api.openai.com/v1/chat/completions"
};
function send(res,status,data,origin){
  res.writeHead(status,{...JSON_HEADERS,"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"});
  res.end(JSON.stringify(data));
}
function endpoint(base,fallback,suffix){
  const u=new URL(base||fallback);
  if(u.protocol!=="https:")throw new Error("Only HTTPS provider endpoints are allowed.");
  if(suffix&&!u.pathname.replace(/\/$/,"").endsWith(suffix))u.pathname=u.pathname.replace(/\/$/,"")+suffix;
  return u;
}
async function parseReply(response,provider){
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(String(data?.error?.message||data?.message||"AI provider rejected the request.").slice(0,500));
  if(provider==="anthropic")return(data.content||[]).filter(p=>p.type==="text").map(p=>p.text).join("\n");
  if(provider==="gemini")return(data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("\n");
  return data.choices?.[0]?.message?.content||"";
}
async function generateImage(body){
  const {apiKey,prompt,size="1024x1024"}=body||{};
  if(typeof apiKey!=="string"||apiKey.length<8||apiKey.length>512)throw new Error("A valid OpenAI API key is required.");
  if(typeof prompt!=="string"||!prompt.trim()||prompt.length>4000)throw new Error("Image prompt must be 1–4,000 characters.");
  if(!["1024x1024","1536x1024","1024x1536"].includes(size))throw new Error("Unsupported image size.");
  const response=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+apiKey},body:JSON.stringify({model:"gpt-image-1",prompt:prompt.trim(),size,n:1}),signal:AbortSignal.timeout(120000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(String(data?.error?.message||"Image provider rejected the request.").slice(0,500));
  const image=data?.data?.[0]?.b64_json;
  if(typeof image!=="string"||!image)throw new Error("Image provider returned no image data.");
  return image;
}
async function analyzeImage(body){
  const {apiKey,image,question="Describe this image and its important details."}=body||{};
  if(typeof apiKey!=="string"||apiKey.length<8||apiKey.length>512)throw new Error("A valid OpenAI API key is required.");
  if(typeof image!=="string"||!/^data:image\/(jpeg|png|webp);base64,/.test(image)||image.length>8500000)throw new Error("Invalid image data or image exceeds the 6 MB encoded limit.");
  if(typeof question!=="string"||question.length>4000)throw new Error("Question must be at most 4,000 characters.");
  const response=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+apiKey},body:JSON.stringify({model:"gpt-4o-mini",max_tokens:1200,messages:[{role:"user",content:[{type:"text",text:question||"Describe this image and its important details."},{type:"image_url",image_url:{url:image,detail:"high"}}]}]}),signal:AbortSignal.timeout(90000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(String(data?.error?.message||"Vision provider rejected the request.").slice(0,500));
  const reply=data?.choices?.[0]?.message?.content;
  if(typeof reply!=="string"||!reply.trim())throw new Error("No image analysis returned.");
  return reply;
}
async function chat(body){
  const {provider,model,apiKey,baseUrl}=body||{};
  const messages=Array.isArray(body?.messages)?body.messages:[];
  if(![...Object.keys(providers),"anthropic","gemini"].includes(provider))throw new Error("Unsupported provider.");
  if(typeof apiKey!=="string"||apiKey.length<8||apiKey.length>512)throw new Error("Invalid API key.");
  if(typeof model!=="string"||!model.trim()||model.length>200)throw new Error("Invalid model.");
  if(!messages.length||messages.length>20||messages.some(m=>!["user","assistant"].includes(m.role)||typeof m.content!=="string"||m.content.length>20000))throw new Error("Invalid messages.");
  const headers={"Content-Type":"application/json"};let url,payload;
  if(provider==="anthropic"){
    url=endpoint(baseUrl,"https://api.anthropic.com/v1/messages","/messages");
    headers["x-api-key"]=apiKey;headers["anthropic-version"]="2023-06-01";
    payload={model,max_tokens:2048,messages};
  }else if(provider==="gemini"){
    url=endpoint(baseUrl,"https://generativelanguage.googleapis.com","/v1beta/models/"+encodeURIComponent(model)+":generateContent");
    headers["x-goog-api-key"]=apiKey;
    payload={contents:messages.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}))};
  }else{
    url=endpoint(baseUrl,providers[provider],"/chat/completions");
    headers.Authorization="Bearer "+apiKey;payload={model,messages};
  }
  const response=await fetch(url,{method:"POST",headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(60000)});
  const reply=await parseReply(response,provider);
  if(!reply)throw new Error("Empty AI response. Check model availability.");
  return reply;
}
const server=createServer(async(req,res)=>{
  const origin=req.headers.origin||"";
  const localAllowed=origin&&localSameOrigin(origin,req.headers.host||"");
  const allowed=origin?ALLOWED_ORIGINS.includes("*")||ALLOWED_ORIGINS.includes(origin)||Boolean(localAllowed):true;
  const corsOrigin=ALLOWED_ORIGINS.includes("*")?"*":(allowed?origin:"null");
  if(req.method==="OPTIONS"){res.writeHead(204,{"Access-Control-Allow-Origin":corsOrigin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"});return res.end();}
  const pathname=new URL(req.url,"http://localhost").pathname;
  if(!pathname.startsWith("/api/")&&(req.method==="GET"||req.method==="HEAD"))return serveStatic(req,res,pathname);
  if(!["/api/chat","/api/image","/api/vision"].includes(pathname)){return send(res,404,{error:"Not found"},corsOrigin);}
  if(req.method!=="POST")return send(res,405,{error:"Method not allowed"},corsOrigin);
  if(!allowed)return send(res,403,{error:"Origin not allowed."},corsOrigin);
  let raw="",tooLarge=false;
  req.on("data",chunk=>{if(tooLarge)return;raw+=chunk.toString("utf8");if(Buffer.byteLength(raw,"utf8")>(pathname==="/api/vision"?9000000:60000)){tooLarge=true;raw="";}});
  req.on("end",async()=>{
    if(tooLarge)return send(res,413,{error:pathname==="/api/vision"?"Image request too large (9 MB maximum).":"Request too large (60 KB maximum)."},corsOrigin);
    try{const body=JSON.parse(raw);if(pathname==="/api/image"){const image=await generateImage(body);send(res,200,{image},corsOrigin);}else if(pathname==="/api/vision"){const reply=await analyzeImage(body);send(res,200,{reply},corsOrigin);}else{const reply=await chat(body);send(res,200,{reply},corsOrigin);}}
    catch(error){send(res,400,{error:error.message||"Request failed."},corsOrigin);}
  });
});
showLiveMediaBanner();
server.listen(PORT,HOST,()=>process.stdout.write("Free AI Toolkit local app listening at http://"+HOST+":"+PORT+"\n"));
