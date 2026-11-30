import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const files=execFileSync("git",["ls-files","-z"],{encoding:"utf8"}).split("\0").filter(Boolean);
const checks=[
  ["OpenAI-style secret",/\bsk-(?:proj|live|test)-[A-Za-z0-9_-]{20,}\b/],
  ["long provider secret",/\bsk-[A-Za-z0-9]{32,}\b/],
  ["GitHub token",/\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ["Google API key",/\bAIza[0-9A-Za-z_-]{30,}\b/],
  ["AWS access key",/\bAKIA[0-9A-Z]{16}\b/],
  ["private key block",/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/]
];
let findings=0;
for(const file of files){
  if(file.startsWith(".git/")||file.includes("/node_modules/"))continue;
  let content;
  try{const buffer=readFileSync(file);if(buffer.includes(0))continue;content=buffer.toString("utf8");}catch{continue;}
  for(const [label,pattern] of checks){
    if(pattern.test(content)){console.error("Potential "+label+" in "+file+" (value not printed)");findings++;}
  }
}
if(findings){console.error("Secret scan failed: remove/revoke any real credentials and rescan.");process.exit(1);}
console.log("Secret scan passed: no matching credential patterns in tracked text files.");
