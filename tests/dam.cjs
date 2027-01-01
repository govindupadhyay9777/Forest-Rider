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
// The harness stubs Canvas and the DOM and runs the game's actual fixed-step
// simulation. No test hooks are included in the deployed game.
run(`
chooseRegion(4);
assert.equal(LOOP,13680);
const hydro=ROUTE_SECTIONS.filter(isHydro);
assert.equal(hydro.at(-1).end-hydro[0].start,2880);
assert.equal(ROUTE_SECTIONS.filter(s=>s.kind==='bridge').length,2);
assert.equal(ROUTE_SECTIONS.filter(s=>s.kind==='tunnel').length,3);
for(const s of ROUTE_SECTIONS){
 assert.equal(routeSection(s.start),s);
 assert.equal(routeSection(s.end-.001),s);
 assert.equal(s.start%TILE,0);assert.equal(s.end%TILE,0);
 const a=sample(s.start-.01),b=sample(s.start+.01);
 assert(Math.hypot(a[0]-b[0],a[2]-b[2])<.021);
 assert(Math.abs(a[1]-b[1])<.004);
 assert(Math.abs(Math.sin(a[3]-b[3]))<.001);
}
for(const s of hydro){
 for(selectedBike=0;selectedBike<8;selectedBike++){
  for(const side of [-1,1]){
   reset();mode='play';travel=s.start+48;speed=selectedModel().top;
   steer=side;playerX=side*(6-bikeRadius()-.001);
   keys[side>0?'arrowright':'arrowleft']=true;
   update(1/60,0);
   assert.equal(mode,'over');
   assert.equal($('resultText').textContent,s.kind==='tunnel'?'Tunnel wall collision':'Barrier collision');
   assert(Math.abs(playerX)+bikeRadius()<=6.00001);
   const xp=totalXP;update(1/60,0);assert.equal(totalXP,xp);
   reset();assert.equal(playerX,0);assert.equal(crash,0);assert.equal(steer,0);
  }
 }
 selectedBike=0;
 for(const type of [0,3,6]){
  reset();mode='play';travel=s.start+90;speed=selectedModel().top;
  traffic=[{x:0,z:type===6?5.4:type===3?5:3.1,type,v:18}];
  update(1/60,0);assert.equal(mode,'over');assert.equal($('resultText').textContent,'Traffic collision');
 }
}
console.log('96 boundary crashes, 18 vehicle crashes, resets and junctions passed');
let state=45;
Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
reset();mode='play';const seen=new Set(),fleet=new Set();
while(travel<LOOP+30){
 const section=routeSection(travel);seen.add(section.start);
 if(isHydro(section))traffic.forEach(car=>fleet.add(car.type));
 keys.arrowright=playerX<1.54;keys.arrowleft=playerX>2.48;
 update(1/60,0);assert.equal(mode,'play');
 for(let i=0;i<traffic.length;i++)for(let j=0;j<i;j++){
  const a=traffic[i],b=traffic[j];
  // Oncoming vehicles pass alongside the two outbound lanes.
  if(!!a.oncoming===!!b.oncoming)assert(Math.abs(a.z-b.z)>17.9);
  else assert(Math.abs(a.x-b.x)>(vehicleSize(a.type)[0]+vehicleSize(b.type)[0])/2);
 }
}
assert.equal(seen.size,ROUTE_SECTIONS.length);
assert(fleet.has(0)&&fleet.has(3)&&fleet.has(6));
updateMap();assert($('routeLabel').textContent.includes('Lap 2'));
console.log('Continuous ride',travel,'m,',passed,'overtakes');
for(const s of hydro){
 for(let t=s.start;t<s.end;t+=120){
  travel=t;night=false;scene();night=true;scene();
  const art=[],batches=[[],[],[]];
  hydroTile(art,s.kind==='tunnel'?'bore':s.kind,(t-s.start)/120,batches);
  assert(art.length>0&&art.every(Number.isFinite));
  for(let i=0;i<art.length;i+=10)if(art[i+1]>.02&&art[i+1]<4.5)assert(Math.abs(art[i])>=5.95);
 }
}
console.log('24 tiles, day/night fallback calls and deck clearances passed');
`)
