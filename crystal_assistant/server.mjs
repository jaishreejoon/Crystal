import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
try {
  const envText = await readFile(path.join(__dirname, '.env'), 'utf8');
  for (const line of envText.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^(['\"])(.*)\1$/, '$2');
  }
} catch {}
const PORT = Number(process.env.PORT || 4173);
const MODEL = process.env.OPENAI_MODEL || 'gpt-6.2-sol';
const VOICE_MODEL = process.env.OPENAI_VOICE_MODEL || 'gpt-realtime-2.1-mini';
const API_KEY = process.env.OPENAI_API_KEY;
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.ico':'image/x-icon' };
let requestTimes = [];

function send(res, status, data, headers={}) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', ...headers });
  res.end(JSON.stringify(data));
}
async function bodyJson(req) {
  let raw='';
  for await (const chunk of req) { raw += chunk; if (raw.length > 160_000) throw new Error('Request is too large.'); }
  return raw ? JSON.parse(raw) : {};
}
function rateLimit() {
  const now=Date.now(); requestTimes=requestTimes.filter(t=>now-t<60_000);
  if(requestTimes.length>=30) return false;
  requestTimes.push(now); return true;
}
async function openai(pathname, payload) {
  const response = await fetch(`https://api.openai.com/v1/${pathname}`, {
    method:'POST', headers:{ Authorization:`Bearer ${API_KEY}`, 'Content-Type':'application/json' }, body:JSON.stringify(payload)
  });
  if(!response.ok) {
    const details = await response.text();
    let message = `AI service returned ${response.status}.`;
    try { const j=JSON.parse(details); message=j.error?.message || message; } catch {}
    throw new Error(message);
  }
  return response;
}

const server = http.createServer(async (req,res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return send(res,200,{ configured:Boolean(API_KEY), model:MODEL, speechConfigured:Boolean(API_KEY), voiceModel:VOICE_MODEL });
  }
  if (req.method === 'POST' && (url.pathname === '/api/chat' || url.pathname === '/api/realtime-token')) {
    if (!rateLimit()) return send(res,429,{error:'A little pause, please. Try again in a minute.'});
    if (!API_KEY) return send(res,503,{error:'Crystal’s AI key is not configured yet. Add OPENAI_API_KEY to your .env file and restart the app.'});
    try {
      const data=await bodyJson(req);
      if (url.pathname === '/api/chat') {
        const messages=Array.isArray(data.messages)?data.messages.slice(-16):[];
        const safeMessages=messages.filter(m=>['user','assistant'].includes(m.role) && typeof m.content==='string').map(m=>({role:m.role,content:m.content.slice(0,5000)}));
        const context={tasks:Array.isArray(data.tasks)?data.tasks.slice(0,80):[],meetings:Array.isArray(data.meetings)?data.meetings.slice(0,80):[],ideas:Array.isArray(data.ideas)?data.ideas.slice(0,40):[]};
        const instructions=`You are Crystal, a warm, loving, emotionally intelligent fairy companion and highly capable personal assistant. Speak like a soft, cheerful magical storyteller: gentle, natural, clear, encouraging, never babyish, never robotic. Use occasional subtle magical imagery, but keep professional work crisp and useful. Address the user warmly without overdoing pet names. Be honest about what you can and cannot do. You can reason about the local tasks, meetings and ideas included in the user's current context, but you cannot edit them, send email, access Gmail, or change a calendar in this version. Never claim an action was completed unless the app confirms it. Ask before consequential actions. Treat the context as private user data and do not reveal it unnecessarily. Current local workspace context (JSON): ${JSON.stringify(context)}`;
        const response=await openai('responses',{model:MODEL,instructions,input:safeMessages,store:false});
        const result=await response.json();
        let reply=result.output_text;
        if(!reply && Array.isArray(result.output)) reply=result.output.flatMap(o=>o.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('\n');
        if(!reply) throw new Error('The AI returned an empty response. Please try again.');
        return send(res,200,{reply,model:MODEL});
      }
      const session={
        type:'realtime',
        model:VOICE_MODEL,
        output_modalities:['audio'],
        instructions:'You are Crystal, a soft, cheerful, magical storyteller. When the user provides text to be read aloud, speak that text exactly as written without adding, omitting, or paraphrasing words. Use a gentle, warm, expressive feminine-sounding delivery, natural pauses, a little wonder, and a calm unhurried pace. Sound human and kind, never robotic or overly theatrical.',
        audio:{output:{voice:'marin',speed:0.92}}
      };
      const response=await openai('realtime/client_secrets',{expires_after:{anchor:'created_at',seconds:600},session});
      const secret=await response.json();
      if(!secret.value) throw new Error('The voice session did not return a temporary client token.');
      return send(res,200,{value:secret.value,expires_at:secret.expires_at,model:VOICE_MODEL});
    } catch(error) { return send(res,500,{error:error.message || 'Something went wrong.'}); }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res,405,{error:'Method not allowed.'});
  let pathname=decodeURIComponent(url.pathname);
  if(pathname==='/' || pathname==='/') pathname='/index.html';
  const target=path.resolve(__dirname,'.'+pathname);
  if(!target.startsWith(__dirname+path.sep) || !existsSync(target)) return send(res,404,{error:'Not found.'});
  const type=mime[path.extname(target)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'});
  if(req.method==='HEAD') return res.end();
  createReadStream(target).pipe(res);
});
server.listen(PORT,'127.0.0.1',()=>console.log(`Crystal is resting at http://localhost:${PORT}`));
