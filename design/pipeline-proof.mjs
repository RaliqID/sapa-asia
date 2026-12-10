import fs from 'node:fs';
import path from 'node:path';
import {connect,ROOT} from './figcraft-client.mjs';
const c=await connect();
try{
 const info={};
 info.new=await c.call('run_command',{command:'file.new',params:{name:'Sapa Asia — Product UI v0.1'}});
 for(const filter of ['instance.','proto','flow.'])info[filter]=await c.call('list_commands',{filter});
 for(const family of ['Literata','Source Sans 3','Georgia','Segoe UI'])info[family]=await c.call('run_command',{command:'text.fonts',params:{family}});
 const b=await c.call('batch',{label:'Pipeline proof: foundations',commands:[
  {command:'page.rename',params:{name:'00 · Foundations'}},
  {command:'node.create',as:'foundation',params:{type:'frame',name:'Foundations / Design contract',width:1440,height:960,props:{fill:'#F7F1E6'}}},
  {command:'node.create',params:{type:'text',parent:{$ref:'foundation'},x:64,y:64,width:1200,text:'Sapa Asia',props:{fontFamily:'Georgia',fontSize:56,fontStyle:'Regular',fill:'#202735'}}},
  {command:'node.create',params:{type:'text',parent:{$ref:'foundation'},x:64,y:160,width:1100,text:'Atlas editorial · Product UI v0.1\nKonsep desain. Konten contoh belum ditinjau.',props:{fontFamily:'Segoe UI',fontSize:20,lineHeight:'150%',fill:'#202735'}}}
 ]});
 info.batch=b;
 info.inspect=await c.call('inspect_document',{depth:4,allPages:true});
 const frame=info.inspect.pages[0].children[0].id;
 info.frame=frame;
 info.save=await c.call('save_file',{path:path.join(ROOT,'Sapa Asia - Product UI v0.1.figcraft')});
 info.export=await c.call('export',{ids:[frame],format:'png',scale:2,path:path.join(ROOT,'pipeline-proof@2x.png')});
 const file=fs.readFileSync(path.join(ROOT,'Sapa Asia - Product UI v0.1.figcraft'));
 const png=fs.readFileSync(path.join(ROOT,'pipeline-proof@2x.png'));
 info.disk={figcraftBytes:file.length,header:file.subarray(0,2).toString(),pngBytes:png.length,width:png.readUInt32BE(16),height:png.readUInt32BE(20)};
 fs.writeFileSync(path.join(ROOT,'pipeline-proof.json'),JSON.stringify(info,null,2));
 console.log(JSON.stringify({new:info.new,batch:b,frame,save:info.save,export:info.export,disk:info.disk},null,2));
}finally{c.close();}
