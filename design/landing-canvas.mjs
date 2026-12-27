import fs from 'node:fs';
import path from 'node:path';
import {connect,ROOT} from './figcraft-client.mjs';

const FILE=path.join(ROOT,'Sapa Asia - Product UI v0.1.figcraft');
const OUT=path.join(ROOT,'landing-manifest.json');
const C={sea:'#172238',raised:'#24354C',border:'#697D92',paper:'#F7F1E6',ink:'#202735',muted:'#B8C7D8',amber:'#E8B45B',white:'#FFFDF8',lightMuted:'#566273',error:'#F2B7A8',success:'#B7D7BB'};
const countries={
 'Asia Tengah':['Kazakhstan','Kirgizstan','Tajikistan','Turkmenistan','Uzbekistan'],
 'Asia Timur':['China','Jepang','Korea Selatan','Korea Utara','Mongolia'],
 'Asia Tenggara':['Brunei Darussalam','Filipina','Indonesia','Kamboja','Laos','Malaysia','Myanmar','Singapura','Thailand','Timor-Leste','Vietnam'],
 'Asia Selatan':['Afganistan','Bangladesh','Bhutan','India','Iran','Maladewa','Nepal','Pakistan','Sri Lanka'],
 'Asia Barat':['Arab Saudi','Armenia','Azerbaijan','Bahrain','Georgia','Irak','Israel','Kuwait','Lebanon','Oman','Palestina','Qatar','Siprus','Suriah','Turki','Uni Emirat Arab','Yaman','Yordania']
};
const entries=Object.entries(countries).flatMap(([region,names])=>names.map(name=>({name,region}))).sort((a,b)=>a.name.localeCompare(b.name,'id'));
const c=await connect();
const manifest={title:'Sapa Asia — Product UI v0.1',scope:'Revised landing only',status:'LAYOUT_CHECKPOINT_PENDING_REAL_BLENDER_ASSETS',file:FILE,frames:[],states:[],components:[],assets:[],links:[],countries:entries,tokens:C,fonts:{display:'Playfair Display',body:'Lato'},pages:{},notes:{futureProfile:'Future only: name, region, visual, Mulai ekspedisi; section nav Sekilas · Tempat · Budaya · Frasa · Sumber. Public, preserve intent.',runtime:'No Three.js or application code implemented. Picking, gestures, keyboard focus and search are design contracts, not tested behaviour.'}};
let q=[],seq=0,library=null,libraryCount=0;
const cache=new Map();
const R=k=>({$ref:k});
function cmd(command,params,as){q.push({command,params,...(as?{as}:{})});return as?R(as):null;}
function create(...args){const [type,parent,x,y,width,height,name,props={},text]=args;const k='n'+(++seq);return cmd('node.create',{type,...(parent?{parent}:{}),x,y,width,...(height===null?{}:{height}),name,props,...(text!==undefined?{text}:{})},k);}
function color(v){const k=Object.keys(C).find(k=>C[k]===v);return k?{$var:'Semantic/'+k}:v;}
function frame(...args){const [parent,x,y,w,h,name,fill=C.sea,props={}]=args;return create('frame',parent,x,y,w,h,name,{fill:color(fill),...props});}
function text(...args){
 const [parent,txt,x,y,w,size=16,fill=C.paper,style='Regular',family='Lato']=args;
 return create('text',parent,x,y,w,null,txt.slice(0,70),{fontFamily:family,fontStyle:style,fontSize:size,lineHeight:size>=32?'115%':'150%',fill:color(fill),textAutoResize:'height'},txt);
}
const heading=(p,t,x,y,w,s=48,fill=C.paper)=>text(p,t,x,y,w,s,fill,'Regular','Playfair Display');
const rule=(p,x,y,w,fill=C.border)=>frame(p,x,y,w,1,'Hairline',fill);
function ellipse(...args){const [parent,x,y,w,h,fill,stroke]=args;return create('ellipse',parent,x,y,w,h,'Vector detail',{fill:color(fill),...(stroke?{stroke:color(stroke),strokeWeight:2}:{})});}
function pathLine(...args){const [p,x,y,w,h,svg,stroke=C.paper,weight=2,name='Vector icon']=args;const k='n'+(++seq);return cmd('node.create',{type:'vector',parent:p,x,y,width:w,height:h,path:svg,name,props:{fill:'none',stroke:color(stroke),strokeWeight:weight,strokeCap:'round',strokeJoin:'round'}},k);}
function searchIcon(p,x,y,fill=C.muted){ellipse(p,x,y,16,16,'none',fill);pathLine(p,x+13,y+13,8,8,'M0 0 L8 8',fill,2,'Search magnifier');}
function cross(p,x,y,fill=C.paper){pathLine(p,x,y,12,12,'M0 0 L12 12 M12 0 L0 12',fill,2,'Close icon');}
function compass(p,x,y){ellipse(p,x,y,28,28,'none',C.amber);pathLine(p,x+7,y+7,14,14,'M0 14 L7 0 L14 14 L7 10 Z',C.amber,1.5,'Sapa Asia compass mark');}
function button(...args){
 const [p,label,x,y,w=160,theme='dark',name]=args;
 const ck=w+'/'+theme;
 if(!cache.has(ck)){
  const base=frame(library,24+(libraryCount%4)*352,140+Math.floor(libraryCount/4)*88,w,48,'Button / '+ck,theme==='amber'?C.amber:theme==='paper'?C.paper:C.raised,{cornerRadius:8,stroke:color(theme==='amber'?C.amber:theme==='paper'?C.lightMuted:C.border),strokeWeight:1,layout:'horizontal',padding:[0,12,0,12],mainAlign:'center',crossAlign:'center'});
  const labelNode=create('text',base,0,0,w-24,null,'Label',{fontFamily:'Lato',fontStyle:'Bold',fontSize:16,lineHeight:'150%',fill:color(theme==='amber'||theme==='paper'?C.ink:C.paper),textAlign:'center',sizingH:'fill',textAutoResize:'height'},'Label');
  cmd('component.create',{ids:[base]});cmd('component.addProperty',{id:base,name:'Label',type:'text',layer:labelNode});cache.set(ck,base);libraryCount++;
 }
 const k='n'+(++seq);cmd('instance.create',{component:cache.get(ck),parent:p,x,y},k);cmd('instance.setProperties',{ids:[R(k)],properties:{Label:label}});cmd('node.set',{ids:[R(k)],props:{name:name??label}});return R(k);
}
async function flush(label){
 const result=await c.call('batch',{label,commands:q});const ids={};q.forEach((item,i)=>{if(item.as)ids[item.as]=result[i]?.id??result[i];});q=[];
 for(const [k,v]of cache){if(typeof v==='object'&&ids[v.$ref])cache.set(k,ids[v.$ref]);}
 return ids;
}
function id(ref,ids){if(typeof ref==='number')return ref;const result=ids[ref.$ref];if(typeof result==='number')return result;if(result?.id)return result.id;throw new Error('Unresolved '+ref.$ref);}
async function addPage(name){await c.call('run_command',{command:'page.add',params:{name}});const pages=await c.call('run_command',{command:'page.list'});const page=pages.find(p=>p.name===name);manifest.pages[name]=page.id;return page.id;}
async function save(){const result=await c.call('save_file',{path:FILE});manifest.save=result;fs.writeFileSync(OUT,JSON.stringify(manifest,null,2));return result;}
function nav(p,m){
 const w=m?375:1440;
 frame(p,0,0,w,m?72:88,'Header',C.sea);
 if(m){heading(p,'Sapa Asia',16,22,128,24);button(p,'Cari negara',152,12,120);button(p,'Masuk',284,12,75,'paper');}
 else{compass(p,48,28);heading(p,'Sapa Asia',88,22,240,30);const field=frame(p,504,20,432,48,'Cari negara',C.raised,{stroke:color(C.border),strokeWeight:1,cornerRadius:8});searchIcon(field,16,13);text(field,'Cari negara',48,12,340,16,C.muted);button(p,'Masuk',1264,20,128,'paper');}
 rule(p,m?16:48,m?71:87,m?343:1344,C.raised);
}
function filters(p,m,selected=false){
 const names=m?['Timur','Tenggara','Selatan','Tengah','Barat']:['Asia Timur','Asia Tenggara','Asia Selatan','Asia Tengah','Asia Barat'];
 const locations=m?[[16,200],[132,200],[248,200],[16,256],[132,256]]:names.map((_,i)=>[48+i*144,792]);
 return names.map((n,i)=>button(p,n,...locations[i],m?110:136,selected&&i===1?'amber':'dark','Kawasan / '+n));
}
function mapSlot(p,m,selected){
 const rect=m?(selected?{x:0,y:308,w:375,h:240}:{x:0,y:312,w:375,h:284}):(selected?{x:176,y:232,w:824,h:500}:{x:176,y:192,w:1100,h:596});
 const v=frame(p,rect.x,rect.y,rect.w,rect.h,'Blender atlas slot / '+(selected?'Indonesia focused':'Overview'),C.sea,{clip:true});
 const status=text(v,'Menyiapkan visual relief Blender',m?32:64,rect.h*.46,rect.w-(m?64:128),m?16:20,C.muted);
 return {viewport:v,status,rect,variant:selected?'selected':'overview'};
}
function controls(p,m,selected){
 if(m){button(p,'+',311,352,48);button(p,'−',311,408,48);button(p,'Reset',287,464,72);if(!selected)button(p,'Mode ringan',16,560,144);}
 else{button(p,'+',1328,592,48);button(p,'−',1328,648,48);button(p,'Reset',1288,712,88);button(p,'Mode ringan',1072,792,176);}
}
function nara(p,m,compact){
 if(compact){const b=button(p,'Bantuan Nara',m?16:48,m?704:712,m?184:208);return {button:b,compact:true};}
 const xy=m?{x:16,y:620,w:343,h:144}:{x:48,y:584,w:376,h:168};
 const bubble=frame(p,xy.x,xy.y,xy.w,xy.h,'Nara first greeting',C.paper,{cornerRadius:12});
 const avatar=frame(bubble,12,m?40:56,m?64:80,m?80:96,'Nara / real Blender render pending',C.paper,{clip:true});
 text(avatar,'Nara',0,24,m?64:80,14,C.lightMuted,'Bold');
 text(bubble,'Ketuk negara di peta, atau cari namanya di atas.',m?92:112,16,m?235:248,16,C.ink);
 const dismiss=button(bubble,'Mengerti',m?231:264,m?88:104,m?96:96,'paper','Dismiss Nara greeting');
 return {avatar,dismiss,compact:false};
}
function countryCard(p,m){
 const r=m?{x:0,y:516,w:375,h:296}:{x:1048,y:336,w:344,h:360};
 const card=frame(p,r.x,r.y,r.w,r.h,'Country card / Indonesia',C.paper,{cornerRadius:m?[16,16,0,0]:12});
 if(m)frame(card,160,12,55,4,'Grab handle',C.line??'#B8BFC7',{cornerRadius:2});
 text(card,'Asia Tenggara',24,m?32:24,r.w-104,14,C.lightMuted,'Bold');
 heading(card,'Indonesia',24,m?64:72,r.w-48,m?32:40,C.ink);
 text(card,'Kenali satu frasa dalam konteks perjalanan sehari-hari.',24,m?120:144,r.w-48,16,C.ink);
 const close=frame(card,r.w-60,m?20:16,44,44,'Tutup kartu',C.paper,{cornerRadius:8});cross(close,16,16,C.ink);
 const open=button(card,'Buka profil Indonesia',24,m?216:256,r.w-48,'amber');
 if(!m)text(card,'Contoh materi · Belum ditinjau',24,320,r.w-48,12,C.lightMuted);
 return {card,open,close};
}
function buildLanding(m,view,index){
 const selected=view==='selected',greet=view==='greeting';const w=m?375:1440,h=m?812:900;
 const p=frame(null,index*(w+96),0,w,h,(m?'Mobile':'Desktop')+' / Landing / '+view,C.sea,{clip:true});nav(p,m);
 heading(p,'Jelajahi Asia',m?16:48,m?96:128,m?343:760,m?40:72);
 text(p,'Pilih negara untuk memulai',m?16:52,m?152:224,m?343:700,m?18:20,C.muted);
 const map=mapSlot(p,m,selected);filters(p,m,selected);controls(p,m,selected);
 const help=m&&selected?null:nara(p,m,!greet);
 const card=selected?countryCard(p,m):null;
 if(!selected){text(p,'Tentang peta dan sumber',m?16:48,m?784:864,m?220:400,12,C.muted);if(!m)text(p,'Daftar 48 negara tersedia lewat Cari negara',1008,864,384,12,C.muted);}
 return {root:p,name:(m?'Mobile':'Desktop')+' / '+view,width:w,height:h,map,help,card,m,view};
}
function searchView(m,empty=false,index=0){
 const w=m?375:1440,h=m?812:900,p=frame(null,index*(w+96),1050,w,h,(m?'Mobile':'Desktop')+' / Search / '+(empty?'empty':'48 countries'),C.sea,{clip:true});
 nav(p,m);if(!m){heading(p,'Jelajahi Asia',48,128,760,72);text(p,'Pilih negara untuk memulai',52,224,700,20,C.muted);}
 const panel=frame(p,m?0:360,m?80:120,m?375:720,m?732:712,'On-demand country search',C.paper,{cornerRadius:m?[16,16,0,0]:12});
 heading(panel,'Cari negara',24,24,m?275:600,28,C.ink);const close=frame(panel,m?307:652,16,44,44,'Tutup pencarian',C.paper);cross(close,16,16,C.ink);
 const field=frame(panel,24,80,m?327:672,52,'Search input / labelled',C.white,{cornerRadius:8,stroke:color(C.lightMuted),strokeWeight:1});searchIcon(field,16,16,C.lightMuted);text(field,empty?'Atlantis':'Nama negara atau alias',48,14,m?263:608,16,C.lightMuted);
 text(panel,empty?'0 hasil':'48 negara · Semua tujuan setara',24,152,m?327:672,16,C.lightMuted);
 if(empty){heading(panel,'Negara belum ditemukan',24,224,m?327:672,28,C.ink);text(panel,'Periksa ejaan atau hapus pencarian untuk melihat seluruh daftar.',24,320,m?327:672,18,C.ink);button(panel,'Hapus pencarian',24,464,m?327:672,'amber');}
 else{
  const list=frame(panel,16,200,m?343:688,m?444:440,'All 48 countries / vertical scroll',C.paper,{clip:true,overflow:'vertical'});
  entries.forEach((e,i)=>{const row=frame(list,0,i*64,m?343:688,64,'Country / '+e.name,C.paper);rule(row,8,63,m?327:672,'#C4C8C8');text(row,e.name,8,8,m?327:400,16,C.ink,'Bold');text(row,e.region,8,34,m?327:400,14,C.lightMuted);});
  text(panel,'Gulir daftar. Escape menutup dan mengembalikan fokus.',24,m?664:656,m?327:672,14,C.lightMuted);
 }
 return {root:p,name:(m?'Mobile':'Desktop')+' / Search / '+(empty?'empty':'48 countries'),width:w,height:h,m,close,empty};
}
function stateTile(name,headingText,body,index){
 const p=frame(null,(index%3)*440,Math.floor(index/3)*360,400,320,'Map state / '+name,C.paper,{cornerRadius:8});text(p,name,24,16,352,14,C.lightMuted,'Bold');heading(p,headingText,24,56,352,28,C.ink);text(p,body,24,144,352,16,C.ink);const retry=button(p,name==='Loading'?'Cari negara':'Lihat daftar negara',24,248,352,'amber');
 cmd('component.create',{ids:[p]});return {root:p,name,width:400,height:320,action:retry};
}
async function commit(view,collection='frames'){
 const ids=await flush('Landing '+view.name);const data={...view,id:id(view.root,ids),page:manifest.activePage,nodes:ids};delete data.root;
 if(view.map)data.map={...view.map,viewport:id(view.map.viewport,ids),status:id(view.map.status,ids)};
 if(view.help)data.help={...view.help,...(view.help.avatar?{avatar:id(view.help.avatar,ids)}:{}),...(view.help.button?{button:id(view.help.button,ids)}:{}),...(view.help.dismiss?{dismiss:id(view.help.dismiss,ids)}:{})};
 if(view.card)data.card=Object.fromEntries(Object.entries(view.card).map(([k,v])=>[k,id(v,ids)]));
 if(view.close)data.close=id(view.close,ids);if(view.action)data.action=id(view.action,ids);
 manifest[collection].push(data);await save();process.stdout.write(`CHECKPOINT ${data.name} ${data.id}\n`);return data;
}
try{
 const fileData=fs.readFileSync(FILE);if(fileData.subarray(0,2).toString()!=='PK')throw new Error('Canonical file has no PK header');
 await c.call('open_file',{path:FILE});
 const original=await c.call('inspect_document',{depth:2,allPages:true});manifest.originalPages=original.pages.map(p=>({id:p.id,name:p.name}));
 if(original.pages.some(p=>p.name==='Landing · Desktop'))throw new Error('Landing already exists: inspect checkpoint and use polish/integration instead of regenerating');
 for(const family of ['Playfair Display','Lato']){const fonts=await c.call('run_command',{command:'text.fonts',params:{family}});if(!fonts.length)throw new Error('Required installed font unavailable: '+family);}
 const v=[];for(const name of ['Primitive','Semantic','Component'])v.push({command:'variable.createCollection',params:{name}});
 for(const [name,value]of Object.entries(C)){
  v.push({command:'variable.create',params:{collection:'Primitive',name:'Primitive/'+name,type:'color',value}});
  v.push({command:'variable.create',params:{collection:'Semantic',name:'Semantic/'+name,type:'color',value:{alias:'Primitive/'+name}}});
 }
 for(const [name,value]of Object.entries({space4:4,space8:8,space16:16,space24:24,space32:32,space48:48,touch48:48,radius8:8}))v.push({command:'variable.create',params:{collection:'Component',name:'Component/'+name,type:'number',value}});
 await c.call('batch',{label:'Landing semantic design tokens',commands:v});
 manifest.activePage=await addPage('Landing · Components');
 const lib=frame(null,0,0,1440,2400,'Reusable buttons and semantic tokens',C.paper);heading(lib,'Sapa Asia / Landing system',24,24,1392,40,C.ink);text(lib,'Playfair Display + Lato · 4/8/16/24/32/48 · Button48 · No application code',24,88,1392,18,C.lightMuted);let ids=await flush('Component library foundation');library=id(lib,ids);manifest.library=library;
 await save();
 manifest.activePage=await addPage('Landing · Desktop');
 for(const [i,view]of ['greeting','compact','selected'].entries())await commit(buildLanding(false,view,i));
 for(const empty of [false,true])await commit(searchView(false,empty,empty?1:0));
 manifest.activePage=await addPage('Landing · Mobile');
 for(const [i,view]of ['greeting','compact','selected'].entries())await commit(buildLanding(true,view,i));
 for(const empty of [false,true])await commit(searchView(true,empty,empty?1:0));
 manifest.activePage=await addPage('Landing · States and storyboard');
 const states=[
  ['Loading','Relief sedang dimuat','Cari negara dan seluruh daftar sudah tersedia. Tidak perlu menunggu visual.'],
  ['3D failed','Peta 3D tidak tersedia','Mode ringan aktif. Cari atau pilih negara dari daftar untuk melanjutkan.'],
  ['Partial','Sebagian visual belum siap','Daftar negara tetap lengkap. Profil publik dapat dibuka tanpa visual 3D.'],
  ['Success','Indonesia dipilih','Sorotan → nama negara → kamera fokus singkat → kartu. Satu ketukan tidak langsung pindah halaman.'],
  ['Reduced motion','Pilihan langsung terlihat','Lewati lintasan kamera dan efek skala. Kartu tetap tampil dengan fokus yang jelas.'],
  ['Focus return','Kembali ke pemilih asal','Tutup kartu atau Escape mengembalikan fokus. Jika berasal dari mesh, fokus ke entri negara di daftar.']
 ];
 for(let i=0;i<states.length;i++){const [n,h,b]=states[i];await commit(stateTile(n,h,b,i),'states');}
 const board=frame(null,0,800,1440,1920,'Landing interaction storyboard / implementation contract',C.paper);
 heading(board,'Interaction storyboard',48,48,1344,48,C.ink);
 const rules=[
  '1. Entry: relief Asia is visible in the first viewport. Header only Sapa Asia, Cari negara, Masuk. Hero only Jelajahi Asia + Pilih negara untuk memulai.',
  '2. Search/list is not a permanent desktop sidebar. Open Cari negara on demand, available before WebGL. The clipped scrolling list contains all 48 country rows, including Singapura and Maladewa.',
  '3. Pointer: press → small release = select; movement beyond a tested threshold = drag, do not select on release. Proposed tolerance8 CSSpx, validate with touch and mouse. Pointer cancellation never selects.',
  '4. Picking: Raycaster detects intersected objects; this alone does not distinguish a tap from a drag or solve tiny targets. Use stable country IDs and separate accessible hit areas/pins for small countries.',
  '5. Selection: highlight area → readable country label → camera focus about250ms → country card. No automatic navigation. Reduced motion: no travel, instant selected view.',
  '6. Country card: desktop nonmodal side panel; mobile bottom sheet with visible close. Include name, region, one sentence and Buka profil Indonesia. Close/Escape restores trigger focus.',
  '7. Nara: first greeting has one acknowledgement. Then compact Bantuan Nara button. Reopen for a new control or requested hint, no map/button obstruction, close/mute/reopen. Character uses real original asset, not emoji.',
  '8. Controls: five region filters, mode ringan, zoom+/−, reset. No hover-only actions. Browser/page scroll must not be hijacked. Touch gestures and keyboard require runtime verification.',
  '9. Keyboard: named buttons, visible focus ring, predictable tab order. Search dialog focus to input on open, trap only while modal, Escape/close restore search trigger. Country selection does not trap focus.',
  '10. Asset boundary: this file initially uses explicit loading slots. Final atlas/Nara imagery must come from actual Blender render paths and stored provenance, not a painted fake3D or reused legacy geometry.',
  '11. Future profile only, not built here: name, region, visual, Mulai ekspedisi; nav Sekilas · Tempat · Budaya · Frasa · Sumber. Profile remains public; login preserves country and intent.',
  '12. Evaluation: independent QA later checks375/768/1440, keyboard, first load, no-WebGL, empty search, small countries, tap-vs-drag, reduced motion, no console errors and user comprehension. No runtime PASS claimed.',
  'Sources consulted: https://threejs.org/docs/pages/Controls.html · Raycaster official reference to be checked by implementation lane. No undocumented API proposed.',
  'Design owner: @designer. Content example Indonesia is illustrative, not fact/language reviewed. Final character human review, atlas geopolitical accuracy and licences remain separate gates.'
 ];
 rules.forEach((s,i)=>text(board,s,48,144+i*120,1344,18,C.ink));await flush('Detailed gesture, accessibility and handoff notes');
 manifest.fontCheck=await c.call('run_command',{command:'text.missingFonts'});
 manifest.components=await c.call('run_command',{command:'component.list'});
 await save();
 const inspection=await c.call('inspect_document',{depth:16,allPages:true});fs.writeFileSync(path.join(ROOT,'landing-inspection.json'),JSON.stringify(inspection,null,2));
 fs.mkdirSync(path.join(ROOT,'exports'),{recursive:true});
 for(const f of [...manifest.frames,...manifest.states]){const out=path.join(ROOT,'exports',f.name.replace(/[^a-z0-9]+/gi,'-')+'@2x.png');f.export=await c.call('export',{ids:[f.id],format:'png',scale:2,path:out,includeBoundingBox:true});const b=fs.readFileSync(out);f.export.width=b.readUInt32BE(16);f.export.height=b.readUInt32BE(20);if(f.export.width!==f.width*2||f.export.height!==f.height*2)throw new Error('PNG dimension mismatch '+f.name);process.stdout.write(`EXPORT ${f.name} ${f.export.bytes} ${f.export.width} ${f.export.height}\n`);}
 fs.writeFileSync(OUT,JSON.stringify(manifest,null,2));process.stdout.write(JSON.stringify({save:manifest.save,frames:manifest.frames.length,states:manifest.states.length,fontCheck:manifest.fontCheck,status:manifest.status})+'\n');
}catch(error){fs.writeFileSync(path.join(ROOT,'landing-failure.txt'),error.stack);console.error(error);process.exitCode=1;}finally{c.close();}
