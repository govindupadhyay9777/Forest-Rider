const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('script.js','utf8');
const setup=source.slice(source.indexOf('function setupReflect'),source.indexOf('const rgb='));
for(const status of ['mobile','weak','broken','ok','null']){
 let created=0,unit=0;
 const bound=[];
 const gl=new Proxy({
  TEXTURE0:0,FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:()=>Number(status==='ok'),
  createFramebuffer(){created++;return status==='null'?null:{}},createRenderbuffer:()=>({}),
  activeTexture(i){unit=i},bindTexture(_,tex){assert(tex);bound[unit]=tex}
 },{get:(t,k)=>t[k]??(()=>{})});
 const ctx={gl,loc:{},texture:()=> 'reflection',texMaps:{surface:'surface',env:'env',emission:'emit',snow:'snow'},
  canvas:{width:2400,height:1080},reflectTarget:null,reflectionFailed:false,lastReflect:0,
  desktopGPU:!['mobile','weak'].includes(status),qualityLevel:0};
 vm.createContext(ctx);vm.runInContext(setup,ctx);
 for(const q of [0,1,2,2]){
  ctx.qualityLevel=q;
  const active=ctx.desktopGPU&&q===2&&status==='ok';
  assert.equal(ctx.setupReflect(),active);
  ctx.bindMaps(true);assert.equal(bound[3],'surface');
  ctx.bindMaps(!active);assert.equal(bound[3],active?'reflection':'surface');
 }
 assert.equal(created,ctx.desktopGPU?1:0);
 if(status==='ok')assert.equal(ctx.reflectTarget.w,512);
}
console.log('Reflection allocation, reuse, cap, failure and texture binding passed');
