import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = 'C:/Users/raso8/projects/Sapa Asia/design';
export const CLI = 'C:/Users/raso8/Apps/FigCraft/figcraft-0.18.1-windows-x64-portable/figcraft-cli.exe';
export async function connect() {
  const proc = spawn(CLI, ['mcp', '--automation-read-root', 'C:/Users/raso8/projects', '--automation-write-root', ROOT], { stdio: ['pipe','pipe','pipe'] });
  let sequence = 0, buffer = '';
  const pending = new Map();
  proc.stderr.on('data', b => fs.appendFileSync(path.join(ROOT,'transport.log'), b));
  proc.stdout.on('data', b => {
    buffer += b.toString('utf8');
    let at;
    while ((at=buffer.indexOf('\n'))>=0) {
      const line=buffer.slice(0,at).trim(); buffer=buffer.slice(at+1);
      if (!line) continue;
      let response;
      try { response=JSON.parse(line); } catch (error) { console.error('Non-JSON transport:',line.slice(0,160),error.message); continue; }
      if (pending.has(response.id)) {
        const item=pending.get(response.id); clearTimeout(item.timer); pending.delete(response.id);
        if(response.error) item.reject(new Error(JSON.stringify(response.error))); else item.resolve(response.result);
      }
    }
  });
  proc.on('exit', code=>{ for(const item of pending.values()){clearTimeout(item.timer);item.reject(new Error('FigCraft exited '+code));} pending.clear(); });
  const rpc=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++sequence;
    const timer=setTimeout(()=>{pending.delete(id);reject(new Error('Timed out: '+method));},300000);
    pending.set(id,{resolve,reject,timer}); proc.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
  });
  const init=await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'sapa-asia-design',version:'0.1'}});
  proc.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized',params:{}})+'\n');
  const registry=await rpc('tools/list');
  const tools=new Set(registry.tools.map(t=>t.name));
  const call=async(name,args={})=>{
    if(!tools.has(name)) throw new Error('Tool not in runtime registry: '+name);
    const raw=await rpc('tools/call',{name,arguments:args});
    fs.appendFileSync(path.join(ROOT,'mcp-calls.ndjson'),JSON.stringify({time:new Date().toISOString(),name,args,result:raw})+'\n');
    if(raw.isError)throw new Error(JSON.stringify(raw));
    const text=raw.content?.filter(c=>c.type==='text').map(c=>c.text).join('\n');
    if(text){try{return JSON.parse(text);}catch{return {text,raw};}}
    return raw;
  };
  return {init,registry,call,close:()=>proc.stdin.end()};
}
if(process.argv[2]==='preflight'){
 const client=await connect();
 try{
   fs.writeFileSync(path.join(ROOT,'runtime-tools.json'),JSON.stringify(client.registry,null,2));
   const out={init:client.init,tools:client.registry.tools.map(t=>t.name)};
   out.documents=await client.call('run_command',{command:'doc.list'});
   out.inspection=await client.call('inspect_document',{depth:2,outline:true,allPages:true});
   for(const filter of ['file.','page.','variable.','component.','node.','text.','prototype.'])out[filter]=await client.call('list_commands',{filter});
   fs.writeFileSync(path.join(ROOT,'preflight.json'),JSON.stringify(out,null,2));
   console.log(JSON.stringify(out,null,2));
 }finally{client.close();}
}
