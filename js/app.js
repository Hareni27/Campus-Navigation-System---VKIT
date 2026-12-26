const D=window.VKIT_DATA;
const $=s=>document.querySelector(s), NS='http://www.w3.org/2000/svg';
const M=D.mpp, dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('vkit-'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('vkit-'+k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(e.t);e.t=setTimeout(()=>e.style.display='none',5000)}

/* places: id,name,node,building,category,photo,info,aliases */
const PL=[
['gate','Main Gate','gate',null,'Campus','gate','The main entrance, on the west side of campus.','entrance|gate|exit'],
['placement','Career Counselling & Placement Cell','admin','library','Offices','placement','Career counselling and placement cell, in the administration wing.','placement|career|counselling|jobs'],
['cse','CSE Department','cse','cse','Departments','cse','Computer Science and Engineering department, the orange block south of the main road.','cse|computer science|computer'],
['ise','ISE Department','cse','cse','Departments',null,'Information Science and Engineering department, in the same block as CSE.','ise|information science|information'],
['ece','EC Department','ece','ece','Departments','ece','Electronics and Communication Engineering department, the pink multi-storey block north of the main road.','ec|ece|electronics|communication'],
['mech','Mechanical Department','mech','mech','Departments','mech','Department of Mechanical Engineering. The entrance is up the steps behind the flower arch.','mech|mechanical'],
['civil','Civil Department','civil','civil','Departments','civil','Department of Civil Engineering.','civil'],
['workshop','Workshop','workshop','workshop','Departments','workshop','Mechanical workshop building.','workshop|work shop'],
['lab','Laboratory','foundry','foundry','Departments',null,'Foundry and forging laboratory, next to the workshop.','lab|laboratory|foundry'],
['temple','Temple','temple',null,'Campus',null,'Campus temple near the canteen pathway.','temple|mandir'],
['canteen','Canteen','canteen','canteen','Food','canteen','Open-sided canteen with outdoor seating.','canteen|food|eat|lunch|tea|snack|hungry'],
['seminar','Seminar Hall','seminar','library','Academic',null,'Seminar hall at the east end of the library block.','seminar|auditorium|hall'],
['admin','Admin Block','admin','library','Offices',null,'Administration office, in the north wing of the library block.','admin|administration|office|fees|principal'],
['puc','PU Building','puc','puc','Academic',null,'Pre-university college building.','pu|puc|pre university|pu building'],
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
 const t=Math.max(0,Math.min(1,((p[0]-A[0])*dx+(p[1]-A[1])*dy)/(dx*dx+dy*dy)));const q=[A[0]+t*dx,A[1]+t*dy],d=dist(p,q);
 if(!best||d<best.d)best={q,d,a,b}}return best}
function route(from,toNode){ // from: point
 const s=snap(from),dst={},prev={},todo=new Set(Object.keys(N));
 todo.forEach(k=>dst[k]=1e9);dst[s.a]=dist(s.q,N[s.a]);dst[s.b]=dist(s.q,N[s.b]);
 while(todo.size){let u;for(const k of todo)if(!u||dst[k]<dst[u])u=k;todo.delete(u);if(u===toNode)break;
  for(const v of G[u]){const d=dst[u]+dist(N[u],N[v]);if(d<dst[v]){dst[v]=d;prev[v]=u}}}
 const pts=[];for(let k=toNode;k;k=prev[k])pts.unshift(N[k]);
 const all=[from,s.q,...pts];
 // drop repeats and a needless out-and-back at the start
 const o=all.filter((p,i)=>!i||dist(p,all[i-1])>2);
 if(o.length>3){const[,a,b,c]=o;if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<60&&(b[0]-a[0])*(c[0]-a[0])+(b[1]-a[1])*(c[1]-a[1])<0)o.splice(2,1)}
 return o.length>1?o:[from,N[toNode]];
}
const len=pts=>pts.reduce((s,p,i)=>i?s+dist(p,pts[i-1])*M:0,0);
const rot=D.rot*Math.PI/180;
const bearing=(a,b)=>(Math.atan2(b[0]-a[0],a[1]-b[1])-rot+Math.PI*4)%(Math.PI*2); // radians from true north
const compass=r=>['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(r/(Math.PI/4))%8];
const round=m=>m<15?Math.max(1,Math.round(m)):Math.round(m/5)*5;
function directions(pts,name){
 const out=[];let acc=0,along=0,h=bearing(pts[0],pts[1]);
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

const CATC={All:'#c24e05',Academic:'#2563eb',Departments:'#c24e05',Food:'#16a34a',Sports:'#0d9488',Stay:'#7c3aed',Offices:'#db2777',Facilities:'#64748b',Campus:'#ca8a04'};
const TCOL={home:'#c24e05',map:'#0d9488',places:'#2563eb',photos:'#db2777',luna:'#7c3aed',set:'#64748b'};
/* ---------- state ---------- */
let pos=N.gate.slice(), heading=Math.PI/2, nav=null, follow=false, is3=false, watch=null, raw=null, cal=store.get('cal',[0,0]), tourList=null, moving=0;

/* ---------- 2D map ---------- */
const svg=$('#m2');
function el(tag,a,parent=svg){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);parent.appendChild(e);return e}
const str=pts=>pts.map(p=>p.join(',')).join(' ');
// Land around the survey, drawn first so it sits behind the campus. Roads and buildings from OpenStreetMap are added to it once loaded.
const outsideG=el('g',{id:'outside'});
el('rect',{x:-4000,y:-4000,width:10000,height:10000,fill:'#f2ede4'},outsideG);
el('polygon',{points:str(D.boundary),fill:'#eef3df',stroke:'#8f3600','stroke-width':4});
el('polygon',{points:str(D.school),fill:'#eef3df',stroke:'#8f3600','stroke-width':4});
D.roadOut.forEach(r=>el('polyline',{points:str(r),fill:'none',stroke:'#c9bdb2','stroke-width':30,'stroke-linejoin':'round'}));
const planImg=el('image',{href:'assets/plan.jpg',x:0,y:0,width:2200,height:1798,opacity:.9});planImg.style.display='none';
const flat=el('g',{});
D.edges.forEach(([a,b])=>{const foot=D.foot.includes(a+'-'+b);el('line',{x1:N[a][0],y1:N[a][1],x2:N[b][0],y2:N[b][1],stroke:foot?'#e3b990':'#bfb3a9','stroke-width':foot?9:24,'stroke-linecap':'round'},flat)});
// trees, kept clear of buildings and paths
function inside(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!=(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const TREES=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let i=0;i<4000&&TREES.length<520;i++){const p=[230+rnd()*1920,190+rnd()*1150];
 if(!inside(p,D.boundary)||snap(p).d<28||D.buildings.some(b=>inside(p,b.p)||b.p.some(q=>dist(p,q)<22)))continue;
 if(p[0]>1650&&p[1]<790)continue; if(p[0]>1540&&p[0]<1660&&p[1]<480)continue; TREES.push([p[0],p[1],6+rnd()*7])}
TREES.forEach(t=>el('circle',{cx:t[0],cy:t[1],r:t[2],fill:'#8fbf6a',opacity:.75},flat));
el('rect',{x:1548,y:338,width:80,height:126,fill:'#e8c9a0',stroke:'#fff','stroke-width':3},flat);
const bEls={};
D.buildings.forEach(b=>{const e=el('polygon',{points:str(b.p),class:'bld',fill:b.c});bEls[b.id]=e;e.onclick=()=>{const q=PL.find(p=>p.b===b.id);if(!dragged&&q)openPlace(q.id)}});
const labelG=el('g',{});
function cen(p){return[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]}
const where=p=>p.id!=='admin'&&p.b?cen(D.buildings.find(b=>b.id===p.b).p):N[p.node];
const LABELS=Object.keys(SHORT).filter(id=>id==='library'||P[id]).map(id=>({t:SHORT[id],p:id==='library'?[735,610]:id==='admin'?[540,370]:where(P[id])}));
LABELS.forEach(l=>{el('text',{x:l.p[0],y:l.p[1],class:'lbl'},labelG).textContent=l.t});
const rl=el('polyline',{id:'route',points:''}),dl=el('polyline',{id:'dash',points:''});
const dest=el('g',{});dest.innerHTML='<path d="M0 0C-8-18-20-24-20-38a20 20 0 1 1 40 0C20-24 8-18 0 0Z" fill="#8f3600" stroke="#fff" stroke-width="3"/><circle cy="-38" r="7" fill="#fff"/>';dest.style.display='none';
const user=el('g',{});user.innerHTML='<circle class="pulse" r="12"/><path id="cone" d="M0 0L-18-40Q0-50 18-40Z" fill="#c24e05" opacity=".35"/><circle r="13" fill="#c24e05" stroke="#fff" stroke-width="5"/><path id="chev" d="M0-8L6 6L0 3L-6 6Z" fill="#fff"/>';
let view={x:1150,y:860,s:.4}, zoomTarget=null, viewRot=0; // viewRot: 2D map turned by two fingers (radians) // zoomTarget: the zoom the camera eases to when a route starts
// Compass: the needle turns with the 2D map. A tap turns the map back to face north.
const compassBtn=document.createElement('button');compassBtn.id='compassBtn';compassBtn.type='button';compassBtn.title='Tap to face north';compassBtn.setAttribute('aria-label','Compass: face north');
compassBtn.innerHTML='<svg viewBox="-20 -20 40 40" width="26" height="26" aria-hidden="true"><circle r="18" fill="#fff" stroke="#c9bdb2" stroke-width="1.5"/><g id="needle"><path d="M0-14L5 0H-5Z" fill="#c24e05"/><path d="M0 14L5 0H-5Z" fill="#8f9aa6"/><circle r="2" fill="#fff"/></g></svg>';
const compassNeedle=compassBtn.querySelector('#needle');
compassBtn.onclick=()=>{viewRot=0;draw2()};
$('#tools').prepend(compassBtn);
function fit(){const r=$('#s-map').getBoundingClientRect();if(!r.width)return;view={x:1140,y:860,s:Math.max(.2,Math.min(r.width/1980,r.height/1550))}}
function draw2(){const w=svg.clientWidth,h=svg.clientHeight;if(!w)return;
 svg.setAttribute('viewBox',`${view.x-w/view.s/2} ${view.y-h/view.s/2} ${w/view.s} ${h/view.s}`);
 const ca=Math.abs(Math.cos(viewRot)),sa=Math.abs(Math.sin(viewRot)),asp=Math.max(w/h,h/w);
 svg.style.transformOrigin='50% 50%';svg.style.transform=viewRot?`rotate(${viewRot}rad) scale(${ca+sa*asp})`:'';
 compassNeedle.style.transform=`rotate(${window.streetOn?0:viewRot}rad)`;
 labelG.style.display=view.s<.33?'none':'';labelG.querySelectorAll('text').forEach(t=>t.style.fontSize=Math.max(17,11/view.s)+'px');
 const k=Math.max(1,.55/view.s);
 user.setAttribute('transform',`translate(${pos}) scale(${k})`);
 for(const id of['#cone','#chev'])user.querySelector(id).setAttribute('transform',`rotate(${(heading+rot)*180/Math.PI})`);
 if(nav)dest.setAttribute('transform',`translate(${N[nav.p.node]}) scale(${k})`);}
let dragged=false;const ptr=new Map();
for(const c of[svg,$('#m3')]){
 c.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,[e.clientX,e.clientY]);dragged=false});
 c.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];
  if(ptr.size===2){const other=[...ptr].find(([i])=>i!==e.pointerId)[1];zoom(dist(n,other)/(dist(o,other)||1));
   if(c===svg){viewRot+=Math.atan2(n[1]-other[1],n[0]-other[0])-Math.atan2(o[1]-other[1],o[0]-other[0])}dragged=true}
  else{const dx=n[0]-o[0],dy=n[1]-o[1];if(!dragged&&Math.abs(dx)+Math.abs(dy)<4)return;dragged=true;follow=false;$('#me').classList.remove('on');
   if(c===svg){const cr=Math.cos(-viewRot),sr=Math.sin(-viewRot);view.x-=(dx*cr-dy*sr)/view.s;view.y-=(dx*sr+dy*cr)/view.s}else{orb.az-=dx*.006;orb.el=Math.max(.15,Math.min(1.5,orb.el+dy*.005))}}
  ptr.set(e.pointerId,n)});
 for(const t of['pointerup','pointercancel','pointerleave'])c.addEventListener(t,e=>ptr.delete(e.pointerId));
 c.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15)},{passive:false});
}
function zoom(f){if(is3)orb.r=Math.max(40,Math.min(900,orb.r/f));else view.s=Math.max(.18,Math.min(4,view.s*f))}
$('#zi').onclick=()=>zoom(1.3);$('#zo').onclick=()=>zoom(1/1.3);
$('#me').onclick=()=>{follow=!follow;$('#me').classList.toggle('on',follow);if(follow){view.s=Math.max(view.s,1.1);orb.r=Math.min(orb.r,110);if(watch===null&&!nav)startGPS()}};
$('#survey').onclick=()=>{const on=planImg.style.display==='none';if(is3)toggle3();planImg.style.display=on?'':'none';flat.style.display=on?'none':'';for(const b in bEls)bEls[b].style.opacity=on?0:1;labelG.style.opacity=on?0:1;$('#survey').classList.toggle('on',on)};

/* ---------- Surroundings (3D) ---------- */
// Free OpenStreetMap data, about 1 km around campus, fetched once and shared by the 2D and 3D maps.
// Anything inside your survey is skipped, because the campus itself is drawn from the survey.
let surroundingsLoaded=false,osmPromise=null;
function getSurroundings(){
 if(!osmPromise){
  const q='[out:json][timeout:25];(way["building"](around:1000,12.856,77.455);way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|living_street)$"](around:1000,12.856,77.455););out geom;';
  osmPromise=fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)})
   .then(r=>{if(!r.ok)throw new Error('overpass');return r.json()})
   .then(j=>(j.elements||[]).filter(w=>w.geometry&&w.geometry.length>1))
   .catch(e=>{osmPromise=null;throw e});
 }
 return osmPromise;
}
// 2D: the land around the survey gets OpenStreetMap roads and buildings, so the space is no longer empty
const ROAD_W={motorway:40,trunk:40,primary:34,secondary:28,tertiary:24};
function loadOutside2D(){
 getSurroundings().then(els=>{
  for(const w of els){
   const pts=w.geometry.map(g=>toPlan([g.lat,g.lon]));
   if(pts.every(p=>inside(p,D.boundary)))continue;
   const t=w.tags||{};
   if(t.building){el('polygon',{points:str(pts),fill:'#e6dccf',stroke:'#cbbca9','stroke-width':3},outsideG);continue}
   const width=ROAD_W[t.highway]||16;
   el('polyline',{points:str(pts),fill:'none',stroke:'#d8cdbd','stroke-width':width+6,'stroke-linejoin':'round','stroke-linecap':'round'},outsideG);
   el('polyline',{points:str(pts),fill:'none',stroke:'#fffdf9','stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'round'},outsideG);
  }
 }).catch(()=>{});
}
loadOutside2D();
function loadSurroundings(){
 if(surroundingsLoaded||!window.__sc||!window.THREE)return;surroundingsLoaded=true;
 getSurroundings().then(els=>{
   const material=new THREE.MeshLambertMaterial({color:0xe9d8c8,side:THREE.DoubleSide});
   for(const w of els){
    if(!w.tags||!w.tags.building||w.geometry.length<3)continue;
    const c=w.geometry.reduce((s,g)=>[s[0]+g.lat,s[1]+g.lon],[0,0]).map(v=>v/w.geometry.length);
    const cp=toPlan(c);
    if(cp[0]>0&&cp[0]<2200&&cp[1]>0&&cp[1]<1798)continue;
    const t=w.tags||{};
    const levels=parseFloat(t['building:levels']);
    const h=Math.max(3,parseFloat(t.height)||(levels?levels*3.4:9));
    const shape=new THREE.Shape(w.geometry.map(g=>{const q=w3(toPlan([g.lat,g.lon]));return new THREE.Vector2(q[0],q[1])}));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
    geo.rotateX(Math.PI/2);
    const mesh=new THREE.Mesh(geo,material);
    mesh.position.y=h;
    window.__sc.add(mesh);
   }
  })
  .catch(()=>{surroundingsLoaded=false});
}

/* ---------- 3D map ---------- */
let T=null,orb={az:0,el:.85,r:520,t:null};
const w3=p=>[(p[0]-1150)*M,(p[1]-850)*M];
function init3(){
 if(!window.THREE)return false;
 let ren;try{ren=new THREE.WebGLRenderer({canvas:$('#m3'),antialias:true})}catch(e){return false}
 ren.setPixelRatio(Math.min(2,devicePixelRatio));
 const sc=new THREE.Scene();window.__sc=sc;setTimeout(loadSurroundings,0);
 const cam=new THREE.PerspectiveCamera(48,1,1,3000);
 const hemi=new THREE.HemisphereLight(0xffffff,0x9a7a60,.85);sc.add(hemi);const sun=new THREE.DirectionalLight(0xfff2e0,.55);sun.position.set(-200,400,150);sc.add(sun);
 const isDarkMode=()=>document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);
 const paintScene=()=>{const d=isDarkMode();const bg=d?'#1d1510':'#fde9d8';sc.background=new THREE.Color(bg);sc.fog=new THREE.Fog(bg,600,1400);hemi.intensity=d?.6:.85;sun.intensity=d?.35:.55};
 paintScene();
 window.addEventListener('themechange',paintScene);
 const mat=c=>new THREE.MeshLambertMaterial({color:c});
 const shape=poly=>{const s=new THREE.Shape();poly.forEach((p,i)=>{const[x,z]=w3(p);i?s.lineTo(x,-z):s.moveTo(x,-z)});return s};
 const slab=(poly,h,y,m)=>{const g=new THREE.ExtrudeGeometry(shape(poly),{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);o.position.y=y;sc.add(o);return o};
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),mat('#e4d5c2'));ground.rotation.x=-Math.PI/2;ground.position.y=-1.2;sc.add(ground);
 slab(D.boundary,1,-1,mat('#cfdcae'));slab(D.school,1,-1,mat('#cfdcae'));
 const ribbon=(a,b,wd,c,y)=>{const A=w3(a),B=w3(b),l=Math.hypot(B[0]-A[0],B[1]-A[1]);const o=new THREE.Mesh(new THREE.BoxGeometry(l+wd*.6,.2,wd),mat(c));o.position.set((A[0]+B[0])/2,y,(A[1]+B[1])/2);o.rotation.y=-Math.atan2(B[1]-A[1],B[0]-A[0]);sc.add(o)};
 D.edges.forEach(([a,b])=>{const f=D.foot.includes(a+'-'+b);ribbon(N[a],N[b],f?2.4:6.5,f?'#c98d5e':'#8d857e',f?.12:.08)});
 D.roadOut.forEach(r=>r.slice(1).forEach((p,i)=>ribbon(r[i],p,8,'#8d857e',.02)));
 D.buildings.forEach(b=>{const h=Math.max(3,b.f*3.4);const o=slab(b.p,h,0,mat(b.c));o.userData.id=b.id;
  for(let f=1;f<b.f;f++){b.p.forEach((p,i)=>{const q=b.p[(i+1)%b.p.length],A=w3(p),B=w3(q),g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(A[0],f*3.4,A[1]),new THREE.Vector3(B[0],f*3.4,B[1])]);sc.add(new THREE.Line(g,new THREE.LineBasicMaterial({color:'#8a6a55'})))})}
  slab(b.p,.7,h,mat(b.id==='canteen'||b.id==='sports'?'#4f7d75':'#b9775a'))});
 const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.3,.4,3,5),mat('#7a5236'),TREES.length),
       crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),mat('#5f9446'),TREES.length),m4=new THREE.Object3D();
 TREES.forEach((t,i)=>{const[x,z]=w3(t),r=t[2]*M*1.25;m4.scale.set(1,1,1);m4.position.set(x,1.5,z);m4.updateMatrix();trunk.setMatrixAt(i,m4.matrix);m4.position.set(x,3+r*.6,z);m4.scale.set(r,r,r);m4.updateMatrix();crown.setMatrixAt(i,m4.matrix)});
 sc.add(trunk,crown);
 {const[x,z]=w3(N.gate);for(const dz of[-6,6]){const p=new THREE.Mesh(new THREE.BoxGeometry(1.6,9,1.6),mat('#23418f'));p.position.set(x,4.5,z+dz);sc.add(p)}const beam=new THREE.Mesh(new THREE.BoxGeometry(1.8,2,14),mat('#23418f'));beam.position.set(x,9.5,z);sc.add(beam)}
 const sprite=(text,p,y)=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=384;c.height=80;x.font='600 38px sans-serif';const w=Math.min(376,x.measureText(text).width+36);x.fillStyle='#fff';x.fillRect((384-w)/2,8,w,64);x.fillStyle='#8f3600';x.textAlign='center';x.textBaseline='middle';x.fillText(text,192,42,340);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,sizeAttenuation:false}));const[a,b]=w3(p);s.position.set(a,y,b);s.scale.set(.19,.04,1);s.renderOrder=9;sc.add(s)};
 LABELS.forEach(l=>{if(['estate','toilet','stage','foundry','admin'].includes(Object.keys(SHORT).find(k=>SHORT[k]===l.t)))return;const b=D.buildings.find(b=>inside(l.p,b.p));sprite(l.t,l.p,b?b.f*3.4+6:6)});
 // walking figure
 const me=new THREE.Group(),body=mat('#c24e05'),skin=mat('#c98e68'),dark=mat('#3a2a20');
 const box=(w,h,d,m,x,y,z,par=me)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);par.add(o);return o};
 box(1.5,1.9,.9,body,0,2.8,0);const head=new THREE.Mesh(new THREE.SphereGeometry(.65,12,10),skin);head.position.y=4.45;me.add(head);
 const limbs=[];for(const[x,y,h,w,m,sg]of[[-.4,1.9,1.9,.55,dark,1],[.4,1.9,1.9,.55,dark,-1],[-1,3.6,1.6,.4,body,-1],[1,3.6,1.6,.4,body,1]]){const g=new THREE.Group();g.position.set(x,y,0);box(w,h,w,m,0,-h/2,0,g);me.add(g);limbs.push([g,sg])}
 const ring=new THREE.Mesh(new THREE.RingGeometry(2.4,3.1,32),new THREE.MeshBasicMaterial({color:'#c24e05',side:2,transparent:true}));ring.rotation.x=-Math.PI/2;ring.position.y=.4;me.add(ring);
 me.scale.set(1.3,1.3,1.3);sc.add(me);
 const rg=new THREE.Group();sc.add(rg);
 const pin=new THREE.Mesh(new THREE.ConeGeometry(2.6,7,12),mat('#8f3600'));pin.rotation.x=Math.PI;sc.add(pin);
 const ray=new THREE.Raycaster();
 $('#m3').addEventListener('click',e=>{if(dragged)return;const r=e.target.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam);const h=ray.intersectObjects(sc.children).find(h=>h.object.userData.id);if(h){const q=PL.find(p=>p.b===h.object.userData.id);if(q)openPlace(q.id)}});
 T={ren,sc,cam,me,limbs,ring,rg,pin,key:'',look:new THREE.Vector3(0,0,0)};return true}
function draw3(t){const c=$('#m3'),w=c.clientWidth,h=c.clientHeight;if(!w)return;
 if(c.width!==Math.floor(w*T.ren.getPixelRatio())||c.height!==Math.floor(h*T.ren.getPixelRatio())){T.ren.setSize(w,h,false);T.cam.aspect=w/h;T.cam.updateProjectionMatrix()}
 const[x,z]=w3(pos);T.me.position.set(x,0,z);T.me.rotation.y=Math.PI-(heading+rot);
 T.limbs.forEach(([g,s])=>g.rotation.x=moving>t?Math.sin(t/110)*.7*s:0);T.ring.scale.setScalar(1+Math.sin(t/300)*.15);
 const key=nav?str(nav.pts):'';if(key!==T.key){T.key=key;T.rg.clear();if(nav)nav.pts.slice(1).forEach((p,i)=>{const A=w3(nav.pts[i]),B=w3(p),l=Math.hypot(B[0]-A[0],B[1]-A[1]);const o=new THREE.Mesh(new THREE.BoxGeometry(l+1,.5,2),new THREE.MeshBasicMaterial({color:'#e8620a'}));o.position.set((A[0]+B[0])/2,.6,(A[1]+B[1])/2);o.rotation.y=-Math.atan2(B[1]-A[1],B[0]-A[0]);T.rg.add(o)})}
 T.pin.visible=!!nav;if(nav){const[a,b]=w3(N[nav.p.node]);T.pin.position.set(a,22+Math.sin(t/250)*2,b)}
 if(follow){let want=-(heading+rot),d=((want-orb.az+Math.PI*3)%(Math.PI*2))-Math.PI;if(nav){orb.az+=d*.04;orb.el+=(.55-orb.el)*.04}T.look.lerp(new THREE.Vector3(x,2,z),.1)}
 const flatR=Math.cos(orb.el)*orb.r;T.cam.position.set(T.look.x+Math.sin(orb.az)*flatR,Math.sin(orb.el)*orb.r,T.look.z+Math.cos(orb.az)*flatR);T.cam.lookAt(T.look);T.ren.render(T.sc,T.cam)}
function toggle3(){if(!is3&&!T&&!init3()){toast('3D is not available on this device. Staying on the 2D map.');return}
 is3=!is3;$('#m3').style.display=is3?'block':'none';svg.style.display=is3?'none':'';$('#t3').textContent=is3?'2D':'3D';
 if(is3){const a=w3(pos);T.look.set(follow?a[0]:0,0,follow?a[1]:0)}}
$('#t3').onclick=toggle3;


/* ---------- category highlight on the map ---------- */
const bCat=Object.fromEntries(D.buildings.map(b=>{const p=PL.find(p=>p.b===b.id);return[b.id,p?p.cat:'Campus']}));
let hl=null;
function highlight(c){hl=c;for(const id in bEls){const on=!c||bCat[id]===c;bEls[id].style.fill=on&&c?CATC[c]:D.buildings.find(b=>b.id===id).c;bEls[id].style.opacity=on?1:.3}
 document.querySelectorAll('#catbar button').forEach(b=>b.classList.toggle('on',(b.dataset.c||null)===c))}
$('#catbar').innerHTML=Object.keys(CATC).map(c=>`<button data-c="${c==='All'?'':c}" style="--cc:${CATC[c]}">${c}</button>`).join('');
$('#catbar').onclick=e=>{const b=e.target.closest('button');if(b){const c=b.dataset.c||null;highlight(c===hl?null:c)}};

/* ---------- navigation ---------- */
const opts=PL.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
$('#from').innerHTML='<option value="me">My current position</option>'+opts;$('#to').innerHTML='<option value="">Choose destination</option>'+opts;$('#calat').innerHTML=opts;
$('#swap').onclick=()=>{const f=$('#from').value,t=$('#to').value;$('#from').value=t||'me';$('#to').value=f==='me'?'':f;preview()};
$('#from').onchange=$('#to').onchange=preview;
function makeNav(p){const pts=route(pos,p.node);const l=len(pts);return{p,pts,total:l,steps:directions(pts,p.name),next:1,warned:0,done:0,live:false}}
function preview(){if(nav&&nav.live)endNav();const f=$('#from').value,t=$('#to').value;
 if(f!=='me'){pos=N[P[f].node].slice()}
 if(!t){nav=null;paint();return}nav=makeNav(P[t]);paint();if(!is3){const xs=nav.pts.map(p=>p[0]),ys=nav.pts.map(p=>p[1]),r=$('#s-map').getBoundingClientRect();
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
 nav=makeNav(P[id]);nav.live=true;follow=true;$('#me').classList.add('on');zoomTarget=2.2;orb.r=100;
 heading=bearing(nav.pts[0],nav.pts[1]);
 speak(`Starting route to ${nav.p.name}. ${round(nav.total)} metres, about ${mins(nav.total)} minutes. ${nav.steps[0].t}.`);
 paint();if(mode==='sim')startSim();else startGPS()}
$('#start').onclick=()=>begin('gps');$('#sim').onclick=()=>begin('sim');
function endNav(keepVoice){stopSim();tourList=null;nav=null;follow=false;$('#me').classList.remove('on');if(!keepVoice)stopVoice();paint()}
$('#stop').onclick=()=>{endNav();$('#to').value=''};
function progress(p){ // distance walked along the route, and distance off it
 let best={d:1e9,at:0},along=0;for(let i=1;i<nav.pts.length;i++){const A=nav.pts[i-1],B=nav.pts[i],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);
  const t=Math.max(0,Math.min(1,((p[0]-A[0])*dx+(p[1]-A[1])*dy)/(l*l||1))),d=dist(p,[A[0]+t*dx,A[1]+t*dy])*M;if(d<best.d)best={d,at:along+t*l*M};along+=l*M}return best}
function update(){
 if(!nav||!nav.live){paint();return}
 const g=progress(pos);
 if(g.d>25){const p=nav.p;nav=makeNav(p);nav.live=true;speak('Rerouting.');paint();return}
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
 $('#gps').textContent='Simulated walk (demo). Walking speed is increased.';let at=0,lastT=performance.now();
 simT=setInterval(()=>{if(!nav)return stopSim();const now=performance.now();at+=Math.min(.5,(now-lastT)/1000)*6;lastT=now;
  let a=0;for(let i=1;i<nav.pts.length;i++){const A=nav.pts[i-1],B=nav.pts[i],l=dist(A,B)*M;if(a+l>=at||i===nav.pts.length-1){const t=Math.min(1,(at-a)/(l||1));pos=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];heading=bearing(A,B);break}a+=l}
  moving=now+200;update()},60)}
function stopSim(){clearInterval(simT);simT=null}
function toPlan(la,lo){const x=(lo-77.455)*111320*Math.cos(12.856*Math.PI/180),y=(12.856-la)*110600,[a,b,tx,ty]=D.geo;return[a*x-b*y+tx,b*x+a*y+ty]}
function gpsFail(msg){$('#gps').textContent=msg;toast(msg);if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null}}
function startGPS(){
 if(!navigator.geolocation)return gpsFail('This device has no location service. Use Simulate walk.');
 if(watch!==null)return;$('#gps').textContent='Looking for GPS…';
 watch=navigator.geolocation.watchPosition(r=>{
  const{latitude:la,longitude:lo,accuracy:acc,heading:h}=r.coords;raw=toPlan(la,lo);const p=[raw[0]+cal[0],raw[1]+cal[1]];
  const s=snap(p);if(s.d*M>200){if(!window.__farTold){window.__farTold=1;toast('You are about '+Math.round(s.d*M)+' m from campus, so your dot is hidden. Use Simulate walk to try a route.')}$('#gps').textContent=`You are about ${Math.round(s.d*M)} m from campus, so your position is not shown. Use Simulate walk to try a route.`;return}
  if(simT)return;
  const q=s.d*M<14?s.q:p;const moved=dist(q,pos)*M;
  if(h!=null&&!isNaN(h))heading=h*Math.PI/180;else if(moved>2)heading=bearing(pos,q);
  if(moved>1)moving=performance.now()+1500;pos=q;
  if(!window.__fixTold){window.__fixTold=1;toast('Location found.')}$('#gps').textContent=`Live GPS, accurate to about ${Math.round(acc)} m.`+(acc>30?' Move into the open for a better fix.':'');
  update();},
 e=>gpsFail(e.code===1?(window.claude?'This preview cannot read your location. Use Simulate walk, or host the downloaded file for live GPS.':'Location permission is off. Allow it for this site, or use Simulate walk.'):'No GPS signal yet. Move into the open and try again.'),
 {enableHighAccuracy:true,maximumAge:1000,timeout:20000})}
$('#cal').onclick=()=>{if(!raw)return toast('Start GPS first, so there is a reading to correct.');const t=N[P[$('#calat').value].node];const c=[t[0]-raw[0],t[1]-raw[1]];if(Math.hypot(...c)*M>60)return toast('That is over 60 m from the GPS reading. Check the place you picked.');cal=c;pos=t.slice();store.set('cal',cal);toast('Correction saved.')};
$('#calx').onclick=()=>{cal=[0,0];store.set('cal',cal);toast('Correction removed.')};
function goTo(id,mode){$('#from').value='me';$('#to').value=id;show('map');preview();if(mode)begin(mode)}
function nextTour(){if(!tourList||!tourList.length)return;const t=tourList.shift(),keep=tourList;goTo(t);begin('sim');tourList=keep}
function startTour(){endNav();pos=N.gate.slice();tourList=['gate','cse','ece','mech','civil','canteen','hostel'];nextTour()}
$('#tour').onclick=startTour;

/* ---------- screens ---------- */
const TABS=[['home','Home','<path d="M3 11l9-8 9 8M5 10v10h14V10"/>'],['map','Map','<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'],['places','Places','<path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'],['photos','Photos','<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M4 18l6-5 4 3 3-2 4 3"/>'],['luna','Luna','<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.500z"/>'],['set','Voice','<path d="M11 5L6 9H3v6h3l5 4zM16 9a4 4 0 010 6M19 6a8 8 0 010 12"/>']];
$('#nav').innerHTML=TABS.map(([id,t,i])=>`<button data-go="${id}" style="--tc:${TCOL[id]}"><svg viewBox="0 0 24 24">${i}</svg>${t}</button>`).join('');
let fitted=false;
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id==='s-'+id));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.go===id));if(id==='map'&&!fitted){fit();fitted=true}if(id==='home')homeLists()}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]'),p=e.target.closest('[data-place]');if(g)show(g.dataset.go);if(p)openPlace(p.dataset.place)});
const card=(p,i=0)=>`<button class="card" data-place="${p.id}" style="--i:${i};--cc:${CATC[p.cat]||'#c24e05'}">${p.ph?`<img src="${D.photos[p.ph]}" alt="${esc(p.name)}" loading="lazy">`:`<div class="ph">${esc(p.name[0])}</div>`}<span>${esc(p.name)}<small>${p.cat}</small></span></button>`;
const chip=(p,t)=>`<button class="chip" data-place="${p.id}">${esc(SHORT[p.id]||p.name)}${t?' · '+t:''}</button>`;
let favs=store.get('favs',[]).filter(i=>P[i]);
function homeLists(){
 const hr=new Date().getHours();$('#greet').textContent=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
 $('#st-places').textContent=PL.length;$('#st-b').textContent=D.buildings.length;
 const ranked=PL.map(p=>[p,len(route(pos,p.node))]).sort((x,y)=>x[1]-y[1]);
 $('#st-near').textContent=round(ranked[0][1])+' m';
 $('#near').innerHTML=ranked.slice(0,4).map(([p,d])=>`<button class="near-item" data-place="${p.id}" style="--cc:${CATC[p.cat]||'#c24e05'}"><i></i><span><b>${esc(p.name)}</b><small>${p.cat}</small></span><em>${round(d)} m · ${mins(d)} min</em></button>`).join('');
 $('#homecats').innerHTML=Object.keys(CATC).filter(c=>c!=='All'&&PL.some(p=>p.cat===c)).map(c=>`<button class="cat" data-cat-go="${c}" style="--cc:${CATC[c]}"><b>${PL.filter(p=>p.cat===c).length}</b>${c}</button>`).join('');
 $('#favs').innerHTML=favs.map(i=>chip(P[i])).join('')||'<span style="color:var(--mut)">Open a place and tap Save.</span>'}
$('#q').oninput=e=>{const q=e.target.value.trim().toLowerCase();const r=q?PL.filter(p=>(p.name+' '+p.al.join(' ')).toLowerCase().includes(q)).slice(0,8):[];$('#found').innerHTML=q&&!r.length?'<p>No place matches that. Try "library" or "canteen".</p>':r.map(card).join('')};
let cat='All';
document.addEventListener('click',e=>{const c=e.target.closest('[data-cat-go]');if(c){cat=c.dataset.catGo;listPlaces();show('places')}if(e.target.closest('#saved-go'))$('#favs').scrollIntoView({behavior:'smooth'})});
function listPlaces(){$('#cats').innerHTML=['All',...new Set(PL.map(p=>p.cat))].map(c=>`<button class="chip ${c===cat?'on':''}" data-cat="${c}">${c}</button>`).join('');$('#list').innerHTML=PL.filter(p=>cat==='All'||p.cat===cat).map(card).join('')}
$('#cats').onclick=e=>{if(e.target.dataset.cat){cat=e.target.dataset.cat;listPlaces()}};listPlaces();
const seen=new Set();$('#gal').innerHTML=PL.filter(p=>p.ph&&!seen.has(p.ph)&&seen.add(p.ph)).map(card).join('');
function openPlace(id){const p=P[id],d=$('#dlg'),b=p.b&&PL.filter(x=>x.b===p.b&&x.id!==id);
 d.innerHTML=`${p.ph?`<img src="${D.photos[p.ph]}" alt="${esc(p.name)}">`:''}<div class="in"><h2>${esc(p.name)}</h2><p>${esc(p.info)}</p><p style="color:var(--mut)">${round(len(route(pos,p.node)))} m walk from your position</p>${b&&b.length?'<div class="chips">'+b.map(x=>chip(x)).join('')+'</div>':''}<div class="row"><button class="btn" data-a="go">Directions</button><button class="btn alt" data-a="fav">${favs.includes(id)?'Saved ✓':'Save'}</button><button class="btn alt" data-a="say">Listen</button><button class="btn alt" data-a="x">Close</button></div></div>`;
 d.onclick=e=>{const a=e.target.dataset.a;if(e.target.dataset.place){d.close();return}if(!a)return;if(a==='say')return speak(p.name+'. '+p.info,true);if(a==='fav'){favs=favs.includes(id)?favs.filter(x=>x!==id):[...favs,id];store.set('favs',favs);e.target.textContent=favs.includes(id)?'Saved ✓':'Save';homeLists();return}d.close();if(a==='go')goTo(id)};
 if(!d.open)d.showModal()}

/* ---------- Luna ---------- */
let ai=null,history=[];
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
function act(a,id){if(a==='route'&&P[id])setTimeout(()=>goTo(id),900);else if(a==='show'&&P[id])openPlace(id);else if(a==='stop')endNav();else if(a==='mute')setMute(true);else if(a==='unmute')setMute(false);else if(a==='tour')setTimeout(startTour,1200);else if(a==='3d'||a==='2d'){show('map');if(is3!==(a==='3d'))toggle3()}else if(a==='locate'){show('map');follow=true;zoomTarget=2;$('#me').classList.add('on')}}
let busy=false;
async function ask(text){text=text.trim();if(!text||busy)return;busy=true;bubble(text,'u');const m=bubble('…','l');let r=null;
 const simple=/^(stop|cancel|end|mute|unmute|voice o|3 ?d|2 ?d|where am i|start (the )?tour|take me|navigate|go to)/i.test(text)&&(findPlace(text.toLowerCase())||!/take me|navigate|go to/i.test(text));
 if(ai&&!simple){try{r=await ai.json(`You are Luna, the friendly campus guide of Vivekananda Institute of Technology (VKIT), Gudimavu, Bengaluru. Answer in the user's language in at most 60 words. Use only the facts listed; if you do not know (timings, staff, fees, events), say so and suggest the Administration Office. Return only JSON {"reply":string,"action":"route"|"show"|"tour"|"stop"|"none","place":id or ""}. Use "route" when they want to go somewhere.\nPlaces (id | name | info | walk metres from user):\n${PL.map(p=>`${p.id} | ${p.name} | ${p.info} | ${Math.round(len(route(pos,p.node)))}`).join('\n')}\nRecent chat: ${JSON.stringify(history.slice(-6))}\nUser: ${JSON.stringify(text)}`,{modelTier:'default',cache:false})}catch(e){if(e&&e.code==='not_granted'){ai=null;$('#lmode').textContent='Campus guide, offline mode'}r=null}}
 if(!r||typeof r.reply!=='string')r=rules(text);
 m.textContent=r.reply;chatEl.scrollTop=1e9;history.push({user:text,luna:r.reply});speak(r.reply);act(r.action,r.place);busy=false}
$('#ask').onsubmit=e=>{e.preventDefault();const i=$('#say');if(busy)return;ask(i.value);i.value=''};
$('#quick').innerHTML=['Take me to the canteen','Where can I eat?','Where is the placement cell?','Start the tour'].map(t=>`<button type="button" class="chip">${t}</button>`).join('');
$('#quick').onclick=e=>{if(e.target.matches('button'))ask(e.target.textContent)};
bubble('Hi, I am Luna. Where would you like to go on campus?','l');
(async()=>{const mic=$('#mic');mic.hidden=true;
 if(window.claude&&claude.use){ai=await claude.use('sample').catch(()=>null);
  const d=await claude.use('dictation').catch(()=>null);
  if(d){mic.hidden=false;let on=false;d.onFinal(({text})=>{ask(text);d.stop()});d.onState(({state})=>{on=state==='listening';mic.classList.toggle('live',on)});mic.onclick=()=>{(on?d.stop():d.start()).catch(()=>toast('Voice input is unavailable here. Please type.'))}}}
 else{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(R){mic.hidden=false;const r=new R();r.lang='en-IN';r.onresult=e=>ask(e.results[0][0].transcript);r.onstart=()=>mic.classList.add('live');r.onend=()=>mic.classList.remove('live');r.onerror=()=>toast('I could not hear you. Please try again or type.');mic.onclick=()=>{try{r.start()}catch(e){}}}}
 $('#lmode').textContent=ai?'Campus guide, AI replies':'Campus guide, works offline'})();

/* ---------- start ---------- */
$('#enter').onclick=()=>{$('#splash').classList.add('gone');setTimeout(()=>$('#splash').hidden=true,600);speak('Welcome to Vivekananda Institute of Technology. I am Luna, your campus guide.')};
show('home');paint();
(function loop(t){if($('#s-map').classList.contains('on')){if(is3)draw3(t||0);else{if(follow){view.x+=(pos[0]-view.x)*.18;view.y+=(pos[1]-view.y)*.18;if(zoomTarget){view.s+=(zoomTarget-view.s)*.06;if(Math.abs(zoomTarget-view.s)<.01)zoomTarget=null}}draw2()}}requestAnimationFrame(loop)})();

/* ---------- Location prompt, shown once the dashboard is open ---------- */
// Your choice of "Don't allow" is remembered in this browser, so the dialog does not keep coming back.
(function locationPrompt(){
 const KEY='vkit-loc';
 const read=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}};
 const save=v=>{try{localStorage.setItem(KEY,v)}catch(e){}};
 const primary='border:0;border-radius:12px;padding:12px;background:#c24e05;color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer;width:100%';
 const secondary='border:1px solid #f1d2b5;border-radius:12px;padding:12px;background:#fff7f0;color:#2b1a10;font:600 14px system-ui,sans-serif;cursor:pointer;width:100%';
 const dlg=document.createElement('div');
 dlg.id='locdlg';
 dlg.style.display='none';
 dlg.style.cssText='position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,10,5,.45)';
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