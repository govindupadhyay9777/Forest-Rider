const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('script.js','utf8');
const policy=src.slice(src.indexOf('const mobileDevice='),src.indexOf('const scalarState='));
function device(mobile,gpu=true,weak=false){
 const mem={'fr-missions':'{"distance":4}','roadline-xp':'289','forest-bike':'7','fr-region':'4'};
 const ui={},ctx={window:{navigator:{hardwareConcurrency:weak?2:8}},gpu:gpu?{getExtension:()=>null,getParameter:()=>8192}:null,
  localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},matchMedia:()=>({matches:mobile}),
  $:()=>ui,mode:'play',terrainFor(){ctx.generated++},generated:0,TILE:120,travel:490,resize(){},resolutionScale:1};
 vm.createContext(ctx);
 vm.runInContext(policy+';graphicsLabel();this.far=()=>farDetail;this.active=()=>qualityLevel;this.desktop=desktopGPU;',ctx);
 const frames=(fps,seconds)=>{for(let i=0;i<fps*seconds;i++){ctx.measureFrame(1/fps);}};
 return {ctx,frames,mem,ui};
}
const {ctx,frames,mem,ui}=device(false);
assert.equal(ctx.active(),2);assert(ctx.desktop);
ctx.measureFrame(1);frames(60,4);assert.equal(ctx.active(),2);
frames(20,3);assert.equal(ctx.active(),2);
frames(20,4);assert.equal(ctx.active(),2);assert.equal(ctx.far(),1);
frames(20,7);assert.equal(ctx.active(),2);assert.equal(ctx.far(),0);
frames(60,13);assert.equal(ctx.active(),2);assert.equal(ctx.far(),1);assert.match(ui.textContent,/Auto.*High/);
for(const [i,q] of ['Low','Medium','High'].entries()){
 ctx.chooseGraphics(q);frames(15,10);assert.equal(ctx.active(),i);
 assert.equal(mem['fr-graphics'],q);assert.equal(ctx.travel,490);
}
assert.equal(mem['fr-missions'],'{"distance":4}');assert.equal(mem['roadline-xp'],'289');
assert.equal(mem['forest-bike'],'7');assert.equal(mem['fr-region'],'4');
const phone=device(true);assert.equal(phone.ctx.active(),2);assert(!phone.ctx.desktop);
phone.ctx.chooseGraphics('High');assert(!phone.ctx.desktop);
const weak=device(false,true,true);assert(!weak.ctx.desktop);assert.equal(weak.ctx.active(),2);
const fallback=device(false,false);fallback.ctx.chooseGraphics('High');assert.equal(fallback.ctx.active(),1);
console.log('Low, Medium, High, Auto, spike tolerance, staged changes, saved data and fallback caps passed');
