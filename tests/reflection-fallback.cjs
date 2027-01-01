const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert');
const source=fs.readFileSync('script.js','utf8');
const bind=source.match(/function bindMaps\(reflecting\)\{[^\n]+/)[0];
const setup=source.match(/function setupReflect\(\)\{[^\n]+/)[0];
for(const target of [null,{ok:false,tex:'broken'},{ok:true,tex:'reflection'}]){
 for(const reflecting of [true,false]){
  const bound=[],context={reflectTarget:target,texMaps:{surface:'surface',env:'env',emission:'emission',snow:'snow'},loc:{},gpu:true,mobileDevice:true,
   gl:{TEXTURE0:0,TEXTURE_2D:1,activeTexture(){},uniform1i(){},bindTexture(type,texture){assert(texture);bound.push(texture)}}};
  vm.runInNewContext(setup+';setupReflect();'+bind+';bindMaps('+reflecting+');',context);
  assert.equal(bound.length,5);
  assert.equal(bound[3],!reflecting&&target?.ok?'reflection':'surface');
 }
}
console.log('Mobile reflection disabled, absent/failed targets and enabled reflection texture binding passed');
