const assert=require('node:assert'),fs=require('fs');
global.window=global;global.innerWidth=844;global.innerHeight=390;global.screen={orientation:{angle:90}};global.devicePixelRatio=1;
global.Audio=class{play(){return Promise.resolve()}pause(){}load(){}};
global.speechSynthesis={cancel(){},speak(){},getVoices(){return []}};
global.SpeechSynthesisUtterance=class{};
let tags={},mem={},events={};
const fake=()=>new Proxy(function(){},{get:(t,k)=>k in t?t[k]:fake(),apply:()=>fake()});
function el(id){
 if(tags[id])return tags[id];
 let e=fake();Object.assign(e,{clientWidth:844,clientHeight:390,width:124,height:92,dataset:{},addEventListener:(n,f)=>events[id+n]=f,getContext:t=>t==='webgl'?null:fake(),querySelectorAll:()=>[],open:false});return tags[id]=e
}
global.document={getElementById:el,querySelectorAll:()=>[],createElement:()=>el(Math.random()),hidden:false,addEventListener(){}};
global.localStorage={setItem:(k,v)=>mem[k]=String(v),getItem:k=>mem[k]};global.matchMedia=()=>({matches:true});global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.Image=class{};
require(process.cwd()+'/bikes.js');
eval(fs.readFileSync('script.js','utf8').replace('chooseRegion(region);','window.run=src=>eval(src);chooseRegion(region);'));
// DOM/Canvas harness; gameplay state and geometry use production code.
run(`
chooseRegion(3);assert.equal(LOOP,10800);
const start=sample(0),end=sample(LOOP);
assert.deepEqual(start,end);
assert(Math.abs(sample(LOOP-.001)[1]-start[1])<.001);
let minSeparation=Infinity,maxTurn=0,maxGrade=0;
for(let t=0;t<LOOP;t+=10){
 travel=t;maxTurn=Math.max(maxTurn,Math.abs(bend()));maxGrade=Math.max(maxGrade,Math.abs(grade()));
 const a=sample(t),b=sample(t+1);
 const turn=Math.atan2(Math.sin(b[3]-a[3]),Math.cos(b[3]-a[3]));
 assert(Math.abs(turn)*139<.85);
 // Non-local road sections leave room for both side ranges.
 for(let k=330;k<LOOP-330;k+=30){
  const p=sample(t+k);minSeparation=Math.min(minSeparation,Math.hypot(p[0]-a[0],p[2]-a[2]));
 }
}
assert(minSeparation>278);assert(maxGrade<.15);assert(maxTurn<.05);
assert.equal(ROUTE_SECTIONS.filter(s=>s.kind==='tunnel').reduce((n,s)=>n+s.end-s.start,0),840);
assert.deepEqual(ROUTE_SECTIONS.filter(s=>s.kind==='bridge').map(s=>[s.name,s.end-s.start]),[
 ['Indus Ice Dam',360],['Glacier River viaduct',480],['Blue Glacier crossing',480]
]);
for(const section of ROUTE_SECTIONS.filter(s=>s.kind==='bridge'||s.kind==='tunnel')){
 const mid=(section.start+section.end)/2;
 assert.equal(winterWindow(section.start,section.kind),0);
 assert.equal(winterWindow(section.end,section.kind),0);
 assert.equal(winterWindow(mid,section.kind),1);
 if(section.kind==='bridge')assert(winterHeight(25,mid)<-10);
}
// Snow uses dedicated material IDs, upward unit normals on the terrain
// and a continuous raster grid at different quality settings.
for(let q=0;q<3;q++){
 qualityLevel=q;
 for(let id=0;id<90;id++){
  const t=id*120;
  for(const side of [-1,1]){
   const a=[],pos=[[],[],[]];seed=789+id*512;
   coldTile(a,routeSection(t).kind,side,id,pos);
   assert(a.length>0&&a.every(Number.isFinite));
   for(let i=0;i<a.length;i+=10)assert(side*a[i]>=6.54,'winter geometry in road');
   const surface=[];winterSurface(surface,side,t);
   let bright=0;
   for(let i=0;i<surface.length;i+=10){
    assert(surface[i+4]>0,'terrain normal must face up');
    assert(Math.abs(Math.hypot(...surface.slice(i+3,i+6))-1)<1e-6);
    if(surface[i+9]===2.3)bright++;
   }
   assert(bright>0,'dedicated snow surface required');
   for(const x of [6.55,8,12,17,24,34,46,60,77,94,116,139]){
    assert.equal(winterHeight(side*x,t+LOOP),winterHeight(side*x,t));
   }
  }
  if(routeSection(t).kind==='tunnel'){
   for(const side of [-1,1]){
    const a=[];winterTunnelTerrain(a,side,t);
    assert(a.every(Number.isFinite));
    for(let i=0;i<a.length;i+=10)if(Math.abs(a[i])<6.55)assert(a[i+1]>=8,'tunnel roof intersects rideable corridor');
   }
  }else if(routeSection(t).kind==='bridge'){
   const a=[];winterBridge(a,t);assert(a.every(Number.isFinite));
   for(let i=0;i<a.length;i+=10)if(Math.abs(a[i])<6)assert(a[i+1]<=0,'bridge geometry above road');
  }
  travel=t+5;night=false;scene();night=true;scene();
 }
}
console.log('90 tiles × 3 quality settings: finite geometry, snow material, smooth unit normals, clearance, periodic terrain and fallback rendering calls passed');
for(let bike=0;bike<models.length;bike++){
 selectedBike=bike;
 for(const side of [-1,1]){
  reset();mode='play';speed=models[bike].top;steer=side;playerX=side*(6-bikeRadius()-.001);
  keys[side>0?'arrowright':'arrowleft']=true;update(1/60,0);
  assert.equal(mode,'over');assert.equal($('resultText').textContent,'Road edge collision');
 }
 for(const type of [0,3,6,7,9]){
  reset();mode='play';speed=models[bike].top;
  traffic=[{x:0,z:type===6?5.4:type===3?5:3.1,type,v:18}];
  update(1/60,0);assert.equal(mode,'over');assert.equal($('resultText').textContent,'Traffic collision');
 }
}
for(const section of ROUTE_SECTIONS.filter(s=>s.kind==='bridge'||s.kind==='tunnel'))for(let bike=0;bike<models.length;bike++)for(const side of [-1,1]){
 selectedBike=bike;reset();travel=(section.start+section.end)/2;mode='play';speed=models[bike].top;steer=side;playerX=side*(6-bikeRadius()-.001);
 keys[side>0?'arrowright':'arrowleft']=true;update(1/60,0);
 assert.equal(mode,'over');assert.equal($('resultText').textContent,section.kind==='tunnel'?'Tunnel wall collision':'Road edge collision');
}
selectedBike=0;
let state=45;Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
reset();mode='play';let frames=0;const seen=new Set(),fleet=new Set();
while(travel<LOOP+30){
 seen.add(routeSection(travel).start);traffic.forEach(car=>fleet.add(car.type));
 keys.arrowright=playerX<1.54;keys.arrowleft=playerX>2.48;
 update(1/60,0);assert.equal(mode,'play');
 for(let i=0;i<traffic.length;i++)for(let j=0;j<i;j++){
  const a=traffic[i],b=traffic[j];
  // Oncoming vehicles pass alongside the two outbound lanes.
  if(!!a.oncoming===!!b.oncoming)assert(Math.abs(a.z-b.z)>17.9);
  else assert(Math.abs(a.x-b.x)>(vehicleSize(a.type)[0]+vehicleSize(b.type)[0])/2);
 }
 frames++;
}
assert.equal(seen.size,ROUTE_SECTIONS.length);assert(fleet.has(9));assert(fleet.has(3));assert(fleet.has(7));
updateMap();assert($('routeLabel').textContent.includes('Lap 2'));
console.log('Winter ride',travel.toFixed(2),'metres,',passed,'overtakes,',frames,'steps, all sections and police traffic');
reset();mode='play';events.leftpointerdown({preventDefault(){},pointerId:1});update(.03,0);assert(playerX<0);release();
tiltAuthorized=true;controlMode='tilt';tiltState='active';readTilt({beta:0,gamma:0});readTilt({beta:26,gamma:0});assert(Math.abs(steeringInput())>.9);controlMode='buttons';release();
console.log('16 barrier and 40 vehicle collisions, button and simulated tilt passed; minimum nonlocal road separation',minSeparation.toFixed(1),'m');
`);
if(process.env.DUMP_SHADERS){fs.writeFileSync('/tmp/winter-vs',run('vs'));fs.writeFileSync('/tmp/winter-fs',run('fs'))}
