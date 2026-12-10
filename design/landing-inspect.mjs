import fs from 'node:fs';
import path from 'node:path';
import {connect,ROOT} from './figcraft-client.mjs';
const file=path.join(ROOT,'Sapa Asia - Product UI v0.1.figcraft');
const c=await connect();
try{
 const out={initial:await c.call('run_command',{command:'doc.list'})};
 out.open=await c.call('open_file',{path:file});
 out.inspect=await c.call('inspect_document',{depth:8,allPages:true});
 for(const filter of ['image.place','component.','variable.','instance.','proto.','page.'])out[filter]=await c.call('list_commands',{filter});
 out.fonts=await c.call('run_command',{command:'text.fonts'});
 const data=fs.readFileSync(file);out.disk={bytes:data.length,header:data.subarray(0,2).toString()};
 fs.writeFileSync(path.join(ROOT,'landing-resume-inspection.json'),JSON.stringify(out,null,2));
 console.log(JSON.stringify({initial:out.initial,opened:out.open,disk:out.disk,name:out.inspect.name,pages:out.inspect.pages.map(p=>({id:p.id,name:p.name,count:p.children?.length??0})),fonts:out.fonts},null,2));
}finally{c.close();}
