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
 mode='garage';W=1200;H=760;layoutGarage();
 for(let i=0;i<models.length;i++){
  selectBike(i);
  for(const finish of ['factory','race','carbon','two-tone']){
   bikeDesign=finish;loadBike();const parts=studioMeshes();
   assert.equal(parts.length,4);
   for(const p of parts){assert(p.mesh.data.length>1000);assert(p.mesh.data.every(Number.isFinite));}
  }
  for(const [w,h] of [[920,600],[540,235],[340,380],[340,220]]){
   const q={x:0,y:0,w,h,shift:w>h?-.13:0};garageLayout=q;
   for(const angle of ['orbit','front','side','rear']){
    setStudioAngle(angle);const view=studioCamera(q),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch),cy=Math.cos(view.yaw),sy=Math.sin(view.yaw);
    let count=0;for(const p of studioMeshes())for(let k=0;k<p.mesh.data.length;k+=10){
     const d=p.mesh.data,x=d[k]-view.cam[0],y=d[k+1]-view.cam[1],z=d[k+2]-view.cam[2],xx=x*cy+z*sy,zz=-x*sy+z*cy,depth=zz*cp-y*sp;
     assert(depth>.08);
     assert(Math.abs(xx*1.55/view.aspect/depth+2*q.shift)<.96,'horizontal bike framing');
     assert(Math.abs((y*cp+zz*sp)*1.55/depth)<.96,'vertical bike framing');count++;
    }assert(count>10000);
   }
   setStudioAngle('cockpit');assert(studioCamera(q).cam[1]>1);
  }
 }
 selectBike(3);bikePaint='#d59b46';saveBike();selectBike(4);selectBike(3);assert.equal(chosenPaint(),'#d59b46');
 setStudioAngle('orbit');studioAdjust(123,99,1.4);assert(studioZoom>1&&studioPitch>.22);studioAdjust(0,999,999);assert.equal(studioPitch,1.1);assert.equal(studioZoom,1.75);
 studioAdjust(0,-999,.01);assert(studioZoom===.7&&studioPitch===-.055);
 const oldLight=studioLights;$('garageHeadlight').onclick();assert.notEqual(studioLights,oldLight);
 toggleGarageFocus();assert(garageFocus);toggleGarageFocus();assert(!garageFocus);
 setStudioAngle('side');scene();cockpitDraw();assert(studioRoom.data.length>1000);
 closeGarage();assert.equal(mode,'menu');assert.equal(selectedBike,equipped);
 console.log('12 live meshes, 48 finishes, 192 camera fits, zoom limits, lighting and saved customization passed');
`);
if(process.env.DUMP_SHADERS){fs.writeFileSync('/tmp/studio-vs',run('vs'));fs.writeFileSync('/tmp/studio-fs',run('fs'))}
