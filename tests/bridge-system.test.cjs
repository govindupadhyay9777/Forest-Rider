const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const bridges=require('../bridge-system.js');

test('five distinct bridge designs in each existing region',()=>{
  for(let region=0;region<5;region++){
    const group=bridges.all(region);
    assert.equal(group.length,5,'region '+region);
    assert.equal(new Set(group.map(b=>b.name)).size,5);
    for(const b of group){
      assert.ok(b.end>b.start&&b.start>=0);
      assert.equal(b.start%120,0);
      assert.equal(b.end%120,0);
      assert.equal(bridges.at(region,b.start+1)?.name,b.name);
    }
    for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
      assert.ok(group[i].end<=group[j].start||group[j].end<=group[i].start,'overlapping bridges');
    }
  }
});
test('bridge installer preserves all non-overlapping route intervals',()=>{
  const regions=Array.from({length:5},(_,i)=>({
    sections:[{start:0,end:i===4?13680:10800,name:'Original',kind:'road'}]
  }));
  bridges.install(regions);
  for(let i=0;i<5;i++){
    const spans=regions[i].sections;
    assert.equal(spans[0].start,0);
    assert.equal(spans.at(-1).end,i===4?13680:10800);
    for(let j=1;j<spans.length;j++)assert.equal(spans[j-1].end,spans[j].start);
    assert.equal(spans.filter(s=>s.kind==='bridge').length,5);
  }
});
test('collision impulses are finite and conserve relative mass behavior',()=>{
  const bike=bridges.resolveImpact({playerSpeed:29,otherSpeed:5,otherMass:240,side:1});
  const truck=bridges.resolveImpact({playerSpeed:29,otherSpeed:5,otherMass:7500,side:1});
  assert.ok(bike.fall);
  assert.ok(bike.vehicleDelta>truck.vehicleDelta);
  assert.ok(Math.abs(bike.lean)>Math.abs(truck.lean));
  assert.ok(Number.isFinite(truck.impulse));
  assert.ok(truck.vehicleDelta<=18);
});
test('smoke integration: new system loads before main game',()=>{
  const html=fs.readFileSync('index.html','utf8'),game=fs.readFileSync('script.js','utf8');
  assert.ok(html.indexOf('bridge-system.js')>=0);
  assert.ok(html.indexOf('bridge-system.js')<html.indexOf('script.js?v=bridge-1'));
  assert.ok(game.includes('bridgeSystem.install(regions)'));
  assert.ok(game.includes('bridgeArchitecture(m,design,absolutePhase)'));
  assert.ok(game.includes('r.impact.vehicleDelta'));
});
