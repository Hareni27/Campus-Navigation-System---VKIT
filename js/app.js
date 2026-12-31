const D=window.VKIT_DATA;
const $=s=>document.querySelector(s), NS='http://www.w3.org/2000/svg';
const M=D.mpp, dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('vkit-'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('vkit-'+k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(e.t);e.t=setTimeout(()=>e.style.display='none',5000)}

/* places: id,name,node,building,category,photo,info,aliases */
const PL=[
['gate','Main Gate','gate',null,'Campus','gate','The main entrance, on the west side of campus.','entrance|gate|exit'],
['placement','Career Counselling & Placement Cell','admin','library','Offices','placement','Career counselling and placement cell (Room ADM 103), on the 1st floor above the Admin Block.','placement|career|counselling|jobs|adm 103'],
['library','Library & Information Centre','library','library','Academic','library','Central Library and Information Centre.','library|books|reading'],
['cse','CSE Department','cse','cse','Departments','cse','Computer Science and Engineering department, the orange block south of the main road.','cse|computer science|computer'],
['ise','ISE Department','cse','cse','Departments','ise','Information Science and Engineering department, in the same block as CSE.','ise|information science|information'],
['ece','EC Department','ece','ece','Departments','ece','Electronics and Communication Engineering department, the pink multi-storey block north of the main road.','ec|ece|electronics|communication'],
['mech','Mechanical Department','mech','mech','Departments','mech','Department of Mechanical Engineering. The entrance is up the steps behind the flower arch.','mech|mechanical'],
['civil','Civil Department','civil','civil','Departments','civil','Department of Civil Engineering.','civil'],
['workshop','Workshop','workshop','workshop','Departments','workshop','Mechanical workshop building.','workshop|work shop'],
['lab','Laboratory','foundry','foundry','Departments','lab','Foundry and forging laboratory, next to the workshop.','lab|laboratory|foundry'],
['temple','Temple','temple',null,'Campus','temple','Campus temple surrounded by palms near the canteen pathway.','temple|mandir'],
['canteen','Canteen','canteen','canteen','Food','canteen','Open-sided canteen with outdoor seating.','canteen|food|eat|lunch|tea|snack|hungry'],
['seminar','Seminar Hall','seminar','library','Academic','seminar','Seminar hall at the east end of the library block.','seminar|auditorium|hall'],
['admin','Admin Block','admin','library','Offices','admin','Administration office in the northwest wing of the library block, below the 1st-floor Placement Cell.','admin|administration|office|fees|principal'],
['puc','PU Building','puc','puc','Academic','puc','Pre-university college building along the main campus avenue.','pu|puc|pre university|pu building'],
['sports','Sports Complex & Gym','sports','sports','Sports','sports','Indoor sports complex and gymnasium, west of the playground.','sports|gym|badminton|indoor'],
['ground','Playground','ground',null,'Sports','ground','The large playground on the east side.','playground|ground|cricket|football'],
['parking','Parking Lot','pk2',null,'Facilities','parking','Covered two-wheeler parking just north of the gate.','parking|parking lot|bike|vehicle'],
['hostel','Boys Hostel','hostel','hostel','Stay','hostel','Vivekananda Institute of Technology boys hostel.','hostel|boys hostel'],
['estate','Estate Office','estate','estate','Offices',null,'Estate office, between the library block and ECE.','estate|real estate']
].map(([id,name,node,b,cat,ph,info,al])=>({id,name,node,b,cat,ph,info,al:al.split('|')}));
const P=Object.fromEntries(PL.map(p=>[p.id,p]));
const SHORT={library:'Library',admin:'Admin',ece:'ECE',cse:'CSE / ISE',civil:'Civil',mech:'Mechanical',workshop:'Workshop',foundry:'Foundry',sports:'Sports & Gym',canteen:'Canteen',hostel:'Boys Hostel',mess:'Mess',puc:'PU College',school:'Public School',estate:'Estate',toilet:'Toilet',stage:'Stage',temple:'Temple',gate:'Main Gate',parking:'Parking',ground:'Playground',court:'Courts'};

/* ---------- routing ---------- */
const N=D.nodes, G={};
Object.keys(N).forEach(k=>G[k]=[]);
D.edges.forEach(([a,b])=>{G[a].push(b);G[b].push(a)});
function snap(p){let best;for(const[a,b]of D.edges){const A=N[a],B=N[b],dx=B[0]-A[0],dy=B[1]-A[1];
 const t=Math.max(0,Math.min(1,((p[0]-A[0])*dx+(p[1]-A[1])*dy)/(dx*dx+dy*dy||1)));const q=[A[0]+t*dx,A[1]+t*dy],d=dist(p,q);
 if(!best||d<best.d)best={q,d,a,b}}return best}
function route(from,toNode){ // from: point; seeds all nearby path segments so shortcuts are immediately reachable
 if(!N[toNode]||!Array.isArray(from)||!Number.isFinite(from[0])||!Number.isFinite(from[1]))return N[toNode]?[N[toNode].slice()]:[[0,0]];
 const cands=[];let bestD=1e9;
 for(const[a,b]of D.edges){const A=N[a],B=N[b],dx=B[0]-A[0],dy=B[1]-A[1];
  const t=Math.max(0,Math.min(1,((from[0]-A[0])*dx+(from[1]-A[1])*dy)/(dx*dx+dy*dy||1)));
  const q=[A[0]+t*dx,A[1]+t*dy],d=dist(from,q);
  if(d<bestD)bestD=d;cands.push({q,d,a,b})}
 const dst={},prev={},todo=new Set(Object.keys(N)),entry={};
 todo.forEach(k=>dst[k]=1e9);
 if(dist(from,N[toNode])*M<6)return[from.slice(),N[toNode].slice()];
 const maxSnap=bestD+48;
 for(const c of cands){if(c.d>maxSnap)continue;
  for(const end of[c.a,c.b]){const d=c.d+dist(c.q,N[end]);if(d<dst[end]){dst[end]=d;entry[end]=c.q}}}
 while(todo.size){let u;for(const k of todo)if(!u||dst[k]<dst[u])u=k;todo.delete(u);if(u===toNode||dst[u]>=1e8)break;
  for(const v of G[u]){const d=dst[u]+dist(N[u],N[v]);if(d<dst[v]){dst[v]=d;prev[v]=u}}}
 const pts=[];let firstNode=toNode;
 for(let k=toNode;k;k=prev[k]){pts.unshift(N[k]);firstNode=k}
 const sq=entry[firstNode]||snap(from).q;
 const all=[from,sq,...pts];
 const o=all.filter((p,i)=>!i||dist(p,all[i-1])>2);
 if(o.length>3){const[,a,b,c]=o;if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<60&&(b[0]-a[0])*(c[0]-a[0])+(b[1]-a[1])*(c[1]-a[1])<0)o.splice(2,1)}
 return o.length>1?o:[from.slice(),N[toNode].slice()];
}
const len=pts=>pts.reduce((s,p,i)=>i?s+dist(p,pts[i-1])*M:0,0);
const rot=D.rot*Math.PI/180;
const bearing=(a,b)=>(Math.atan2(b[0]-a[0],a[1]-b[1])-rot+Math.PI*4)%(Math.PI*2); // radians from true north
const compass=r=>['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(r/(Math.PI/4))%8];
const round=m=>m<=0?0:m<15?Math.max(1,Math.round(m)):Math.round(m/5)*5;
function directions(pts,name){
 if(pts.length<2||len(pts)<3)return[{at:0,i:'★',t:'You are at '+name}];
 const out=[];let along=0,h=bearing(pts[0],pts[1]);
 out.push({at:0,i:'↑',t:'Head '+compass(h)});
 for(let i=1;i<pts.length;i++){
  along+=dist(pts[i],pts[i-1])*M;
  if(i<pts.length-1){const nb=bearing(pts[i],pts[i+1]);let d=((nb-h)*180/Math.PI+540)%360-180;
   if(Math.abs(d)>38&&dist(pts[i],pts[i+1])*M>4){const side=d>0?'right':'left';
    out.push({at:along,i:d>0?(d<70?'↗':'→'):(d>-70?'↖':'←'),t:(Math.abs(d)<70?'Bear ':Math.abs(d)>150?'Turn back, keeping ':'Turn ')+side});h=nb}
   else if(Math.abs(d)<=38)h=nb}
 }
 out.push({at:along,i:'★',t:'Arrive at '+name});return out;
}

/* ---------- voice ---------- */
const V=Object.assign({voice:'',rate:1,pitch:1,vol:1,mute:false,style:'1,1'},store.get('voice',{}));
const synth=window.speechSynthesis;
function stopVoice(){if(!synth)return;try{synth.resume()}catch(e){}synth.cancel()} // resume first: a paused engine ignores cancel
function speak(t,force){if(!synth||(V.mute&&!force))return;stopVoice();const u=new SpeechSynthesisUtterance(t);
 const v=synth.getVoices().find(v=>v.name===V.voice);if(v){u.voice=v;u.lang=v.lang}else u.lang='en-IN';
 u.rate=+V.rate;u.pitch=+V.pitch;u.volume=+V.vol;synth.speak(u)}
function voices(){if(!synth)return;const l=synth.getVoices().filter(v=>/^(en|hi|kn)/.test(v.lang));
 $('#voice').innerHTML='<option value="">Device default</option>'+l.map(v=>`<option value="${esc(v.name)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('');$('#voice').value=V.voice}
voices();if(synth)synth.onvoiceschanged=voices;
for(const k of['voice','rate','pitch','vol','style']){const e=$('#'+k);e.value=V[k];e.onchange=()=>{V[k]=e.value;
 if(k==='style'&&e.value!=='custom'){[V.rate,V.pitch]=e.value.split(',');$('#rate').value=V.rate;$('#pitch').value=V.pitch}
 if(k==='rate'||k==='pitch')V.style=$('#style').value='custom';store.set('voice',V)}}
$('#test').onclick=()=>speak('Hello, I am Luna. In fifty metres, turn left toward the library.',true);
function setMute(m){V.mute=m;store.set('voice',V);$('#mute').textContent=m?'🔇':'🔊';if(m&&synth)synth.cancel()}
setMute(V.mute);$('#mute').onclick=()=>setMute(!V.mute);

const CATC={All:'#374151',Academic:'#4b5563',Departments:'#1f2937',Food:'#6b7280',Sports:'#52525b',Stay:'#71717a',Offices:'#3f3f46',Facilities:'#9ca3af',Campus:'#4b5563'};
const TCOL={map:'#1f2937',places:'#374151',photos:'#4b5563',luna:'#c24e05',set:'#6b7280'};
/* ---------- state ---------- */
let pos=N.gate.slice(), heading=Math.PI/2, nav=null, follow=false, is3=false, watch=null, raw=null, cal=store.get('cal',[0,0]), tourList=null, moving=0;
function nearestPlaceLabel(p){
 if(typeof D!=='undefined'&&Array.isArray(D.buildings)){
  for(const b of D.buildings){
   if(typeof inside==='function'&&inside(p,b.p)){
    if(b.id==='library'){if(p[0]<608&&p[1]<605)return'Admin Block';if(p[0]>695)return'Seminar Hall';return'Library & Information Centre'}
    const matches=PL.filter(pl=>pl.b===b.id);
    if(matches.length===1)return matches[0].name;
    if(matches.length>1)return matches.every(x=>x.cat==='Departments')?matches.map(x=>x.name.replace(/ Department$/,'')).join(' / ')+' Department':matches.map(x=>x.name).join(' / ');
   }
  }
 }
 const sorted=PL.map(pl=>({pl,d:dist(p,N[pl.node])*M})).sort((a,b)=>a.d-b.d);
 const top=sorted[0];if(!top)return'Campus';
 const sameNode=PL.filter(pl=>pl.node===top.pl.node);
 const names=sameNode.length>1?(sameNode.every(x=>x.cat==='Departments')?sameNode.map(x=>x.name.replace(/ Department$/,'')).join(' / ')+' Department':sameNode.map(x=>x.name).join(' / ')):top.pl.name;
 return top.d<18?names:'Near '+names;
}
function syncLocationLabels(){
 const opt=$('#from option[value="me"]');
 const loc=nearestPlaceLabel(pos);
 if(opt)opt.textContent='My current position ('+loc+')';
 return loc;
}

/* ---------- 2D map (strict white & gray shades) ---------- */
const svg=$('#m2');
function el(tag,a,parent=svg){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);parent.appendChild(e);return e}
const str=pts=>pts.map(p=>p.join(',')).join(' ');
const world=el('g',{id:'world'});
const isDark=()=>document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);
const B2D={library:'#ffffff',estate:'#f3f4f6',toilet:'#e5e7eb',ece:'#ffffff',puc:'#f9fafb',sports:'#f3f4f6',stage:'#e5e7eb',civil:'#ffffff',mech:'#f9fafb',workshop:'#f3f4f6',foundry:'#f3f4f6',cse:'#ffffff',canteen:'#f9fafb',hostel:'#ffffff',mess:'#f3f4f6',school:'#ffffff'};
// Land and real OpenStreetMap surroundings around the survey, drawn first so they sit behind the campus.
const outsideG=el('g',{id:'outside'},world);
const outsideBg=el('rect',{x:-4000,y:-4000,width:10000,height:10000,fill:'#e5e7eb'},outsideG);
const outLandEls=[], outBldEls=[], outRoadCasings=[], outRoadEls=[];
const ROAD_W={motorway:40,trunk:40,primary:34,secondary:28,tertiary:24,residential:16,service:12,living_street:14,track:10};
function drawSurroundings2D(src){
 if(!src)return;
 if(Array.isArray(src.lands))for(const l of src.lands)outLandEls.push(el('polygon',{points:str(l.p),fill:'#dfe3e8',stroke:'#cbd5e1','stroke-width':2},outsideG));
 if(Array.isArray(src.roads))for(const r of src.roads){const w=ROAD_W[r.t]||14;outRoadCasings.push(el('polyline',{points:str(r.p),fill:'none',stroke:'#cbd5e1','stroke-width':w+5,'stroke-linejoin':'round','stroke-linecap':'round'},outsideG));outRoadEls.push(el('polyline',{points:str(r.p),fill:'none',stroke:'#ffffff','stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round'},outsideG))}
 if(Array.isArray(src.blds))for(const b of src.blds)outBldEls.push(el('polygon',{points:str(b.p),fill:'#f8fafc',stroke:'#cbd5e1','stroke-width':2},outsideG));
}
drawSurroundings2D(D.surroundings);
const boundaryEl=el('polygon',{points:str(D.boundary),fill:'#f3f4f6',stroke:'#9ca3af','stroke-width':4},world);
const schoolEl=el('polygon',{points:str(D.school),fill:'#f3f4f6',stroke:'#9ca3af','stroke-width':4},world);
const roadOutCasings=D.roadOut.map(r=>el('polyline',{points:str(r),fill:'none',stroke:'#b8bec8','stroke-width':34,'stroke-linejoin':'round'},world));
const roadOutEls=D.roadOut.map(r=>el('polyline',{points:str(r),fill:'none',stroke:'#ffffff','stroke-width':26,'stroke-linejoin':'round'},world));
const planImg=el('image',{href:'assets/plan.jpg',x:0,y:0,width:2200,height:1798,opacity:.9},world);planImg.style.display='none';
const flat=el('g',{},world);
const groundField=el('polygon',{points:'1680,450 2020,480 1980,820 1660,790',fill:'#e5e7eb',stroke:'#cbd5e1','stroke-width':2},flat);
const edgeCasingEls=D.edges.map(([a,b])=>{const foot=D.foot.includes(a+'-'+b);return{foot,el:el('line',{x1:N[a][0],y1:N[a][1],x2:N[b][0],y2:N[b][1],stroke:foot?'#cbd5e1':'#9ca3af','stroke-width':foot?12:28,'stroke-linecap':'round'},flat)}});
const edgeEls=D.edges.map(([a,b])=>{const foot=D.foot.includes(a+'-'+b);return{foot,el:el('line',{x1:N[a][0],y1:N[a][1],x2:N[b][0],y2:N[b][1],stroke:foot?'#f9fafb':'#ffffff','stroke-width':foot?8:22,'stroke-linecap':'round'},flat)}});
// trees, kept clear of buildings and paths
function inside(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!=(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const TREES=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let i=0;i<4000&&TREES.length<520;i++){const p=[230+rnd()*1920,190+rnd()*1150];
 if(!inside(p,D.boundary)||snap(p).d<28||D.buildings.some(b=>inside(p,b.p)||b.p.some(q=>dist(p,q)<22)))continue;
 if(p[0]>1650&&p[1]<790)continue; if(p[0]>1540&&p[0]<1660&&p[1]<480)continue; TREES.push([p[0],p[1],6+rnd()*7])}
const treeEls=TREES.map(t=>el('circle',{cx:t[0],cy:t[1],r:t[2],fill:'#d1d5db',stroke:'#9ca3af','stroke-width':1.2,opacity:.85},flat));
const courtRect=el('rect',{x:1548,y:338,width:80,height:126,fill:'#e5e7eb',stroke:'#9ca3af','stroke-width':2.5},flat);
const bShadowG=el('g',{transform:'translate(5,6)',opacity:.32},world);
D.buildings.forEach(b=>el('polygon',{points:str(b.p),fill:'#9ca3af'},bShadowG));
const bEls={};
D.buildings.forEach(b=>{const e=el('polygon',{points:str(b.p),class:'bld',fill:B2D[b.id]||'#ffffff'},world);bEls[b.id]=e;e.onclick=()=>{const q=PL.find(p=>p.b===b.id);if(!dragged&&q)openPlace(q.id)}});
const labelG=el('g',{},world);
function cen(p){return[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]}
const where=p=>p.id!=='admin'&&p.b?cen(D.buildings.find(b=>b.id===p.b).p):N[p.node];
const LABELS=Object.keys(SHORT).filter(id=>id==='library'||P[id]).map(id=>({t:SHORT[id],p:id==='library'?[735,610]:id==='admin'?[540,370]:where(P[id])}));
LABELS.forEach(l=>{el('text',{x:l.p[0],y:l.p[1],class:'lbl'},labelG).textContent=l.t});
const rl=el('polyline',{id:'route',points:''},world),dl=el('polyline',{id:'dash',points:''},world);
const dest=el('g',{},world);dest.innerHTML='<path d="M0 0C-8-18-20-24-20-38a20 20 0 1 1 40 0C20-24 8-18 0 0Z" fill="#111827" stroke="#fff" stroke-width="3"/><circle cy="-38" r="7" fill="#fff"/>';dest.style.display='none';
const user=el('g',{},world);user.innerHTML='<circle class="pulse" r="12"/><path id="cone" d="M0 0L-18-40Q0-50 18-40Z" fill="#4b5563" opacity=".28"/><circle r="13" fill="#111827" stroke="#fff" stroke-width="4.5"/><path id="chev" d="M0-8L6 6L0 3L-6 6Z" fill="#fff"/>';
let hl=null;
function paint2DTheme(){
 const d=isDark();
 outsideBg.setAttribute('fill',d?'#111316':'#e5e7eb');
 outLandEls.forEach(e=>{e.setAttribute('fill',d?'#181b20':'#dfe3e8');e.setAttribute('stroke',d?'#2b303a':'#cbd5e1')});
 outRoadCasings.forEach(r=>r.setAttribute('stroke',d?'#23272e':'#cbd5e1'));
 outRoadEls.forEach(r=>r.setAttribute('stroke',d?'#323741':'#ffffff'));
 outBldEls.forEach(b=>{b.setAttribute('fill',d?'#1f2329':'#f8fafc');b.setAttribute('stroke',d?'#374151':'#cbd5e1')});
 boundaryEl.setAttribute('fill',d?'#1a1d22':'#f3f4f6');boundaryEl.setAttribute('stroke',d?'#4b5563':'#9ca3af');
 schoolEl.setAttribute('fill',d?'#1a1d22':'#f3f4f6');schoolEl.setAttribute('stroke',d?'#4b5563':'#9ca3af');
 groundField.setAttribute('fill',d?'#22262d':'#e5e7eb');groundField.setAttribute('stroke',d?'#374151':'#cbd5e1');
 roadOutCasings.forEach(r=>r.setAttribute('stroke',d?'#23272e':'#b8bec8'));
 roadOutEls.forEach(r=>r.setAttribute('stroke',d?'#374151':'#ffffff'));
 edgeCasingEls.forEach(x=>x.el.setAttribute('stroke',x.foot?(d?'#23272e':'#cbd5e1'):(d?'#272b33':'#9ca3af')));
 edgeEls.forEach(x=>x.el.setAttribute('stroke',x.foot?(d?'#323741':'#f9fafb'):(d?'#4b5563':'#ffffff')));
 treeEls.forEach(t=>{t.setAttribute('fill',d?'#2d333b':'#d1d5db');t.setAttribute('stroke',d?'#1f2329':'#9ca3af')});
 courtRect.setAttribute('fill',d?'#22262d':'#e5e7eb');courtRect.setAttribute('stroke',d?'#4b5563':'#9ca3af');
 bShadowG.style.opacity=d?.5:.32;
 for(const id in bEls){if(!hl)bEls[id].style.fill=d?'#2d333b':(B2D[id]||'#ffffff')}
}
paint2DTheme();window.addEventListener('themechange',paint2DTheme);
let view={x:1150,y:860,s:.4}, zoomTarget=null, viewRot=0, cursorRotMode=false; // viewRot: shared 2D/Satellite rotation in radians
window.mapRot=0;
// Compass + 360-degree rotation controls: tap compass to reset North; toggle Orbit (↻) or Right/Shift-drag to rotate on the exact same horizontal cursor axis as 3D
const compassBtn=document.createElement('button');compassBtn.id='compassBtn';compassBtn.type='button';compassBtn.title='Tap to face north';compassBtn.setAttribute('aria-label','Compass: face north');
compassBtn.innerHTML='<svg viewBox="-20 -20 40 40" width="26" height="26" aria-hidden="true"><circle r="18" fill="#fff" stroke="#9ca3af" stroke-width="1.5"/><g id="needle"><path d="M0-14L5 0H-5Z" fill="#111827"/><path d="M0 14L5 0H-5Z" fill="#9ca3af"/><circle r="2" fill="#fff"/></g></svg>';
const compassNeedle=compassBtn.querySelector('#needle');
compassBtn.onclick=()=>{viewRot=0;window.mapRot=0;follow=false;$('#me').classList.remove('on');draw2();window.dispatchEvent(new Event('maprotchange'))};
const rotBtn=document.createElement('button');rotBtn.id='rotMode';rotBtn.type='button';rotBtn.title='Drag cursor to rotate 360° (same as 3D)';rotBtn.setAttribute('aria-label','Toggle cursor rotate mode');rotBtn.textContent='↻';
rotBtn.onclick=()=>{cursorRotMode=!cursorRotMode;rotBtn.classList.toggle('on',cursorRotMode);window.cursorRotMode=cursorRotMode;toast(cursorRotMode?'Cursor rotate mode on: drag to rotate 360°':'Pan mode: drag to move, right-drag or Shift+drag to rotate')};
const rotL=document.createElement('button');rotL.type='button';rotL.title='Rotate left 30°';rotL.setAttribute('aria-label','Rotate map left');rotL.textContent='⟲';
const rotR=document.createElement('button');rotR.type='button';rotR.title='Rotate right 30°';rotR.setAttribute('aria-label','Rotate map right');rotR.textContent='⟳';
rotL.onclick=()=>{follow=false;$('#me').classList.remove('on');viewRot-=Math.PI/6;window.mapRot=viewRot;draw2();window.dispatchEvent(new Event('maprotchange'))};
rotR.onclick=()=>{follow=false;$('#me').classList.remove('on');viewRot+=Math.PI/6;window.mapRot=viewRot;draw2();window.dispatchEvent(new Event('maprotchange'))};
$('#tools').prepend(compassBtn,rotBtn,rotL,rotR);
function fit(){const r=$('#s-map').getBoundingClientRect();if(!r.width)return;view={x:1140,y:860,s:Math.max(.2,Math.min(r.width/1980,r.height/1550))}}
function draw2(){const w=svg.clientWidth,h=svg.clientHeight;if(!w)return;
 svg.setAttribute('viewBox',`${view.x-w/view.s/2} ${view.y-h/view.s/2} ${w/view.s} ${h/view.s}`);
 const deg=viewRot*180/Math.PI;
 world.setAttribute('transform',viewRot?`rotate(${deg} ${view.x} ${view.y})`:'');
 compassNeedle.style.transform=`rotate(${window.mapRot}rad)`;
 labelG.style.display=view.s<.33?'none':'';
 labelG.querySelectorAll('text').forEach(t=>{t.style.fontSize=Math.max(17,11/view.s)+'px';t.setAttribute('transform',viewRot?`rotate(${-deg} ${t.getAttribute('x')} ${t.getAttribute('y')})`:'')});
 const k=Math.max(1,.55/view.s);
 user.setAttribute('transform',`translate(${pos}) scale(${k})`);
 for(const id of['#cone','#chev'])user.querySelector(id).setAttribute('transform',`rotate(${(heading+rot)*180/Math.PI})`);
 if(nav)dest.setAttribute('transform',`translate(${N[nav.p.node]}) scale(${k})`);}
let dragged=false;const ptr=new Map();
svg.addEventListener('contextmenu',e=>e.preventDefault());
for(const c of[svg,$('#m3')]){
 c.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,[e.clientX,e.clientY]);dragged=false});
 c.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];
  if(ptr.size===2){const other=[...ptr].find(([i])=>i!==e.pointerId)[1];zoom(dist(n,other)/(dist(o,other)||1));follow=false;$('#me').classList.remove('on');
   if(c===svg){viewRot+=Math.atan2(n[1]-other[1],n[0]-other[0])-Math.atan2(o[1]-other[1],o[0]-other[0]);window.mapRot=viewRot}dragged=true}
  else{const dx=n[0]-o[0],dy=n[1]-o[1];if(!dragged&&Math.abs(dx)+Math.abs(dy)<4)return;dragged=true;follow=false;zoomTarget=null;$('#me').classList.remove('on');
   if(c===svg){if(cursorRotMode||e.shiftKey||(e.buttons&2)){viewRot-=dx*.006;window.mapRot=viewRot;const cr=Math.cos(-viewRot),sr=Math.sin(-viewRot);view.y-=(dy*cr)/view.s*.35;view.x+=(dy*sr)/view.s*.35}
    else{const cr=Math.cos(-viewRot),sr=Math.sin(-viewRot);view.x-=(dx*cr-dy*sr)/view.s;view.y-=(dx*sr+dy*cr)/view.s}}
   else{orb.az-=dx*.006;orb.el=Math.max(.15,Math.min(1.5,orb.el+dy*.005))}}
  ptr.set(e.pointerId,n)});
 for(const t of['pointerup','pointercancel','pointerleave'])c.addEventListener(t,e=>ptr.delete(e.pointerId));
 c.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15)},{passive:false});
}
function zoom(f){zoomTarget=null;if(is3)orb.r=Math.max(40,Math.min(900,orb.r/f));else view.s=Math.max(.18,Math.min(4,view.s*f))}
$('#zi').onclick=()=>zoom(1.3);$('#zo').onclick=()=>zoom(1/1.3);
$('#me').onclick=()=>{follow=!follow;$('#me').classList.toggle('on',follow);if(follow){view.s=Math.max(view.s,1.1);orb.r=Math.min(orb.r,110);if(watch===null&&!nav)startGPS()}};
$('#survey').onclick=()=>{const on=planImg.style.display==='none';if(is3)toggle3();planImg.style.display=on?'':'none';flat.style.display=on?'none':'';for(const b in bEls)bEls[b].style.opacity=on?0:1;labelG.style.opacity=on?0:1;$('#survey').classList.toggle('on',on)};

/* ---------- 3D Surroundings (warm neutral context around campus) ---------- */
function drawSurroundings3D(){
 if(!window.__sc||!window.THREE||!D.surroundings)return;
 const bMat=new THREE.MeshLambertMaterial({color:0xe5dfd6,side:THREE.DoubleSide});
 const rMat=new THREE.MeshLambertMaterial({color:0xc9c2b8});
 if(Array.isArray(D.surroundings.roads))for(const r of D.surroundings.roads){
  const wd=Math.max(2,(ROAD_W[r.t]||14)*M);
  for(let i=1;i<r.p.length;i++){const A=w3(r.p[i-1]),B=w3(r.p[i]),l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(!l)continue;
   const o=new THREE.Mesh(new THREE.BoxGeometry(l+wd*.4,.14,wd),rMat);o.position.set((A[0]+B[0])/2,.01,(A[1]+B[1])/2);o.rotation.y=-Math.atan2(B[1]-A[1],B[0]-A[0]);window.__sc.add(o)}
 }
 if(Array.isArray(D.surroundings.blds))for(const b of D.surroundings.blds){
  if(!b.p||b.p.length<3)continue;
  const h=Math.max(3,b.h||8);
  const shape=new THREE.Shape();
  b.p.forEach((p,i)=>{const[x,z]=w3(p);i?shape.lineTo(x,-z):shape.moveTo(x,-z)});
  const geo=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  const mesh=new THREE.Mesh(geo,bMat);
  window.__sc.add(mesh);
 }
}

/* ---------- 3D map (architectural buildings, multi-tiered natural trees, shadows, temple, court & avenue) ---------- */
let T=null,orb={az:-.32,el:.58,r:320,t:null};
const w3=p=>[(p[0]-1150)*M,(p[1]-850)*M];
function init3(){
 if(!window.THREE)return false;
 let ren;try{ren=new THREE.WebGLRenderer({canvas:$('#m3'),antialias:true})}catch(e){return false}
 ren.setPixelRatio(Math.min(2,devicePixelRatio));
 ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
 const sc=new THREE.Scene();window.__sc=sc;drawSurroundings3D();
 const cam=new THREE.PerspectiveCamera(46,1,1,3000);
 const hemi=new THREE.HemisphereLight(0xfffcf5,0x6e5b49,.78);sc.add(hemi);
 const sun=new THREE.DirectionalLight(0xfff5e4,.88);sun.position.set(-180,320,140);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-0.0005;
 sun.shadow.camera.left=-310;sun.shadow.camera.right=310;sun.shadow.camera.top=280;sun.shadow.camera.bottom=-280;sun.shadow.camera.near=50;sun.shadow.camera.far=800;
 sc.add(sun);
 const fill=new THREE.DirectionalLight(0xedf4ff,.26);fill.position.set(200,150,-160);sc.add(fill);
 const mat=(c,o={})=>new THREE.MeshLambertMaterial(Object.assign({color:c},o));
 const shape=poly=>{const s=new THREE.Shape();poly.forEach((p,i)=>{const[x,z]=w3(p);i?s.lineTo(x,-z):s.moveTo(x,-z)});return s};
 const slab=(poly,h,y,m,sh=true)=>{const g=new THREE.ExtrudeGeometry(shape(poly),{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);o.position.y=y;o.castShadow=sh;o.receiveShadow=true;sc.add(o);return o};
 const groundMat=mat('#e4ddd3'),campMat=mat('#c5dca1'),roadMat=mat('#7f7870'),curbMat=mat('#cfc7bc'),footMat=mat('#dfb88c'),roofRedMat=mat('#b54b2c'),roofDarkOrangeMat=mat('#9e3c20'),roofGreenMat=mat('#3f6e62'),plinthMat=mat('#9c948b'),trimMat=mat('#dcd4c9'),glassMat=mat('#3b4a59'),fieldMat=mat('#b5cf8e');
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),groundMat);ground.rotation.x=-Math.PI/2;ground.position.y=-1.2;ground.receiveShadow=true;sc.add(ground);
 slab(D.boundary,1,-1,campMat,false);slab(D.school,1,-1,campMat,false);
 // Sports field & basketball court markings
 {const fPts=[[1680,450],[2020,480],[1980,820],[1660,790]];slab(fPts,.15,-.1,fieldMat,false);
  const fRing=new THREE.Mesh(new THREE.RingGeometry(14,15.5,32),mat('#ffffff'));fRing.rotation.x=-Math.PI/2;const fc=w3([1835,640]);fRing.position.set(fc[0],.12,fc[1]);sc.add(fRing);
  const ct=w3([1588,401]);const cPlane=new THREE.Mesh(new THREE.BoxGeometry(80*M,.25,126*M),mat('#c9956b'));cPlane.position.set(ct[0],.1,ct[1]);cPlane.receiveShadow=true;sc.add(cPlane);
  const cLine=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(74*M,.3,118*M)),new THREE.LineBasicMaterial({color:'#ffffff'}));cLine.position.set(ct[0],.15,ct[1]);sc.add(cLine);}
 const ribbon=(a,b,wd,m,y)=>{const A=w3(a),B=w3(b),l=Math.hypot(B[0]-A[0],B[1]-A[1]);const o=new THREE.Mesh(new THREE.BoxGeometry(l+wd*.6,.2,wd),m);o.position.set((A[0]+B[0])/2,y,(A[1]+B[1])/2);o.rotation.y=-Math.atan2(B[1]-A[1],B[0]-A[0]);o.receiveShadow=true;sc.add(o)};
 D.edges.forEach(([a,b])=>{const f=D.foot.includes(a+'-'+b);if(!f)ribbon(N[a],N[b],7.8,curbMat,.03);ribbon(N[a],N[b],f?2.4:6.2,f?footMat:roadMat,f?.14:.09)});
 D.roadOut.forEach(r=>r.slice(1).forEach((p,i)=>{ribbon(r[i],p,9.2,curbMat,0);ribbon(r[i],p,7.6,roadMat,.04)}));
 // Avenue streetlamps
 for(const k of['g1','w2','w4','r1','r3','r5','r7','r9']){const[lx,lz]=w3(N[k]);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.14,.2,6.5,6),mat('#374151'));pole.position.set(lx-2,3.25,lz-4.2);pole.castShadow=true;sc.add(pole);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.4,8,6),new THREE.MeshBasicMaterial({color:'#fef3c7'}));bulb.position.set(lx-2,6.6,lz-4.2);sc.add(bulb)}
 // Architectural multi-storey buildings with plinths, window bands, floor ledges, and rooftop detail
 const bMats3=[];
 D.buildings.forEach(b=>{const h=Math.max(3,b.f*3.4);const bm=mat(b.c);bMats3.push([bm,b.c]);
  slab(b.p,.55,0,plinthMat);
  const o=slab(b.p,h,.55,bm);o.userData.id=b.id;
  for(let f=0;f<b.f;f++){
   // Recessed horizontal window strip + architectural floor ledge
   const wy=0.55+f*3.4+1.35;
   b.p.forEach((p,i)=>{const q=b.p[(i+1)%b.p.length],A=w3(p),B=w3(q),dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz);if(len<1.5)return;
    const win=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.5,len-.9),1.15,.18),glassMat);
    win.position.set((A[0]+B[0])/2,wy,(A[1]+B[1])/2);win.rotation.y=-Math.atan2(dz,dx);sc.add(win);
   });
   if(f>0){slab(b.p,.22,.55+f*3.4-.11,trimMat,false)}
  }
  const rm=b.id==='canteen'||b.id==='sports'?roofGreenMat:(b.id==='cse'||b.id==='workshop'||b.id==='foundry'?roofDarkOrangeMat:roofRedMat);
  slab(b.p,.75,h+.55,rm);
  if(b.f>=3){const cp=cen(b.p),[rx,rz]=w3(cp);const topBox=new THREE.Mesh(new THREE.BoxGeometry(4.5,1.5,3.5),trimMat);topBox.position.set(rx,h+2,rz);topBox.castShadow=true;sc.add(topBox)}
 });
 // Campus Temple pavilion at N.temple
 {const[tx,tz]=w3(N.temple);
  const base=new THREE.Mesh(new THREE.BoxGeometry(6.5,.8,6.5),mat('#e7dcc8'));base.position.set(tx,.4,tz);base.castShadow=true;base.receiveShadow=true;sc.add(base);
  for(const[px,pz]of[[-2.2,-2.2],[2.2,-2.2],[-2.2,2.2],[2.2,2.2]]){const pil=new THREE.Mesh(new THREE.CylinderGeometry(.22,.26,3.2,8),mat('#f5efe6'));pil.position.set(tx+px,2.4,tz+pz);pil.castShadow=true;sc.add(pil)}
  const canopy=new THREE.Mesh(new THREE.BoxGeometry(7.2,.45,7.2),mat('#3f6e62'));canopy.position.set(tx,4.1,tz);canopy.castShadow=true;sc.add(canopy);
  const dome=new THREE.Mesh(new THREE.ConeGeometry(2.6,3.2,6),mat('#d99b38'));dome.position.set(tx,5.9,tz);dome.castShadow=true;sc.add(dome);
  const kalash=new THREE.Mesh(new THREE.SphereGeometry(.38,10,8),mat('#f59e0b'));kalash.position.set(tx,7.7,tz);sc.add(kalash);}
 // Organic multi-layered 3D trees + tall palms (instead of blocky low-poly icosahedrons)
 const roundTrees=[], palmTrees=[];
 TREES.forEach((t,i)=>{if(i%7===0)palmTrees.push(t);else roundTrees.push(t)});
 // Add signature palms near Temple, Gate, and Boys Hostel
 for(const pt of[[950,860,10],[985,875,9],[390,715,10],[1215,1300,11],[1185,1335,10]])palmTrees.push(pt);
 const trunkGeo=new THREE.CylinderGeometry(.18,.38,3.2,8), trunkMesh=new THREE.InstancedMesh(trunkGeo,mat('#6e472b'),roundTrees.length);
 trunkMesh.castShadow=true;trunkMesh.receiveShadow=true;
 const lobeGeo=new THREE.SphereGeometry(1,10,8);
 const lobeMat1=mat('#3d7a37'), lobeMat2=mat('#4f8c44'), lobeMat3=mat('#66a357');
 const lobe1=new THREE.InstancedMesh(lobeGeo,lobeMat1,roundTrees.length),
       lobe2=new THREE.InstancedMesh(lobeGeo,lobeMat2,roundTrees.length),
       lobe3=new THREE.InstancedMesh(lobeGeo,lobeMat3,roundTrees.length);
 [lobe1,lobe2,lobe3].forEach(l=>{l.castShadow=true;l.receiveShadow=true});
 const shDisc=new THREE.InstancedMesh(new THREE.CircleGeometry(1,12),new THREE.MeshBasicMaterial({color:'#2d4a26',transparent:true,opacity:.16,depthWrite:false}),roundTrees.length);
 const m4=new THREE.Object3D();
 roundTrees.forEach((t,i)=>{
  const[x,z]=w3(t),r=Math.max(1.8,t[2]*M*1.35),h=1+.18*(i%3);
  m4.rotation.set(0,0,0);m4.scale.set(1,h,1);m4.position.set(x,1.6*h,z);m4.updateMatrix();trunkMesh.setMatrixAt(i,m4.matrix);
  m4.rotation.set(-Math.PI/2,0,0);m4.scale.set(r*1.05,r*1.05,1);m4.position.set(x,.06,z);m4.updateMatrix();shDisc.setMatrixAt(i,m4.matrix);
  m4.rotation.set(0,0,0);
  m4.scale.set(r*.95,r*.82,r*.95);m4.position.set(x,3.1*h+r*.45,z);m4.updateMatrix();lobe1.setMatrixAt(i,m4.matrix);
  const a=(i*1.7)%(Math.PI*2);
  m4.scale.set(r*.72,r*.65,r*.72);m4.position.set(x+Math.cos(a)*r*.45,2.8*h+r*.3,z+Math.sin(a)*r*.45);m4.updateMatrix();lobe2.setMatrixAt(i,m4.matrix);
  m4.scale.set(r*.68,r*.62,r*.68);m4.position.set(x-Math.cos(a+.9)*r*.4,3.4*h+r*.5,z-Math.sin(a+.9)*r*.4);m4.updateMatrix();lobe3.setMatrixAt(i,m4.matrix);
 });
 sc.add(shDisc,trunkMesh,lobe1,lobe2,lobe3);
 // Palm trees (slender trunk + 5 arched frond leaves)
 const pTrunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.28,6.2,7),mat('#7c5a43'),palmTrees.length);pTrunk.castShadow=true;
 const pFrond=new THREE.InstancedMesh(new THREE.ConeGeometry(.75,3.2,5),mat('#5a9e48'),palmTrees.length*5);pFrond.castShadow=true;
 palmTrees.forEach((t,i)=>{
  const[x,z]=w3(t),scH=.9+.25*(i%3);
  m4.rotation.set(0,0,0);m4.scale.set(1,scH,1);m4.position.set(x,3.1*scH,z);m4.updateMatrix();pTrunk.setMatrixAt(i,m4.matrix);
  for(let f=0;f<5;f++){
   const ang=f*(Math.PI*2/5)+(i*.5);
   m4.position.set(x+Math.cos(ang)*1.3,6.1*scH,z+Math.sin(ang)*1.3);
   m4.rotation.set(0,-ang,Math.PI/2.4);m4.scale.set(1,1,1);m4.updateMatrix();
   pFrond.setMatrixAt(i*5+f,m4.matrix);
  }
 });
 sc.add(pTrunk,pFrond);
 {const[x,z]=w3(N.gate),gm=mat('#1e3a8a');for(const dz of[-6,6]){const p=new THREE.Mesh(new THREE.BoxGeometry(1.6,9,1.6),gm);p.position.set(x,4.5,z+dz);p.castShadow=true;sc.add(p)}const beam=new THREE.Mesh(new THREE.BoxGeometry(1.8,2,14),gm);beam.position.set(x,9.5,z);beam.castShadow=true;sc.add(beam)}
 const sprite=(text,p,y)=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=384;c.height=80;x.font='600 38px sans-serif';const w=Math.min(376,x.measureText(text).width+36);x.fillStyle='rgba(255,255,255,0.95)';x.fillRect((384-w)/2,8,w,64);x.fillStyle='#8f3600';x.textAlign='center';x.textBaseline='middle';x.fillText(text,192,42,340);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,sizeAttenuation:false}));const[a,b]=w3(p);s.position.set(a,y,b);s.scale.set(.19,.04,1);s.renderOrder=9;sc.add(s)};
 LABELS.forEach(l=>{if(['estate','toilet','stage','foundry','admin'].includes(Object.keys(SHORT).find(k=>SHORT[k]===l.t)))return;const b=D.buildings.find(b=>inside(l.p,b.p));sprite(l.t,l.p,b?b.f*3.4+6.5:7)});
 const paintScene=()=>{const d=isDark();const bg=d?'#1c1612':'#eef5fb';sc.background=new THREE.Color(bg);sc.fog=new THREE.Fog(bg,550,1350);hemi.intensity=d?.55:.78;sun.intensity=d?.45:.88;
  groundMat.color.set(d?'#241c16':'#e4ddd3');campMat.color.set(d?'#24351e':'#c5dca1');roadMat.color.set(d?'#4d4640':'#7f7870');footMat.color.set(d?'#6e523a':'#dfb88c');
  lobeMat1.color.set(d?'#2a5426':'#3d7a37');lobeMat2.color.set(d?'#356930':'#4f8c44');lobeMat3.color.set(d?'#427d3b':'#66a357');bMats3.forEach(([bm,c])=>bm.color.set(c))};
 paintScene();window.addEventListener('themechange',paintScene);
 // 3D navigator symbol (extruded campus-orange GPS arrow + directional sight cone + pulsing ring)
 const me=new THREE.Group();
 const navShape=new THREE.Shape();
 navShape.moveTo(0,2.8);navShape.lineTo(2.2,-2.2);navShape.lineTo(0,-1.1);navShape.lineTo(-2.2,-2.2);navShape.closePath();
 const rimGeo=new THREE.ExtrudeGeometry(navShape,{depth:0.9,bevelEnabled:true,bevelThickness:0.25,bevelSize:0.25,bevelSegments:2});
 rimGeo.rotateX(-Math.PI/2);
 const rimMesh=new THREE.Mesh(rimGeo,new THREE.MeshLambertMaterial({color:'#ffffff'}));
 rimMesh.position.y=0.5;rimMesh.scale.set(1.18,1,1.18);me.add(rimMesh);
 const arrowGeo=new THREE.ExtrudeGeometry(navShape,{depth:0.75,bevelEnabled:true,bevelThickness:0.15,bevelSize:0.12,bevelSegments:2});
 arrowGeo.rotateX(-Math.PI/2);
 const arrowMesh=new THREE.Mesh(arrowGeo,new THREE.MeshLambertMaterial({color:'#d94e1f'}));
 arrowMesh.position.y=1.15;me.add(arrowMesh);
 const coneGeo=new THREE.CircleGeometry(7.5,24,Math.PI/2-0.45,0.9);
 coneGeo.rotateX(-Math.PI/2);
 const coneMesh=new THREE.Mesh(coneGeo,new THREE.MeshBasicMaterial({color:'#e86a2c',transparent:true,opacity:0.28,side:THREE.DoubleSide,depthWrite:false}));
 coneMesh.position.y=0.35;me.add(coneMesh);
 const ring=new THREE.Mesh(new THREE.RingGeometry(3.2,4.0,36),new THREE.MeshBasicMaterial({color:'#c24e05',side:2,transparent:true,opacity:0.88}));ring.rotation.x=-Math.PI/2;ring.position.y=.4;me.add(ring);
 me.scale.set(1.15,1.15,1.15);sc.add(me);
 const rg=new THREE.Group();sc.add(rg);
 const pin=new THREE.Mesh(new THREE.ConeGeometry(2.6,7,12),mat('#b91c1c'));pin.rotation.x=Math.PI;sc.add(pin);
 const ray=new THREE.Raycaster();
 $('#m3').addEventListener('click',e=>{if(dragged)return;const r=e.target.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam);const h=ray.intersectObjects(sc.children).find(h=>h.object.userData.id);if(h){const q=PL.find(p=>p.b===h.object.userData.id);if(q)openPlace(q.id)}});
 T={ren,sc,cam,me,ring,rg,pin,key:'',look:new THREE.Vector3(0,0,0)};return true}
function draw3(t){const c=$('#m3'),w=c.clientWidth,h=c.clientHeight;if(!w)return;
 if(c.width!==Math.floor(w*T.ren.getPixelRatio())||c.height!==Math.floor(h*T.ren.getPixelRatio())){T.ren.setSize(w,h,false);T.cam.aspect=w/h;T.cam.updateProjectionMatrix()}
 const[x,z]=w3(pos);T.me.position.set(x,0,z);T.me.rotation.y=Math.PI-(heading+rot);
 T.ring.scale.setScalar(1+Math.sin(t/300)*.15);
 const key=nav?str(nav.pts):'';if(key!==T.key){T.key=key;T.rg.clear();if(nav)nav.pts.slice(1).forEach((p,i)=>{const A=w3(nav.pts[i]),B=w3(p),l=Math.hypot(B[0]-A[0],B[1]-A[1]);const o=new THREE.Mesh(new THREE.BoxGeometry(l+1,.5,2),new THREE.MeshBasicMaterial({color:'#d94e1f'}));o.position.set((A[0]+B[0])/2,.6,(A[1]+B[1])/2);o.rotation.y=-Math.atan2(B[1]-A[1],B[0]-A[0]);T.rg.add(o)})}
 T.pin.visible=!!nav;if(nav){const[a,b]=w3(N[nav.p.node]);T.pin.position.set(a,22+Math.sin(t/250)*2,b)}
 if(follow){let want=-(heading+rot),d=((want-orb.az+Math.PI*3)%(Math.PI*2))-Math.PI;if(nav){orb.az+=d*.04;orb.el+=(.55-orb.el)*.04}T.look.lerp(new THREE.Vector3(x,2,z),.1)}
 const flatR=Math.cos(orb.el)*orb.r;T.cam.position.set(T.look.x+Math.sin(orb.az)*flatR,Math.sin(orb.el)*orb.r,T.look.z+Math.cos(orb.az)*flatR);T.cam.lookAt(T.look);T.ren.render(T.sc,T.cam)}
function toggle3(){if(!is3&&!T&&!init3()){toast('3D is not available on this device. Staying on the 2D map.');return}
 is3=!is3;$('#m3').style.display=is3?'block':'none';svg.style.display=is3?'none':'';$('#t3').textContent=is3?'2D':'3D';
 if(is3){const a=w3(pos);T.look.set(follow?a[0]:0,0,follow?a[1]:0)}}
$('#t3').onclick=toggle3;


/* ---------- category highlight on the map ---------- */
const bCat=Object.fromEntries(D.buildings.map(b=>{const p=PL.find(p=>p.b===b.id);return[b.id,p?p.cat:'Campus']}));
function highlight(c){hl=c;const d=isDark();for(const id in bEls){const on=!c||bCat[id]===c;bEls[id].style.fill=on&&c?CATC[c]:(d?'#2d333b':(B2D[id]||'#ffffff'));bEls[id].style.opacity=on?1:.3}
 document.querySelectorAll('#catbar button').forEach(b=>b.classList.toggle('on',(b.dataset.c||null)===c))}
$('#catbar').innerHTML=Object.keys(CATC).map(c=>`<button data-c="${c==='All'?'':c}" style="--cc:${CATC[c]}">${c}</button>`).join('');
$('#catbar').onclick=e=>{const b=e.target.closest('button');if(b){const c=b.dataset.c||null;highlight(c===hl?null:c)}};

/* ---------- navigation ---------- */
const opts=PL.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
$('#from').innerHTML='<option value="me">My current position</option>'+opts;$('#to').innerHTML='<option value="">Choose destination</option>'+opts;$('#calat').innerHTML=opts;
$('#swap').onclick=()=>{const f=$('#from').value,t=$('#to').value;$('#from').value=t||'me';$('#to').value=f==='me'?'':f;preview()};
$('#from').onchange=$('#to').onchange=preview;
function setCurrentPlace(id,quiet){
 const p=P[id];if(!p)return;
 pos=N[p.node].slice();
 const loc=syncLocationLabels();
 $('#from').value='me';
 if(is3&&T){const a=w3(pos);T.look.set(a[0],0,a[1])}
 else{view.x=pos[0];view.y=pos[1];view.s=Math.max(view.s,1.15)}
 if(!watch&&!simT)$('#gps').textContent='Current location: '+loc;
 if(nav&&nav.live){nav=makeNav(nav.p);nav.live=true}
 else if($('#to').value){nav=makeNav(P[$('#to').value])}
 paint();
 if(!quiet)toast('Current location set to '+loc);
}
function makeNav(p){const pts=route(pos,p.node);const l=len(pts);return{p,pts,total:l,steps:directions(pts,p.name),next:1,warned:0,done:0,live:false}}
function preview(){if(nav&&nav.live)endNav();const f=$('#from').value,t=$('#to').value;
 if(f!=='me'){pos=N[P[f].node].slice()}
 const loc=syncLocationLabels();
 if(!watch&&!simT)$('#gps').textContent='Current location: '+loc;
 if(!t){nav=null;paint();if(f!=='me'){if(is3&&T){const a=w3(pos);T.look.set(a[0],0,a[1])}else{view.x=pos[0];view.y=pos[1];view.s=Math.max(view.s,1.1)}}return}
 nav=makeNav(P[t]);paint();if(!is3){const xs=nav.pts.map(p=>p[0]),ys=nav.pts.map(p=>p[1]),r=$('#s-map').getBoundingClientRect();
  if(r.width){view.x=(Math.min(...xs)+Math.max(...xs))/2;view.y=(Math.min(...ys)+Math.max(...ys))/2;view.s=Math.min(1.6,r.width/(Math.max(...xs)-Math.min(...xs)+200),r.height/(Math.max(...ys)-Math.min(...ys)+600))}}}
const mins=m=>Math.max(1,Math.round(m/75));
let lastRoute='';
function paint(){
 const s=nav?str(nav.pts):'';rl.setAttribute('points',s);dl.setAttribute('points',s);
 if(s!==lastRoute){lastRoute=s;rl.classList.remove('draw');void rl.getBoundingClientRect();if(s)rl.classList.add('draw')}dest.style.display=nav?'':'none';
 Object.entries(bEls).forEach(([k,e])=>e.classList.toggle('sel',!!nav&&nav.p.b===k));
 const live=nav&&nav.live;$('#plan').style.display=live?'none':'grid';$('#turn').style.display=live?'flex':'none';$('#stop').hidden=!nav;
 if(!nav){$('#dist').textContent='Pick a destination';$('#eta').textContent='';$('#steps').innerHTML='';$('#prog i').style.width=0;return}
 const left=Math.max(0,nav.total-nav.done);$('#dist').textContent=round(left)+' m';$('#eta').textContent=`about ${mins(left)} min to ${nav.p.name}`;
 $('#prog i').style.width=(100*nav.done/(nav.total||1))+'%';
 $('#steps').innerHTML=nav.steps.map((s,i)=>`<li>${esc(s.t)}${i<nav.steps.length-1?', then walk '+round(nav.steps[i+1].at-s.at)+' m':''}</li>`).join('');
 if(live){const n=nav.steps[nav.next]||nav.steps.at(-1),d=Math.max(0,n.at-nav.done);const ar=$('#arrow');if(ar.textContent!==(d>25?'↑':n.i)){ar.classList.remove('turn');void ar.offsetWidth;ar.classList.add('turn')}ar.textContent=d>25?'↑':n.i;$('#inst').textContent=d>25?'Continue straight':n.t;$('#sub').textContent=d>25?`Then ${n.t.toLowerCase()} in ${round(d)} m`:`In ${round(d)} m`}}
$('#lst').onclick=()=>{const e=$('#steps');e.style.display=e.style.display==='block'?'none':'block'};
function begin(mode){
 const id=$('#to').value;if(!id){toast('Choose a destination first.');return}
 stopSim();const f=$('#from').value;if(f!=='me')pos=N[P[f].node].slice();
 nav=makeNav(P[id]);nav.live=true;follow=true;$('#me').classList.add('on');zoomTarget=1.85;orb.r=100;
 heading=bearing(nav.pts[0],nav.pts[1]);
 speak(`Starting route to ${nav.p.name}. ${round(nav.total)} metres, about ${mins(nav.total)} minutes. ${nav.steps[0].t}.`);
 paint();if(mode==='sim')startSim();else startGPS()}
$('#start').onclick=()=>begin('gps');$('#sim').onclick=()=>begin('sim');
function endNav(keepVoice){stopSim();tourList=null;nav=null;follow=false;zoomTarget=null;$('#me').classList.remove('on');if(!keepVoice)stopVoice();paint()}
$('#stop').onclick=()=>{endNav();$('#to').value=''};
function progress(p){ // distance walked along the route, and distance off it
 let best={d:1e9,at:0},along=0;for(let i=1;i<nav.pts.length;i++){const A=nav.pts[i-1],B=nav.pts[i],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);
  const t=Math.max(0,Math.min(1,((p[0]-A[0])*dx+(p[1]-A[1])*dy)/(l*l||1))),d=dist(p,[A[0]+t*dx,A[1]+t*dy])*M;if(d<best.d)best={d,at:along+t*l*M};along+=l*M}return best}
function update(){
 syncLocationLabels();
 if(!nav||!nav.live){paint();return}
 const g=progress(pos),rem=Math.max(0,nav.total-g.at);
 const alt=route(pos,nav.p.node),altLen=len(alt);
 // Immediately switch paths if the user leaves the planned path (>6m) or turns onto a shorter shortcut (>3m savings)
 if(g.d>6||(altLen+3<rem&&alt.length>1)){
  const wasOff=g.d>12;
  const p=nav.p;nav={p,pts:alt,total:altLen,steps:directions(alt,p.name),next:1,warned:0,done:0,live:true};
  if(wasOff)speak('Rerouting.');
  paint();return}
 nav.done=g.at;
 while(nav.next<nav.steps.length-1&&nav.done>nav.steps[nav.next].at+3){nav.next++;nav.warned=0}
 const s=nav.steps[nav.next],d=s.at-nav.done,last=nav.next===nav.steps.length-1;
 if(nav.total-nav.done<6){const n=nav.p.name;speak(`You have arrived at ${n}. ${nav.p.info}`);toast('You have arrived at '+n);stopSim();nav.done=nav.total;paint();
  const pid=nav.p.id;const t=tourList;endNav(true);$('#to').value='';setTimeout(()=>openPlace(pid),700);if(t&&t.length){tourList=t;setTimeout(nextTour,6000)}return}
 if(!last&&d<8&&nav.warned<2){nav.warned=2;speak(s.t+' now.')}
 else if(d<30&&d>=8&&!nav.warned){nav.warned=1;speak(`In ${round(d)} metres, ${last?'you will arrive at '+nav.p.name:s.t.toLowerCase()}.`)}
 paint()}
let simT=null;
function startSim(){if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null}
 $('#gps').textContent='Simulated walk · '+syncLocationLabels();let at=0,lastT=performance.now();
 simT=setInterval(()=>{if(!nav)return stopSim();const now=performance.now();at+=Math.min(.5,(now-lastT)/1000)*6;lastT=now;
  let a=0;for(let i=1;i<nav.pts.length;i++){const A=nav.pts[i-1],B=nav.pts[i],l=dist(A,B)*M;if(a+l>=at||i===nav.pts.length-1){const t=Math.min(1,(at-a)/(l||1));pos=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];heading=bearing(A,B);break}a+=l}
  moving=now+200;update()},60)}
function stopSim(){clearInterval(simT);simT=null}
function toPlan(la,lo){const x=(lo-77.455)*111320*Math.cos(12.856*Math.PI/180),y=(12.856-la)*110600,[a,b,tx,ty]=D.geo;return[a*x-b*y+tx,b*x+a*y+ty]}
function gpsFail(msg){$('#gps').textContent=msg;toast(msg);if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null}}
function startGPS(lowAcc){
 const loc=syncLocationLabels();
 if(!navigator.geolocation)return gpsFail('Browser has no GPS · at '+loc+'. Pick your building in From or tap a building → I\'m here.');
 if(watch!==null&&!lowAcc)return;
 if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null}
 $('#gps').textContent=(lowAcc?'Trying Wi-Fi/network location · ':'Looking for GPS · ')+loc+'…';
 watch=navigator.geolocation.watchPosition(r=>{
  const{latitude:la,longitude:lo,accuracy:acc,heading:h}=r.coords;raw=toPlan(la,lo);const p=[raw[0]+cal[0],raw[1]+cal[1]];
  const s=snap(p);
  if(s.d*M>350){
   const cur=syncLocationLabels();
   const km=(s.d*M/1000).toFixed(1);
   const msg=s.d*M>1000?`${km} km away (desktop/Wi-Fi IP estimate)`:`${Math.round(s.d*M)} m off campus`;
   if(!window.__farTold){window.__farTold=1;toast(`Location read ${msg}. Pick "Admin Block" in From or tap a building → I'm here.`)}
   $('#gps').textContent=`Current location: ${cur} (GPS ${msg})`;
   return;
  }
  if(simT)return;
  const q=s.d*M<12?s.q:p;const moved=dist(q,pos)*M;
  if(h!=null&&!isNaN(h))heading=h*Math.PI/180;else if(moved>2)heading=bearing(pos,q);
  if(moved>1)moving=performance.now()+1500;pos=q;
  const newLoc=syncLocationLabels();
  if(!window.__fixTold){window.__fixTold=1;toast('Location found: '+newLoc)}$('#gps').textContent=`Live GPS (±${Math.round(acc)} m) · ${newLoc}`+(acc>30?' · Move near window/open area for tighter fix.':'');
  update();},
 e=>{
  if(!lowAcc&&(e.code===2||e.code===3)){startGPS(true);return}
  const cur=syncLocationLabels();
  if(e.code===1){
   const reason=window.isSecureContext?'Location permission blocked by browser/preview':'Live GPS requires HTTPS on phones';
   gpsFail(`${reason} · At ${cur} (pick building in From or tap a building → I'm here)`);
  }else{
   gpsFail(`No GPS signal indoors · At ${cur} (pick building in From or tap a building → I'm here)`);
  }
 },
 {enableHighAccuracy:!lowAcc,maximumAge:lowAcc?60000:3000,timeout:lowAcc?15000:8000});
}
if($('#gpsbtn'))$('#gpsbtn').onclick=()=>{window.__farTold=0;window.__fixTold=0;if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null}follow=true;$('#me').classList.add('on');startGPS(false)};
$('#cal').onclick=()=>{if(!raw)return toast('Start GPS first, so there is a reading to correct.');const t=N[P[$('#calat').value].node];const c=[t[0]-raw[0],t[1]-raw[1]];if(Math.hypot(...c)*M>60)return toast('That is over 60 m from the GPS reading. Check the place you picked.');cal=c;pos=t.slice();store.set('cal',cal);toast('Correction saved.')};
$('#calx').onclick=()=>{cal=[0,0];store.set('cal',cal);toast('Correction removed.')};
function goTo(id,mode){$('#from').value='me';$('#to').value=id;show('map');preview();if(mode)begin(mode)}
function nextTour(){if(!tourList||!tourList.length)return;const t=tourList.shift(),keep=tourList;goTo(t);begin('sim');tourList=keep}
function startTour(){endNav();pos=N.gate.slice();tourList=['gate','cse','ece','mech','civil','canteen','hostel'];nextTour()}
if($('#tour'))$('#tour').onclick=startTour;

/* ---------- screens ---------- */
const TABS=[['map','Map','<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'],['places','Places','<path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'],['photos','Photos','<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M4 18l6-5 4 3 3-2 4 3"/>'],['luna','Luna','<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.500z"/>'],['set','Voice','<path d="M11 5L6 9H3v6h3l5 4zM16 9a4 4 0 010 6M19 6a8 8 0 010 12"/>']];
$('#nav').innerHTML=TABS.map(([id,t,i])=>`<button data-go="${id}" style="--tc:${TCOL[id]}"><svg viewBox="0 0 24 24">${i}</svg>${t}</button>`).join('');
let fitted=false;
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id==='s-'+id));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.go===id));document.body.dataset.screen=id;if(id==='map'&&!fitted){fit();fitted=true}}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]'),p=e.target.closest('[data-place]');if(g)show(g.dataset.go);if(p)openPlace(p.dataset.place)});
const card=(p,i=0)=>`<button class="card" data-place="${p.id}" style="--i:${i};--cc:${CATC[p.cat]||'#c24e05'}">${p.ph?`<img src="${D.photos[p.ph]}" alt="${esc(p.name)}" loading="lazy">`:`<div class="ph">${esc(p.name[0])}</div>`}<span>${esc(p.name)}<small>${p.cat}</small></span></button>`;
const chip=(p,t)=>`<button class="chip" data-place="${p.id}">${esc(SHORT[p.id]||p.name)}${t?' · '+t:''}</button>`;
let favs=store.get('favs',[]).filter(i=>P[i]);
let cat='All';
function listPlaces(){$('#cats').innerHTML=['All',...new Set(PL.map(p=>p.cat))].map(c=>`<button class="chip ${c===cat?'on':''}" data-cat="${c}">${c}</button>`).join('');$('#list').innerHTML=PL.filter(p=>cat==='All'||p.cat===cat).map(card).join('')}
$('#cats').onclick=e=>{if(e.target.dataset.cat){cat=e.target.dataset.cat;listPlaces()}};listPlaces();
const seen=new Set();$('#gal').innerHTML=PL.filter(p=>p.ph&&!seen.has(p.ph)&&seen.add(p.ph)).map(card).join('');
function openPlace(id){const p=P[id],d=$('#dlg'),b=p.b&&PL.filter(x=>x.b===p.b&&x.id!==id);
 d.innerHTML=`${p.ph?`<img src="${D.photos[p.ph]}" alt="${esc(p.name)}">`:''}<div class="in"><h2>${esc(p.name)}</h2><p>${esc(p.info)}</p><p style="color:var(--mut)">${round(len(route(pos,p.node)))} m walk from your position</p>${b&&b.length?'<div class="chips">'+b.map(x=>chip(x)).join('')+'</div>':''}<div class="row"><button class="btn" data-a="go">Directions</button><button class="btn alt" data-a="here">I'm here</button><button class="btn alt" data-a="fav">${favs.includes(id)?'Saved ✓':'Save'}</button><button class="btn alt" data-a="say">Listen</button><button class="btn alt" data-a="x">Close</button></div></div>`;
 d.onclick=e=>{const a=e.target.dataset.a;if(e.target.dataset.place){d.close();return}if(!a)return;if(a==='say')return speak(p.name+'. '+p.info,true);if(a==='here'){d.close();show('map');setCurrentPlace(id);return}if(a==='fav'){favs=favs.includes(id)?favs.filter(x=>x!==id):[...favs,id];store.set('favs',favs);e.target.textContent=favs.includes(id)?'Saved ✓':'Save';return}d.close();if(a==='go')goTo(id)};
 if(!d.open)d.showModal()}

/* ---------- Luna ---------- */
let ai=true,history=[];
const chatEl=$('#chat');
function bubble(t,who){const m=document.createElement('div');m.className='msg '+who;m.textContent=t;chatEl.appendChild(m);chatEl.scrollTop=1e9;return m}
function findPlace(q){let best=null,n=0;for(const p of PL)for(const a of[p.name.toLowerCase(),...p.al])if(a.length>n&&new RegExp('\\b'+a.replace(/[^a-z0-9 ]/g,'.')+'(s|\\b)').test(q)){best=p;n=a.length}return best}
function rules(text){const q=text.toLowerCase(),p=findPlace(q);
 if(/\b(stop|cancel|end)\b/.test(q))return{reply:'Navigation stopped.',action:'stop'};
 if(/unmute|voice on/.test(q))return{reply:'Voice is on.',action:'unmute'};
 if(/mute|quiet|voice off/.test(q))return{reply:'Voice is off.',action:'mute'};
 if(/\btour\b/.test(q))return{reply:'Starting the campus tour from the main gate. It is a simulated walk.',action:'tour'};
 if(/\b3 ?d\b/.test(q))return{reply:'Here is the 3D map.',action:'3d'};
 if(/\b2 ?d\b/.test(q))return{reply:'Here is the 2D map.',action:'2d'};
 if(/where am i|my location/.test(q)){const[c,d]=PL.map(p=>[p,dist(pos,N[p.node])*M]).sort((a,b)=>a[1]-b[1])[0];return{reply:`Your marker is about ${round(d)} m from ${c.name}.`,action:'locate'}}
 if(p){const m=len(route(pos,p.node));
  if(/how far|how long|distance/.test(q))return{reply:`${p.name} is about ${round(m)} m away, around ${mins(m)} min on foot.`};
  if(/what|about|tell|which floor|room/.test(q)&&!/take|go|navigate|direction|how do/.test(q))return{reply:p.info,action:'show',place:p.id};
  return{reply:`${p.name} is ${round(m)} m away, about ${mins(m)} min. I have put the route on the map. Tap Start navigation, or Simulate walk to preview it.`,action:'route',place:p.id}}
 if(/hi\b|hello|hey|namaste/.test(q))return{reply:'Hello! Tell me where you want to go.'};
 if(/department/.test(q))return{reply:'Departments: ECE, Computer Science and Information Science, Civil, and Mechanical (with its workshop and foundry). Which one?'};
 return{reply:'I can find places, measure walks, start a tour and control the voice. Try "take me to the canteen" or "where is the placement cell".'}}
function act(a,id){if(a==='route'&&P[id])setTimeout(()=>goTo(id),900);else if(a==='show'&&P[id])openPlace(id);else if(a==='stop')endNav();else if(a==='mute')setMute(true);else if(a==='unmute')setMute(false);else if(a==='tour')setTimeout(startTour,1200);else if(a==='3d'||a==='2d'){show('map');if(is3!==(a==='3d'))toggle3()}else if(a==='locate'){show('map');follow=true;zoomTarget=1.85;$('#me').classList.add('on')}}
let busy=false;
async function ask(text){text=text.trim();if(!text||busy)return;busy=true;bubble(text,'u');const m=bubble('…','l');let r=null;
 const simple=/^(stop|cancel|end|mute|unmute|voice o|3 ?d|2 ?d|where am i|start (the )?tour|take me|navigate|go to)/i.test(text)&&(findPlace(text.toLowerCase())||!/take me|navigate|go to/i.test(text));
 if(ai&&!simple){const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),25000);
  try{const res=await fetch('/.netlify/functions/luna',{method:'POST',signal:ctrl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,history:history.slice(-6)})});
   if(!res.ok)throw new Error('luna '+res.status);
   r=await res.json();
   $('#lmode').textContent='Campus guide · Gemini AI';
  }catch(e){$('#lmode').textContent='Campus guide · Offline fallback';r=null}
  finally{clearTimeout(t)}}
 if(!r||typeof r.reply!=='string')r=rules(text);
 m.textContent=r.reply;chatEl.scrollTop=1e9;history.push({user:text,luna:r.reply});speak(r.reply);act(r.action,r.place);busy=false}
$('#ask').onsubmit=e=>{e.preventDefault();const i=$('#say');if(busy)return;ask(i.value);i.value=''};
$('#quick').innerHTML=['Take me to the canteen','Where can I eat?','Where is the placement cell?','Start the tour'].map(t=>`<button type="button" class="chip">${t}</button>`).join('');
$('#quick').onclick=e=>{if(e.target.matches('button'))ask(e.target.textContent)};
bubble('Hi, I am Luna. Where would you like to go on campus?','l');
(()=>{const mic=$('#mic');mic.hidden=true;
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(R){mic.hidden=false;const r=new R();r.lang='en-IN';r.onresult=e=>ask(e.results[0][0].transcript);r.onstart=()=>mic.classList.add('live');r.onend=()=>mic.classList.remove('live');r.onerror=()=>toast('I could not hear you. Please try again or type.');mic.onclick=()=>{try{r.start()}catch(e){}}}
 $('#lmode').textContent='Campus guide · Gemini AI'})();

/* ---------- start ---------- */
$('#enter').onclick=()=>{document.documentElement.classList.add('skip-splash');$('#splash').classList.add('gone');setTimeout(()=>$('#splash').hidden=true,600);speak('Welcome to Vivekananda Institute of Technology. I am Luna, your campus guide.')};
(function applyQRParams(){
 const qp=new URLSearchParams(location.search);
 const at=qp.get('at'), to=qp.get('to');
 if(at&&P[at])setCurrentPlace(at,true);
 if(to&&P[to]){$('#to').value=to;preview()}
})();
$('#gps').textContent='Current location: '+syncLocationLabels();show('map');paint();
(function loop(t){if($('#s-map').classList.contains('on')){if(is3)draw3(t||0);else{if(follow){view.x+=(pos[0]-view.x)*.18;view.y+=(pos[1]-view.y)*.18;if(nav&&nav.live){const want=-(heading+rot),d=((want-viewRot+Math.PI*3)%(Math.PI*2))-Math.PI;viewRot+=d*.08;window.mapRot=viewRot}if(zoomTarget){view.s+=(zoomTarget-view.s)*.06;if(Math.abs(zoomTarget-view.s)<.01)zoomTarget=null}}draw2()}}requestAnimationFrame(loop)})();

/* ---------- Location prompt, shown once the map is open ---------- */
// Your choice of "Don't allow" is remembered in this browser, so the dialog does not keep coming back.
(function locationPrompt(){
 const KEY='vkit-loc';
 const read=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}};
 const save=v=>{try{localStorage.setItem(KEY,v)}catch(e){}};
 const primary='border:0;border-radius:12px;padding:12px;background:#c24e05;color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer;width:100%';
 const secondary='border:1px solid #d1d5db;border-radius:12px;padding:12px;background:#f9fafb;color:#1f2937;font:600 14px system-ui,sans-serif;cursor:pointer;width:100%';
 const dlg=document.createElement('div');
 dlg.id='locdlg';
 dlg.style.cssText='position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(20,10,5,.45)';
 dlg.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="locTitle" style="width:min(360px,100%);border-radius:18px;padding:20px;background:#ffffff;color:#2b1a10;box-shadow:0 20px 50px rgba(0,0,0,.3);font:14px/1.5 system-ui,sans-serif">'
  +'<h2 id="locTitle" style="margin:0 0 6px;font:700 18px system-ui,sans-serif">Turn on location?</h2>'
  +'<p style="margin:0 0 16px;color:#6b5548">Your location shows where you are on campus and guides your walk. It works on any Wi-Fi or mobile data. It is not saved or shared.</p>'
  +'<div style="display:grid;gap:8px">'
  +'<button id="locAllow" type="button" style="'+primary+'">Allow location</button>'
  +'<button id="locLater" type="button" style="'+secondary+'">Not now</button>'
  +'<button id="locNo" type="button" style="'+secondary+'">Don\'t allow</button>'
  +'</div></div>';
 document.body.appendChild(dlg);
 const hide=()=>{dlg.style.display='none'};
 const show=()=>{dlg.style.display='flex'};
 dlg.querySelector('#locAllow').onclick=()=>{hide();toast('Looking for your location. Your browser may ask permission first.');startGPS()};
 dlg.querySelector('#locLater').onclick=hide;
 dlg.querySelector('#locNo').onclick=()=>{save('no');hide();toast('Location is off. Use Simulate walk on the map to try a route.')};

 if(!navigator.geolocation||read()==='no')return;
 const ask=()=>setTimeout(()=>{if(raw===null&&watch===null)show()},700);
 if(!navigator.permissions){ask();return}
 navigator.permissions.query({name:'geolocation'}).then(s=>{
  if(s.state==='granted'){if(watch===null)startGPS()}
  else if(s.state==='prompt')ask();
  // If location is blocked in the browser, there is nothing to ask; the map explains how to allow it.
 }).catch(ask);
})();