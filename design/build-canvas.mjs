import fs from 'node:fs';
import path from 'node:path';
import {connect,ROOT} from './figcraft-client.mjs';

const FILE=path.join(ROOT,'Sapa Asia - Product UI v0.1.figcraft');
const C={sea:'#172238',raised:'#22334B',land:'#526D78',contour:'#78919A',amber:'#E8B45B',paper:'#F7F1E6',white:'#FFFDF8',ink:'#202735',muted:'#566273',line:'#C5C9CC',light:'#D5DFE8',success:'#245B48',danger:'#983C35',soft:'#E7EADF'};
const FONT={display:'Georgia',body:'Segoe UI'};
const catalog={
 'Asia Tengah':['Kazakhstan','Kirgizstan','Tajikistan','Turkmenistan','Uzbekistan'],
 'Asia Timur':['China','Jepang','Korea Selatan','Korea Utara','Mongolia'],
 'Asia Tenggara':['Brunei Darussalam','Filipina','Indonesia','Kamboja','Laos','Malaysia','Myanmar','Singapura','Thailand','Timor-Leste','Vietnam'],
 'Asia Selatan':['Afganistan','Bangladesh','Bhutan','India','Iran','Maladewa','Nepal','Pakistan','Sri Lanka'],
 'Asia Barat':['Arab Saudi','Armenia','Azerbaijan','Bahrain','Georgia','Irak','Israel','Kuwait','Lebanon','Oman','Palestina','Qatar','Siprus','Suriah','Turki','Uni Emirat Arab','Yaman','Yordania']
};
const c=await connect();
let commands=[],counter=0,current=null;
let reuseButtons=false;
const buttonCache=new Map(),buttonLabels=new Map();
const manifest={title:'Sapa Asia — Product UI v0.1',file:FILE,mode:'headless isolated',mainFrames:[],states:[],components:{},pages:{},tokens:C,fonts:FONT,assets:{map:'Original editable 2D illustrative sketch, not production geometry or 3D',nara:'Original vector concept, pending illustrator/human review',content:'Indonesia illustrative, unverified draft; no reviewed-content claim'},links:[]};
const ref=name=>({$ref:name});
const add=(command,params,as)=>{commands.push({command,params,...(as?{as}:{})});return as?ref(as):null;};
const key=p=>p+'_'+(++counter);
function node(...args){const [type,parent,x,y,w,h,name,props={},text]=args;const k=key(type);add('node.create',{type,...(parent?{parent}:{}),x,y,width:w,...(h!==null?{height:h}:{}),name,...(text!==undefined?{text}:{}),props},k);return ref(k);}
function box(...args){const [p,x,y,w,h,fill=C.white,radius=0,stroke]=args;return node('frame',p,x,y,w,h,'Surface',{fill:paint(fill),cornerRadius:radius,...(stroke?{stroke:paint(stroke),strokeWeight:1}:{})});}
function paint(color){const entry=Object.entries(C).find(([,v])=>v===color);return entry?{$var:'Semantic/'+entry[0]}:color;}
function txt(...args){const [p,text,x,y,w,size=16,color=C.ink,style='Regular',family=FONT.body]=args;return node('text',p,x,y,w,null,text.slice(0,65),{fontFamily:family,fontStyle:style,fontSize:size,lineHeight:size>=32?'120%':'150%',fill:paint(color),textAutoResize:'height'},text);}
const title=(p,text,x,y,w,size=40,color=C.ink)=>txt(p,text,x,y,w,size,color,'Regular',FONT.display);
function line(p,x,y,w,color=C.line){return box(p,x,y,w,1,color);}
function ellipse(...args){const [p,x,y,w,h,fill,stroke]=args;return node('ellipse',p,x,y,w,h,'Vector detail',{fill:paint(fill),...(stroke?{stroke:paint(stroke),strokeWeight:2}:{})});}
function poly(p,points,fill,stroke,weight=1,name='Original vector'){
 const xs=points.map(v=>v[0]),ys=points.map(v=>v[1]);const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 const k=key('vector');add('node.create',{type:'vector',parent:p,x,y,width:Math.max(w,1),height:Math.max(h,1),name,path:'M'+points.map(v=>`${v[0]-x} ${v[1]-y}`).join(' L')+' Z',props:{fill:paint(fill),...(stroke?{stroke:paint(stroke),strokeWeight:weight}:{})}},k);return ref(k);
}
function strokePath(p,points,color,weight=1,name='Contour'){
 const xs=points.map(v=>v[0]),ys=points.map(v=>v[1]);const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 const k=key('path'); add('node.create',{type:'vector',parent:p,x,y,width:Math.max(w,1),height:Math.max(h,1),name,path:'M'+points.map(v=>`${v[0]-x} ${v[1]-y}`).join(' L'),props:{fill:'none',stroke:paint(color),strokeWeight:weight}},k);return ref(k);
}
function button(...args){
 const [p,label,x,y,w=240,variant='primary',actionName]=args;
 if(reuseButtons){
  const cacheKey=w+'/'+variant;
  if(!buttonCache.has(cacheKey)){
   reuseButtons=false;const main=button(1,'Label',0,1600+buttonCache.size*80,w,variant);reuseButtons=true;
   add('node.set',{ids:[main],props:{name:'Button / Width='+w+', Style='+variant}});
   add('component.create',{ids:[main]});
   add('component.addProperty',{id:main,name:'Label',type:'text',layer:buttonLabels.get(main.$ref)});
   buttonCache.set(cacheKey,{ref:main});
  }
  const instance=key('buttonInstance');add('instance.create',{component:buttonCache.get(cacheKey).ref,parent:p,x,y},instance);
  add('instance.setProperties',{ids:[ref(instance)],properties:{Label:label}});
  add('node.set',{ids:[ref(instance)],props:{name:actionName||label}});
  return ref(instance);
 }
 const bg=variant==='primary'?C.amber:variant==='dark'?C.sea:variant==='disabled'?C.line:C.white;
 const fg=variant==='dark'?C.paper:variant==='disabled'?C.muted:C.ink;
 const b=node('frame',p,x,y,w,48,actionName||label,{fill:paint(bg),cornerRadius:8,stroke:paint(variant==='secondary'?C.muted:bg),strokeWeight:1,layout:'horizontal',padding:[0,16,0,16],gap:8,mainAlign:'center',crossAlign:'center'});
 const labelNode=node('text',b,0,0,Math.max(w-32,1),null,'Label',{fontFamily:FONT.body,fontStyle:'Semibold',fontSize:16,lineHeight:'150%',fill:paint(fg),textAlign:'center',sizingH:'fill',textAutoResize:'height'},label);
 buttonLabels.set(b.$ref,labelNode);
 return b;
}
function small(p,label,x,y,w=160,dark=false){return button(p,label,x,y,w,dark?'dark':'secondary');}
function header(p,m,active='Ekspedisi',publicView=false){
 const w=m?375:1440;box(p,0,0,w,m?72:88,C.sea);
 title(p,'Sapa Asia',m?16:48,m?20:24,m?200:250,m?25:30,C.paper);
 if(m)small(p,publicView?'Masuk':'Peta',279,12,80,true);
 else{txt(p,publicView?'Jelajahi':'Ekspedisi',780,32,140,16,C.paper,'Semibold');txt(p,publicView?'Tentang peta':'Paspor',956,32,160,16,C.paper);small(p,publicView?'Masuk':'Akun',1232,20,160,true);}
}
function nav(p,h,active='Ekspedisi'){
 box(p,0,h-80,375,80,C.sea);
 ['Ekspedisi','Paspor','Akun'].forEach((name,i)=>{if(name===active)box(p,i*125+16,h-80,93,3,C.amber);txt(p,name,i*125+8,h-53,109,16,name===active?C.amber:C.paper,name===active?'Semibold':'Regular');});
}
function footer(p,m,h,privateView=false){
 if(privateView&&m){nav(p,h);return;}
 line(p,m?16:48,h-72,m?343:1344,m?C.line:'#BAC1C7');
 txt(p,'Sapa Asia · Konsep desain v0.1',m?16:48,h-52,m?343:600,14,C.muted);
 if(!m)txt(p,'Tentang peta dan sumber',1110,h-52,280,14,C.muted);
}
function demo(p,m,y){txt(p,'Contoh Indonesia · Materi ilustratif, belum ditinjau',m?16:64,y,m?343:900,14,C.muted);}
function sectionLabel(p,text,x,y,w=500){txt(p,text,x,y,w,14,C.muted,'Semibold');}
function field(p,label,x,y,w,text){txt(p,label,x,y,w,16,C.ink,'Semibold');const f=box(p,x,y+32,w,52,C.white,8,C.muted);txt(f,text,16,12,w-32,16,C.muted);return f;}
function note(...args){const [p,heading,body,x,y,w=343,color=C.sea]=args;const n=box(p,x,y,w,148,C.soft,8);txt(n,heading,16,16,w-32,18,color,'Semibold');txt(n,body,16,52,w-32,16,C.ink);return n;}
function stageRail(p,m,selected=0){
 const names=['Jurnal','Latihan','Dialog','Misi'];
 if(m){names.forEach((n,i)=>{const x=16+i*87;box(p,x,130,82,44,i===selected?C.sea:C.soft,4);txt(p,n,x+8,140,70,14,i===selected?C.paper:C.ink,i===selected?'Semibold':'Regular');});}
 else{names.forEach((n,i)=>{const x=64+i*184;box(p,x,120,168,48,i===selected?C.sea:C.soft,6);txt(p,n,x+16,132,140,16,i===selected?C.paper:C.ink,i===selected?'Semibold':'Regular');});}
}
function help(p,x,y,w,m=false){const n=box(p,x,y,w,m?208:192,C.soft,8);txt(n,'Nara · Bantuan',16,16,w-32,16,C.ink,'Semibold');txt(n,'Petunjuk inti tetap ada di layar.\nKamu bisa mencoba lagi tanpa penalti.',16,52,w-32,16,C.ink);txt(n,'Tutup tips   ·   Bisukan tips',16,m?152:140,w-32,14,C.muted);return n;}
function map(p,x,y,w,h){
 const f=box(p,x,y,w,h,C.sea,12);const s=w/700,t=h/520;
 for(let i=1;i<5;i++)strokePath(f,[[0,i*h/5],[w,i*h/5]],'#2B4058',1,'Latitude illustration');
 for(let i=1;i<7;i++)strokePath(f,[[i*w/7,0],[i*w/7,h]],'#2B4058',1,'Longitude illustration');
 const base=[[42,150],[85,105],[126,113],[152,80],[208,78],[239,46],[306,62],[348,34],[395,55],[447,43],[498,66],[548,64],[596,106],[646,121],[627,157],[589,171],[610,202],[574,218],[546,250],[518,248],[498,276],[469,266],[457,306],[432,288],[409,326],[398,354],[371,337],[362,293],[339,270],[307,284],[291,324],[266,296],[250,260],[217,242],[192,246],[163,213],[128,222],[109,184],[69,182]];
 const scale=pts=>pts.map(([a,b])=>[a*s,b*t]);
 poly(f,scale(base),C.land,C.contour,1.5,'Asia / illustrative editable mainland');
 for(let j=0;j<4;j++){
 const q=base.map(([a,b])=>[(a-340)*(1-j*.12)+340,(b-200)*(1-j*.12)+200]);
 strokePath(f,scale([...q,q[0]]),j===0?C.contour:'#8CA2A7',1,'Topographic contour / illustrative');
 }
 poly(f,scale([[366,348],[386,368],[402,375],[416,396],[404,407],[388,386],[371,378]]),C.land,C.contour,1,'Peninsula sketch');
 poly(f,scale([[431,351],[452,339],[468,358],[459,392],[440,387]]),C.land,C.contour,1,'Island sketch');
 poly(f,scale([[368,402],[389,416],[405,432],[395,440],[374,427],[355,411]]),C.amber,C.amber,1,'Indonesia selection sketch');
 poly(f,scale([[408,443],[457,446],[481,453],[469,461],[422,455]]),C.amber,C.amber,1,'Indonesia island sketch');
 poly(f,scale([[476,421],[485,401],[497,420],[514,423],[500,434],[485,430],[488,447],[478,445]]),C.amber,C.amber,1,'Indonesia island sketch');
 poly(f,scale([[540,433],[577,431],[596,444],[574,455],[545,450]]),C.amber,C.amber,1,'Indonesia island sketch');
 poly(f,scale([[569,218],[580,204],[590,194],[589,211],[579,228]]),C.land,C.contour,1,'Japan sketch');
 ellipse(f,455*s,439*t,12,12,C.paper,C.amber);
 txt(f,'Indonesia',Math.min(w-140,462*s),Math.min(h-80,464*t),130,mobileSize(w,14,16),C.paper,'Semibold');
 txt(f,'Sketsa 2D ilustratif. Bukan peta batas atau relief final.',16,h-44,w-32,12,C.light);
 return f;
}
const mobileSize=(w,a,b)=>w<400?a:b;
function scene(p,x,y,w,h){
 const f=box(p,x,y,w,h,'#E5E8DF',8);const sx=w/600,sy=h/300;const q=pts=>pts.map(([a,b])=>[a*sx,b*sy]);
 ellipse(f,470*sx,30*sy,48*sx,48*sy,C.amber);
 poly(f,q([[0,190],[110,124],[215,168],[309,104],[414,154],[520,119],[600,170],[600,300],[0,300]]),'#BAC6BD');
 box(f,0,212*sy,w,88*sy,'#A7B9AF');
 for(const [a,b]of [[70,158],[280,140],[460,163]]){
  box(f,a*sx,(b+44)*sy,100*sx,60*sy,C.paper);
  poly(f,q([[a-12,b+44],[a+50,b],[a+112,b+44]]),C.sea);
  box(f,(a+44)*sx,(b+58)*sy,16*sx,46*sy,C.land);
 }
 strokePath(f,q([[140,300],[275,246],[380,266],[520,230]]),C.paper,10,'Walking route');
 txt(f,'Ilustrasi konteks · konsep orisinal',16,h-32,w-32,12,C.ink);
 return f;
}
function nara(p,x,y,pose='wave',scale=1){
 const w=160*scale,h=200*scale;const f=box(p,x,y,w,h,'none');const a=v=>v*scale;
 const P=pts=>pts.map(([px,py])=>[a(px),a(py)]);
 ellipse(f,a(36),a(25),a(88),a(92),'#D0A182');
 poly(f,P([[36,74],[33,48],[45,19],[74,10],[108,22],[125,48],[122,78],[108,51],[91,45],[73,61],[59,49],[45,80]]),'#322F36',null,1,'Nara / original swept hair');
 ellipse(f,a(49),a(68),a(7),a(10),C.ink);ellipse(f,a(94),a(68),a(7),a(10),C.ink);
 strokePath(f,P([[68,90],[78,94],[89,89]]),C.ink,a(2),'Nara smile');
 poly(f,P([[52,110],[108,110],[128,178],[32,178]]),C.land,C.sea,1,'Nara expedition jacket');
 poly(f,P([[51,110],[80,127],[108,110],[99,136],[78,139]]),C.amber,null,1,'Nara amber scarf');
 box(f,a(48),a(177),a(22),a(23),C.sea,3);box(f,a(91),a(177),a(22),a(23),C.sea,3);
 if(pose==='wave'||pose==='celebrate'){
  strokePath(f,P([[51,121],[26,102],[17,64]]),'#D0A182',a(14),'Nara raised arm');ellipse(f,a(8),a(49),a(20),a(25),'#D0A182');
 }else strokePath(f,P([[51,121],[24,150],[12,130]]),'#D0A182',a(14),'Nara guiding arm');
 if(pose==='point'){
  strokePath(f,P([[107,123],[135,120],[150,94]]),'#D0A182',a(14),'Nara pointing arm');ellipse(f,a(140),a(80),a(16),a(24),'#D0A182');
 }else if(pose==='celebrate'){
  strokePath(f,P([[108,120],[137,98],[146,64]]),'#D0A182',a(14),'Nara celebrating arm');ellipse(f,a(136),a(49),a(20),a(25),'#D0A182');
 }else strokePath(f,P([[110,123],[133,160]]),'#D0A182',a(14),'Nara resting arm');
 ellipse(f,a(72),a(144),a(16),a(16),C.amber,C.paper);
 return f;
}
async function flush(label){const r=await c.call('batch',{label,commands});const mapping={};commands.forEach((cmd,i)=>{if(cmd.as)mapping[cmd.as]=r[i]?.id??r[i];});for(const entry of buttonCache.values()){if(typeof entry.ref==='object'&&mapping[entry.ref.$ref])entry.ref=mapping[entry.ref.$ref];}commands=[];return mapping;}
function idOf(r,mapping){if(typeof r==='number')return r;const value=mapping[r.$ref];if(typeof value==='number')return value;if(value?.id)return value.id;throw new Error('Missing reference '+r.$ref);}
async function page(name){const r=await c.call('run_command',{command:'page.add',params:{name}});const pages=await c.call('run_command',{command:'page.list'});const found=pages.find(p=>p.name===name);manifest.pages[name]=found?.id;return r;}
function rootFrame(name,m,height,index){const w=m?375:1440;const x=m?(index%4)*455:(index%3)*1520;const y=Math.floor(index/(m?4:3))*(m?5000:3000);const f=box(null,x,y,w,height,C.paper);add('node.set',{ids:[f],props:{name,description:'Design concept. Indonesia content illustrative and unverified; no production assets or real account data.'}});current={name,m,w,height,ref:f};return f;}
async function finish(kind='main'){
 const mapIds=await flush('Design '+current.name);const frame=idOf(current.ref,mapIds);
 const data={name:current.name,id:frame,width:current.w,height:current.height,page:manifest.pages[current.m?'02 · Mobile':'01 · Desktop'],nodes:mapIds};
 (kind==='main'?manifest.mainFrames:manifest.states).push(data);
 process.stdout.write(`FRAME ${data.name} ${frame} ${data.width}x${data.height}\n`);
 await c.call('save_file',{path:FILE});
 return data;
}
function home(m,index){
 const h=m?1472:1000,p=rootFrame('01 Home / selected Indonesia '+(m?'Mobile':'Desktop'),m,h,index);header(p,m,'',true);
 if(m){
  title(p,'Jelajahi Asia',16,104,343,38);txt(p,'Pilih negara untuk memulai',16,160,343,18,C.muted);
  field(p,'Cari negara',16,208,343,'Indonesia');small(p,'Lihat daftar 48 negara',16,312,343);
  txt(p,'Kawasan',16,384,343,14,C.muted,'Semibold');
  ['Timur','Tenggara','Selatan','Tengah','Barat'].forEach((n,i)=>small(p,n,16+(i%3)*116,416+Math.floor(i/3)*56,110,i===1));
  map(p,16,552,343,320);small(p,'Mode ringan',16,896,151);small(p,'+',183,896,48);small(p,'−',239,896,48);small(p,'Reset',295,896,64);
  const card=box(p,0,976,375,384,C.white,16);box(card,160,12,55,4,C.line,2);small(card,'Tutup',279,32,80);
  txt(card,'Asia Tenggara',24,40,240,14,C.muted);title(card,'Indonesia',24,80,327,36);
  txt(card,'Kenali frasa sehari-hari dalam satu konteks perjalanan.',24,144,327,18,C.ink);
  button(card,'Buka profil Indonesia',24,248,327);txt(card,'Kembali ke pilihan negara setelah ditutup.',24,320,327,14,C.muted);
  footer(p,m,h);
 }else{
  title(p,'Jelajahi Asia',368,128,800,64);txt(p,'Pilih negara untuk memulai',372,216,800,20,C.muted);
  field(p,'Cari negara',48,136,272,'Indonesia');
  txt(p,'Daftar negara',48,272,272,18,C.ink,'Semibold');
  ['Indonesia','Jepang','India','Kazakhstan','Palestina','Singapura'].forEach((n,i)=>{box(p,48,320+i*64,272,56,i===0?C.sea:C.white,6);txt(p,n,64,334+i*64,240,16,i===0?C.paper:C.ink);});
  small(p,'Lihat semua 48 negara',48,736,272);
  ['Timur','Tenggara','Selatan','Tengah','Barat'].forEach((n,i)=>small(p,n,368+i*128,272,120,i===1));
  map(p,352,344,704,552);
  const card=box(p,1080,344,312,400,C.white,12);txt(card,'Asia Tenggara',24,24,250,14,C.muted);title(card,'Indonesia',24,64,264,36);
  txt(card,'Kenali frasa sehari-hari dalam satu konteks perjalanan.',24,136,264,18,C.ink);button(card,'Buka profil Indonesia',24,248,264);small(card,'Tutup kartu',24,320,264);
  small(p,'Mode ringan',1080,776,160);small(p,'+',1256,776,56);small(p,'−',1320,776,56);small(p,'Reset pandangan',1080,840,296);
  footer(p,m,h);
 }
 return p;
}
function profile(m,index){
 const h=m?2032:1536,p=rootFrame('02 Public profile '+(m?'Mobile':'Desktop'),m,h,index);header(p,m,'',true);
 const x=m?16:96,w=m?343:784;
 txt(p,'Kembali ke peta · Indonesia terpilih',x,m?96:120,w,14,C.muted);sectionLabel(p,'Asia Tenggara',x,m?144:176,w);
 title(p,'Indonesia',x,m?176:208,w,m?48:72);demo(p,m,m?248:304);
 const y=m?312:376;
 title(p,'Lokasi',x,y,w,28);txt(p,'Negara kepulauan di Asia Tenggara. Ekspedisi contoh ini memakai bahasa Indonesia dalam situasi bertanya arah.',x,y+48,w,18,C.ink);
 title(p,'Budaya dalam konteks',x,m?488:536,w,28);txt(p,'Skenario: bertanya arah kepada orang yang belum dikenal. Kita mencoba pembuka percakapan yang sopan, bukan aturan untuk semua situasi di Indonesia.',x,m?536:584,w,18,C.ink);
 title(p,'Frasa pertama',x,m?760:720,w,28);title(p,'“Permisi, di mana pasar?”',x,m?808:768,w,m?28:36);txt(p,'Bahasa Indonesia · Pembuka untuk bertanya arah.',x,m?904:832,w,16,C.muted);
 small(p,'Putar contoh',x,m?976:888,m?343:240);
 title(p,'Gambaran situasi',x,m?1064:984,w,28);scene(p,x,m?1120:1040,w,m?232:280);
 title(p,'Sumber dan rincian',x,m?1416:1360,w,26);txt(p,'Buka sumber materi dan kredit aset',x,m?1472:1412,w,16,C.muted);
 if(m){txt(p,'Materi dan ilustrasi contoh menunggu peninjauan fakta, bahasa, dan sumber. Tidak ada kredit final yang diklaim.',16,1520,343,16,C.muted);button(p,'Mulai ekspedisi',16,1680,343);small(p,'Bagikan profil',16,1744,343);txt(p,'URL langsung: /negara/indonesia',16,1816,343,14,C.muted);}
 else{
  const side=box(p,976,376,368,480,C.white,8);title(side,'Mulai dari satu\npercakapan.',24,32,320,32);txt(side,'Jurnal, latihan, dialog, lalu misi.\nMasuk untuk menyimpan progres.',24,152,320,18,C.ink);button(side,'Mulai ekspedisi',24,256,320);small(side,'Bagikan profil',24,320,320);txt(side,'/negara/indonesia',24,400,320,14,C.muted);
  note(p,'Status materi contoh','Belum ditinjau. Sumber fakta, audio, dan kredit visual final diisi setelah aset tersedia.',976,888,368);
 }
 footer(p,m,h);return p;
}
function dashboard(m,index){
 const h=m?1248:1080,p=rootFrame('03 Dashboard / fresh demo '+(m?'Mobile':'Desktop'),m,h,index);header(p,m);
 const x=m?16:80,w=m?343:848;sectionLabel(p,'Pos Ekspedisi',x,m?104:128,w);title(p,'Mau ke mana hari ini?',x,m?144:176,w,m?36:52);
 txt(p,'Pilih negara. Semua tujuan terbuka dari level awal.',x,m?248:256,w,18,C.muted);
 const card=box(p,x,m?344:336,w,m?224:200,C.sea,12);title(card,'Pilih negara',24,24,w-48,32,C.paper);txt(card,'Demo baru · Progres sesi ini privat.',24,80,w-48,16,C.light);button(card,'Jelajahi peta',24,m?144:128,m?295:272);
 const start=m?624:592;title(p,'Langkah ekspedisimu',x,start,w,28);
 const steps=[['Jurnal','3 bab · +20 XP'],['Latihan','3 soal · +25 XP'],['Dialog','2 langkah · +20 XP'],['Misi','3 titik · +35 XP']];
 steps.forEach(([n,b],i)=>{const y=start+64+i*88;line(p,x,y,w);txt(p,n,x+8,y+16,m?136:264,20,C.ink,'Semibold');txt(p,b,x+(m?160:320),y+20,m?175:400,16,C.muted);});
 if(m){txt(p,'Level 1 · Penjelajah Baru · 0 XP',16,1072,343,16,C.ink,'Semibold');txt(p,'Paspor 0/48 · Semua negara dapat dipilih',16,1112,343,14,C.muted);}
 else{const s=box(p,1008,336,352,392,C.white,8);title(s,'Paspor 0/48',24,24,304,32);txt(s,'Level 1 · Penjelajah Baru',24,88,304,18,C.ink);txt(s,'0 / 200 XP ke level berikutnya',24,136,304,16,C.muted);box(s,24,184,304,8,C.line,4);txt(s,'Hadiah hanya saat penyelesaian pertama. Maksimum 100 XP per negara.',24,224,304,16,C.muted);small(s,'Buka Paspor',24,312,304);}
 footer(p,m,h,true);return p;
}
function journal(m,index){
 const h=m?1560:1248,p=rootFrame('04 Journal / Budaya '+(m?'Mobile':'Desktop'),m,h,index);header(p,m);stageRail(p,m,0);
 const x=m?16:336;
 if(!m){title(p,'Jurnal Indonesia',64,216,240,28);['Tempat','Budaya','Frasa'].forEach((n,i)=>{small(p,n,64,288+i*64,224,i===1);});txt(p,'Bab 2 dari 3\nPosisi baca disimpan.',64,520,224,16,C.muted);}
 else small(p,'Daftar isi · Budaya',16,200,343);
 const start=m?280:216;
 const paper=box(p,x,start,m?343:1024,m?1088:808,C.white,4);if(!m)line(paper,500,24,1,C.line);
 sectionLabel(p,'Bab 2 · Budaya',x+(m?16:32),start+24,m?311:440);title(p,'Memulai dengan\npermisi',x+(m?16:32),start+64,m?311:440,m?36:42);
 const body='Di contoh ini, kamu ingin menanyakan arah ke pasar kepada orang yang belum dikenal. Mulailah dengan pembuka percakapan sebelum menyampaikan pertanyaan.';
 txt(p,body,x+(m?16:32),start+184,m?311:440,18,C.ink);
 title(p,'Perhatikan situasinya',x+(m?16:32),start+(m?408:384),m?311:440,26);
 txt(p,'“Permisi” memberi isyarat bahwa kamu ingin menyela sebentar. Dengarkan tanggapan orang yang ditanya sebelum melanjutkan.',x+(m?16:32),start+(m?464:440),m?311:440,18,C.ink);
 if(m){scene(p,x+16,start+672,311,184);txt(p,'Contoh ilustratif, bukan aturan budaya universal.',x+16,start+888,311,14,C.muted);button(p,'Tandai bab selesai',16,1400,343);}
 else{scene(p,x+544,start+32,448,304);title(p,'Coba bayangkan',x+544,start+376,448,28);txt(p,'Kamu melihat seseorang sedang sibuk. Kapan waktu yang tepat untuk membuka percakapan? Konteks membantu memilih ungkapan.',x+544,start+432,448,18,C.ink);button(p,'Tandai bab selesai',x+544,start+648,448);txt(p,'Contoh materi belum ditinjau.',x+32,start+752,440,14,C.muted);small(p,'Sebelumnya',336,1064,232);small(p,'Berikutnya: Frasa',840,1064,520);}
 footer(p,m,h,true);return p;
}
function quiz(m,index){
 const h=m?1600:1280,p=rootFrame('05 Quiz / token assembly '+(m?'Mobile':'Desktop'),m,h,index);header(p,m);stageRail(p,m,1);
 const x=m?16:80,w=m?343:800;title(p,'Dengarkan, lalu susun',x,m?208:216,w,m?32:44);txt(p,'Indonesia · Soal 1 dari 3 · Contoh ilustratif',x,m?296:280,w,16,C.muted);
 const y=m?352:344;const player=box(p,x,y,w,144,C.sea,8);button(player,'Putar audio',16,24,m?170:208);txt(player,'0:00 / 0:04',m?208:256,36,m?119:208,16,C.paper);txt(player,'Audio diputar hanya saat kamu menekan Putar.',16,96,w-32,14,C.light);
 txt(p,'Ketuk token sesuai urutan yang kamu dengar.',x,y+184,w,18,C.ink);
 const answer=box(p,x,y+248,w,96,C.white,8,C.muted);small(answer,'Permisi,',16,24,128);txt(answer,'Susunan jawaban',160,32,m?160:400,14,C.muted);
 const words=['pasar?','di','mana'];words.forEach((n,i)=>small(p,n,x+i*(m?116:152),y+376,m?108:144));
 small(p,'Pindah kiri',x,y+448,m?164:200);small(p,'Pindah kanan',x+(m?179:216),y+448,m?164:200);
 small(p,'Hapus token',x,y+512,m?164:200);small(p,'Reset susunan',x+(m?179:216),y+512,m?164:200);
 button(p,'Periksa jawaban',x,y+592,w);txt(p,'Keyboard: pilih token, lalu gunakan tombol pindah atau hapus.',x,y+664,w,14,C.muted);
 small(p,'Lihat petunjuk',x,y+(m?752:728),m?343:248);small(p,'Buka transkrip',x,y+(m?816:792),m?343:248);small(p,'Gunakan mode visual',x,y+(m?880:856),m?343:248);
 if(!m){nara(p,1100,232,'point',1.2);help(p,1008,520,352);}
 txt(p,'Mode visual memberi XP dan stempel setara. Menyimak tanpa bantuan dicatat terpisah.',x,m?1328:1160,w,14,C.muted);footer(p,m,h,true);return p;
}
function dialog(m,index){
 const h=m?1344:1120,p=rootFrame('06 Dialog / first meaningful reply '+(m?'Mobile':'Desktop'),m,h,index);header(p,m);stageRail(p,m,2);
 const x=m?16:96,w=m?343:784;title(p,'Bertanya arah ke pasar',x,m?208:216,w,m?34:44);txt(p,'Langkah 1 dari 2 · Contoh percakapan belum ditinjau',x,m?304:280,w,16,C.muted);
 const b=box(p,x,m?376:352,w,m?224:192,C.white,12);txt(b,'Nara · Situasi',24,24,w-48,16,C.muted,'Semibold');txt(b,'Kamu ingin bertanya arah kepada orang yang belum dikenal. Bagaimana kamu membuka percakapan?',24,72,w-48,22,C.ink);
 txt(p,'Pilih pembuka percakapan.',x,m?648:600,w,18,C.ink,'Semibold');button(p,'Permisi, boleh bertanya?',x,m?712:656,w);small(p,'Di mana pasar?',x,m?776:720,w);
 note(p,'Mengapa ada dua langkah?','Setelah pembuka, kamu memilih pertanyaan yang sesuai. Dialog selesai di akhir skenario, bukan dengan memilih ulang.',x,m?872:816,w);
 if(!m){nara(p,1080,256,'wave',1.3);help(p,1008,576,352);}
 demo(p,m,m?1120:1008);footer(p,m,h,true);return p;
}
function mission(m,index){
 const h=m?1576:1232,p=rootFrame('07 Mission / Rute Nara '+(m?'Mobile':'Desktop'),m,h,index);header(p,m);stageRail(p,m,3);
 const x=m?16:80,w=m?343:816;title(p,'Rute Nara',x,m?208:216,w,m?40:48);txt(p,'Tiga titik, satu perjalanan. Tanpa batas waktu.',x,m?272:288,w,18,C.muted);
 scene(p,x,m?352:352,w,m?232:368);
 txt(p,'Titik 1 dari 3 · Gerbang',x,m?632:760,w,20,C.ink,'Semibold');txt(p,'Petunjuk dari Jurnal: buka percakapan sebelum bertanya arah.',x,m?680:808,w,18,C.ink);
 button(p,'1 · Pilih gerbang',x,m?784:880,m?343:248);small(p,'2 · Temui penunjuk arah',x+(m?0:280),m?848:880,m?343:248);small(p,'3 · Menuju pasar',x+(m?0:560),m?912:880,m?343:248);
 small(p,'Buka petunjuk Jurnal',x,m?1000:960,m?343:376);
 if(m){note(p,'Daftar rute = jalur keyboard','Pilih titik dengan tombol. Jawaban yang belum sesuai bisa dicoba lagi tanpa kehilangan progres.',16,1088,343);nara(p,120,1264,'point',.75);}
 else{nara(p,1090,240,'point',1.3);help(p,1008,560,352);txt(p,'Daftar tombol adalah alternatif setara untuk titik pada ilustrasi.',80,1040,816,16,C.muted);}
 footer(p,m,h,true);return p;
}
function passport(m,index){
 const h=m?4400:2704,p=rootFrame('08 Passport / 48 open countries '+(m?'Mobile':'Desktop'),m,h,index);header(p,m,'Paspor');
 const x=m?16:80,w=m?343:1280;title(p,'Paspor penjelajah',x,m?112:136,w,m?38:52);txt(p,'0/48 selesai · Demo baru · Semua negara terbuka',x,m?216:216,w,18,C.muted);
 small(p,'Kawasan: Semua',x,m?304:288,m?343:320);small(p,'Status: Semua',x+(m?0:352),m?368:288,m?343:320);
 let y=m?464:392,regionIndex=0;
 for(const [region,names]of Object.entries(catalog)){
  const rx=m?16:80+(regionIndex%3)*440,ry=m?y:392+Math.floor(regionIndex/3)*888;
  title(p,region,rx,ry,m?343:400,26);txt(p,names.length+' negara',rx,ry+44,m?343:400,14,C.muted);
  names.forEach((name,i)=>{const yy=ry+88+i*64;line(p,rx,yy,m?343:400);txt(p,name,rx+8,yy+8,m?327:384,16,C.ink,'Semibold');txt(p,'Belum dimulai',rx+8,yy+34,m?327:384,14,C.muted);});
  y=ry+88+names.length*64+48;regionIndex++;
 }
 footer(p,m,h,true);return p;
}
function login(m,index){
 const h=m?1240:1024,p=rootFrame('09 Login and demo '+(m?'Mobile':'Desktop'),m,h,index);header(p,m,'',true);
 const x=m?16:752,w=m?343:560;if(!m){title(p,'Satu negara.\nSatu awal baru.',80,176,560,64);map(p,64,384,608,456);}
 title(p,'Masuk',x,m?128:152,w,44);txt(p,'Masuk untuk menyimpan progres.',x,m?200:224,w,18,C.muted);txt(p,'Tujuan: Indonesia · Jurnal',x,m?264:280,w,16,C.ink,'Semibold');
 field(p,'Email',x,m?328:352,w,'nama@contoh.id');field(p,'Kata sandi',x,m?448:472,w,'Kata sandi');small(p,'Tampilkan kata sandi',x,m?552:576,w);button(p,'Masuk',x,m?632:656,w);
 small(p,'Masuk sebagai penjelajah demo',x,m?712:736,w);txt(p,'Demo mulai dari 0 XP dan 0/48. Progres privat per sesi, terpisah dari akun.',x,m?792:808,w,16,C.muted);small(p,'Kembali ke profil Indonesia',x,m?912:896,w);
 footer(p,m,h);return p;
}
function account(m,index){
 const h=m?1696:1376,p=rootFrame('10 Account / reset confirmation '+(m?'Mobile':'Desktop'),m,h,index);header(p,m,'Akun');
 const x=m?16:80,w=m?343:784;title(p,'Akun dan pengaturan',x,m?112:144,w,m?36:48);txt(p,'Penjelajah demo · Sesi privat',x,m?216:224,w,18,C.muted);
 title(p,'Kenyamanan belajar',x,m?288:304,w,28);
 const opts=[['Tips Nara','Aktif · Dapat ditutup dan dibuka lagi'],['Gerakan minimal','Aktif · Kamera langsung ke pilihan'],['Audio','Manual · Tidak diputar otomatis'],['Mode peta','Ringan · Daftar selalu tersedia']];
 opts.forEach(([a,b],i)=>{const yy=(m?352:376)+i*104;line(p,x,yy,w);txt(p,a,x+8,yy+12,w-16,18,C.ink,'Semibold');txt(p,b,x+8,yy+48,w-16,16,C.muted);});
 title(p,'Mulai ulang demo',x,m?832:856,w,28);txt(p,'Hapus progres sesi demo ini untuk 48 negara. Data akun tidak berubah.',x,m?888:912,w,18,C.ink);small(p,'Atur ulang demo',x,m?1008:1008,w);
 const cf=box(p,m?16:960,m?1104:336,m?343:400,m?384:400,C.white,12,C.muted);title(cf,'Atur ulang sesi demo?',24,24,m?295:352,28);txt(cf,'Progres 48 negara pada sesi ini kembali ke 0 XP dan 0/48. Tindakan ini tidak menghapus progres akun.',24,112,m?295:352,16,C.ink);button(cf,'Hapus progres demo',24,248,m?295:352);small(cf,'Batal, lanjutkan sesi',24,312,m?295:352);
 footer(p,m,h,true);return p;
}
function about(m,index){
 const h=m?1920:1600,p=rootFrame('11 About map and sources '+(m?'Mobile':'Desktop'),m,h,index);header(p,m,'',true);
 const x=m?16:96,w=m?343:848;title(p,'Tentang peta',x,m?128:152,w,m?42:56);txt(p,'Katalog, batas, dan sumber',x,m?200:232,w,18,C.muted);
 title(p,'Mengapa 48 negara?',x,m?288:320,w,28);txt(p,'Katalog produk mengikuti subkawasan Asia UN M49, dengan Hong Kong dan Makau tidak dijadikan unit ekspedisi. Rusia dikelompokkan di Eropa Timur oleh M49. Palestina termasuk Asia Barat.',x,m?344:376,w,18,C.ink);
 const y=m?664:544;title(p,'Lima kawasan',x,y,w,28);Object.entries(catalog).forEach(([r,n],i)=>{line(p,x,y+64+i*56,w);txt(p,r,x+8,y+76+i*56,w-80,16,C.ink);txt(p,String(n.length),x+w-64,y+76+i*56,48,16,C.ink,'Semibold');});
 const yy=m?1064:928;title(p,'Peta bukan pernyataan batas',x,yy,w,28);txt(p,'Sketsa pada desain ini bersifat ilustratif dan bukan geometri produksi. Data batas, lisensi, dan catatan wilayah disengketakan akan dicantumkan sebelum rilis.',x,yy+(m?96:56),w,18,C.ink);
 title(p,'Sumber dan kredit',x,m?1376:1136,w,28);txt(p,'Rujukan klasifikasi: UN Statistics Division, M49.\nunstats.un.org/unsd/methodology/m49/\n\nAset visual dan audio final: menunggu inventaris serta izin. Materi contoh belum ditinjau manusia.',x,m?1432:1192,w,16,C.muted);
 small(p,'Laporkan koreksi konten',x,m?1744:1440,w);footer(p,m,h);return p;
}

try{
 await c.call('open_file',{path:FILE});
 const variables=[];
 for(const name of ['Primitive','Semantic','Component'])variables.push({command:'variable.createCollection',params:{name}});
 for(const [name,value]of Object.entries(C)){
  variables.push({command:'variable.create',params:{collection:'Primitive',name:'Primitive/'+name,type:'color',value}});
  variables.push({command:'variable.create',params:{collection:'Semantic',name:'Semantic/'+name,type:'color',value:{alias:'Primitive/'+name}}});
 }
 for(const [name,value]of Object.entries({space4:4,space8:8,space16:16,space24:24,space32:32,touchTarget:48,radius:8}))variables.push({command:'variable.create',params:{collection:'Component',name,type:'number',value}});
 await c.call('batch',{label:'Semantic token architecture',commands:variables});
 await c.call('run_command',{command:'page.select',params:{index:0}});
 box(2,64,280,1312,1,C.line);txt(2,'Indigo sea. Amber selection. Warm paper for reading.',64,312,1100,28,C.ink,'Regular',FONT.display);
 Object.entries(C).slice(0,8).forEach(([n,v],i)=>{box(2,64+i*160,392,128,88,v,6);txt(2,n,64+i*160,496,140,16,C.ink,'Semibold');txt(2,v,64+i*160,528,140,14,C.muted);});
 txt(2,'Georgia + Segoe UI',64,616,600,36,C.ink,'Regular',FONT.display);txt(2,'Available fonts verified in the installed engine. No font installation.\nDisplay 32/40/48/64 · Body 16/18 · Reading 18 · Labels 14\nSpacing 4/8/12/16/24/32/48/64 · Touch 48 · Radius 4/8/12',64,688,1180,20,C.ink);
 await flush('Complete foundations');
 const compIds={};
 for(const [i,state]of ['Default','Hover','Focus','Disabled','Busy'].entries()){
  const b=button(null,'Mulai ekspedisi',i*280,1120,240,state==='Disabled'?'disabled':'primary');
  add('node.set',{ids:[b],props:{name:'State='+state,...(state==='Hover'?{fill:'#F2C77E'}:{}),...(state==='Focus'?{stroke:C.sea,strokeWeight:3}:{})}});
  add('component.create',{ids:[b]});
  const mapIds=await flush('Button '+state);compIds[state]=idOf(b,mapIds);
  await c.call('run_command',{command:'component.addProperty',params:{id:compIds[state],name:'Label',type:'text',layer:mapIds[Object.keys(mapIds).find(k=>k.startsWith('text'))]}});
 }
 const combined=await c.call('run_command',{command:'component.combineVariants',params:{ids:Object.values(compIds)}});manifest.components.buttons={variants:compIds,set:combined};
 reuseButtons=true;
 await page('01 · Desktop');
 const builders=[home,profile,dashboard,journal,quiz,dialog,mission,passport,login,account,about];
 for(let i=0;i<builders.length;i++){builders[i](false,i);await finish();}
 await page('02 · Mobile');
 for(let i=0;i<builders.length;i++){builders[i](true,i);await finish();}
 await page('03 · States and interaction contracts');
 const stateDefs=[
  ['Loading','Memuat profil Indonesia','Kerangka konten tetap. Cari negara tersedia sebelum 3D.','Coba lagi'],
  ['Empty','Belum ada ekspedisi','Pilih salah satu dari 48 negara. Semuanya terbuka.','Pilih negara'],
  ['Filtered empty','Tidak ada negara yang cocok','Hapus pencarian atau filter untuk melihat semua negara.','Reset filter'],
  ['Error','Profil belum dapat dimuat','Koneksi terganggu. Negara dan pencarianmu tetap disimpan.','Coba muat profil'],
  ['Partial','Visual belum tersedia','Teks dapat dibaca. Ilustrasi gagal dimuat tanpa menghalangi materi.','Coba muat visual'],
  ['Success','Bab Budaya selesai','Posisi baca tersimpan. Lanjutkan ke bab Frasa.','Buka bab Frasa'],
  ['3D failed','Peta 3D tidak tersedia','Mode ringan aktif. Daftar dan pencarian tetap bisa digunakan.','Lihat daftar negara'],
  ['Audio dead','Audio belum bisa diputar','Coba lagi atau selesaikan soal dalam mode visual. Reward tetap setara.','Gunakan mode visual'],
  ['Session expired','Sesi telah berakhir','Jawaban dan tujuan Indonesia dipertahankan. Masuk untuk melanjutkan.','Masuk kembali'],
  ['Auth failed','Belum berhasil masuk','Periksa email dan kata sandi. Tujuan Indonesia tetap dipertahankan.','Coba masuk lagi'],
  ['Saving failed','Progres belum tersimpan','Jawaban tetap ada. XP dan stempel belum ditambahkan.','Simpan ulang'],
  ['Reward stamp','Indonesia selesai','100 XP pertama tersimpan. Stempel Indonesia masuk Paspor. Ulangi tanpa XP tambahan.','Buka Paspor'],
  ['Quiz correction','Belum sesuai','Letakkan “di” sebelum “mana”. Susunanmu tidak dihapus.','Coba susun lagi'],
  ['Quiz unaided','Latihan selesai','Penyelesaian: 3/3. Menyimak tanpa bantuan: dicatat terpisah dari mode visual.','Lanjut ke Dialog'],
  ['Nara muted','Tips Nara dibisukan','Instruksi inti tetap terlihat. Bantuan dapat dibuka kembali.','Buka Nara'],
  ['Demo reset done','Demo dimulai ulang','Progres sesi kembali ke 0 XP dan 0/48. Semua 48 negara terbuka.','Pilih negara'],
  ['Resume','Lanjutkan ekspedisi Indonesia','Jurnal · Bab Budaya. Posisi terakhir tersimpan.','Lanjutkan jurnal'],
  ['Mission retry','Gunakan pembuka dahulu','Baca kembali petunjuk Jurnal. Coba titik yang sama tanpa penalti.','Coba titik 1 lagi']
 ];
 const stateIds={};
 for(let i=0;i<stateDefs.length;i++){
  const [name,heading,body,cta]=stateDefs[i];const p=box(null,(i%4)*423,Math.floor(i/4)*480,375,432,C.paper,8);
  txt(p,name,16,16,343,14,C.muted,'Semibold');title(p,heading,16,64,343,28);txt(p,body,16,168,343,16,C.ink);const act=button(p,cta,16,320,343);
  if(name==='Loading'){box(p,16,280,288,8,C.line,4);box(p,16,296,208,8,C.line,4);}
  add('node.set',{ids:[p],props:{name:'State='+name}});add('component.create',{ids:[p]});
  const mapIds=await flush('Reusable state '+name);const id=idOf(p,mapIds);stateIds[name]=id;manifest.states.push({name,id,width:375,height:432,nodes:mapIds,action:idOf(act,mapIds)});
 }
 manifest.components.states=stateIds;
 const dialogSteps=[];
 for(let i=0;i<3;i++){
  const p=box(null,i*840,2640,784,600,C.paper,8);const isEnd=i===2;title(p,isEnd?'Percakapan selesai':i===1?'Coba pembuka dahulu':'Apa yang kamu tanyakan?',32,32,720,36);
  txt(p,isEnd?'Kamu telah merespons dua langkah bermakna dan mencapai akhir skenario. Tidak perlu memilih lagi.':i===1?'“Di mana pasar?” belum membuka percakapan. Gunakan “Permisi” untuk meminta perhatian, lalu coba lagi.':'Langkah 2 dari 2. Orang tersebut menjawab: “Silakan.” Pilih pertanyaan arah ke pasar.',32,112,720,20,C.ink);
  const actions=[];
  if(isEnd){actions.push(button(p,'Simpan penyelesaian dialog',32,360,720));txt(p,'Terminal accepted · +20 XP hanya pertama kali.',32,440,720,16,C.muted);}
  else if(i===1){actions.push(button(p,'Coba pembuka lagi',32,360,720));}
  else{actions.push(button(p,'Di mana pasar?',32,312,720));actions.push(small(p,'Berapa harganya?',32,376,720));}
  add('node.set',{ids:[p],props:{name:['Dialog / Step 2 meaningful reply','Dialog / Correction retry','Dialog / Completed terminal accepted'][i]}});
  const mapIds=await flush('Dialog branch '+i);const item={name:['Dialog step 2','Dialog correction','Dialog completed terminal accepted'][i],id:idOf(p,mapIds),width:784,height:600,actions:actions.map(a=>idOf(a,mapIds)),nodes:mapIds};dialogSteps.push(item);manifest.states.push(item);
 }
 const contracts=box(null,0,3360,1440,1400,C.white);title(contracts,'Interaction and state contracts',48,48,1344,40);
 const contractText=[
  'MAP: select by list or map → highlight → camera focus 250ms → country card. Reduced motion: instant focus. Close restores the exact trigger or corresponding list country.',
  'Desktop country card is a nonmodal side panel. Mobile is a bottom sheet with close, Escape and managed focus. No mandatory swipes. Scroll is never hijacked by the atlas.',
  'PROFILE: location → contextual culture → first phrase → visual → expandable sources. Direct URL /negara/indonesia. Back restores map selection, query, filters and view.',
  'AUTH: preserve intended country/stage on success, cancel, failure and expiry. Demo is fresh 0 XP, 0/48, isolated per session, all 48 open. Reset affects demo only.',
  'JOURNAL: 3 chapters; TOC, previous/next and chapter completion. Preserve chapter and reading position. Desktop spread only when readable; mobile single page. Reduced motion: no page turn.',
  'QUIZ: 3 questions/country. Tap/keyboard add, reorder, remove, reset, check, retry. No drag-only. Audio user-initiated. Text assistance flags listening measurement, not completion or reward.',
  'DIALOG: two meaningful user replies, >=2 choices per meaningful step, correction/retry. Completed terminal is accepted and never requires another choice. This canvas includes branch examples, not production logic.',
  'MISSION: 3 journal-backed clue points, selectable buttons and keyboard/list alternative. No timer, no progress loss on retry. Stamp only after all four saved stages.',
  'REWARD: first completion only. Journal20 + Quiz25 + Dialog20 + Mission35 =100/country, 4800 total. Thresholds0/200/500/1000/2000/3500/4800. No level locks. Never show unconfirmed XP.',
  'NARA: original 2D concept, wave/guide/celebrate. Tips1–2 sentences, close/mute/reopen. Core instructions remain outside tips. No voice autoplay. Pending final illustrator and human review.',
  'A11Y: visible shared focus, touch48, keyboard complete paths, text status labels. Desktop1440 + mobile375. Tablet768, keyboard, screen reader and browser behaviour require independent QA.',
  'SCOPE: 48 profiles,144 chapters,144 quiz questions and144 clips,48 dialogs,48 missions×3 points,48 stamps. This design does not claim those content assets are produced or reviewed.'
 ];
 contractText.forEach((v,i)=>txt(contracts,v,48,136+i*100,1344,18,C.ink));
 await flush('Interaction specification board');
 await page('04 · Original Nara concepts');
 const np=box(null,0,0,1440,880,C.paper);title(np,'Nara / original 2D concept',64,48,1300,48);txt(np,'Pending final illustrator and human review. Editable vector geometry, no copyrighted character reference.',64,128,1300,20,C.muted);
 const naraIds={};for(let i=0;i<3;i++){const pose=['wave','point','celebrate'][i];const ch=nara(np,120+i*440,248,pose,1.6);add('component.create',{ids:[ch]});txt(np,['Menyapa','Menuntun','Merayakan'][i],120+i*440,624,360,28,C.ink,'Regular',FONT.display);naraIds[pose]=ch;}
 txt(np,'Close / mute / reopen tips. Core instructions never live only in the mascot.',64,744,1300,20,C.muted);const nm=await flush('Original vector Nara poses');manifest.components.nara=Object.fromEntries(Object.entries(naraIds).map(([k,v])=>[k,idOf(v,nm)]));
 await c.call('run_command',{command:'page.select',params:{index:1}});
 for(const m of [false,true]){
  const screens=manifest.mainFrames.filter(f=>f.width===(m?375:1440));const byIndex=i=>screens[i];
  for(const [i,j,label]of [[0,1,'Buka profil Indonesia'],[1,8,'Mulai ekspedisi'],[8,2,'Masuk sebagai penjelajah demo'],[2,0,'Jelajahi peta'],[4,5,'Periksa jawaban']]){
   const from=byIndex(i),dest=byIndex(j);await c.call('run_command',{command:'page.select',params:{id:from.page}});
   const found=await c.call('run_command',{command:'node.find',params:{root:from.id,name:label,type:'FRAME'}});
   if(found.ids?.length){await c.call('run_command',{command:'proto.interaction.add',params:{id:found.ids[0],dest:dest.id,transition:{type:'instant'}}});manifest.links.push({from:found.ids[0],dest:dest.id,label});}
  }
  const from=byIndex(5);const found=await c.call('run_command',{command:'node.find',params:{root:from.id,name:'Permisi, boleh bertanya?',type:'FRAME'}});
  if(found.ids?.length){await c.call('run_command',{command:'proto.interaction.add',params:{id:found.ids[0],dest:dialogSteps[0].id,transition:{type:'instant'}}});manifest.links.push({from:found.ids[0],dest:dialogSteps[0].id,label:'Dialog step1→2'});}
  await c.call('run_command',{command:'proto.flow.add',params:{start:screens[0].id,name:m?'Mobile exploration':'Desktop exploration'}});
 }
 for(const [source,dest]of [[dialogSteps[0].actions[0],dialogSteps[2].id],[dialogSteps[0].actions[1],dialogSteps[1].id],[dialogSteps[1].actions[0],manifest.mainFrames.find(f=>f.name.startsWith('06')&&f.width===1440).id]]){
  await c.call('run_command',{command:'proto.interaction.add',params:{id:source,dest,transition:{type:'instant'}}});manifest.links.push({from:source,dest,label:'Dialog branch'});
 }
 manifest.fontCheck=await c.call('run_command',{command:'text.missingFonts'});
 manifest.save=await c.call('save_file',{path:FILE});
 fs.writeFileSync(path.join(ROOT,'document-manifest.json'),JSON.stringify(manifest,null,2));
 const inspect=await c.call('inspect_document',{depth:12,allPages:true});fs.writeFileSync(path.join(ROOT,'document-inspection.json'),JSON.stringify(inspect,null,2));
 fs.mkdirSync(path.join(ROOT,'exports'),{recursive:true});
 for(const f of manifest.mainFrames){const filename=f.name.replace(/[^a-z0-9]+/gi,'-').replace(/-$/,'')+'@2x.png';const out=path.join(ROOT,'exports',filename);const result=await c.call('export',{ids:[f.id],format:'png',scale:2,path:out,includeBoundingBox:true});const bytes=fs.readFileSync(out);f.export={...result,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};if(f.export.width!==f.width*2||f.export.height!==f.height*2)throw new Error('Wrong export dimensions '+f.name);process.stdout.write(`EXPORTED ${f.name} ${result.bytes}\n`);}
 for(const f of [manifest.states.find(f=>f.name==='Audio dead'),manifest.states.find(f=>f.name==='Reward stamp')]){const out=path.join(ROOT,'exports','State-'+f.name.replaceAll(' ','-')+'@2x.png');f.export=await c.call('export',{ids:[f.id],format:'png',scale:2,path:out});}
 fs.writeFileSync(path.join(ROOT,'document-manifest.json'),JSON.stringify(manifest,null,2));
 process.stdout.write(`DONE ${JSON.stringify({mainFrames:manifest.mainFrames.length,states:manifest.states.length,save:manifest.save,fontCheck:manifest.fontCheck})}\n`);
}catch(error){fs.writeFileSync(path.join(ROOT,'build-failure.txt'),error.stack);console.error(error);process.exitCode=1;}finally{c.close();}
