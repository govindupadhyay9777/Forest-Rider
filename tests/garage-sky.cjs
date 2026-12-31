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

// Exercise the real garage handlers and new transition reset for every bike, map and lighting mode.
run(`
const skyLayer=$('rideSky');
for(let map=0;map<regions.length;map++)for(const t of [0,1,2]){
 chooseRegion(map);setTimeMode(t);
 const expected=skyLayer.style.getPropertyValue('--forest-sky');
 assert(expected.startsWith('url("data:image/png;base64,'));
 const originalSky=skySprite(night),length=LOOP;
 for(let bike=0;bike<models.length;bike++){
  mode='menu';setState();openGarage();selectBike(bike);assert.equal(mode,'garage');
  skyLayer.style.setProperty('--forest-sky','stale-garage-image');
  $('garageUse').onclick();
  assert.equal(mode,'menu');assert.equal(equipped,bike);
  assert.equal(skyLayer.style.getPropertyValue('--forest-sky'),expected);
  // Simulate the sky layer being invalidated during the fullscreen transition.
  skyLayer.style.removeProperty('--forest-sky');
  begin();
  assert.equal(mode,'count');assert.equal($('game').dataset.state,'count');
  assert.equal(skyLayer.style.getPropertyValue('--forest-sky'),expected);
  assert.equal(skyLayer.classList.contains('night'),t===2);
  assert.equal(skyLayer.classList.contains('evening'),t===1);
  assert.equal(skySprite(night),originalSky);assert.equal(LOOP,length);
  assert.equal(travel,0);assert.equal(speed,72);
 }
 // Render one initial ride frame for each region/time combination.
 scene();cockpitDraw();
}
// Garage opened after crashing must still restore the scene when restarting.
mode='over';setState();openGarage();selectBike(0);$('garageUse').onclick();
assert.equal(mode,'over');begin();assert.equal(mode,'count');scene();cockpitDraw();
console.log('180 garage/equip/start transitions across 12 bikes, 5 regions and 3 lighting modes passed; crash garage restart passed.');
`);
