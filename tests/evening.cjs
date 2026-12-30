const assert=require('node:assert'),fs=require('fs');
global.window=global;global.innerWidth=844;global.innerHeight=390;global.screen={orientation:{angle:90}};global.devicePixelRatio=1;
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
for(let map=0;map<regions.length;map++){
 chooseRegion(map);reset();mode='play';travel=40;
 const original=travel, length=LOOP;
 for(const t of [0,1,2]){
  setTimeMode(t);
  assert.equal(timeMode,t);assert.equal(night,t===2);assert.equal(evening,t===1);
  assert.equal(lightsOn(),t!==0);
  assert.equal(mem['fr-time'],String(t));
  assert.equal($('menuTime').textContent,timeNames[t].toUpperCase()+' MODE');
  assert.equal($('timeName').textContent,timeNames[t]);
  assert.equal(travel,original);assert.equal(LOOP,length);
  scene();cockpitDraw();
  const sky=skySprite(night);assert(sky);
  assert(sceneryCache.sky[map+(t===0?'day':t===1?'evening':'night')]);
 }
 // UI cycles all three without restarting the race.
 setTimeMode(0);$('night').onclick();assert.equal(timeMode,1);
 $('night').onclick();assert.equal(timeMode,2);
 $('night').onclick();assert.equal(timeMode,0);
 if(ROUTE_SECTIONS.some(s=>s.kind==='tunnel')){
  travel=ROUTE_SECTIONS.find(s=>s.kind==='tunnel').start+5;setTimeMode(1);scene();cockpitDraw();
 }
}
setTimeMode(1);chooseRegion(3);assert.equal(evening,true);
for(let i=0;i<90;i++)for(const side of [-1,1]){
 const start=i*TILE,section=routeSection(start),objs=winterExtras(i,section.kind,side);
 for(const obj of objs){
  const m=[];winterExtraMesh(m,obj,start);
  assert(m.length&&m.every(Number.isFinite));
  for(let j=0;j<m.length;j+=10)assert(side*m[j]>6.54);
 }
}
// City horizon paint commands must never put a tall silhouette over the
// central road sightline. The low river contours and glints are intentional.
for(const t of [0,1,2]){
 chooseRegion(4);setTimeMode(t);
 let sideRects=0,waterGlints=0;
 const ctx={
  fillRect(x,y,w,h){
   assert([x,y,w,h].every(Number.isFinite));
   if(x<684&&x+w>340){assert(y>=360,'Central horizon must remain open');waterGlints++}
   else sideRects++;
  },
  beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},
  ellipse(x,y,rx,ry){assert(x+rx<340||x-rx>684)}
 };
 cityHorizon(ctx,night,evening,rng(195));
 assert(sideRects>50&&waterGlints>=9);
}
console.log('City waterfront horizon: clear central view in all three lighting modes');
console.log('15 region/time pairs, cycling, saved preference, tunnel rendering and roadside detail clearance passed');
`);
if(process.env.DUMP_SHADERS){fs.writeFileSync('/tmp/winter-vs',run('vs'));fs.writeFileSync('/tmp/winter-fs',run('fs'))}
