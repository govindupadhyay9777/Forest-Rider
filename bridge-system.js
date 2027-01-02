/* Bridge catalog and bounded collision impulse helpers.
 * Pure functions: no DOM access, no saved-data schema changes.
 */
(function(root){
  'use strict';
  const styles=[
    [
      ['Cedar Gorge Suspension',600,960,'suspension','#64818a'],
      ['Granite Curve Viaduct',1320,1680,'stone','#aaa18b'],
      ['Forest Valley Arch',3720,4200,'arch','#718a90'],
      ['Pine Lake Timber & Steel',4680,5160,'timber','#827161'],
      ['Highland Sweeping Bridge',7440,7800,'viaduct','#8299a4']
    ],
    [
      ['Amber Canyon Suspension',600,960,'suspension','#9b6550'],
      ['Red Sandstone Viaduct',1680,2040,'viaduct','#b78456'],
      ['Oasis River Truss',3000,3360,'truss','#a45a3b'],
      ['Mirage Elevated Curve',4680,5040,'arch','#bd956d'],
      ['Eagle Canyon Steel Bridge',7920,8280,'cable','#a96c52']
    ],
    [
      ['Deodar Winding Viaduct',840,1200,'viaduct','#7b8880'],
      ['Gorge Stone Crossing',3240,3720,'stone','#a6a295'],
      ['Tea Valley Steel Arch',4680,5040,'arch','#6c9193'],
      ['Ridge Suspension',7440,7920,'suspension','#67828b'],
      ['Cloud Curve Overpass',8400,8640,'cable','#93a2a2']
    ],
    [
      ['Indus Frozen Truss',240,600,'truss','#7b9bac'],
      ['Glacier River Viaduct',3600,4080,'viaduct','#a6bdc4'],
      ['Ice Valley Arch',5040,5400,'arch','#91abb5'],
      ['Blue Glacier Suspension',7800,8280,'suspension','#9db4c4'],
      ['Snowline Elevated Curve',8640,9000,'cable','#7b94a5']
    ],
    [
      ['Riverside Cantilever',120,960,'truss','#64818d'],
      ['Ravine City Flyover',2760,3120,'viaduct','#adb0a6'],
      ['Financial District Cable Span',5760,6120,'cable','#889faf'],
      ['South River Suspension',8400,9240,'suspension','#587a92'],
      ['Heritage Curving Overpass',11520,11880,'arch','#9e998e']
    ]
  ].map((group,region)=>group.map(([name,start,end,style,color],index)=>({region,index,name,start,end,style,color,kind:'bridge'})));

  function all(region){return styles[region]||[];}
  function at(region,phase){return all(region).find(b=>phase>=b.start&&phase<b.end)||null;}
  function install(regions){
    for(let region=0;region<regions.length;region++){
      let sections=regions[region].sections;
      for(const bridge of styles[region]){
        const overlaps=sections.filter(s=>bridge.start<s.end&&bridge.end>s.start);
        // Existing bridge tiles are preserved; only add new bridge intervals that
        // don't replace a tunnel or another engineering structure.
        if(overlaps.length===1&&overlaps[0].kind==='bridge'&&bridge.start>=overlaps[0].start&&bridge.end<=overlaps[0].end)continue;
        if(overlaps.some(s=>s.kind==='tunnel'||s.kind==='bridge'||s.kind==='bore'))continue;
        const next=[];
        for(const section of sections){
          if(section.end<=bridge.start||section.start>=bridge.end){next.push(section);continue;}
          if(section.start<bridge.start)next.push({...section,end:bridge.start});
          const a=Math.max(section.start,bridge.start),b=Math.min(section.end,bridge.end);
          if(b>a)next.push({start:a,end:b,name:bridge.name,kind:'bridge',design:bridge.style,added:true});
          if(section.end>bridge.end)next.push({...section,start:bridge.end});
        }
        sections=next;
      }
      regions[region].sections=sections;
    }
  }
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  function resolveImpact({playerSpeed=0,otherSpeed=0,otherMass=1400,side=1,headOn=false}={}){
    // Velocities in metres per second, + forward. Bounded inelastic impulse.
    const playerMass=270,vehicleMass=clamp(otherMass,175,16000);
    const relative=clamp(Math.abs(playerSpeed-(headOn?-Math.abs(otherSpeed):otherSpeed)),0,110);
    const restitution=.1,impulse=(1+restitution)*relative/(1/playerMass+1/vehicleMass);
    const playerDelta=clamp(impulse/playerMass,0,65),vehicleDelta=clamp(impulse/vehicleMass,0,18);
    const severity=clamp(relative/33,0,1);
    return {impulse,relative,severity,playerDelta,vehicleDelta,
      lateral:clamp(side*vehicleDelta*(vehicleMass<=400?.26:.11),-2.4,2.4),
      yaw:clamp(side*vehicleDelta*(vehicleMass<=400?.105:.029),-1.2,1.2),
      fall:vehicleMass<=400&&severity>.26,
      lean:vehicleMass<=400?clamp(side*severity*1.45,-1.48,1.48):clamp(side*severity*.21,-.24,.24)};
  }
  const api=Object.freeze({all,at,install,resolveImpact});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.ForestBridgeSystem=api;
})(typeof window==='undefined'?null:window);
