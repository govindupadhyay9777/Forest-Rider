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
const before=[71,13,25,17,17];
for(let map=0;map<5;map++){
 chooseRegion(map);
 const dir=t=>{if(map)return sample(t)[3];const a=t/RADIUS;return Math.atan2(radial(a+.0001)-radial(a-.0001),.0002*radial(a))-a};
 let count=0,last=0;
 for(let t=0;t<LOOP;t+=2){
  const curvature=Math.sin(dir(t+6)-dir(t-6))/12;
  if(Math.abs(curvature)>.00025&&Math.sign(curvature)!==last){count++;last=Math.sign(curvature)}
 }
 assert(map===2?count===before[map]:count>before[map]);
 assert(Math.abs(Math.sin(dir(LOOP-.001)-dir(.001)))<.0001);
 if(map){
  assert(Math.abs(Math.hypot(trackPoints.at(-2)[0],trackPoints.at(-2)[2])-1)<.00001);
  assert.deepEqual(sample(0),sample(LOOP));
 }else assert.deepEqual(routePoint(0,0,25,0),routePoint(0,0,25,LOOP));
 for(const [w,h] of [[390,844],[844,390],[1920,1080]]){
  canvas.clientWidth=w;canvas.clientHeight=h;resize();setTimeMode(2);
  const moon=skySprite(true);
  assert(Math.abs(w/1024/moon.stretch-(h*.43+4)/384)<.002);
 }
 console.log(regions[map].name,count,'turn intervals, seam and sky aspect passed');
}
`);
