const assert=require('node:assert'),fs=require('fs');
global.window=global;global.innerWidth=844;global.innerHeight=390;global.screen={orientation:{angle:90}};global.devicePixelRatio=1;
global.Audio=class{paused=true;play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}load(){}};
global.speechSynthesis={cancel(){},speak(){},getVoices(){return []}};
global.SpeechSynthesisUtterance=class{};
let tags={},mem={},events={};
const fake=()=>new Proxy(function(){},{get:(t,k)=>k in t?t[k]:fake(),apply:()=>fake()});
function el(id){
 if(tags[id])return tags[id];
 let e=fake();Object.assign(e,{clientWidth:844,clientHeight:390,width:124,height:92,dataset:{},addEventListener:(n,f)=>events[id+n]=f,getContext:t=>t==='webgl'?null:fake(),querySelectorAll:()=>[],open:false});return tags[id]=e
}
global.document={getElementById:el,querySelectorAll:()=>[],createElement:()=>el(Math.random()),hidden:false,addEventListener(){}};
global.localStorage={setItem:(k,v)=>mem[k]=String(v),getItem:k=>mem[k]};global.matchMedia=()=>({matches:false});global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.Image=class{};
require(process.cwd()+'/bikes.js');
eval(fs.readFileSync('script.js','utf8').replace('chooseRegion(region);','window.run=src=>eval(src);chooseRegion(region);'));

run(`
const close=(x,y)=>assert(Math.abs(x-y)<1e-5);
for(let i=0;i<models.length;i++){
 selectedBike=i;
 const parts=studioMeshes();
 for(const side of [-1,1])for(const t of [0,.11,.35,.5,.64,.81,1.1,1.45,1.9,2.3]){
  const b=impactRig.bikePose(parts,t,side,1),p=impactRig.riderPose(t,side,1);
  let ground=Infinity;
  for(const [id,{mesh}] of parts.entries()){
   const m=b.matrices[id],a=mesh.data;
   for(let k=0;k<a.length;k+=10)ground=Math.min(ground,m[1]*a[k]+m[5]*a[k+1]+m[9]*a[k+2]+m[13]);
  }
  close(ground,.023+b.air);
  for(const {a,b,len} of p.joints)close(Math.hypot(...a.map((x,i)=>x-b[i])),len);
  for(const {m} of p.shapes)assert(m[13]-Math.hypot(m[1],m[5],m[9])>.024);
 }
}
console.log('12 bikes, both directions, 240 pose samples, bone lengths and ground clearance passed');
selectedBike=0;
for(let type=0;type<15;type++){
 assert(carMesh(type).count>0);assert(carMesh(type)===carMesh(type));
 for(const time of [0,1,2]){
  reset();setTimeMode(time);mode='play';speed=188;boostHeld=true;
  traffic=[{type,x:.22,z:vehicleSize(type)[1]/2+1,v:-14,oncoming:true}];
  update(1/60,0);assert.equal(mode,'over');assert.equal(replay.kind,'head-on');
  assert(replay.slow&&replay.side<0);assert(!boostHeld);
  const xp=totalXP,frozen=travel;advanceReplay(.07);assert(viewCrash);end();
  assert.equal(totalXP,xp);assert.equal(travel,frozen);
  if(time===0)$('skipCrash').onclick();
  if(time===1){openGarage();assert.equal(mode,'garage');closeGarage()}
  if(time===2){for(let k=0;k<30&&replay;k++)advanceReplay(.1)}
  assert(!replay&&!viewCrash);
  for(const k of ['hit-hard','hit-soft','tire-skid'])assert((effectPool.get(k)?.voices||[]).every(v=>v.paused));
  assert(gearMeshes.size<=9);reset();assert.equal(speed,0);
 }
}
for(let i=0;i<5;i++){
 chooseRegion(i);
 for(const sec of ROUTE_SECTIONS.filter(a=>a.kind==='tunnel'||a.kind==='crest'||a.start===0)){
  for(const side of [-1,1]){
   reset();mode='play';speed=162;travel=sec.start+12;playerX=side*6;update(1/60,0);
   assert.equal(replay.side,-side);assert.equal(replay.kind,'edge');advanceReplay(.025);
   if(sec.kind==='tunnel')assert.equal(replay.reason,'Tunnel wall collision');
   if(isHydro(sec)&&sec.kind!=='tunnel')assert.equal(replay.reason,'Barrier collision');
   home();assert(!replay&&mode==='menu');
  }
 }
}
for(const type of [0,3,6,10]){
 reset();mode='play';speed=114;const car={x:0,z:95,v:18,type,laneTarget:4};traffic=[car];spawn=9;
 for(let i=0;i<55;i++)update(1/60,0);
 assert.equal(car.indicator,1);assert.equal(car.x,0);
 for(let i=0;i<80;i++)update(1/60,0);
 assert(car.x>0&&car.x<4&&Math.abs(car.lean)>0&&car.roll>0);
}
console.log('45 repeated impacts, audio release, XP guard, nitro, skip, natural finish, garage, menu, tunnel and lane motion passed');
`);
