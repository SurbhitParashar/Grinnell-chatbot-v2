let assistantBase = '';
let assistantAccess = '';
try { assistantBase=localStorage.getItem('persona-api-base')||'';assistantAccess=sessionStorage.getItem('persona-api-access')||''; } catch { /* Private browsing. */ }
export function connectionSettings() { return {base:assistantBase,hasAccess:!!assistantAccess}; }
export function configureConnection(base, access) {
  if(base) {const u=new URL(base);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1','10.0.2.2'].includes(u.hostname)))throw new Error('Use an HTTPS server URL.');if(u.username||u.password||u.search||u.hash)throw new Error('Enter only the server origin.');base=u.origin;}
  assistantBase=base.replace(/\/$/,'');assistantAccess=access;
  try{localStorage.setItem('persona-api-base',assistantBase);sessionStorage.setItem('persona-api-access',access);}catch{/* Session only. */}
}
export async function assistantHealth() {
  if(window.PERSONA_NATIVE&&!assistantBase) return {configured:false,needsConnection:true};
  const r=await fetch(`${assistantBase}/api/health`,{signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error('Server unavailable');return r.json();
}
export async function askGrinnell(question,history,role,{signal,onStatus=()=>{}}={}) {
  if(window.PERSONA_NATIVE&&!assistantBase)throw new Error('Connect this app to your Persona server using Connection settings.');
  const response=await fetch(`${assistantBase}/api/chat`,{method:'POST',headers:{'Content-Type':'application/json',...(assistantAccess?{Authorization:`Bearer ${assistantAccess}`}:{})},body:JSON.stringify({question,history,role}),signal});
  if(!response.ok){let data;try{data=await response.json();}catch{/* Network error page. */}throw new Error(data?.error||'The assistant is unavailable. Please retry.');}
  const reader=response.body.getReader(),decoder=new TextDecoder();let pending='',answer;
  const processLine=line=>{if(!line.trim())return;const event=JSON.parse(line);if(event.type==='status')onStatus(event.message);if(event.type==='error')throw Object.assign(new Error(event.message),{sources:event.sources||[]});if(event.type==='answer')answer=event.answer;};
  try{while(true){const {value,done}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});let end;while((end=pending.indexOf('\n'))>=0){processLine(pending.slice(0,end));pending=pending.slice(end+1);}}pending+=decoder.decode();if(pending)processLine(pending);}
  finally{await reader.cancel().catch(()=>{});}
  if(!answer)throw new Error('The connection ended before the answer arrived. Please retry.');return answer;
}
