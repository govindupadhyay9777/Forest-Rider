const assert=require('node:assert'),fs=require('fs');
global.window=global;global.innerWidth=844;global.innerHeight=390;global.screen={orientation:{angle:90}};global.devicePixelRatio=1;
let tags={},mem={},events={},skySerial=0;
const fake=()=>new Proxy(function(){},{get:(t,k)=>k in t?t[k]:fake(),apply:()=>fake()});
function el(id){
 if(tags[id])return tags[id];
 let e=fake();const properties={},classes=new Set();
 Object.assign(e,{style:{setProperty:(k,v)=>properties[k]=v,removeProperty:k=>delete properties[k],getPropertyValue:k=>properties[k]||''},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},toDataURL:()=> 'data:image/png;base64,'+(++skySerial),clientWidth:844,clientHeight:390,width:124,height:92,dataset:{},addEventListener:(n,f)=>events[id+n]=f,getContext:t=>t==='webgl'?null:fake(),querySelectorAll:()=>[],open:false});return tags[id]=e
}
global.document={getElementById:el,querySelectorAll:()=>[],createElement:()=>el(Math.random()),hidden:false,addEventListener(){}};
global.localStorage={setItem:(k,v)=>mem[k]=String(v),getItem:k=>mem[k]};global.matchMedia=()=>({matches:true});global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.Image=class{};global.Audio=class{play(){return Promise.resolve();}pause(){}};
require(process.cwd()+'/bikes.js');
eval(fs.readFileSync('script.js','utf8').replace('chooseRegion(region);','window.run=src=>eval(src);chooseRegion(region);'));

run(`
assert.equal(models.length,12);
for(let type=10;type<=14;type++){
 assert(extraVehicle(type).count>100);
 assert(vehicleSprite(type)!==vehicleSprite(type,true));
 for(const x of [0,4]){
  reset();mode='play';traffic=[{type,x,z:2,v:0}];speed=190;update(.04,0);
  assert.equal(mode,x?'play':'over');
 }
}
let crossings=0;
for(let i=0;i<5;i++){
 chooseRegion(i);reset();muted=true;
 let n=0,prev=0;
 for(const q of ROUTE_SECTIONS){
  assert.equal(q.start,prev);prev=q.end;
  if(!q.added)continue;
  crossings++;
  const m=[];crossingDetails(m,q.dam);assert(m.length>0&&m.every(Number.isFinite));
  for(let k=0;k<m.length;k+=10)assert(Math.abs(m[k])>=6||m[k+1]>7);
  for(let phase=q.start;phase<q.end;phase+=120)assert(tile(phase/120,'bridge').count>0);
  mode='play';travel=q.start-2;traffic=[];spawn=500;
  for(let j=0;j<2000&&travel<=q.end+1;j++)update(1/60,0);
  assert.equal(mode,'play');assert(travel>q.end);
  travel=q.start+20;scene();playerX=6-bikeRadius();update(.02,0);assert.equal(mode,'over');reset();
 }
 for(let id=0;id<LOOP/TILE;id++){
  const o=stopAt(id,routeSection(id*TILE).kind);if(!o)continue;
  const m=[];storefront(m,o);assert(m.every(Number.isFinite));for(let k=0;k<m.length;k+=10)assert(Math.abs(m[k])>8);
  n++;
 }
 assert(n>0);assert.equal(prev,i===4?13680:10800);
}
assert.equal(crossings,6);
console.log('New vehicle geometry, sprite directions, impacts, safe passes, shop clearance and six crossings passed');
`);
