(() => {
'use strict';
const ROUTE_LENGTH=10800,ROUTE_RADIUS=ROUTE_LENGTH/(Math.PI*2);
const forestSections=[
 [0,1200,'Cedar forest','forest'],[1200,2160,'Granite pass','rock'],
 [2160,2640,'Granite tunnel','tunnel'],[2640,3720,'Pine ridge','ridge'],
 [3720,4200,'Valley bridge','bridge'],[4200,5400,'Lakeside highway','lake'],
 [5400,6480,'Alpine bends','alpine'],[6480,7080,'Summit tunnel','tunnel'],
 [7080,8280,'Highland meadow','meadow'],[8280,9240,'Cliffside pass','cliff'],
 [9240,10200,'Scenic overlook','overlook'],[10200,10800,'Cedar forest','forest']
].map(([start,end,name,kind])=>({start,end,name,kind}));
const regions=[
 {name:'Alpine Loop',sections:forestSections},
 {name:'Desert Highway',sections:[
 [960,'Amber dunes','dune'],[1560,'Kesar village','town'],[2880,'Copper narrows','canyon'],
 [4200,'Salt flats','dune'],[4680,'Mirage services','fuel'],[5760,'Red pass','canyon'],
 [6960,'Sunset highway','dune'],[7680,'Sandstone village','town'],[9120,'Eagle canyon','canyon'],
 [9600,'Oasis services','fuel'],[10800,'Amber dunes','dune']]},
 {name:'Hill Station Roads',sections:[
 [720,'Deodar ascent','deodar'],[1200,'Chai bend','cafe'],[2160,'Cloud valley','valley'],
 [2640,'Ridge tunnel','tunnel'],[3240,'Orchard village','village'],[3720,'Gorge bridge','bridge'],
 [4560,'Snowline view','valley'],[5160,'Pine bazaar','cafe'],[5760,'Deodar pass','deodar'],
 [6480,'Peak tunnel','tunnel'],[7440,'Terrace road','village'],[7920,'River bridge','bridge'],
 [8760,'Tea slopes','valley'],[9360,'Mall road','cafe'],[10800,'Deodar ascent','deodar']]},
 {name:'Cold Desert',sections:[
 [720,'Indus plateau','plateau'],[1320,'Apricot village','hamlet'],[1800,'Frost gorge ascent','gorge'],
 [2160,'Frost Peak tunnel','tunnel'],[3120,'Snow pass','snow'],[3600,'Ice river approach','ice'],
 [4080,'Glacier River viaduct','bridge'],[4320,'Frozen moraine','ice'],[4800,'Chai viewpoint','chai'],
 [5760,'Wind valley cliff road','gorge'],[6240,'High plain','plateau'],[6720,'Avalanche tunnel','tunnel'],
 [7320,'Stone village','hamlet'],[7800,'Glacier road','ice'],[8280,'Blue Glacier crossing','bridge'],
 [9480,'Prayer flag mountain pass','snow'],[9960,'Tea overlook','chai'],
 [10800,'Indus plateau','plateau']]},
 {name:'Riverside City',sections:[
 [120,'Strand Road','ghat'],[960,'Cantilever crossing','bridge'],
 [1080,'Hydro works','works'],[1560,'Reservoir bends','shore'],[2160,'Dam crest','crest'],
 [2640,'Cliff tunnel','tunnel'],[3360,'Spillway descent','ravine'],[3840,'River promenade','river'],
 [4440,'Market avenue','avenue'],
 [4920,'East underpass','tunnel'],[5640,'Office district','office'],[6360,'Park flyover','flyover'],
 [7080,'Old town','avenue'],[8400,'Ferry ghats','ghat'],[9240,'South crossing','bridge'],
 [10080,'Commerce avenue','office'],[10680,'West underpass','tunnel'],[11280,'Garden flyover','flyover'],
 [12240,'Heritage row','avenue'],[12960,'Central towers','office'],[13680,'Strand Road','ghat']]}

];
for(const r of regions.slice(1))r.sections=r.sections.map(([end,name,kind],i,a)=>({start:i?a[i-1][0]:0,end,name,kind}));
// Crossings use whole 120 m tiles and the existing centreline and elevation.
for(const [map,start,end,name,dam] of [
 [0,600,960,'Cedar River Bridge',false],[0,4680,5160,'Pine Lake Dam',true],
 [1,600,960,'Amber Gorge Bridge',false],[1,3000,3360,'Oasis River Bridge',false],
 [2,840,1200,'Deodar Dam',true],[3,240,600,'Indus Ice Dam',true]
]){
 const sections=regions[map].sections,i=sections.findIndex(q=>q.start<=start&&q.end>=end),q=sections[i];
 sections.splice(i,1,...[{...q,end:start},{start,end,name,kind:'bridge',dam,added:true},{...q,start:end}].filter(a=>a.end>a.start));
}
const bridgeSystem=window.ForestBridgeSystem;
if(bridgeSystem)bridgeSystem.install(regions);
let region=0;
try{region=[0,1,2,3,4].find(i=>String(i)===localStorage.getItem('fr-region'))||0}catch{}
let ROUTE_SECTIONS=regions[region].sections;
// Generate lighting transitions from the same intervals as the road meshes.
const tunnelShader=regions.map((r,i)=>{
 const windows=r.sections.filter(s=>s.kind==='tunnel').map(({start:a,end:b})=>
  '(smoothstep('+a+'.,'+(a+18)+'.,routeZ)*(1.-smoothstep('+(b-18)+'.,'+b+'.,routeZ)))');
 return windows.length?'if(abs(uRegion-'+i+'.)<.5)inside='+windows.join('+')+';':'';
}).join('\n');

const $=id=>document.getElementById(id),cockpit=$('cockpit');
let canvas=$('world'),c=cockpit.getContext('2d'),gpu=null;
try{gpu=canvas.getContext('webgl',{antialias:true,alpha:true})}catch{}
const emptyGL=new Proxy({}, {get:(_,name)=>name==='getShaderParameter'||name==='getProgramParameter'?()=>true:()=>0});
let gl=gpu||emptyGL;
const vs=`attribute vec3 aPos,aNormal,aColor;attribute float aMat;attribute vec4 aInstance;uniform vec3 uOffset,uCam;uniform vec4 uView;uniform float uAspect,uInstanced,uReflection,uRoute,uBikeMode,uPart,uWheel,uBikeYaw,uBikeLean,uFork,uBounce,uPivot,uWheelY,uCarRoll,uCarYaw,uCarLean;varying vec3 vPos,vN,vCol,vLocal;varying float vMat,vDepth;uniform float uRegion,uShowroom,uStudioShift;uniform vec2 uOrbit;
uniform mat4 uPose;uniform float uRig,uCrashView,uSuspension,uTwoWheels;
uniform vec4 uRoad[100];
vec3 pathPoint(vec3 p){
 if(uRegion>.5){
  float k=clamp(p.z/6.+31.,0.,98.999);
  int i=int(k);
  vec4 a=mix(uRoad[i],uRoad[i+1],fract(k));
  return a.xyz+vec3(p.x*cos(a.w),p.y,-p.x*sin(a.w));
 }
 float R=${ROUTE_RADIUS.toFixed(8)};float t=uRoute/ R;float a=p.z/R;float tt=t+a;float r0=R+75.*sin(3.*t)+40.*sin(7.*t)+16.*sin(15.*t)+5.*sin(35.*t)+3.45*sin(53.*t);float r=R+75.*sin(3.*tt)+40.*sin(7.*tt)+16.*sin(15.*tt)+5.*sin(35.*tt)+3.45*sin(53.*tt)+p.x;float slope=(225.*cos(3.*t)+280.*cos(7.*t)+240.*cos(15.*t)+175.*cos(35.*t)+182.85*cos(53.*t))/r0;float dx=r*cos(a)-r0;float dz=r*sin(a);float norm=sqrt(1.+slope*slope);return vec3((dx-slope*dz)/norm,p.y+40.*(sin(2.*tt)-sin(2.*t))+24.*(sin(5.*tt)-sin(5.*t))+12.*(sin(10.*tt)-sin(10.*t))+5.*(sin(25.*tt)-sin(25.*t)),(dz+slope*dx)/norm);}
vec2 rot(vec2 p,float a){return vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
void main(){vec3 p=aPos,n=aNormal;vLocal=aPos;float material=aMat;
 if(aMat>=10.){
  float code=aMat-10.,rim=mod(code,2.);code=floor(code*.5);
  float cy=mod(code,64.)*.01,cz=floor(code/64.)*.01-5.;
  float angle=-mod(uCarRoll/max(.2,cy),6.2831853);
  p.yz=rot(p.yz-vec2(cy,cz),angle)+vec2(cy,cz);
  n.yz=rot(n.yz,angle);material=2.+rim;
 }else p.y+=uSuspension;if(abs(uCarYaw)>.001){p.xz=rot(p.xz,uCarYaw);n.xz=rot(n.xz,uCarYaw);}if(abs(uCarLean)>.001&&(aMat<10.||uTwoWheels>.5)){vec2 pivot=vec2(0.,.32);p.xy=rot(p.xy-pivot,uCarLean)+pivot;n.xy=rot(n.xy,uCarLean);}p+=uOffset;if(uInstanced>.5)p=aPos*aInstance.w+aInstance.xyz+uOffset;if(uBikeMode>.5){p=aPos;if(uPart>1.5){p.yz=rot(p.yz-vec2(uWheelY,uPivot),uWheel)+vec2(uWheelY,uPivot);n.yz=rot(n.yz,uWheel);}if(uPart>.5&&uPart<2.5){p.xz=rot(p.xz-vec2(0.,.42),uFork)+vec2(0.,.42);n.xz=rot(n.xz,uFork);}p.xy=rot(p.xy-vec2(0.,.4),uBikeLean)+vec2(0.,.4+uBounce);n.xy=rot(n.xy,uBikeLean);p.xz=rot(p.xz,uBikeYaw);n.xz=rot(n.xz,uBikeYaw);p+=uOffset;}
 if(uRig>.5){
  p=(uPose*vec4(aPos,1.)).xyz;n=normalize(mat3(uPose)*aNormal);
  material=aMat>4.5?(aMat>8.5?3.:0.):aMat;
 }
 if(uReflection>.5){p.y=-p.y-(uReflection>1.5?5.2:0.);n.y=-n.y;}vPos=p;vN=n;vCol=aColor;vMat=material;vec3 q=(uBikeMode>.5?p:pathPoint(p))-uCam;if(uCrashView>.5)q=mix(p,pathPoint(p),smoothstep(7.,32.,abs(p.z)))-uCam;if(uShowroom>.5||uCrashView>.5)q.xz=vec2(q.x*uOrbit.x+q.z*uOrbit.y,-q.x*uOrbit.y+q.z*uOrbit.x);float y=q.y*uView.x+q.z*uView.y;float z=q.z*uView.x-q.y*uView.y;float x=q.x;float rx=x*uView.z-y*uView.w;float ry=x*uView.w+y*uView.z;gl_Position=vec4(rx*1.55/uAspect,ry*1.55,z*1.00067-.16005,z);if(uShowroom>.5)gl_Position.x+=uStudioShift*z;vDepth=z;}`;
const fs=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vPos,vN,vCol,vLocal;varying float vMat,vDepth;
uniform float uRegion,uNight,uEvening,uReflection,uQuality,uPlanarReady,uTravel,uLampTravel,uBikeMode,uShowroom,uStudioLamp,uStudioReflect,uTraffic,uTrafficSignal,uTrafficBrake,uTrafficFlash;
uniform float uRig,uFlash;
uniform vec4 uCarLights[3];
uniform vec3 uCam;uniform vec4 uView;uniform vec2 uResolution;
uniform sampler2D uSurface,uEnv,uPlanar,uEmission,uSnow;
const float PI=3.14159265;
vec3 env(vec3 d){vec2 uv=vec2(atan(d.z,d.x)/(2.*PI)+.5,asin(clamp(d.y,-1.,1.))/PI+.5);vec4 e=texture2D(uEnv,uv);return e.rgb*exp2(e.a*255.-128.);}
float Dggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/max(PI*d*d,.0001);}
float G(float nv,float r){float k=(r+1.)*(r+1.)/8.;return nv/max(nv*(1.-k)+k,.001);}
void main(){
if(uShowroom>.5){
 vec3 n=normalize(vN),V=normalize(uCam-vPos),base=vCol;
 float paint=vMat>8.5?1.:0.;float metal=(vMat>2.5&&vMat<3.5)?1.:0.;
 float rough=paint>.5?.18:metal>.5?.24:.68;
 if(vMat>5.5&&vMat<6.5){float weave=mod(floor(vLocal.x*160.)+floor(vLocal.y*160.)+floor(vLocal.z*160.),2.);base*=.67+.33*weave;rough=.43;}
 vec3 R=reflect(-V,n),L=normalize(vec3(-2.,4.,-2.)-vPos);
 float key=max(dot(n,L),0.),fill=max(dot(n,normalize(vec3(3.,2.,3.)-vPos)),0.);
 float rim=max(dot(n,normalize(vec3(0.,3.,5.)-vPos)),0.);
 vec3 H=normalize(V+L);float highlight=pow(max(dot(n,H),0.),mix(15.,85.,metal));
 float strips=pow(max(0.,1.-abs(R.x-.5)),18.)*smoothstep(-.1,.6,R.y)+pow(max(0.,1.-abs(R.z+.52)),18.)*smoothstep(-.1,.7,R.y);
 vec3 col=base*(.34+key*.96+fill*.36+rim*.39)+vec3(.90,.95,1.)*(highlight*(.12+metal*.54+paint*.45)+strips*(.05+metal*.36+paint*.36));
 if(paint>.5){float fresnel=pow(1.-max(dot(n,V),0.),4.);col+=vec3(.60,.74,.80)*fresnel*.20;col+=base*pow(max(dot(n,normalize(vec3(.4,.8,-.2))),0.),9.)*.19;}
 if(vMat>1.5&&vMat<2.5)col*=.67;

 if(vMat>6.5&&vMat<7.5){ // polished concrete
  float line=min(abs(fract(vPos.x*.5+.5)-.5),abs(fract(vPos.z*.5+.5)-.5));
  float grain=texture2D(uSurface,vPos.xz*.34).r;
  col=base*(.73+.25*grain)*(1.-.27*(1.-smoothstep(.002,.008,line)));
  float shadow=exp(-pow(abs(vPos.x)/.36,2.)-pow(abs(vPos.z)/.97,4.));
  col*=1.-.58*shadow;
  float beam=exp(-pow(abs(vPos.x)/(.5+max(0.,vPos.z)*.22),2.))*smoothstep(.72,1.4,vPos.z)*(1.-smoothstep(2.,5.5,vPos.z));
  col+=vec3(.72,.66,.51)*beam*uStudioLamp;
  if(uStudioReflect>.5&&uReflection<.5){vec4 ref=texture2D(uPlanar,gl_FragCoord.xy/uResolution);col=mix(col,ref.rgb,ref.a*.24);}
 }
 if(vMat>=4.&&vMat<4.15)col=base*(vCol.r>vCol.g*1.7?1.65:0.48+2.8*uStudioLamp);
 if(vMat>7.5&&vMat<8.5)col=base*2.1;
 gl_FragColor=vec4(clamp(pow(max(col,0.),vec3(.87)),0.,1.),1.);return;
}
if(uReflection>1.5&&(vMat>4.15||vPos.y> -2.6))discard;
if(vMat>4.5){vec2 uv=vLocal.xz/max(vCol.xy,vec2(.1));float d=length(uv);float a=(1.-smoothstep(.32,1.,d))*(uNight>.5?.48:.36);gl_FragColor=vec4(.018,.025,.033,a);return;}
float loopLength=uRegion>3.5?${regions[4].sections.at(-1).end.toFixed(1)}:10800.;
float routeZ=mod(vPos.z+uTravel+loopLength,loopLength);
float inside=0.;
${tunnelShader}
float dusk=uEvening*(1.-inside);float darkness=max(max(uNight,dusk*.28),inside*.87);
vec3 n=normalize(vN),V=normalize(uCam-vPos);bool road=vMat>.5&&vMat<1.5;bool foliage=vMat>1.5&&vMat<2.5;bool metal=vMat>2.5&&vMat<3.5;bool emissive=vMat>3.5;
bool winter=uTraffic<.5&&uRig<.5&&uRegion>2.5&&uRegion<3.5&&uBikeMode<.5;
bool snow= winter&&vMat>2.24&&vMat<2.49;
bool ice= winter&&vMat>3.14&&vMat<3.45;
vec3 snowTex=vec3(.5);
vec2 uv=abs(n.y)>.6?vec2(vPos.x,vPos.z+uTravel)*.325:vec2(vLocal.x+vLocal.z,vLocal.y)*.65;
vec4 t=texture2D(uSurface,uv);float rough=road?mix(.43,.76,t.g):metal?.34:foliage?.9:.62;float metallic=metal?.32:road?.04:0.;
vec3 base=vCol;if(road||foliage)base*=mix(.65,1.22,t.r);else if(metal)base*=mix(.92,1.05,t.r);else base*=mix(.82,1.13,t.r);
if(uTraffic>.5){
 bool rubber=vMat>1.5&&vMat<2.5;
 bool glass=metal&&vCol.b>vCol.r*1.36&&vLocal.y>.8;
 float grime=(1.-smoothstep(.18,.86,vLocal.y))*(1.-t.r);
 if(rubber){base=vCol*(.74+.32*t.r);rough=.89;metallic=.01;}
 else if(!emissive){
  rough=glass?.12:(metal?.235:.39)+.21*grime;
  metallic=glass?.19:metal?.51:.22;
  base=mix(base,vec3(.23,.20,.17),.145*grime);
  float skyLine=smoothstep(-.2,.24,reflect(-V,n).y);
  base+=vec3(.17,.218,.26)*skyLine*(glass?.85:.18)*(1.-darkness*.75);
 }
}
if(foliage){float detail=texture2D(uSurface,uv*3.).r;base*=mix(.67,1.28,detail);}if(road){float lane=mod(vPos.x+2.,4.)-2.;float tracks=1.-smoothstep(.15,.50,abs(abs(lane)-.62));float aggregate=texture2D(uSurface,uv*4.).r;float patches=texture2D(uSurface,uv*(87./702.)).r;base*=mix(.86,1.10,aggregate)*mix(.88,1.08,patches)*(1.-tracks*.16);if(uQuality>.5)n=normalize(n+vec3((t.b-.5)*.14,0.,(t.a-.5)*.14));}
if(snow||ice){
 // World-aligned, mipmapped snow crystals, packed snow and gentle drift texture.
 vec2 suv=vec2(vPos.x,routeZ)*.21+vec2(vPos.y*.19,0.);
 vec4 snowMap=texture2D(uSnow,suv);
 snowTex=vec3(snowMap.r,snowMap.g,snowMap.a);
 float detail=texture2D(uSnow,suv*5.).r;
 base=vCol*mix(.91,1.07,snowMap.r)*mix(.96,1.04,detail);
 if(snow){metallic=0.;rough=.78+snowMap.g*.15;}
 else {metallic=.04;rough=.23+snowMap.g*.20;}
 if(uQuality>.5)n=normalize(n+vec3(snowMap.b-.5,0.,snowMap.a-.5)*(ice?.24:.15));
}
if(winter&&road){
 float slush=smoothstep(4.8,5.95,abs(vPos.x)+.33*(t.r-.5));
 float slushGrain=texture2D(uSnow,vec2(vPos.x*1.4,routeZ*.46)).r;
 float edge=smoothstep(4.5,5.75,abs(vPos.x)+.65*(slushGrain-.5));
 base=mix(base,vec3(.63,.70,.73)*(.72+.43*slushGrain),max(slush,edge*.74));
 rough=mix(.27+.18*t.g,.87,slush);
}
vec3 L=normalize(mix(vec3(-.5,.8,-.35),vec3(-.86,.29,-.46),dusk));vec3 q=vPos-vec3(uCam.x,1.05,0.);float z=max(q.z,.1);
float spread=abs(q.x/z-uView.w*2.);float elevation=abs(q.y/z+.035);
float beam=(1.-smoothstep(.10,.40,spread))*(1.-smoothstep(.055,.23,elevation))*exp(-z*.011)*smoothstep(0.,2.,q.z);
float pool=0.;vec3 localLight=vec3(0.);
if(uNight>.5||dusk>.05){
 // Repeating, staggered LED street lamps, aligned to the actual pole meshes.
 for(int i=0;i<2;i++){
  float side=i==0?-1.:1.;float phase=i==0?0.:15.;
  float dz=mod(vPos.z+uLampTravel-phase+15.,30.)-15.;
  vec3 ray=vec3(side*5.65-vPos.x,6.5-vPos.y,-dz);
  float d2=dot(ray,ray),cone=smoothstep(.35,.88,ray.y/max(sqrt(d2),.1));
  float energy=cone*max(dot(n,normalize(ray)),.0)*90./(d2+12.);
  pool+=energy;
 }
 localLight+=pool*vec3(1.0,.78,.48)*(1.-inside)*max(uNight,dusk*.40);
 }
 if(inside>.001){for(int i=0;i<2;i++){float side=i==0?-1.:1.;float dz=mod(routeZ+10.,20.)-10.;vec3 ray=vec3(side*2.35-vPos.x,6.85-vPos.y,-dz);float d2=dot(ray,ray);localLight+=inside*vec3(1.0,.85,.62)*95.*max(dot(n,normalize(ray)),.09)/(d2+14.);}}
 if(darkness>.001){
 // Three nearest actual moving vehicles: forward white beam and red rear spill.
 for(int i=0;i<3;i++){
  if(i>0&&uQuality<.5)break;
  vec4 car=uCarLights[i];float dz=vPos.z-car.y;
  float direction=car.w;float along=dz*direction;float front=along-car.z;float dx=abs(vPos.x-car.x);
  float cone=(1.-smoothstep(.65,2.+max(front,0.)*.24,dx));
  float lampActive=abs(direction);
  float forward=lampActive*smoothstep(0.,2.,front)*(1.-smoothstep(10.,32.,front))*cone*max(n.y,.0);
  float behind=-along-car.z;
  float rear=lampActive*smoothstep(-.15,.4,behind)*(1.-smoothstep(.5,2.6,behind))*(1.-smoothstep(.45,1.5,dx))*max(n.y,.0);
  localLight+=forward*vec3(.40,.43,.47)+rear*vec3(.12,.012,.008);
 }
}
L=normalize(mix(L,normalize(vec3(-q.x,1.05-vPos.y,-q.z)),darkness));
vec3 H=normalize(V+L);float nl=max(dot(n,L),.0),nv=max(dot(n,V),.035),nh=max(dot(n,H),.0),hv=max(dot(H,V),.0);
vec3 f0=mix(vec3(.04),base,metallic);vec3 F=f0+(1.-f0)*pow(1.-hv,5.);
vec3 spec=Dggx(nh,rough)*G(nv,rough)*G(nl,rough)*F/max(4.*nv*nl,.04);
vec3 diffuse=(1.-F)*(1.-metallic)*base/PI;
vec3 sunlight=mix(winter?vec3(3.05,3.35,3.60):vec3(3.05,2.72,2.36),vec3(3.45,2.23,1.48),dusk);
vec3 lighting=mix(sunlight,vec3(.16,.23,.36)+beam*vec3(5.2,5.05,4.7),darkness);
float contact=metal?mix(.56,1.,smoothstep(.22,1.05,abs(vLocal.y))):foliage?mix(.61,1.,smoothstep(0.,3.,abs(vLocal.y))):1.;
float cavity=clamp(.74+.26*max(n.y,.0),0.,1.);float ao=uQuality>.5?contact*cavity:1.;
vec3 amb=base*mix(mix(vec3(.48,.55,.62),vec3(.40,.38,.49),dusk),vec3(.17,.20,.28),darkness)*ao+base*inside*.11;
vec3 R=reflect(-V,n);vec3 sky=env(R);if(uNight<.5)sky=vec3(.42,.60,.72)*(max(R.y,.0)*.7+.25);sky=mix(sky,vec3(.91,.45,.31)*(max(R.y,.0)*.6+.28),dusk);sky=mix(sky,vec3(.15,.12,.09),inside);
vec3 col=amb+(diffuse+spec)*lighting*nl+base*localLight*.71+sky*(f0+(1.-f0)*pow(1.-nv,5.))*(1.-rough)*.49;
if(road&&uReflection<.5&&uPlanarReady>.5){vec4 reflected=texture2D(uPlanar,gl_FragCoord.xy/uResolution+(t.ba-.5)*.007);float wet=(.22+.35*(1.-nv))*(1.-rough);col=mix(col,reflected.rgb,reflected.a*wet*(uNight>.5?1.0:(uRegion>2.5&&uRegion<3.5?.78:.4)));}
if(winter&&foliage&&!snow&&uNight<.5)col*=1.03;
if(snow){
 // Cool skylight fills shadowed slopes; broad subsurface-like diffuse
 // response keeps bright powder distinct from exposed rock.
 float up=clamp(n.y*.5+.5,0.,1.);
 float micro= .93+.12*snowTex.x;
 vec3 powder=base*mix(vec3(.78,.91,1.06),vec3(1.35,1.44,1.48),up)*micro;
 col=mix(col,powder,(1.-darkness)*.92);
}
if(ice){float veins=smoothstep(.36,.7,snowTex.x);
 col+=base*vec3(.15,.36,.47)*veins*(1.-darkness);
}
if(road&&darkness>.001){col+=localLight*vec3(.055,.061,.069)*(1.-rough)*(.5+1.4*(1.-nv));}
if(uBikeMode>.5&&uNight>.5)col+=base*vec3(.29,.34,.40);if(vMat>4.15){
 float ripples=texture2D(uSurface,vec2(vPos.x*.04,(vPos.z+uTravel)*.37)).r;
 float streak=pow(max(0.,cos((vPos.z+uTravel)*.20944+ripples*.85)),9.);
 col=mix(vec3(.16,.4,.48),vec3(.012,.048,.09),uNight)*(.65+ripples*.55)
    +vec3(1.,.65,.28)*streak*(.1+.32*uNight)*ripples;
 if(uReflection<.5&&uPlanarReady>.5){vec4 ref=texture2D(uPlanar,vec2(gl_FragCoord.x/uResolution.x,gl_FragCoord.y/uResolution.y)+vec2(0.,ripples*.025));col=mix(col,ref.rgb,.19*ref.a);}
}else if(emissive){float e=texture2D(uEmission,fract(vLocal.xy*6.)).r;
 if(uTraffic>.5){
  float red=step(base.g*1.5,base.r)*step(base.b*1.5,base.r);
  float rear=step(vLocal.z,-.78);
  float flashLamp=step(1.55,vLocal.y)*(1.-step(.5,abs(vLocal.z)))*step(.12,abs(vLocal.x));
  float signal=rear*step(.5,abs(uTrafficSignal))*step(.05,vLocal.x*uTrafficSignal);
  float blink=step(.1,uTrafficFlash*vLocal.x);
  col=base*mix(.62,1.18,darkness)*(.85+.15*e);
  col+=base*red*rear*uTrafficBrake*.38;
  col=mix(col,vec3(.93,.47,.09),signal*.88);
  if(flashLamp>.5&&uTrafficFlash!=0.)col=base*mix(.45,1.20,blink);
 }else col=base*mix(1.5,5.0,darkness)*(.65+.55*e);
}
if(uRegion>3.5&&routeZ>=960.&&routeZ<3840.&&inside<.05){
 if(road&&uNight<.5){
  float wall=smoothstep(5.0,6.,abs(vPos.x));
  float shadow=0.;
  if(routeZ>=1560.&&routeZ<2160.){
   float offset=abs(mod(routeZ-24.+30.-vPos.x*.36,60.)-30.);
   shadow=1.-smoothstep(1.,2.5,offset);
  }
  col*=1.-.32*shadow-.21*wall;
 }
 if(vMat<.5)col*=.89+.19*t.g;
}
if(dusk>.01&&vMat>4.15)col=mix(col,col*vec3(1.6,.89,.72)+vec3(.18,.055,.035),dusk*.8);
float fog=1.-exp(-max(vDepth,0.)*(uNight>.5?.013:.006));vec3 haze=mix(uNight>.5?vec3(.024,.042,.063):vec3(.68,.59,.49),vec3(.075,.069,.057),inside);
if(uNight<.5&&inside<.1){
 if(uRegion>3.5){haze=vec3(1.,.87,.76);col*=vec3(1.12,1.05,1.01);}
 else if(uRegion>2.5){haze=vec3(2.45,2.75,2.96);fog=1.-exp(-max(vDepth,0.)*.0041);col*=vec3(1.08,1.12,1.16);}
 else if(uRegion>1.5){haze=vec3(.72,.91,1.1);fog=1.-exp(-max(vDepth,0.)*.008);col*=vec3(.91,1.06,1.19);}
 else if(uRegion>.5){haze=vec3(1.6,1.04,.6);col*=vec3(1.29,1.06,.86);}
}
haze=mix(haze,vec3(.97,.62,.59),dusk*.64);
col=mix(col,haze,fog*fog);if(uNight>.5)col+=vec3(.09,.075,.045)*beam*fog;
// A selective photographic exposure for snow, not a global white wash.
vec3 snowTone=1.-exp(-max(col,0.)*1.95);
col=col/(1.+col);col=pow(max(col,0.),vec3(.82));
if(snow)col=mix(col,snowTone,(1.-darkness)*.86);
if(dusk>.01)col*=mix(vec3(1.),vec3(1.07,.94,.87),dusk*.7);
if(ice)col=mix(col,1.-exp(-max(col,0.)*1.45),(1.-darkness)*.38);
if(uRig>.5&&emissive)col*=.38+max(0.,uFlash);
if(uQuality>.5){float lum=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(lum),col,1.10);col=mix(col,col*(winter?vec3(1.00,1.0,1.015):vec3(1.06,1.02,.93)),1.-uNight);col=mix(col,col*vec3(.98,1.015,1.07),uNight);}gl_FragColor=vec4(clamp(col,0.,1.),1.);}
`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
let prog;
if(gpu){
 try{
  prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 }catch{
  // Canvas cannot acquire a 2D context once WebGL has claimed it.
  const replacement=canvas.cloneNode(false);
  canvas.replaceWith(replacement);canvas=replacement;gpu=null;gl=emptyGL;
 }
}
const soft=gpu?null:canvas.getContext('2d');
const loc={};for(const name of ['aPos','aNormal','aColor','aMat','aInstance'])loc[name]=gl.getAttribLocation(prog,name);for(const name of ['uPose','uRig','uFlash','uCrashView','uSuspension','uTwoWheels','uRegion','uCarYaw','uCarLean','uShowroom','uOrbit','uStudioLamp','uStudioShift','uStudioReflect','uTraffic','uTrafficSignal','uTrafficBrake','uTrafficFlash','uRoad[0]','uOffset','uCam','uView','uAspect','uRoute','uBikeMode','uPart','uWheel','uBikeYaw','uBikeLean','uFork','uBounce','uPivot','uWheelY','uCarRoll','uNight','uEvening','uInstanced','uReflection','uQuality','uPlanarReady','uTravel','uLampTravel','uCarLights[0]','uResolution','uSurface','uEnv','uEmission','uPlanar','uSnow'])loc[name]=gl.getUniformLocation(prog,name);
gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
const inst=gpu?gl.getExtension('ANGLE_instanced_arrays'):null;const anis=gpu?(gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')):null;
const mobileDevice=matchMedia('(pointer:coarse)').matches;
// Saved preference and effective rendering tier are independent.
const levels=['Low','Medium','High'],choices=['Auto',...levels];
const hardware=window.navigator||{};
const rendererInfo=gpu?.getExtension('WEBGL_debug_renderer_info');
const softwareGPU=rendererInfo&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gpu.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL));
const lowPower=!gpu||softwareGPU||hardware.deviceMemory<=2||hardware.hardwareConcurrency<=2||
 (typeof gpu.getParameter==='function'&&gpu.getParameter(gpu.MAX_TEXTURE_SIZE)<4096);
const desktopGPU=!mobileDevice&&!hardware.userAgentData?.mobile&&!/Android|iPhone|iPad|Mobile/i.test(hardware.userAgent||"")&&!lowPower&&!(hardware.deviceMemory<4||hardware.hardwareConcurrency<4);
let preference='Auto';
try{const saved=localStorage.getItem('fr-graphics');if(choices.includes(saved))preference=saved}catch{}
function initialLevel(){
 if(preference!=='Auto')return Math.min(levels.indexOf(preference),gpu?2:1);
 return gpu?2:1;
}
let farDetail=2;
let qualityLevel=initialLevel(),quality=qualityLevel>0,reflectTarget=null,reflectionFailed=false;
let draws=0,steps=0,simMs=0,renderMs=0,refStatus='off',lastReflect=-Infinity;
const diagnostics=window.location?.search.includes('debug=1');
const meter={seconds:0,frames:0,fast:0,slow:0};
function graphicsLabel(){
 $('qualityName').textContent=preference===levels[qualityLevel]?preference:preference+' · '+levels[qualityLevel];
}
function resetMeter(){meter.seconds=meter.frames=meter.fast=meter.slow=0}
function applyLevel(value){
  qualityLevel=value;quality=value>0;lastReflect=-Infinity;resetMeter();graphicsLabel();
 renderDirty=true;resize();
}
function chooseGraphics(value){
 if(!choices.includes(value))return;
 preference=value;
 try{localStorage.setItem('fr-graphics',value)}catch{}
 farDetail=2; applyLevel(initialLevel());
}
function measureFrame(dt){
 if(dt<=0)return;
 meter.frames++;meter.seconds+=Math.min(.1,dt);
 if(meter.seconds<3)return;
 fpsAvg=meter.frames/meter.seconds;meter.frames=meter.seconds=0;
 if(preference!=='Auto')return;
 meter.slow=fpsAvg<(qualityLevel===2?46:29)?meter.slow+1:0;
 meter.fast=fpsAvg>56?meter.fast+1:0;
 if(meter.slow>=2){
  if(farDetail>0)farDetail--;
  meter.slow=0;
 }else if(meter.fast>=4){
  if(farDetail<2)farDetail++;
  meter.fast=0;
 }
}
const scalarState=new Map();
function scalar(location,value){
 if(scalarState.get(location)===value)return;
 gl.uniform1f(location,value);scalarState.set(location,value);
}
function texture(w,h,pixels,repeat=true){const tex=gl.createTexture();if(!tex)throw Error("Texture unavailable");gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);if(repeat){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(anis)gl.texParameterf(gl.TEXTURE_2D,anis.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(anis.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}return tex;}
// Periodic multi-scale value noise for a seamless snow albedo, roughness
// and tiny normal perturbations, generated once rather than every frame.
function snowTexture(){
 const size=256,field=new Float32Array(size*size),out=new Uint8Array(size*size*4);
 let state=84759;const randSnow=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 const grids=[4,12,32,64].map(n=>({n,data:Float32Array.from({length:n*n},randSnow)}));
 function noise(g,x,y){const {n,data}=g,u=x*n/size,v=y*n/size,i=Math.floor(u),j=Math.floor(v),f=u-i,h=v-j,fx=f*f*(3-2*f),fy=h*h*(3-2*h);
 const a=data[(j%n)*n+i%n],b=data[(j%n)*n+(i+1)%n],c=data[((j+1)%n)*n+i%n],d=data[((j+1)%n)*n+(i+1)%n];
 return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)field[y*size+x]=.34*noise(grids[0],x,y)+.27*noise(grids[1],x,y)+.16*noise(grids[2],x,y)+.12*noise(grids[3],x,y)+.11*randSnow();
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,v=field[i],j=i*4;out[j]=Math.round(v*255);out[j+1]=Math.round((.4+.6*v)*255);
  out[j+2]=Math.round(128+Math.max(-.5,Math.min(.5,(field[y*size+(x+1)%size]-v)*2))*254);
  out[j+3]=Math.round(128+Math.max(-.5,Math.min(.5,(field[((y+1)%size)*size+x]-v)*2))*254);
 }
 return texture(size,size,out);
}
function maps(){const n=1024,a=new Uint8Array(n*n*4),e=new Uint8Array(n*n*4),g=new Float32Array(n*n);for(let i=0;i<g.length;i++)g[i]=Math.random();for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,j=i*4,v=g[i],coarse=g[Math.floor(y/8)*8*n+Math.floor(x/8)*8],crack=Math.abs(Math.sin(x*.035+Math.sin(y*.009)*2.3))<.022?.27:0;const gravel=Math.max(0,Math.min(1,.68*v+.32*coarse-crack));a[j]=Math.round(55+gravel*200);a[j+1]=Math.round(65+gravel*145);a[j+2]=Math.round(128+(g[y*n+(x+1)%n]-v)*100);a[j+3]=Math.round(128+(g[((y+1)%n)*n+x]-v)*100);const lamp=(x%16<12&&y%16<12)?255:60;e[j]=e[j+1]=e[j+2]=lamp;e[j+3]=255;}
const w=512,h=256,hdr=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let theta=(x/w-.5)*6.283,phi=(y/h-.5)*Math.PI,dy=Math.sin(phi),dx=Math.cos(phi)*Math.cos(theta),dz=Math.cos(phi)*Math.sin(theta);let moon=Math.pow(Math.max(0,dx*.61+dy*.77+dz*.18),850)*32,halo=Math.pow(Math.max(0,dx*.61+dy*.77+dz*.18),24)*.4,sky=Math.max(0,dy)*.20+.025,star=dy>0&&Math.random()<.003?2:0;let rgb=[sky*.28+moon+halo*.25+star,sky*.51+moon*.94+halo*.5+star,sky+moon*.81+halo+star];const m=Math.max(...rgb),exp=Math.ceil(Math.log2(m)),j=(y*w+x)*4;for(let k=0;k<3;k++)hdr[j+k]=Math.min(255,rgb[k]/Math.pow(2,exp)*255);hdr[j+3]=exp+128;}return {surface:texture(n,n,a),emission:texture(n,n,e),env:texture(w,h,hdr,false),snow:snowTexture()};}
let texMaps=null;
function setupReflect(){
 if(!desktopGPU||qualityLevel!==2||reflectionFailed)return false;
 const scale=Math.min(.5,512/Math.max(canvas.width,canvas.height));
 const w=Math.max(1,Math.floor(canvas.width*scale)),h=Math.max(1,Math.floor(canvas.height*scale));
 if(reflectTarget?.w===w&&reflectTarget.h===h)return reflectTarget.ok;
 let fb,tex,depth;
 try{
  fb=gl.createFramebuffer();depth=gl.createRenderbuffer();
  if(!fb||!depth)throw Error();
  gl.activeTexture(gl.TEXTURE0+3);boundPlanar=null;
  tex=texture(w,h,null,false);
  if(!tex)throw Error();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error();
 }catch{
  reflectionFailed=true;
  gl.deleteFramebuffer(fb||null);gl.deleteTexture(tex||null);gl.deleteRenderbuffer(depth||null);
  return false;
 }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null)}
 if(reflectTarget){
  gl.deleteFramebuffer(reflectTarget.fb);gl.deleteTexture(reflectTarget.tex);gl.deleteRenderbuffer(reflectTarget.depth);
 }
 reflectTarget={w,h,tex,fb,depth,ok:true};lastReflect=-Infinity;
 return true;
}
let mapsReady=false,boundPlanar=null;
function bindMaps(reflecting){
 if(!texMaps)texMaps=maps();
 if(!mapsReady){
  ['uSurface','uEnv','uEmission','uPlanar','uSnow'].forEach((name,i)=>{
   gl.uniform1i(loc[name],i);
   if(i===3)return;
   gl.activeTexture(gl.TEXTURE0+i);
   gl.bindTexture(gl.TEXTURE_2D,[texMaps.surface,texMaps.env,texMaps.emission,null,texMaps.snow][i]);
  });
  mapsReady=true;
 }
 const tex=!reflecting&&reflectTarget?.ok&&!reflectionFailed?reflectTarget.tex:texMaps.surface;
 if(boundPlanar!==tex){gl.activeTexture(gl.TEXTURE0+3);gl.bindTexture(gl.TEXTURE_2D,tex);boundPlanar=tex}
}

const rgb=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const shade=(col,k)=>col.map(v=>Math.min(1,v*k));
let seed=11;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function tri(a,b,d,col,mat=0){const u=b.map((x,i)=>x-a[i]),v=d.map((x,i)=>x-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const len=Math.hypot(...n)||1;n=n.map(x=>x/len);for(const p of [a,b,d])this.push(...p,...n,...col,mat);}
function quad(m,a,b,d,e,col,mat=0){tri.call(m,a,b,d,col,mat);tri.call(m,a,d,e,col,mat);}
function box(m,x,y,z,w,h,l,col,mat=0){const a=[x-w/2,y,z-l/2],b=[x+w/2,y,z-l/2],d=[x+w/2,y+h,z-l/2],e=[x-w/2,y+h,z-l/2],f=[x-w/2,y,z+l/2],g=[x+w/2,y,z+l/2],i=[x+w/2,y+h,z+l/2],j=[x-w/2,y+h,z+l/2];quad(m,b,a,e,d,col,mat);quad(m,f,g,i,j,col,mat);quad(m,a,f,j,e,col,mat);quad(m,g,b,d,i,col,mat);quad(m,e,j,i,d,col,mat);quad(m,a,b,g,f,col,mat);}
function roundedBox(m,x,y,z,w,h,l,col,mat=3,r=.12){const half=[w/2,h/2,l/2],center=[x,y+h/2,z],N=8;for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const u=(axis+1)%3,v=(axis+2)%3;function point(i,j){let a=[0,0,0];a[axis]=sign*half[axis];a[u]=(i/N*2-1)*half[u];a[v]=(j/N*2-1)*half[v];let b=a.map((q,k)=>Math.max(-Math.max(0,half[k]-r),Math.min(Math.max(0,half[k]-r),q))),d=a.map((q,k)=>q-b[k]),len=Math.hypot(...d)||1;return b.map((q,k)=>q+r*d[k]/len+center[k]);}for(let i=0;i<N;i++)for(let j=0;j<N;j++){let a=point(i,j),b=point(i+1,j),d=point(i+1,j+1),e=point(i,j+1);if(sign<0)quad(m,a,e,d,b,col,mat);else quad(m,a,b,d,e,col,mat);}}}
function ground(m,x0,x1,z0,z1,y,col,mat=0){const n=Math.max(1,Math.ceil((z1-z0)/3));for(let i=0;i<n;i++){const a=z0+(z1-z0)*i/n,b=z0+(z1-z0)*(i+1)/n;quad(m,[x0,y,a],[x0,y,b],[x1,y,b],[x1,y,a],col,mat);}}
function cylinder(m,x,y,z,r,h,col,topR= r,segments=12,mat=0){for(let k=0;k<segments;k++){let a=k/segments*Math.PI*2,b=(k+1)/segments*Math.PI*2;const p=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,y,z+Math.sin(b)*r],s=[x+Math.cos(b)*topR,y+h,z+Math.sin(b)*topR],t=[x+Math.cos(a)*topR,y+h,z+Math.sin(a)*topR];quad(m,q,p,t,s,shade(col,.85+rand()*.22),mat);tri.call(m,t,s,[x,y+h,z],col,mat);}}
function wheel(m,x,y,z,r,w){
 const start=m.length,col=rgb('#202326'),rim=rgb('#aab0af');
 for(let k=0;k<32;k++){
  const a=k/32*Math.PI*2,b=(k+1)/32*Math.PI*2;
  const p=[x-w/2,y+Math.cos(a)*r,z+Math.sin(a)*r],q=[x-w/2,y+Math.cos(b)*r,z+Math.sin(b)*r],v=[x+w/2,q[1],q[2]],t=[x+w/2,p[1],p[2]];
  quad(m,p,q,v,t,shade(col,k%2?.85:1.13),2);
  for(const side of [-1,1]){
   const xx=x+side*w/2,p1=[xx,y+Math.cos(a)*r,z+Math.sin(a)*r],p2=[xx,y+Math.cos(b)*r,z+Math.sin(b)*r];
   tri.call(m,[xx,y,z],p1,p2,col,2);
   const rr=r*.65,xx2=xx+side*.008,cap=k%6<2?rim:rgb('#343a3e');
   tri.call(m,[xx2,y,z],[xx2,y+Math.cos(a)*rr,z+Math.sin(a)*rr],[xx2,y+Math.cos(b)*rr,z+Math.sin(b)*rr],cap,3);
  }
 }
 // Encode wheel centres in the mesh, so spinning the spokes and tyres costs
 // no extra draw calls. All wheel vertices keep their correct base material.
 const packed=10+2*(Math.round(y*100)+64*Math.round((z+5)*100));
 for(let i=start+9;i<m.length;i+=10)m[i]=packed+(m[i]===3?1:0);
}
function mesh(m){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m),gl.STATIC_DRAW);return{buffer,count:m.length/10};}
let boundMesh=null;
function bindMesh(m){if(boundMesh===m)return;boundMesh=m;gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);for(const [n,size,off] of [['aPos',3,0],['aNormal',3,12],['aColor',3,24],['aMat',1,36]]){gl.enableVertexAttribArray(loc[n]);gl.vertexAttribPointer(loc[n],size,gl.FLOAT,false,40,off);}}function draw(m,x=0,y=0,z=0){bindMesh(m);scalar(loc.uInstanced,0);gl.disableVertexAttribArray(loc.aInstance);gl.vertexAttrib4f(loc.aInstance,0,0,0,1);gl.uniform3f(loc.uOffset,x,y,z);draws++;gl.drawArrays(gl.TRIANGLES,0,m.count);}
const ROAD=12,TILE=120,RADIUS=ROUTE_RADIUS;
let LOOP=ROUTE_SECTIONS.at(-1).end;
const isHydro=s=>region===4&&s.start>=960&&s.start<3840;
const routePhase=t=>((t%LOOP)+LOOP)%LOOP;
// Integrate the heading in metres. Opposite half-laps have opposite
// tangents, so their displacements cancel without a closing straight.
function makePath(id){
 const points=[],tau=2*Math.PI;
 const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
 function heading(s){
  const u=s%1800,sector=Math.floor(s/1800);
  if(id===3)return s*tau/LOOP+.31*Math.sin(s*tau/2700)+.077*Math.sin(s*tau/1350)+.068*Math.sin(s*tau/450);
  if(id===4){
   // Paired half-laps close at the same tangent. Both steel spans stay straight.
   const d=s%6840;
   const winding=(start,length,amplitude)=>{
    const u=Math.max(0,Math.min(1,(d-start)/length));
    return amplitude*Math.sin(tau*u)*Math.sin(Math.PI*u)**2;
   };
   return Math.PI*(Math.floor(s/6840)+.5*ease((d-2440)/1030)+.5*ease((d-4920)/1270))
     +winding(970,580,.49)+winding(2710,950,.42)+winding(3740,1000,.21)+winding(6200,630,.15)
     +winding(3470,490,.17)+winding(4330,570,.22)+winding(5730,550,.19);
  }
  if(id===1)return (sector+ease((u-680)/920))*tau/6+.14*Math.sin(s*tau/900)*ease((u-400)/300)
    +.125*Math.sin(s*tau/450)*ease((u-100)/240)*ease((1800-u)/180);
  return (sector*60+165*ease((u-310)/260)-105*ease((u-960)/440)+9*Math.sin(s*tau/600))*tau/360;
 }
 function height(s){
  const a=s*tau/LOOP;
  if(id===3)return 53*Math.sin(2*a)+16*Math.sin(4*a)+4*Math.sin(8*a)+2.2*Math.sin(12*a);
  if(id===4){
   if(s>=960&&s<3840)return 10+32*ease((s-960)/480)-42*ease((s-2210)/1100);
   if(s>=3840&&s<4020)return 0;
   const original=s<960?s:s-2880;
   const d=original%5400,f=original<5400?2760:2400;
   return 10*(ease(d/120)-ease((d-960)/180))+13*(ease((d-f)/250)-ease((d-f-420)/250))-5*(ease((d-1450)/200)-ease((d-1990)/200));
  }
  return id===1?12*Math.sin(3*a)+4*Math.cos(8*a):54*Math.sin(2*a)+10*Math.sin(6*a)+3*Math.cos(13*a);
 }
 let x=0,z=0;
 for(let i=0;i<LOOP;i++){
  points.push([x,height(i),z,heading(i)]);
  const h=heading(i+.5);x+=Math.sin(h);z+=Math.cos(h);
 }
 points.push([0,height(0),0,tau]);return points;
}
function sample(t){
 const s=routePhase(t),i=Math.floor(s),a=trackPoints[i],b=trackPoints[i+1];
 return a.map((v,k)=>v+(b[k]-v)*(s-i));
}
let trackPoints=region?makePath(region):null;
function localPoint(x,y,z,t,origin){
 const [ox,oy,oz,h]=origin,[px,py,pz,a]=sample(t+z),dx=px-ox,dz=pz-oz;
 return [dx*Math.cos(h)-dz*Math.sin(h)+x*Math.cos(a-h),py-oy+y,dx*Math.sin(h)+dz*Math.cos(h)-x*Math.sin(a-h),a-h];
}
function grade(){return region?(sample(travel+10)[1]-sample(travel-10)[1])/20:0}
function bend(){if(!region){
 const [x,,z]=routePoint(0,0,18);return 2*x/Math.hypot(x,z);
}return Math.sin(sample(travel+18)[3]-sample(travel)[3])}
const ribbon=new Float32Array(100*4);
function uploadRoad(){
 scalar(loc.uRegion,region);
 if(!region)return;
 const origin=sample(travel);
 for(let i=0;i<100;i++){
  const p=localPoint(0,0,(i-31)*6,travel,origin);
  // Unwrap the heading relative to the previous knot.
  const last=i?ribbon[i*4-1]:0;
  p[3]=last+Math.atan2(Math.sin(p[3]-last),Math.cos(p[3]-last));
  ribbon.set(p,i*4);
 }
 gl.uniform4fv(loc['uRoad[0]'],ribbon);
}
function radial(a){return RADIUS+75*Math.sin(3*a)+40*Math.sin(7*a)+16*Math.sin(15*a)+5*Math.sin(35*a)+3.45*Math.sin(53*a);}
function altitude(a){return 40*Math.sin(2*a)+24*Math.sin(5*a)+12*Math.sin(10*a)+5*Math.sin(25*a);}
function routePoint(x,y,z,t=travel){if(region)return localPoint(x,y,z,t,sample(t));const a=z/RADIUS,b=routePhase(t)/RADIUS,tt=b+a,r0=radial(b),r=radial(tt)+x,slope=(225*Math.cos(3*b)+280*Math.cos(7*b)+240*Math.cos(15*b)+175*Math.cos(35*b)+182.85*Math.cos(53*b))/r0,dx=r*Math.cos(a)-r0,dz=r*Math.sin(a),norm=Math.hypot(1,slope);return [(dx-slope*dz)/norm,y+altitude(tt)-altitude(b),(dz+slope*dx)/norm];}
function routeSection(t){const z=routePhase(t);return ROUTE_SECTIONS.find(q=>z>=q.start&&z<q.end)||ROUTE_SECTIONS[0];}
function routeZone(t){return routeSection(t).name;}
function inTunnel(t){return routeSection(t).kind==='tunnel';}
function sweptHit(x0,x1,z0,z1,ox,wx,wz){let lo=0,hi=1;for(const [a,b,min,max] of [[x0,x1,ox-wx,ox+wx],[z0,z1,-wz,wz]]){const d=b-a;if(Math.abs(d)<1e-9){if(a<min||a>max)return false;}else{const t0=(min-a)/d,t1=(max-a)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>hi)return false;}}return true;}

function pine(m,x,z,h){
 const bark=rgb('#51483a');cylinder(m,x,0,z,h*.027,h*.88,bark,h*.007,9,2);
 const greens=['#1d3528','#294535','#36513b','#49634a'];
 for(let tier=0;tier<10;tier++){
  const y=h*(.15+tier*.078),r=h*(.235*(1-tier/11)),rot=rand()*6.283;
  for(let j=0;j<7;j++){
   const a=rot+j*6.283/7+(rand()-.5)*.36,rr=r*(.75+rand()*.44),dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx;
   const root=[x,y+h*.11,z],tip=[x+dx*rr,y-h*.035+rand()*h*.035,z+dz*rr],ridge=[x+dx*rr*.36,y+h*.09,z+dz*rr*.36];
   const col=rgb(greens[Math.floor(rand()*greens.length)]);
   for(const side of [-1,1]){
    const b=[x+dx*rr*.53+px*rr*.35*side,y+h*.012,z+dz*rr*.53+pz*rr*.35*side];
    const tooth=[x+dx*rr*.79+px*rr*.19*side,y-h*.018,z+dz*rr*.79+pz*rr*.19*side];
    tri.call(m,root,b,ridge,col,2);tri.call(m,b,tooth,ridge,shade(col,.87),2);tri.call(m,tooth,tip,ridge,shade(col,1.12),2);tri.call(m,root,tooth,b,shade(col,.63),2);
   }
  }
 }
 cylinder(m,x,h*.81,z,h*.066,h*.19,rgb('#36513b'),0,8,2);
}
const THEMES={
 forest:{land:'#526c48',rock:'#71786b',trees:34,hills:7},rock:{land:'#6a6b58',rock:'#76746c',trees:13,hills:11},
 ridge:{land:'#3e5c40',rock:'#66716a',trees:42,hills:8},bridge:{land:'#365c67',rock:'#6f7c78',trees:0,hills:5},
 lake:{land:'#537969',rock:'#74827a',trees:23,hills:5},alpine:{land:'#77816a',rock:'#8c8e82',trees:12,hills:12},
 meadow:{land:'#84914f',rock:'#9b9d87',trees:7,hills:4},cliff:{land:'#6c695a',rock:'#82786a',trees:11,hills:12},
 overlook:{land:'#657b58',rock:'#85877e',trees:12,hills:6},tunnel:{land:'#454747',rock:'#686a65',trees:0,hills:0}
};
function rockShape(m,x,y,z,r,h,col,mat=2){const n=8,ring=[];for(let k=0;k<n;k++){const a=k/n*6.283,rr=r*(.75+rand()*.45);ring.push([x+Math.cos(a)*rr,y,z+Math.sin(a)*rr]);}const peak=[x+(rand()-.5)*r*.6,y+h,z+(rand()-.5)*r*.6];for(let k=0;k<n;k++)tri.call(m,ring[(k+1)%n],ring[k],peak,shade(col,.76+rand()*.32),mat);}
function chevron(m,x,z,side){const c=rgb('#d9b657'),black=rgb('#28312f');box(m,x,0,z,.085,1.42,.085,rgb('#8a938e'),3);box(m,x,1.24,z,.69,.45,.11,c,0);const zz=z-.066;const p=(a,b)=>[x+a,1.47+b,zz];quad(m,p(-side*.16,-.13),p(side*.14,0),p(-side*.16,.13),p(-side*.06,.0),black);}
const regionalThemes={
 works:['#b69c83','#806759',0,0],shore:['#c5a586','#8a6754',0,0],crest:['#367988','#b1a18d',0,0],
 ravine:['#b68d6c','#875f48',0,0],river:['#9b957a','#846951',0,0],
 plateau:['#d4bfa1','#867367',0,0],gorge:['#b9a28c','#715f59',0,0],hamlet:['#ceb392','#887461',0,0],
 ice:['#c2b59c','#948579',0,0],snow:['#aea9a4','#85766b',0,0],chai:['#cfb893','#75675c',0,0],
 ghat:['#948e83','#777777',0,0],office:['#837f74','#888888',0,0],avenue:['#958c81','#888888',0,0],flyover:['#6d746e','#999999',0,0],
 dune:['#e8b76d','#c8864e',0,0],canyon:['#cf9052','#a44e29',0,0],town:['#dfac67','#ca814b',0,0],fuel:['#efc380','#bb743e',0,0],
 deodar:['#46783e','#527245',38,6],valley:['#65934a','#497143',9,4],village:['#608643','#427241',12,5],cafe:['#517743','#547449',16,4]
};
for(const [kind,[land,rock,trees,hills]] of Object.entries(regionalThemes))THEMES[kind]={land,rock,trees,hills};
function settlement(m,kind,side){
 const café=kind==='cafe',fuel=kind==='fuel',hill=region===2;
 const red=rgb('#c4462b'),glass=rgb('#233f49'),cream=rgb('#ffe9be'),light=rgb('#ffce78');
 for(let i=0;i<3;i++){
  const z=20+i*40,x=side*(i===1?15:21),h=i===1?4:6;
  if(fuel&&i===1){
   box(m,x,4,z,11,.6,16,red);box(m,x,3.92,z,10.8,.09,15.8,cream,4);
   for(const k of [-5,0,5]){
    box(m,x,0,z+k,.4,4,.4,cream);box(m,x-side,0,z+k,1,1.8,1,red);
    box(m,x-side*1.52,1,z+k,.06,.52,.76,glass);
   }continue;
  }
  box(m,x,0,z,8,h,10,i===0?rgb('#f3be80'):cream);
  if(hill){
   for(const k of [-1,1]){
    const a=[x+4.6*k,h,z-5.7],b=[x+4.6*k,h,z+5.7],p=[x,h+2,z-5.7],q=[x,h+2,z+5.7];
    quad(m,a,b,q,p,i===0?glass:red);tri.call(m,a,p,[x,h,z-5.7],cream);
   }
  }else box(m,x,h,z,8.5,.45,10.6,red);
  for(let j=0;j<h-2;j+=3)for(let k=-3;k<=3;k+=3){
   box(m,x-side*4.01,j+1,z+k,.1,1.35,1.65,glass);
   box(m,x+k,1+j,z-5.04,1.6,1.3,.12,k===0?glass:light,k===0?0:4);
  }
  box(m,x-side*4,.01,z,.3,2.3,1.3,glass);
  if(café){
   for(let k=-5;k<=5;k++)box(m,x-side*5,2.55,z+k,2.6,.22,1,k%2?cream:red);
   for(const k of [-3,3]){cylinder(m,x-side*6,0,z+k,.09,.85,glass);cylinder(m,x-side*6,.85,z+k,.7,.09,cream);}
  }
 }
}
// Roadside lettering built into the tile mesh, including the luminous shop signs.
function sign(m,x,z,word,overhead=false){
 const start=m.length;
 const font={B:'65656',S:'74717',I:'72227',Y:'55222',T:'72222',G:'34753',A:'25755',C:'34443',E:'74747',F:'74744',U:'55557',L:'44447',N:'57775',H:'55755','1':'26227','2':'71747','4':'55711','↑':'27222'};
 const white=rgb('#fff8d6');
 if(!overhead)box(m,x,0,z,.13,3,.13,rgb('#636562'),3);
 box(m,x,2.3,z,3.2,1.2,.16,white);
 box(m,x,2.37,z-.09,3.06,1.06,.06,rgb(word==='CAFE'?'#913723':'#12614d'));
 for(let i=0;i<word.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++)
  if(font[word[i]]?.[j]&(4>>k))box(m,x+(4*i+k-2*word.length+1.5)*.122,3.1-j*.125,z-.13,.125,.13,.03,white,4);
 if(overhead)for(let i=start;i<m.length;i+=10){m[i]*=1.7;m[i+1]+=3.12;m[i+2]-=.24}
}
function landscapeTile(m,kind,side,id){
 if(['cafe','fuel','village','town'].includes(kind)&&side===(id===1?-1:1)){
  settlement(m,kind,side);
  if(kind==='fuel'||kind==='cafe')sign(m,side*10,34,kind.toUpperCase());
 }
 if(region===1){
  if(id===0&&side===-1)sign(m,-10,57,'NH42↑');
  for(let i=0;i<12;i++){const z=9+i*9,x=side*(12+rand()*12);rockShape(m,x,0,z,.4+rand()*1.6,.25+rand()*1.1,rgb(kind==='canyon'?'#b18365':'#c6a17c'));}

 }
}
// Square-section steel members between arbitrary endpoints.
function girder(m,a,b,w,col,mat=3){
 const [x,y,z]=b.map((v,i)=>v-a[i]),n=Math.hypot(x,y,z),d=Math.hypot(x,z);
 if(!d){box(m,a[0],Math.min(a[1],b[1]),a[2],w,n,w,col,mat);return}
 const u=[z/d,0,-x/d],v=[-x*y/(n*d),d/n,-z*y/(n*d)];
 const ring=p=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>p.map((q,k)=>q+w*.5*(i*u[k]+j*v[k])));
 const p=ring(a),q=ring(b);
 for(let i=0;i<4;i++){const j=(i+1)%4;quad(m,p[i],p[j],q[j],q[i],col,mat)}
}
// Periodic snow terrain in road-relative coordinates: no cliff or mountain
// triangles can enter the shoulder/road corridor.
const winterEase=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
function winterWindow(s,kind,fade=48){
 const d=routePhase(s),sect=ROUTE_SECTIONS.find(q=>q.kind===kind&&d>=q.start&&d<q.end);
 return sect?winterEase((d-sect.start)/fade)*winterEase((sect.end-d)/fade):0;
}
function scenicHeight(x,d){
 const a=Math.abs(x),side=Math.sign(x)||1,t=routePhase(d)*Math.PI*2/LOOP;
 if(a<25)return 0;
 const foot=winterEase((a-25)/36),far=winterEase((a-52)/71);
 const ridge=.54+.23*Math.sin(t*13+side*1.9+a*.027)+.15*Math.cos(t*27-side*2.3-a*.046)+.08*Math.sin(t*53+a*.075);
 const fold=.55+.23*Math.cos(t*19-side*.8+a*.039)+.13*Math.sin(t*41-a*.073)+.09*Math.cos(t*77+side);
 const section=routeSection(d),desert=region===1,hill=region===2;
 const amplitude=desert?29+17*winterWindow(d,'canyon',90):hill?69:47;
 const fine=foot*(1.4*Math.sin(t*93+a*.23+side)+.8*Math.cos(t*151-a*.19));
 const relief=foot*foot*(desert?5:13)*fold+far*far*amplitude*(.24+ridge*.76)+fine;
 const coast=(q)=>q.kind==='lake'&&side>0||q.kind==='bridge'||q.kind==='tunnel';
 const phase=routePhase(d),fade=80;let blend=coast(section)?0:1;
 if(blend){if(coast(routeSection(section.start-1)))blend*=winterEase((phase-section.start)/fade);if(coast(routeSection(section.end)))blend*=winterEase((section.end-phase)/fade);}
 return Math.max(0,relief)*blend;
}
function scenicSurface(m,side,start,kind){
 if(kind==='lake'&&side>0)return;
 const widths=[25,31,39,49,62,77,94,116,139],step=6;
 const land=rgb(THEMES[kind]?.land||'#627b57'),stone=rgb(THEMES[kind]?.rock||'#828488');
 const row=z=>widths.map(a=>{const x=side*a,d=start+z,h=scenicHeight(x,d),dx=(scenicHeight(x+.5,d)-scenicHeight(x-.5,d)),dz=(scenicHeight(x,d+1)-scenicHeight(x,d-1))*.5,n=Math.hypot(dx,1,dz);return {p:[x,h-.035,z],n:[-dx/n,1/n,-dz/n]};});
 let previous=row(0);
 for(let z=0;z<TILE;z+=step){
  const next=row(Math.min(TILE,z+step));
  for(let i=0;i<widths.length-1;i++){
   const [a,b,c,d]=[previous[i],previous[i+1],next[i+1],next[i]];
   for(const v of(side>0?[a,d,c,a,c,b]:[a,b,c,a,c,d])){
    const mix=Math.min(.88,Math.max(0,(1-v.n[1])*1.35+(i>4?.22:0)));
    const color=land.map((k,j)=>k*(1-mix)+stone[j]*mix);
    m.push(...v.p,...v.n,...color,2);
   }
  }
  previous=next;
 }
}
function winterHeight(x,s){
 const a=Math.abs(x),side=x<0?-1:1,t=routePhase(s)*Math.PI*2/LOOP;
 if(a<8)return 0;
 const foothill=Math.max(0,Math.min(1,(a-16)/39));
 const peak=Math.max(0,Math.min(1,(a-50)/91));
 const undulate=.58+.24*Math.sin(t*17+side*1.4)+.12*Math.sin(t*31+side*2.3)+.06*Math.cos(t*61);
 const ridge=.53+.25*Math.sin(t*9+side*2.1+a*.023)+.15*Math.cos(t*23+side-a*.038)+.07*Math.sin(t*43+a*.063);
 const relief=foothill*foothill*(2.1*Math.sin(t*91+a*.21+side)+1.3*Math.cos(t*137-a*.27))+
 peak*peak*(8*Math.sin(t*47+a*.073+side*2)+4.5*Math.sin(t*83-a*.12));
 const natural=Math.max(0,foothill*foothill*(5+19*undulate)+peak*peak*(35+79*ridge)+relief);
 const bridge=winterWindow(s,'bridge'),pass=Math.max(winterWindow(s,'gorge',90),winterWindow(s,'snow',90));
 const cliff=pass*(side<0?1:.3)*(9+15*undulate)*winterEase((a-10)/19);
 // Viaduct crosses an ice-filled ravine; the valley blends back into
 // the embankment at each abutment, without moving the actual road.
 const ravine=-(20+5*Math.sin(t*13+side))*winterEase((a-8)/13);
 const glacierBank=natural*.82*winterEase((a-39)/42);
 return (natural+cliff)*(1-bridge)+(ravine+glacierBank)*bridge;
}
function winterSurface(m,side,start){
 const widths=[6.55,8,12,17,24,31,40,50,62,76,91,108,124,145],step=[12,8,5][qualityLevel];
 const row=z=>widths.map(x=>{
  const xx=side*x,t=start+z,y=winterHeight(xx,t)-.025;
  const dx=(winterHeight(xx+.8,t)-winterHeight(xx-.8,t))/1.6;
  const dz=(winterHeight(xx,t+1)-winterHeight(xx,t-1))/2;
  const len=Math.hypot(dx,1,dz);
  return {p:[xx,y,z],n:[-dx/len,1/len,-dz/len]};
 });
 function vertex(v,col,mat){m.push(...v.p,...v.n,...col,mat)}
 let prev=row(0);
 for(let z=0;z<TILE;z+=step){
  const end=Math.min(TILE,z+step),next=row(end);
  for(let j=0;j<widths.length-1;j++){
   const [p,q,r,t]=[prev[j],prev[j+1],next[j+1],next[j]];
   const slope=1-(p.n[1]+q.n[1]+r.n[1]+t.n[1])*.25;
   const rocky=j>3&&slope>.17&&Math.sin((start+z)*.041+j*2.7+side)+.52*Math.cos((start+z)*.092+j)>.62;
   const col=shade(rgb(rocky?'#737e88':j<2?'#f3f7f9':'#ffffff'),.98+.02*Math.sin((start+z)*.043+j*1.7));
   const mat=rocky?2.1:2.3;
   for(const v of (side>0?[p,t,r,p,r,q]:[p,q,r,p,r,t]))vertex(v,col,mat);
  }
  prev=next;
 }
}
function winterHouse(m,x,z,start){
 const y=winterHeight(x,start+z)-.08,w=7,l=9,h=4.4,roof=3.2,wood=rgb('#655a50'),trim=rgb('#c1bbaa'),glass=rgb('#354b57'),snow=rgb('#ffffff');
 box(m,x,y-.35,z,w,h+.35,l,wood);
 for(let i=0;i<12;i++){
  const yy=y+.2+i*.33;
  for(const side of [-1,1]){
   box(m,x+side*w*.5,yy,z,.07,.065,l,trim);
   box(m,x,yy,z+side*l*.5,w,.065,.07,trim);
  }
 }
 const a=[x-w/2-.4,y+h,z-l/2-.5],b=[x+w/2+.4,y+h,z-l/2-.5],c=[x+w/2+.4,y+h,z+l/2+.5],d=[x-w/2-.4,y+h,z+l/2+.5],e=[x,y+h+roof,z-l/2-.5],f=[x,y+h+roof,z+l/2+.5];
 quad(m,a,d,f,e,snow,2.3);quad(m,b,e,f,c,snow,2.3);
 for(const side of [-1,1]){
  const edge=x+side*(w*.5+.4);
  box(m,edge,y+h-.12,z,.22,.22,l+1,snow,2.3);
  for(let i=0;i<6;i++){
   const zz=z-l*.5+i*l/6;
   cylinder(m,edge,y+h-.18-(.22+(i%3)*.1),zz,.017,.22+(i%3)*.1,rgb('#c8e7f2'),.055,5,3.2);
  }
 }
 tri.call(m,a,e,b,wood);tri.call(m,d,c,f,wood);
 box(m,x+1.6,y+h+1,z+2,.65,2.9,.65,rgb('#605b56'));
 for(const side of [-1,1]){
  box(m,x+side*(w*.5+.04),y+1.6,z+1.7,.12,1.35,1.7,trim);
  box(m,x+side*(w*.5+.12),y+1.75,z+1.7,.07,1.05,1.38,glass,3);
  box(m,x+side*w*.5,y+1.44,z+1.7,.35,.11,1.9,snow,2.3);
  box(m,x-2,y+1.7,z+side*(l*.5+.09),1.5,1.25,.12,rgb('#dbbb81'),4);
 }
 box(m,x+1.5,y,z-l*.5-.09,1.2,2.55,.12,glass);
}
function snowyPine(m,x,z,h,y=0){
 const random=rng(Math.floor(8731+x*29+z*37+h*17)),bark=rgb('#63564e'),greens=['#243e38','#38534a','#486257'];
 cylinder(m,x,y,z,h*.027,h*.96,bark,h*.007,8);
 for(let tier=0;tier<11;tier++){
  const cy=y+h*(.13+tier*.075),radius=h*.24*(1-tier/12),angle=random()*6.283;
  for(let j=0;j<6;j++){
   const a=angle+j*Math.PI/3+(random()-.5)*.45,r=radius*(.72+random()*.36),dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx;
   const point=(along,across,dy)=>[x+dx*r*along+px*r*across,cy+h*dy,z+dz*r*along+pz*r*across];
   const root=point(0,0,.11),ridge=point(.40,0,.072),tip=point(1,0,-.031);
   const col=rgb(greens[Math.floor(random()*3)]);
   for(const side of [-1,1]){
    const shoulder=point(.42,.30*side,.004),mid=point(.72,.20*side,-.018);
    tri.call(m,root,shoulder,ridge,col,2);
    tri.call(m,shoulder,mid,ridge,col,2);
    tri.call(m,mid,tip,ridge,col,2);
    const cover=rgb('#ffffff'),lift=p=>[p[0],p[1]+h*.021,p[2]];
    const upper=lift(root),edge=lift(point(.44,.25*side,.006)),end=lift(point(.88,.04*side,-.023)),top=lift(ridge);
    const snowTri=(a,b,c)=>{const sign=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);tri.call(m,a,...(sign<0?[c,b]:[b,c]),cover,2.3)};
    snowTri(upper,edge,top);snowTri(edge,end,top);
   }
  }
 }
 cylinder(m,x,y+h*.87,z,h*.075,h*.16,rgb('#ffffff'),0,8,2.3);
}
function glacierField(m,side,start){
 const blue=rgb('#91c3d4'),deep=rgb('#50869d'),white=rgb('#e3f2f5');
 for(let z=0;z<TILE;z+=12){
  const x=side*(25+rand()*17),y=winterHeight(x,start+z);
  const w=2+rand()*3,h=1.1+rand()*3.2,l=3+rand()*3;
  const a=[x-w,y-.2,z],b=[x+w,y-.2,z],c=[x+w,y-.2,z+l],d=[x-w,y-.2,z+l];
  const e=[x-w*.55,y+h,z+l*.3],f=[x+w*.42,y+h*.7,z+l*.65];
  tri.call(m,a,b,e,blue,3.2);tri.call(m,b,f,e,white,3.2);tri.call(m,b,c,f,deep,3.2);
  tri.call(m,c,d,f,blue,3.2);tri.call(m,d,e,f,white,3.2);tri.call(m,d,a,e,deep,3.2);
 }
}
function winterTunnelTerrain(m,side,start){
 winterSurface(m,side,start);
 const stone=rgb('#879aa4'),snow=rgb('#ffffff');
 // The rock overburden is always above the tunnel's 7.3m crown.
 for(let z=0;z<TILE;z+=6){
  const height=t=>9+18*winterWindow(t,'tunnel',54);
  const a=height(start+z),b=height(start+z+6);
  const q=(x,y,d)=>[side*x,y,d];
  quad(m,q(7.48,-.1,z),q(12,10,z),q(12,10,z+6),q(7.48,-.1,z+6),stone,2);
  quad(m,q(12,10,z),q(0,a,z),q(0,b,z+6),q(12,10,z+6),snow,2.3);
  // Portal face is outside the tunnel clearance envelope.
  if((z===0&&routeSection(start).start===start)||(z===114&&routeSection(start).end===start+TILE)){
   const k=z===0?0:TILE;
   quad(m,q(0,8,k),q(12,8,k),q(12,10,k),q(0,height(start+k),k),stone,2);
  }
 }
}
function winterBridge(m,start){
 const steel=rgb('#526c7b'),concrete=rgb('#b0bec3'),ice=rgb('#c9e6ed');
 for(let z=0;z<TILE;z+=6){
  const b=z+6,depth=t=>-Math.max(.45,19*winterWindow(t,'bridge'));
  // Bridge deck, guardrails with exact collision-plane inner face.
  box(m,0,-1.45,z+3,13.1,1.43,6,concrete);
  for(const side of [-1,1]){
   box(m,side*6.22,-.01,z+3,.44,.54,6,concrete);
   box(m,side*6.25,.54,z+3,.13,.13,6,steel,3);
   box(m,side*6.25,.47,z,.15,.64,.18,steel,3);
   if(z%12===0)box(m,side*6.04,.34,z,.04,.13,.25,rgb('#f4d292'),4);
   // Frozen water runs below the crossing, not through the road.
   const p=(x,d)=>[side*x,depth(start+d)-.65,d];
   quad(m,p(0,z),p(0,b),p(34,b),p(34,z),ice,3.2);
   if(z%24===0){const y=depth(start+z)-1;box(m,side*3.45,y,z,1.8,Math.max(.1,-1.45-y),2.4,concrete);}
  }
 }
}
function winterExtras(id,kind,side){
 if(kind==='tunnel'||kind==='bridge')return [];
 const list=[],z=35+((id*13+side*7+120)%46),x=side*(31+(id%3)*4);
 if((id+(side>0?1:0))%3===1)list.push({kind:'lodge',x,z});
 if((id+(side>0?3:0))%5===2)list.push({kind:'tower',x:side*25,z:90});
 if(kind==='snow'||kind==='chai'||kind==='gorge')list.push({kind:'flags',x:side*13.5,z:22});
 if(kind==='ice'||kind==='gorge')list.push({kind:'outcrop',x:side*22,z:65});
 return list;
}
function winterExtraMesh(m,obj,start){
 const {x,z,kind}=obj,y=winterHeight(x,start+z),snow=rgb('#ffffff'),wood=rgb('#685d50'),steel=rgb('#687e8c');
 if(kind==='lodge'){
  winterHouse(m,x,z,start);
  box(m,x,y-.75,z,7.2,.75,9.2,rgb('#8c9498'));
 }else if(kind==='tower'){
  for(const dx of [-1.25,1.25]){
   girder(m,[x+dx,y-.12,z-1.1],[x+dx*.38,y+10,z],.2,steel);
   girder(m,[x+dx,y-.12,z+1.1],[x+dx*.38,y+10,z],.2,steel);
   for(let h=0;h<10;h+=2)girder(m,[x+dx*(1-h*.06),y+h,z-1.1],[x+dx*(1-(h+2)*.06),y+h+2,z+1.1],.10,steel);
  }
  box(m,x,y+10,z,3.4,2.6,3.4,wood);
  box(m,x,y+12.6,z,4,.24,4,snow,2.3);
  for(const d of [-1,1])box(m,x+d*1.72,y+10.45,z,.05,1.2,2.2,rgb('#fff0ce'),4);
  cylinder(m,x,y+12.8,z,.06,3.4,steel,.035,8,3);
 }else if(kind==='flags'){
  for(const d of [0,10])cylinder(m,x,winterHeight(x,start+z+d),z+d,.09,3.1,wood,.065,7);
  const colors=['#bb4644','#e8bc46','#e4edf0','#3c7eaa','#47946a'];
  for(let i=0;i<10;i++){
   const a=z+i,b=a+1;
   const Y=d=>y+2.5-.36*Math.sin((d-z)*Math.PI/10);
   girder(m,[x,Y(a),a],[x,Y(b),b],.025,steel);
   quad(m,[x,Y(a),a],[x,Y(b),b],[x+.12,Y(b)-.51,b],[x+.12,Y(a)-.51,a],rgb(colors[i%5]));
  }
 }else{
  for(let i=0;i<4;i++){
   const xx=x+(i-2)*1.7,zz=z+i*2,yy=winterHeight(xx,start+zz);
   rockShape(m,xx,yy-.23,zz,1.25+i*.15,1.6+i*.21,rgb('#74828c'));
   rockShape(m,xx,yy+.45,zz,1.11+i*.09,.65,snow,2.3);
  }
 }
}
function coldTile(m,kind,side,id,positions){
 const start=id*TILE,white=rgb('#e9f2f3'),wood=rgb('#776b5c'),metal=rgb('#687d86');
 winterSurface(m,side,start);
 if(kind==='ice'||kind==='bridge')glacierField(m,side,start);
 if(kind==='bridge')return;
 for(const obj of winterExtras(id,kind,side))winterExtraMesh(m,obj,start);
 if(kind==='gorge'||kind==='snow'){
  for(let z=15;z<TILE;z+=30){
   chevron(m,side*8.6,z,-side);
   box(m,side*10.2,0,z,.11,2.25,.10,rgb('#e76f40'));
   box(m,side*10.2,1.7,z,.14,.35,.12,white,4);
  }
 }
 // Ploughed snow edge with shaped crown, dirty compressed toe and
 // deep soft powder on the outward face, continuous at tile boundaries.
 const cross=[6.55,6.9,7.55,8.45,10.2];
 const drift=(x,t)=>{
  const a=routePhase(t)*Math.PI*2/LOOP;
  const h=.48+.16*Math.sin(a*93+side)+.10*Math.cos(a*167-side);
  return winterHeight(side*x,t)+.018+h*Math.exp(-Math.pow((x-7.55)/.78,2));
 };
 for(let z=0;z<TILE;z+=3){
  for(let i=0;i<cross.length-1;i++){
   const p=(x,d)=>[side*x,drift(x,start+d),d];
   const q=[p(cross[i],z),p(cross[i+1],z),p(cross[i+1],z+3),p(cross[i],z+3)];
   if(side>0)q.reverse();
   quad(m,...q,rgb(i===0?'#c4cdd0':i===1?'#eff5f8':'#ffffff'),2.3);
  }
 }
 for(let i=0;i<[3,5,8][qualityLevel];i++){
  const x=side*(12+rand()*12),z=5+rand()*110,y=winterHeight(x,start+z),r=.35+rand()*.65;
  rockShape(m,x,y-.18,z,r,r*.68,rgb('#75838b'));
  rockShape(m,x,y+.07,z,r*.82,r*.58,rgb('#ffffff'),2.3);
 }
 for(let z=0;z<TILE;z+=30){
  const x=side*11;
  cylinder(m,x,0,z,.14,8,wood,.095,8,2);
  box(m,x,7.35,z,2.8,.16,.2,metal);
  for(const dx of [-1,0,1])for(let j=0;j<10;j++){
   const a=z+j*3,b=Math.min(TILE,a+3);
   if(a>=TILE)continue;
   const y=s=>7.5-.85*Math.sin((s-z)*Math.PI/30);
   girder(m,[x+dx,y(a),a],[x+dx,y(b),b],.032,metal);
  }
 }
 const trees=Math.round([4,8,12][qualityLevel]*(kind==='hamlet'?.7:1));
 for(let i=0;i<trees;i++){
  const village=kind==='hamlet'||kind==='chai'||(id%7===1&&kind==='plateau');
  const x=side*((village?30:14)+rand()*(village?21:37)),z=7+rand()*106,h=4+rand()*8,y=winterHeight(x,start+z);
  if(inst)positions[i%3].push(x,y-.05,z,h/8);else snowyPine(m,x,z,h,y-.05);
 }
 if(kind==='hamlet'||kind==='chai'||(id%7===1&&kind==='plateau')){
  for(const z of side<0?[35,87]:[62])winterHouse(m,side*(19+rand()*4),z,start);
  for(let z=12;z<108;z+=4){
   const x=side*12.5;
   box(m,x,-.02,z,.14,.95,.14,wood);
   box(m,x,.5,z+2,.12,.12,4,wood);
   box(m,x,.8,z+2,.12,.12,4,white);
  }
 }
}
function waterfront(m,side,z,y){
 const x=side*(22+rand()*24);
 cylinder(m,x,y-.12,z,2.7,.85,rgb('#633f2d'),3.4,9);
 box(m,x,y+.7,z,3.1,1.25,3.3,rgb('#ddd0a8'));
 box(m,x,y+1.2,z-1.7,2.6,.52,.14,rgb('#193948'),3);
 box(m,x,y+2,z,4,.18,4,rgb('#bd5631'));
 box(m,x,y+2.1,z,.12,2.3,.12,rgb('#444a50'));
}
function crossing(m,id){
 const steel=rgb('#8594a4'),rib=rgb('#4f697e'),light=rgb('#ffd589');
 const high=z=>11+27*Math.max(0,1-Math.min(Math.abs(z-180),Math.abs(z-660))/220);
 ground(m,-170,170,0,TILE,-10,rgb('#468998'),4.3);
 for(const side of [-1,1]){
  waterfront(m,side,side<0?36:88,-10);
  if(id===0||id===6){
   for(let j=0;j<9;j++)box(m,side*45,-10,id===0?j*2:119-j*2,69,5-j*.53,2,rgb('#ac825f'));
   for(let j=0;j<5;j++)cityBlock(m,side*(25+j*14),id===0?6:114,-5,3+j%3,false,false);
  }
 }
 for(let z=0;z<TILE;z+=12){
  const s=id*TILE+z,a=high(s),b=high(s+12),tower=s===180||s===660;
  box(m,0,8.7,z,16.6,tower?1.2:.41,.55,steel,3);
  if(z%24===0)box(m,0,8.62,z,3,.08,.45,light,4);
  for(const side of [-1,1]){
   const x=side*8;
   box(m,x,-1,z,tower?1.65:.48,a+1,tower?2:.58,steel,3);
   box(m,x,1,z+6,.62,.6,12,steel,3);
   girder(m,[x,a,z],[x,b,z+12],.86,steel);
   girder(m,[x,s%24?1:a,z],[x,s%24?b:1,z+12],.54,rib);
   girder(m,[x,8.9,z],[-x,8.9,z+12],.24,rib);
   girder(m,[x,5.6,z],[side*4,8.9,z],.38,steel);
   box(m,x-side*.35,3,z,.24,.48,.24,light,4);
   if(tower){
    box(m,x,-10,z,5,10,6,rib);box(m,0,a-1,z,16,1,1,steel,3);
    girder(m,[x,10,z],[-x,a,z],.7,rib);
    box(m,x,a,z,.5,.75,.5,rgb('#ff4232'),4);
   }
  }
 }
}
function cityBlock(m,x,z,y,floors,modern,detail){
 const h=floors*3.15,side=Math.sign(x),trim=rgb('#e4d4b8'),glass=rgb('#294553'),glow=rgb('#ffcb82');
 const col=modern?rgb('#647e90'):rgb(['#c07b55','#c9ab83','#d7cdb1','#a77761'][Math.floor(rand()*4)]);
 box(m,x,y-1,z,11,h+1,12,col);
 box(m,x,y+h,z,11.6,.46,12.5,trim);
 box(m,x,y+h+.46,z,4,1.8,4,glass);
 if(!detail)return;
 const wall=x-side*5.55;
 box(m,wall,y,z,.24,2.65,2.2,glass,3);box(m,wall-side*.8,y+2.65,z,2.1,.18,3.6,trim);
 for(let j=1;j<floors;j++){
  const top=y+j*3.15;
  if(!modern)box(m,wall,top,z,.42,.2,12,trim);
  for(let k=-1;k<=1;k++){
   const lit=rand()<.26,c=lit?glow:glass,mat=lit?4:3;
   box(m,wall,top+.55,z+k*3.7,.16,1.95,modern?3.45:1.66,c,mat);
   box(m,x+k*3.25,top+.55,z-6.05,modern?3:1.7,1.95,.15,c,mat);
  }
 }
}
function cityTile(m,kind,id){
 if(kind==='bridge'){crossing(m,id);return}
 const fly=kind==='flyover',office=kind==='office',bank=kind==='ghat',y=fly?-9:0;
 const paving=rgb('#b7b1a2'),blue=rgb('#185679'),white=rgb('#fff1cf');
 if(fly){
  for(let z=0;z<120;z+=6)box(m,0,-.65,z+3,18,.6,6,paving);
 }
 ground(m,-110,bank?11:110,0,TILE,y-.05,rgb('#8b887f'));
 if(bank){
  box(m,101,-4,60,32,4,120,paving);
  ground(m,11,170,0,TILE,-3,blue,4.3);waterfront(m,1,60,-3);
  for(let j=0;j<8;j++)box(m,11+j,-3,60,1,3.1-j*.36,120,rgb('#b49275'));
 }
 for(const side of [-1,1]){
  for(let z=0;z<TILE;z+=6)box(m,side*8.75,-.13,z+3,4.3,.33,6,paving);
  const far=bank&&side>0;
  for(let i=0;i<6;i++){
   const z=i*20+10;
   cityBlock(m,side*(far?96:19+rand()*4),z,y,(office?7:3)+Math.floor(rand()*6),office,!far);
   if(!far&&qualityLevel)cityBlock(m,side*(45+rand()*22),z,y,7+Math.floor(rand()*14),true,false);
  }
  if(fly){
   for(let z=0;z<120;z+=20)box(m,side*5,-9,z+10,1.5,9,2,paving);
  }else if(!far&&side<0){
   for(const z of [40,48])box(m,-10,.2,z,.2,3,.2,blue);
   box(m,-9.6,3.2,44,3,.24,9,blue);box(m,-9.6,3.14,44,2,.08,8,white,4);
   box(m,-10,.65,44,1,.2,6,paving);box(m,-10.1,.8,44,.1,1,6,blue);
   sign(m,-9,35,'BUS');
  }
 }
 if(id%2===0){
  for(const x of [-8,8])box(m,x,0,90,.28,6.7,.28,blue);
  box(m,0,6.65,90,16.4,.32,.4,blue,3);
  sign(m,0,90,bank?'GHAT↑':'CITY↑',true);
 }
}
// Hydro plant and gorge, in road-local metres. The deck and props share one
// transformation, including along the rising and falling approach roads.
function hydroTile(m,kind,id,positions){
 const concrete=rgb('#c3b8a4'),cap=rgb('#ebdfc7'),steel=rgb('#657076'),ink=rgb('#34424b');
 const rock=rgb('#a1755b'),sand=rgb('#bfa183'),aqua=rgb('#387f8e'),amber=rgb('#ffd788');
 const deck=kind==='crest',bore=kind==='bore',bank=kind==='river',shore=kind==='shore';
 const detailed=qualityLevel>0;
 function cliff(side,x,base,h){
  const step=detailed?6:12;
  let prev;
  for(let z=0;z<=120;z+=step){
   const edge=z===0||z===120;
   const j=edge?0:rand()*3,top=h*(edge?1:.84+rand()*.44);
   const row=[[side*x,base,z],[side*(x+3+j),base+(top-base)*.48,z],[side*(x+5+j*2),top,z],[side*(x+32),top*.65,z]];
   if(prev)for(let q=0;q<3;q++){
    const tint=shade(rock,.8+rand()*.38);
    const pts=[prev[q],row[q],row[q+1],prev[q+1]];
    if(side>0)pts.reverse();
    quad(m,...pts,tint,2);
   }
   prev=row;
  }
 }
 function plant(x,z,base){
  const side=Math.sign(x);
  box(m,x,base-1,z,17,10,29,concrete);
  box(m,x,base+9,z,18,.54,30,cap);
  box(m,x,base+9.55,z,12,1,18,steel);
  for(let i=-3;i<=3;i++){
   box(m,x-side*8.55,base+1,z+i*3.6,.22,6,2.74,ink,3);
   box(m,x+i*2,base+1,z-14.6,1.62,6,.24,ink,3);
   box(m,x+i*2,base+6.5,z-14.75,1.5,.22,.11,amber,4);
  }
  for(let i=0;i<3;i++){
   const px=x-side*(9.8+i*1.4);
   cylinder(m,px,base,z+8,.48,4+i,steel,.48,10,3);
   girder(m,[px,base+4+i,z+8],[px,base+4+i,z-22],.83,steel);
   cylinder(m,px,base,z-22,.48,4+i,steel,.48,10,3);
  }
 }
 function tower(side,z){
  const x=side*10.7;
  box(m,x,-35,z,6.1,44,6.4,concrete);
  box(m,x,8.9,z,7,.48,7.4,cap);
  box(m,x,9.4,z,5.7,3.5,6,concrete);
  box(m,x,10.1,z-3.06,4.6,1.82,.15,ink,3);
  box(m,x,13,z,6.6,.48,6.8,cap);
  box(m,x,13.5,z,.2,1.15,.2,steel);
  box(m,x,14.65,z,.39,.33,.39,rgb('#fd5327'),4);
  for(const k of [-1,1])box(m,x+k*2.46,-3,z-3.25,.31,11.9,.38,cap);
  box(m,x-side*3.1,3.2,z,.2,.32,3.6,amber,4);
 }
 if(deck){
  ground(m,-92,-6.2,0,120,-2.6,aqua,4.3);
  ground(m,7,96,0,120,-34,aqua,4.3);
  cliff(-1,72,-4,15);cliff(1,57,-36,12);
  for(let z=0;z<120;z+=6){
   box(m,0,-36,z+3,13.4,35.98,6,concrete);
   quad(m,[6.7,0,z],[6.7,0,z+6],[19,-34,z+6],[19,-34,z],shade(concrete,z%12?1:.9));
   box(m,6.75,-4,z+3,.65,3.9,6,concrete);
  }
  for(const side of [-1,1])for(const z of [24,84])tower(side,z);
  for(const z of [24,84]){
   box(m,0,9.3,z,16,.62,1.3,steel,3);
   box(m,0,9.18,z,5,.12,.54,amber,4);
  }
  for(const k of [0,1,2]){
   const x=23+k*3.6;
   cylinder(m,x,-35,60,1.28,6,steel,1.28,12,3);
   girder(m,[x,-29,60],[x,-29,120],2.1,steel);
   girder(m,[x,-29,60],[x,-29,0],2.1,steel);
  }
  if(id===1||id===3){box(m,-31,-4,60,24,4,35,steel);plant(-31,60,0);box(m,-15,0,60,18,.5,5,concrete)}
 }else if(bore){
  ground(m,-10,10,0,120,-.09,rock,2);
  for(const side of [-1,1]){
   cliff(side,7.8,-3,29);
   box(m,side*9.6,-1,60,4.7,12,120,rock,2);
  }
  for(let z=0;z<120;z+=12)box(m,0,7.64,z+6,24,16+rand()*5,12,rock,2);
 }else{
  const lake=shore&&id===3;
  const river=bank||kind==='ravine';
  ground(m,lake?-9:-70,river?9:71,0,120,-.055,sand,2);
  if(lake){
   // Keep the reservoir horizontal despite the climbing road.
   const level=z=>39.4-sample(1080+id*120+z)[1];
   for(let z=0;z<120;z+=3)quad(m,[-76,level(z),z],[-76,level(z+3),z+3],[-9,level(z+3),z+3],[-9,level(z),z],aqua,4.3);
   cliff(-1,56,-4,15);
   box(m,-8.8,-4,60,.55,4,120,concrete);
  }
  if(river){
   const floor=bank?-3:-3-(6-id)*2.5;
   // Stitch each spillway strip to the following tile at an identical depth.
   const level=z=>floor+(bank?0:2.5*z/120);
   for(let z=0;z<120;z+=4)quad(m,[8,level(z),z],[8,level(z+4),z+4],[88,level(z+4),z+4],[88,level(z),z],aqua,4.3);
   box(m,8.75,floor-1,60,.5,1-floor,120,concrete);
   cliff(1,62,floor-1,bank?5:14);
  }
  const side=river?-1:1;
  cliff(side,kind==='works'||bank?39:18,-1,bank?8:24);
  if(kind==='works'||bank&&id===2)plant(side*26,63,0);
  if(kind==='ravine'&&id<2){
   // Downstream outlets embedded in the cliff opposite the descent.
   for(let i=0;i<6;i++){
    const z=i*20+10,x=42+Math.sin(z*.026)*6;
    box(m,x,-22,z,9,38,20,concrete);
    box(m,x-5,-20,z,3,39,3,cap);
    box(m,x-4.6,-9,z+6,.4,10,6,ink);
    girder(m,[x-5,-1,z+6],[x-16,-13,z+6],2.4,steel);
   }
  }
  if(!lake&&!river)cliff(-1,28,-1,17);
  for(let z=0;z<120;z+=30){
   const x=side*12;
   cylinder(m,x,0,z,.17,9,steel,.095,8,3);
   box(m,x,8.35,z,3.7,.16,.17,ink);
   if(detailed)for(const dx of [-1.5,0,1.5]){
    girder(m,[x+dx,8.5,z],[x+dx,7.75,z+15],.046,ink);
    girder(m,[x+dx,7.75,z+15],[x+dx,8.5,z+30],.046,ink);
   }
  }
  for(let i=0;i<8+qualityLevel*7;i++){
   const x=side*(9+rand()*6),z=rand()*120,h=.7+rand()*1.8;
   rockShape(m,x,-.08,z,.36+rand()*.69,.15+rand()*.66,rock);
   if(inst)positions[i%3].push(x,0,z,h/8);
   else cylinder(m,x,0,z,.62,h*.56,rgb('#71713e'),.18,6,2);
  }
 }
 // Inside face coincides with the swept road-edge limit, including the bore.
 for(const side of [-1,1])for(let z=0;z<120;z+=4){
  const x=side*6.26;
  box(m,x,-.12,z+2,.52,deck?1.06:.84,4,shade(concrete,z%8?.94:1));
  box(m,x,deck?.94:.72,z+2,.52,.08,4,cap);
  if(z%12===0)box(m,side*5.985,.53,z+.15,.04,.13,.26,amber,4);
 }
}
const stops=[
 ['PINE CAFE','TRAIL GEAR','LAKE LODGE'],['DUNE MART','OASIS FUEL','DATES'],
 ['CHAI','HILL BAKERY','VIEW INN'],['HOT TEA','SNOW GEAR','BASE CAMP'],['BOOKS','RIVER CAFE','MARKET']
];
function stopAt(id,kind){
 if(id%3!==0||['bridge','tunnel','bore','crest','shore','ravine','works','river','flyover'].includes(kind))return null;
 const i=Math.floor(id/3),side=kind==='ghat'?-1:kind==='lake'?-1:i%2?1:-1;
 return {x:side*12.8,z:66,label:stops[region][i%3],color:['#944a37','#157470','#b57a32'][i%3]};
}
function storefront(m,o){
 const {x,z,color}=o,trim=rgb(color),wall=rgb(['#a57851','#dbb884','#d2c1a4','#946f54','#c2aa94'][region]),roof=rgb(region===3?'#eaf3f8':'#394449'),glass=rgb('#506672');
 box(m,x,-.4,z,7,4.1,6,wall);
 box(m,x,3.7,z,7.6,.28,6.7,roof);
 box(m,x,2.67,z-3.04,6.85,.94,.13,trim);
 for(const side of [-1,1]){
  box(m,x+side*2,.59,z-3.06,2.03,1.68,.09,glass,3);
  box(m,x+side*2,2.14,z-3.13,1.95,.1,.07,rgb('#ffda8e'),4);
  box(m,x+side*3.4,0,z-4.17,.12,2.6,.12,roof);
  for(let j=0;j<3;j++)box(m,x+side*3.51,.65,z-1.9+j*1.9,.04,1.65,1.4,glass,3);
 }
 box(m,x,0,z-3.08,1.18,2.28,.1,glass,3);
 for(let j=0;j<13;j++)box(m,x+(j-6)*.55,2.42,z-3.67,.55,.21,1.5,j%2?trim:rgb('#eee4ca'));
 // Illuminated store sign in a compact pixel font.
 const glyph={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',K:'55655',L:'44447',M:'57755',N:'57775',O:'25552',P:'65644',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',Y:'55222'};
 const size=Math.min(.145,6.4/(4*o.label.length));
 [...o.label].forEach((ch,i)=>[...(glyph[ch]||'')].forEach((bits,j)=>{for(let b=0;b<3;b++)if(Number(bits)&(4>>b))box(m,x+(4*i+b+1-2*o.label.length)*size,3.1+(2-j)*size,z-3.13,size,.98*size,.04,rgb('#ffedba'),4)}));
}
function crossingDetails(m,dam){
 const stone=rgb(region===3?'#bdcdd4':'#b5afa0'),metal=rgb(region===1?'#a34e31':'#45616a'),water=rgb(region===3?'#80b9cb':'#337d86');
 for(const side of [-1,1]){
  ground(m,side<0?-100:6.5,side<0?-6.5:100,0,TILE,dam&&side<0?-1.3:-8,water,3);
  for(let z=0;z<TILE;z+=12){
   const x=side*7.5;
   if(dam){
    box(m,x,-9,z+6,2,9.3,12,stone);
    if(z%60===0){
     box(m,side*10,-9,z+4,4.4,15,5,stone);
     box(m,side*10,6,z+4,4.7,1.38,5.25,rgb('#40565e'),3);
     box(m,side*10,7.38,z+4,5,.48,5.55,stone);
     box(m,side*10,6.6,z+1.32,3.9,.17,.08,rgb('#ffe4a0'),4);
     girder(m,[x,5,z+4],[side*10,5,z+4],.38,metal);
    }
    if(side>0)girder(m,[9,.2,z+7],[19,-7.9,z+7],1.9,rgb('#bfdce1'),3);
    box(m,x,.28,z+6,.18,.22,12,metal,3);
   }else{
    box(m,x,0,z,.38,8,.38,metal,3);
    girder(m,[x,1,z],[x,8,z+12],.23,metal);
    girder(m,[x,8,z],[x,1,z+12],.23,metal);
    box(m,x,7.86,z+6,.42,.4,12,metal,3);
    if(side>0){box(m,0,7.8,z,15.3,.5,.45,metal,3);box(m,0,7.72,z,2,.08,.25,rgb('#ffe5bb'),4)}
   }
  }
 }
}

/* Architectural bridge details are local to a tile. The existing road sampler
   bends this geometry and all its guardrails along the same continuous path. */
function bridgeArchitecture(m,b,phase){
 const col=rgb(b.color),bright=shade(col,1.22),dark=shade(col,.63);
 const stone=rgb(region===3?'#b9ccd6':region===1?'#a98969':'#aca89c');
 const start=Math.max(0,b.start-phase),end=Math.min(TILE,b.end-phase);
 if(end<=start)return;
 for(let z=start;z<end;z+=12){
  const d=Math.min(12,end-z),center=z+d*.5;
  for(const side of [-1,1]){
   const x=side*6.52,outer=side*7.85;
   // New solid bridge parapet, outside the normal road-edge collision plane.
   box(m,x,.0,center,.34,.95,d,stone);
   box(m,x,.95,center,.4,.16,d,bright,3);
   if((Math.round((phase+z-b.start)/12)%2)===0)
    box(m,x,1.19,z+.4,.15,.38,.18,col,3);
   if(b.style==='suspension'||b.style==='cable'){
    if((phase+z-b.start)%60===0){
     box(m,outer,0,z,.45,11,.45,col,3);
     girder(m,[outer,11,z],[x,1.1,Math.min(end,z+36)],.085,bright,3);
     if(b.style==='suspension'&&side>0)
      girder(m,[-7.85,11,z],[7.85,11,z],.24,col,3);
    }
   }else if(b.style==='truss'||b.style==='timber'){
    const height=b.style==='truss'?6.8:4.4;
    if((phase+z-b.start)%24===0){
     box(m,outer,0,z,.34,height,.34,col,3);
     girder(m,[outer,1,z],[outer,height,Math.min(end,z+24)],.17,dark,3);
     if(side>0&&b.style==='truss')girder(m,[-7.85,height,z],[7.85,height,z],.23,bright,3);
    }
   }else if(b.style==='arch'||b.style==='stone'||b.style==='viaduct'){
    if((phase+z-b.start)%48===0){
     box(m,outer,-8,z,1.6,8,2,stone);
     if(b.style==='stone')box(m,outer,2.1,z,1.1,2.1,2.5,stone);
     else{
      girder(m,[outer,-6,z],[outer,0,Math.min(end,z+36)],.52,col,3);
      girder(m,[outer,0,z],[outer,-6,Math.min(end,z+36)],.52,col,3);
     }
    }
   }
   if((phase+z-b.start)%24===0)box(m,x,1.05,z+.3,.07,.09,.22,rgb('#f2d6a0'),4);
  }
  // Under-deck ribs sit entirely below the driveable road surface.
  if((phase+z-b.start)%24===0)box(m,0,-1.75,center,13,.5,.7,dark,3);
 }
}

function tile(id,kind='forest',absolutePhase=id*TILE){const d=THEMES[kind]||THEMES.tunnel,bridge=kind==='bridge',tunnel=kind==='tunnel'||kind==='bore';seed=789+id*512+Object.keys(THEMES).indexOf(kind)*811;const m=[],positions=[[],[],[]],terrain=rgb(d.land),rock=rgb(d.rock);
 const span=region===2?38:105;
 const stop=region===4&&['works','shore','ravine','crest','river','bore'].includes(kind)?null:stopAt(id,kind);if(stop)storefront(m,stop);
 const crossing=routeSection(absolutePhase);
 if(region<4&&bridge&&crossing.added&&!bridgeSystem?.at(region,absolutePhase))crossingDetails(m,crossing.dam);
 const hydro=region===4&&['works','shore','crest','ravine','river','bore'].includes(kind);
 if(hydro)hydroTile(m,kind,id,positions);
 else if(region===4&&!tunnel)cityTile(m,kind,id);
 else if(region!==3)ground(m,-span,span,0,TILE,bridge?-10:-.04,terrain,2);
 if(region===3&&tunnel)for(const side of [-1,1])winterTunnelTerrain(m,side,id*TILE);
 if(region===3&&bridge){for(const side of [-1,1])coldTile(m,kind,side,id,positions);winterBridge(m,absolutePhase);}
 if(kind==='lake')ground(m,13,105,0,TILE,-.025,rgb('#376c78'),3);
 if(bridge&&bridgeSystem){const design=bridgeSystem.at(region,absolutePhase+1);if(design)bridgeArchitecture(m,design,absolutePhase);}
  ground(m,-6.55,6.55,0,TILE,-.012,rgb(region===3?'#d1dce0':'#88877b'),1);ground(m,-6,6,0,TILE,0,rgb(region===3?'#303a41':'#575957'),1);
 for(const x of [-5.8,5.8])ground(m,x-.06,x+.06,0,TILE,.013,rgb('#e0ded0'));
 for(let z=0;z<TILE;z+=10){for(const x of [-2,2])ground(m,x-.055,x+.055,z,z+4.3,.012,rgb('#e6e4d8'));if(!bridge)for(const x of [-5.8,5.8])box(m,x,.015,z+.6,.105,.026,.09,rgb(tunnel?'#f4d59b':'#d4c8a0'),tunnel?4:0);}
 for(const side of [-1,1]){
  if(!tunnel&&!bridge&&!hydro){if(region===3)coldTile(m,kind,side,id,positions);else if(region&&region<3)landscapeTile(m,kind,side,id);for(let z=0;z<TILE;z+=4){box(m,side*(region===3?6.06:7.05),0,z,.15,.65,.18,rgb('#797e79'),3);box(m,side*(region===3?6.06:7.05),.57,z+2,.12,.22,4,rgb('#a5aaa4'),3);if(z%12===0){box(m,side*(region===3?5.99:6.92),.63,z,.045,.09,.21,rgb(side<0?'#dbb67a':'#d7e2df'),0);}}
   for(let z=6;z<TILE;z+=24){const x=side*8.0;box(m,x,0,z,.13,.85,.16,rgb('#d5d6c8'));box(m,x,.65,z,.14,.16,.18,rgb('#292f2f'));box(m,x,.72,z-.10,.10,.08,.025,rgb(side<0?'#d7ad5d':'#e1e5d7'),0);}
   if(region===2||['rock','alpine','cliff'].includes(kind))for(let z=15;z<TILE;z+=30)chevron(m,side*8.6,z,-side);
   if(kind==='overlook'||kind==='meadow'||kind==='valley')for(let z=24;z<TILE;z+=60){box(m,side*9.1,.0,z,.12,1.10,.12,rgb('#755942'));box(m,side*9.1,.82,z,.15,.28,.65,rgb('#a88b63'));box(m,side*9.45,.37,z,.75,.1,1.3,rgb('#8b765b'));}
  }
  const n=Math.ceil(Math.min(inst?d.trees:12,kind==='lake'&&side===1?3:d.trees)*[.34,.65,1][qualityLevel]);
  for(let j=0;j<n;j++){let z=rand()*TILE,x=side*(region===2?(['cafe','village'].includes(kind)?27:11)+rand()*11:9+rand()*50),h=(kind==='ridge'?7:4)+rand()*10;if(stop&&Math.abs(x-stop.x)<6&&Math.abs(z-stop.z)<7)continue;const y=scenicHeight(x,id*TILE+z);if(inst)positions[j%3].push(x,y,z,h/8);else{const first=m.length;pine(m,x,z,h);for(let i=first+1;i<m.length;i+=10)m[i]+=y;}}
  if(region<3&&kind!=='ice'&&!tunnel&&!bridge)for(let j=0;j<(kind==='rock'||kind==='cliff'?18:9);j++){let z=rand()*TILE,x=side*(10+rand()*16);rockShape(m,x,0,z,.45+rand()*1.5,.3+rand()*1.6,rock);}
  if(region<3&&!tunnel&&!bridge)scenicSurface(m,side,id*TILE,kind);
 }
 const out=mesh(m);out.instances=positions.map(p=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(p),gl.STATIC_DRAW);return{b,n:p.length/4};});return out;
}
const treeMeshes=gpu&&inst?[0,1,2].map(i=>{seed=112+i*67;const m=[];pine(m,0,0,8);return mesh(m)}):[];
const winterTrees=[];
function winterTree(i){return winterTrees[i]??=(()=>{const m=[];snowyPine(m,0,0,8+i*.15);return mesh(m)})()}
function drawTrees(tile,z){if(!inst)return;scalar(loc.uInstanced,1);gl.uniform3f(loc.uOffset,0,0,z);for(let i=0;i<3;i++){if(!tile.instances[i].n)continue;const tree=region===3?winterTree(i):treeMeshes[i];bindMesh(tree);let batch=tile.instances[i];gl.bindBuffer(gl.ARRAY_BUFFER,batch.b);gl.enableVertexAttribArray(loc.aInstance);gl.vertexAttribPointer(loc.aInstance,4,gl.FLOAT,false,16,0);inst.vertexAttribDivisorANGLE(loc.aInstance,1);draws++;inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,tree.count,z>115&&preference==='Auto'?Math.ceil(batch.n*[.32,.66,1][farDetail]):batch.n);inst.vertexAttribDivisorANGLE(loc.aInstance,0);}gl.disableVertexAttribArray(loc.aInstance);scalar(loc.uInstanced,0);}
// Share scenery variants except where a specific span needs unique geometry.
const terrainTiles=new Map();
function terrainFor(index){
 const phase=routePhase(index*TILE),section=routeSection(phase);
 const unique=region===3||isHydro(section)||(region===4&&section.kind==='bridge');
 const variant=region<4?Math.floor(phase/TILE):unique?Math.floor((phase-section.start)/TILE):Math.floor(phase/TILE)%(region===4?6:3);
 const kind=isHydro(section)&&section.kind==='tunnel'?'bore':section.kind;
 const key=[region,qualityLevel,kind,variant].join(':');
 if(terrainTiles.has(key)){
  const cached=terrainTiles.get(key);
  terrainTiles.delete(key);terrainTiles.set(key,cached);return cached;
 }
 const fresh=tile(variant,kind,phase);
 terrainTiles.set(key,fresh);
 if(terrainTiles.size>(region===4?12:9)){
  const oldest=terrainTiles.keys().next().value,old=terrainTiles.get(oldest);
  gl.deleteBuffer(old.buffer);
  for(const batch of old.instances)gl.deleteBuffer(batch.b);
  terrainTiles.delete(oldest);
 }
 return fresh;
}
function archPoint(angle,z,r=6.8,h=2.8){return [r*Math.cos(angle),4.5+h*Math.sin(angle),z];}
function archShell(m,z0,z1,r,h,col,inside=true){for(let i=0;i<20;i++){const a=i/20*Math.PI,b=(i+1)/20*Math.PI,A=archPoint(a,z0,r,h),B=archPoint(b,z0,r,h),C=archPoint(b,z1,r,h),D=archPoint(a,z1,r,h);inside?quad(m,D,C,B,A,col):quad(m,A,B,C,D,col);}}
function structure(kind){const m=[],concrete=rgb('#92918a'),steel=rgb('#6d7778');
 if(kind==='tunnel'){
  const base=rgb('#555d5c'),tiles=rgb('#c3c2b4'),dark=rgb('#313b3d'),warm=rgb('#eadcae');
  for(let z=0;z<TILE;z+=4){
   const col=shade(concrete,.93+.035*((z/4)%3));
   archShell(m,z,z+4,6.8,2.8,col);archShell(m,z,z+4,7.05,3.04,shade(concrete,.6),false);
   for(const side of [-1,1]){
    box(m,side*6.83,0,z+2,.34,4.53,4,col,0);
    box(m,side*6.60,.0,z+2,.12,1.45,4,base,0);
    box(m,side*6.60,1.45,z+2,.10,.60,4,tiles,0);
    box(m,side*6.52,.02,z+2,.34,.16,4,rgb('#a09d8c'));
    box(m,side*6.53,2.08,z+2,.08,.075,4,warm);
    // Segmented lining joints and visible service conduits.
    box(m,side*6.62,2.23,z+.02,.045,2.12,.045,dark);
    box(m,side*6.50,3.84,z+2,.08,.075,4,steel,3);
    box(m,side*6.49,4.10,z+2,.07,.07,4,dark,3);
    if(z%12===0)box(m,side*6.52,.25,z+.2,.055,.095,.25,rgb('#eac87c'),4);
   }
   if(z%12===0){archShell(m,z,z+.17,6.73,2.73,shade(concrete,.64));for(const side of [-1,1])box(m,side*6.57,2.16,z,.1,2.33,.16,shade(concrete,.7));}
   if(z%20===0)for(const side of [-1,1]){const x=side*2.35;box(m,x,6.90,z,.85,.18,.60,dark,3);box(m,x,6.85,z,.71,.055,.46,rgb('#fff0c8'),4);}
   if(z%40===0)for(const side of [-1,1]){
     // Recess-style service cabinet, green exit pictogram and ventilation grille.
     box(m,side*6.49,.22,z+2,.12,2.25,1.15,rgb('#335e51'),0);box(m,side*6.40,1.35,z+2.38,.04,.08,.16,steel,3);
     box(m,side*6.40,2.60,z+2,.09,.29,.72,rgb('#60e4a3'),4);
     box(m,side*6.53,3.08,z+8,.12,.62,1.28,dark);
     for(let k=0;k<6;k++)box(m,side*6.45,3.12+k*.08,z+8,.045,.025,1.14,steel,3);
   }
  }
 }else{for(let z=0;z<TILE;z+=8){for(const side of [-1,1]){box(m,side*6.35,-.2,z+4,.5,1.15,8,concrete,0);box(m,side*6.35,.96,z+4,.14,.15,8,steel,3);if(z%24===0){box(m,side*6.39,.38,z,.12,.10,.55,rgb('#d8bc7d'),0);box(m,side*7.0,-.10,z,.17,2.1,.16,steel,3);}}if(z%24===0)box(m,0,-12,z,2.3,12,2.3,concrete,0);}}
 return mesh(m);
}
function portal(){const m=[],col=rgb('#a3a49a'),edge=rgb('#5d6663');for(let i=0;i<20;i++){const a=i/20*Math.PI,b=(i+1)/20*Math.PI;for(const z of [-.28,.28])quad(m,archPoint(a,z,6.8,2.8),archPoint(b,z,6.8,2.8),archPoint(b,z,7.55,3.5),archPoint(a,z,7.55,3.5),col);}archShell(m,-.35,.35,7.55,3.5,edge,false);for(const side of [-1,1]){box(m,side*7.12,0,0,.66,4.5,.65,col);box(m,side*8.3,0,0,1.4,3.5,1.2,edge);for(let j=0;j<5;j++)box(m,side*7.12,.3+j*.45,-.345,.56,.22,.04,rgb(j%2?'#e0bb52':'#303836'));}return mesh(m);}
const structures=gpu?{tunnel:structure('tunnel'),bridge:structure('bridge'),portal:portal()}:null;

const LAMP_SPACE=30,LAMP_HEIGHT=6.5,LAMP_X=7.55,LAMP_HEAD_X=5.65;
function streetLampMesh(lit){const m=[],pole=rgb('#6a7880'),housing=rgb('#34434a');
 for(const side of [-1,1])for(let z=side<0?0:15;z<TILE;z+=LAMP_SPACE){
  cylinder(m,side*LAMP_X,0,z,.16,.28,pole,.12,10,3);
  cylinder(m,side*LAMP_X,.24,z,.085,LAMP_HEIGHT-.3,pole,.055,10,3);
  box(m,side*(LAMP_X+LAMP_HEAD_X)/2,LAMP_HEIGHT-.02,z,LAMP_X-LAMP_HEAD_X,.095,.10,pole,3);
  box(m,side*LAMP_HEAD_X,LAMP_HEIGHT-.08,z,.62,.13,.36,housing,3);
  box(m,side*LAMP_HEAD_X,LAMP_HEIGHT-.10,z,.52,.045,.28,lit?rgb('#fff1cd'):rgb('#a3abb0'),lit?4:3);
 }
 return mesh(m);
}
const streetLamps=gpu?[streetLampMesh(false),streetLampMesh(true)]:[];
function lampPositions(range=180){const a=[];for(const side of [-1,1]){const phase=side<0?0:15,z0=((phase-travel%LAMP_SPACE+LAMP_SPACE)%LAMP_SPACE);for(let z=z0;z<range;z+=LAMP_SPACE)if(z>1.5&&!inTunnel(travel+z))a.push({side,z,x:side*LAMP_X,head:side*LAMP_HEAD_X});}return a;}
const vehicleLights=new Float32Array(12),nearestLights=[null,null,null];
function vehicleLightData(){
 vehicleLights.fill(0);nearestLights.fill(null);
 for(const v of traffic){if(v.z<=-12||v.z>=120)continue;
  for(let i=0;i<3;i++)if(!nearestLights[i]||Math.abs(v.z)<Math.abs(nearestLights[i].z)){
   for(let j=2;j>i;j--)nearestLights[j]=nearestLights[j-1];nearestLights[i]=v;break;
  }
 }
 for(let i=0;i<3;i++){const v=nearestLights[i];if(!v)break;const at=i*4;vehicleLights[at]=v.x;vehicleLights[at+1]=v.z;vehicleLights[at+2]=vehicleSize(v.type)[1]/2;vehicleLights[at+3]=v.oncoming?-1:1;}
 return vehicleLights;
}

function coachwork(m,type){
 const [w,l]=vehicleSize(type),end=l/2;
 const trim=rgb('#171c21'),alloy=rgb('#aab2b6'),glass=rgb('#253748'),tail=rgb('#af241e'),amber=rgb('#ef922b');
 const tall=[3,4,6,14].includes(type),paint=rgb(paints[type]);
 if(isMoto(type)){
  for(const s of [-1,1]){
   girder(m,[s*.23,1.03,.43],[s*.36,1.19,.49],.022,alloy);
   roundedBox(m,s*.36,1.16,.49,.136,.079,.054,glass,3,.023);
   for(let k=0;k<5;k++)box(m,s*.185,.36+.043*k,.04,.035,.021,.33,alloy,3);
   box(m,s*.187,.88,.65,.07,.037,.039,amber,4);
   girder(m,[s*.13,.65,-.69],[s*.14,.34,-.42],.036,alloy);
  }
  girder(m,[.18,.29,.15],[.21,.34,-.45],.068,alloy);
  girder(m,[.21,.34,-.45],[.22,.43,-.87],.125,trim);
  box(m,.22,.40,-.89,.094,.074,.023,alloy,3);
  box(m,0,.49,-.91,.22,.026,.065,trim);
  return;
 }
 const front=end-.02,back=-end+.02;
 // Splitter, radiator core, DRLs, fog lamp recesses and rear valance.
 for(const z of [front,back]){
  box(m,0,.293,z,w*.91,.115,.12,trim);
  box(m,0,.379,z,w*.91,.026,.128,alloy,3);
  box(m,0,.438,z+Math.sign(z)*.055,.47,.13,.038,rgb('#d6d6c7'));
  for(let j=-3;j<4;j++)box(m,j*.047,.47,z+Math.sign(z)*.077,.021,.062,.008,trim);
 }
 box(m,0,.458,front,.87,.28,.11,trim);
 for(let i=0;i<5;i++)box(m,0,.48+i*.052,front+.062,.84,.012,.014,alloy,3);
 for(const side of [-1,1]){
  const x=w*side;
  box(m,x*.365,.721,front+.062,w*.174,.022,.029,rgb('#d9ebfa'),4);
  box(m,x*.396,.65,back-.059,.06,.102,.038,amber,4);
  box(m,x*.333,.255,back-.012,.17,.074,.16,alloy,3);
  box(m,x*.333,.264,back-.1,.13,.051,.02,trim);
  if(tall||type===13){
   const y=type===3?2.22:type===6?2.31:1.47;
   girder(m,[x*.435,y,front-.82],[x*.547,y+.12,front-.65],.047,trim);
   box(m,x*.542,y-.08,front-.65,.17,.35,.095,trim);
   box(m,x*.542,y-.05,front-.702,.145,.291,.012,glass,3);
   box(m,x*.48,.72,0,.05,.055,l*.83,alloy,3);
   if(type===3){

    for(let j=0;j<13;j++)box(m,x*.477,1.08,-3.52+j*.43,.027,2.32,.028,shade(paint,.83));
   }
  }else{
   // Sculpted shoulder, B pillars, sills and close-fitting wheel arches.
   for(let j=0;j<12;j++){
    const point=t=>[x*(.477-.044*t*t),.81+.078*(1-t*t),t*l*.46];
    const a=point(j/6-1),b=point((j+1)/6-1);
    quad(m,a,b,[b[0]*.98,.65,b[2]],[a[0]*.98,.65,a[2]],paint,3);
   }
   girder(m,[x*.403,.8,-.23],[x*.293,type===7?1.87:1.54,-.23],.065,trim);
   for(const z of [-1.36,1.36])for(let j=0;j<12;j++){
    const p=k=>[x*.496,.35+.409*Math.sin(k*Math.PI/12),z+.425*Math.cos(k*Math.PI/12)];
    girder(m,p(j),p(j+1),.04,trim,0);
   }
   box(m,x*.475,.31,0,.043,.092,1.75,trim);
   box(m,x*.29,.835,front-.53,.025,.013,.78,shade(paint,.7),3);
  }
 }
 if(type===3||type===4){
  const y=type===3?2.48:1.42;
  roundedBox(m,0,.78,end-.64,w*.91,y+.46-.78,1.27,paint,3,.12);
  box(m,0,y,front+.058,w*.80,.43,.033,glass,3);
  for(const side of [-1,1])box(m,side*w*.459,y,front-.68,.04,.43,.85,glass,3);
  for(let i=0;i<6;i++)box(m,0,.91+i*.089,front+.057,w*.59,.052,.052,trim);
 }
 if(type===14){
  for(const side of [-1,1])for(const z of [-2.415,1.18])
   box(m,side*.55,z<0?2.24:1.87,z,.45,.103,.056,side<0?tail:rgb('#326be6'),4);
 }
}
function vehicle(col,truck=false,van=false){const m=[];const suv=col==='#b1bda8',taxi=col==='#f6b51e',police=col==='#eaf1f5';const w=truck?2.55:van?2.12:1.88,l=truck?8:van?4.8:4.25,h=truck?3.6:van?2.4:suv?1.88:1.55,body=rgb(col),dark=rgb('#202829'),glass=rgb('#263b42'),chrome=rgb('#b1b7b5');const rear=-l/2;
for(const x of [-w*.47,w*.47])for(const z of (truck?[-2.87,-1.62,2.64]:[-l*.32,l*.32]))wheel(m,x,truck?.53:.36,z,truck?.53:.36,truck?.26:.20);
roundedBox(m,0,.34,0,w*.94,truck?.75:.46,l,body,3,.13);roundedBox(m,0,.28,rear+.09,w*.91,.22,.24,dark,3,.09);
if(truck||van){roundedBox(m,0,.82,truck?-.55:0,w*.95,h-.82,truck?l*.8:l*.92,body,0,.10);
 if(truck){const back=rear-.025,door=rgb('#b6b9b8'),frame=rgb('#737c80');box(m,0,.86,back,w*.93,h-.96,.08,frame,3);
 for(const side of [-1,1]){box(m,side*w*.226,.96,back-.064,w*.438,h-1.16,.045,door,0);box(m,side*w*.145,1.01,back-.105,.035,h-1.29,.035,chrome,3);box(m,side*w*.19,1.13,back-.14,.28,.045,.045,dark,3);
 for(let j=0;j<3;j++)box(m,side*w*.43,1.05+j*.83,back-.12,.11,.08,.065,chrome,3);
 box(m,side*w*.39,.91,back-.10,.19,.10,.03,rgb('#984c25'),0);}
 box(m,0,.49,back-.16,w*.94,.17,.15,dark,3);box(m,0,.39,back-.175,w*.72,.075,.03,rgb('#9da7a5'),3);
 }else{box(m,0,h-.75,rear+.05,w*.79,.45,.045,glass,3);for(const x of [-w*.43,w*.43])box(m,x,.82,rear+.02,.04,h-.86,.07,chrome,3);}}
else{
 // Curved belt line, tapered glasshouse, sculpted hood and deck.
 const coupe=col===paints[0],roof=h-(coupe?.19:0),rearGlass=suv?-1.41:coupe?-1.51:-1.26;
 const sections=[
  [rear+.02,.77,.78],[rear+.28,.872,.858],[rearGlass,.92,.85],
  [1.07,.922,.84],[1.59,.862,.85],[2.106,.778,.735]
 ];
 const crown=([z,y,r],i)=>{const u=i/6;return [r*u,y+.038-.082*u*u,z]};
 for(let j=1;j<sections.length;j++){
  const p=sections[j-1],q=sections[j];
  for(let i=-6;i<6;i++)quad(m,crown(p,i),crown(p,i+1),crown(q,i+1),crown(q,i),body,3);
  for(const side of [-1,1])quad(m,crown(p,side*6),crown(q,side*6),[side*.883,.67,q[0]],[side*.883,.67,p[0]],body,3);
 }
 const profiles=[[rearGlass,.91,.795],[suv?-1.15:coupe?-.53:-.67,roof-.055,.613],
  [-.19,roof,.635],[.365,roof-.045,.61],[1.07,.915,.81]];
 const cabin=([z,y,r],i)=>[r*i/6,y+.046-.065*(i/6)**2,z];
 for(let j=1;j<profiles.length;j++){
  const a=profiles[j-1],b=profiles[j],pane=j===1||j===4;
  for(let i=-6;i<6;i++)quad(m,cabin(a,i),cabin(a,i+1),cabin(b,i+1),cabin(b,i),pane?glass:body,3);
  for(const side of [-1,1]){
   const p=cabin(a,side*6),q=cabin(b,side*6);
   quad(m,p,q,[side*.825,.876,b[0]],[side*.825,.876,a[0]],glass,3);
   girder(m,p,q,pane?.057:.036,body);
   girder(m,[side*.83,.89,a[0]],[side*.83,.89,b[0]],.021,chrome);
  }
 }
 for(const side of [-1,1]){
  box(m,side*.77,.53,1.99,.18,.072,.14,dark);
  box(m,side*.51,.72,-2.136,.46,.024,.042,rgb('#ed4336'),4);
 }
 box(m,0,.785,-2.074,.43,.036,.115,rgb('#de291e'),4);
 if(coupe)roundedBox(m,0,.893,-1.92,1.59,.051,.22,body,3,.022);
}
for(const x of [-w*.36,w*.36]){box(m,x,.64,rear-.018,w*.24,.15,.07,rgb('#b12119'),4);box(m,x,.65,rear-.06,w*.19,.035,.02,rgb('#fa6652'),4);}
box(m,0,.42,rear-.045,w*.27,.13,.025,rgb('#ded9c5'),3);for(const x of [-w*.36,w*.36]){box(m,x,.64,l/2,w*.22,.12,.07,rgb('#fff0c3'),4);box(m,x,.33,rear-.07,.12,.09,.18,dark,3);}for(let j=0;j<5;j++)box(m,0,.31+j*.045,l/2,w*.50,.017,.025,dark,3);if(truck){roundedBox(m,0,.52,l*.29,w*.94,2.45,l*.34,body,3,.16);for(let j=0;j<6;j++)box(m,0,.56+j*.09,l*.486,w*.64,.045,.04,dark,3);for(const x of [-w*.48,w*.48]){box(m,x,1.75,l*.28,.17,.28,.26,dark,3);}}else{for(const x of [-w*.39,w*.39]){box(m,x,.94,l*.08,.18,.11,.28,dark,3);box(m,x,.62,l*.47,.2,.14,.05,rgb('#f2f5e8'),4);}if(col==='#15191e'){box(m,0,1.04,-l*.39,w*.97,.09,.39,body,3);for(const x of [-w*.32,w*.32])box(m,x,.88,-l*.39,.08,.22,.09,body,3);}}
// Small body details are shared by every instance of this traffic model.
if(!truck&&!van)for(const side of [-1,1]){
 const x=side*w*.472;
 box(m,x,.41,0,.026,.032,l*.86,dark,3);
 box(m,x,.58,-.23,.025,.17,.022,dark,3);
 for(const z of [-.67,.43])box(m,x,.68,z,.045,.045,.22,shade(body,.72),3);
 box(m,side*w*.51,.91,l*.19,.17,.09,.12,dark,3);
 roundedBox(m,side*w*.575,.97,l*.19,.21,.14,.33,body,3,.05);
 box(m,side*w*.575,1.01,l*.02,.16,.075,.035,glass,3);
}
if(truck||van)for(const side of [-1,1]){
 for(let z=-l*.36;z<l*.32;z+=.65)box(m,side*w*.478,.49,z,.025,.055,.16,rgb('#dba653'),4);
 box(m,side*w*.484,.82,-l*.05,.024,.055,l*.62,chrome,3);
}
if(police){
 for(const side of [-1,1]){
  box(m,side*.889,.48,0,.035,.3,3.72,rgb('#25568c'));
  for(let i=0;i<4;i++)box(m,side*.912,.51,1.35-i*.47,.02,.18,.22,rgb('#e9f4ff'));
 }
 box(m,0,.76,-2.13,1.64,.17,.06,rgb('#263d57'));
 box(m,0,1.55,-.02,.87,.09,.29,dark,3);
 box(m,-.23,1.64,-.02,.39,.13,.23,rgb('#ff3835'),4);
 box(m,.23,1.64,-.02,.39,.13,.23,rgb('#278cff'),4);
}
if(taxi){
 box(m,0,1.55,0,.57,.18,.31,rgb('#fff4bd'),4);
 for(const x of [-.89,.89])box(m,x,.59,0,.03,.08,3.9,rgb('#234579'));
}
if(suv)for(const x of [-.44,.44])box(m,x,1.87,-.25,.06,.08,1.4,dark,3);
coachwork(m,paints.indexOf(col));return mesh(m);}
function bus(){
 const m=[],blue=rgb('#146485'),white=rgb('#eee7cd'),glass=rgb('#142834'),red=rgb('#ff3121');
 roundedBox(m,0,.38,0,2.52,3.02,9,white,0,.19);
 for(const k of [-1,1]){
  for(const z of [-2.9,2.9])wheel(m,k*1.19,.49,z,.49,.23);
  box(m,k*1.26,1,0,.04,.54,8.7,blue);
  for(let j=-3;j<=3;j++)box(m,k*1.26,1.7,j*1.22,.04,1.37,1.15,glass,3);
  box(m,0,1.76,k*4.5,2.25,1.28,.06,glass,3);
  box(m,k*.91,.66,-4.52,.39,.22,.07,red,4);
  box(m,k*.91,.66,4.52,.39,.22,.07,white,4);
  box(m,k*1.36,2.08,4,.24,.45,.22,glass);
 }
 for(let j=0;j<6;j++)box(m,0,.89+j*.093,-4.52,1.65,.045,.04,blue);
 box(m,0,.54,-4.52,.51,.2,.05,rgb('#fac02f'));
 coachwork(m,6); return mesh(m);
}
const isMoto=t=>t>=10&&t<=12;
function vehicleSize(t){
 if(isMoto(t))return [t===11?1.04:.86,t===12?1.9:2.18];
 return t===13?[2.12,5.24]:t===14||t===4?[2.12,4.9]:t===6?[2.6,9.12]:t===3?[2.6,8.28]:[1.98,4.4];
}
function extraVehicle(type){
 const m=[],paint=rgb(paints[type]),black=rgb('#151d22'),metal=rgb('#969fa0'),glass=rgb('#293b48'),white=rgb('#edead7'),red=rgb('#a73327');
 const block=(x,y,z,w,h,l,c,mat=0)=>box(m,x,y,z,w,h,l,c,mat);
 const shell=(x,y,z,w,h,l,c,r=.08)=>roundedBox(m,x,y,z,w,h,l,c,3,r);
 if(isMoto(type)){
  const trail=type===11,scoot=type===12,r=scoot?.24:.32,b=scoot?.68:.76;
  for(const side of [-1,1]){
   wheel(m,0,r,side*b,r,.18);
   girder(m,[side*.12,r,b],[side*.12,1,.45],.06,metal);
   girder(m,[side*.12,r,-b],[side*.12,.47,0],.07,black);
   girder(m,[side*.18,.81,-.19],[side*.23,.6,.12],.155,black);
   girder(m,[side*.23,.6,.12],[side*.2,.32,-.03],.12,black);
   girder(m,[side*.19,1.18,0],[side*.34,.99,.16],.12,black);
   girder(m,[side*.34,.99,.16],[side*.32,1.04,.42],.095,black);
   if(trail)shell(side*.37,.54,-.53,.28,.38,.49,metal,.035);
   block(side*.26,.8,-.89,.09,.055,.055,red,4);
  }
  shell(0,.31,0,.36,.33,.65,black);
  shell(0,.56,-.44,scoot?.51:.38,.23,.89,paint);
  shell(0,.76,-.31,.39,.10,.66,black,.04);
  shell(0,scoot?.31:.62,.42,.43,scoot?.66:.37,.39,paint);
  block(0,1,.42,.81,.048,.05,metal,3);
  shell(0,.84,-.06,.47,.47,.33,black,.13);
  shell(0,1.32,.04,.35,.36,.38,paint,.15);
  shell(0,1.45,.17,.34,.12,.15,glass,.055);
  block(0,1.13,-.232,.36,.045,.02,white);
  block(0,.73,-.91,.24,.085,.063,red,4);
  block(0,.58,-.91,.21,.1,.025,white);
  block(0,.84,.65,.29,.11,.055,white,4);
  if(trail)block(0,1.04,.58,.39,.27,.055,glass,3);
 }else{
  const rescue=type===14,L=rescue?4.8:5.2;
  for(const side of [-1,1])for(const z of [-1.53,1.53])wheel(m,side*.93,.38,z,.38,.23);
  shell(0,.36,0,2.04,.57,L,paint);
  shell(0,.91,.57,1.96,.86,2.04,glass);
  shell(0,1.74,.57,2,.11,2.12,paint,.04);
  if(rescue){
   shell(0,.84,-1.31,2.08,1.58,2.17,white);
   block(0,1.85,.65,1.42,.14,.3,rgb('#305d90'),3);
   block(0,1.21,-2.41,.63,.18,.04,red);block(0,.99,-2.42,.18,.63,.04,red);
   for(const side of [-1,1])block(side*1.045,1,-1.31,.03,.2,2.16,red);
  }else{
   block(0,.91,-1.54,1.9,.05,1.94,black);
   for(const side of [-1,1])block(side*.95,.9,-1.54,.13,.41,2.05,paint,3);
   block(0,.9,-2.53,2,.4,.14,paint,3);block(0,1.17,-2.61,.41,.06,.03,black);
  }
  for(const side of [-1,1]){
   block(side*.79,.62,-L/2,.31,.15,.045,red,4);
   block(side*.74,.67,L/2,.38,.13,.05,white,4);
   block(side*.94,.94,.57,.09,.82,.12,paint);
  }
  block(0,.48,L/2,.92,.32,.06,black);block(0,.42,-L/2,.5,.16,.05,white);
 }
 coachwork(m,type); return mesh(m);
}
function motorcycleSprite(g,t,front){
 const paint=paints[t],dark='#151e24';
 function panel(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 panel(99,188,42,94,16,dark);panel(109,210,8,68,4,'#475058');
 for(const side of [-1,1]){
  panel(104+side*54,106,32,110,14,dark);
  panel(105+side*67,79,30,52,14,dark);
  if(t===11)panel(91+side*76,134,58,54,7,'#81898a');
  panel(110+side*82,161,20,11,4,front?'#ede6cc':'#94302c');
 }
 panel(64,57,112,99,28,dark);panel(78,89,84,7,3,'#e6e7de');
 panel(81,7,78,65,30,paint);panel(89,18,56,5,3,'#ffffff77');
 if(front)panel(84,32,72,24,11,'#293944');
 panel(18,110,204,9,4,dark);panel(63,128,t===12?118:114,72,20,paint);
 panel(80,158,80,16,6,front?'#edeadb':'#bb3c34');
 if(!front)panel(94,187,52,19,3,'#dfdfd1');
}

const paints=['#15191e','#b8b9b2','#234e69','#e1e4e3','#c0c7bd','#d5ae40','#146485','#b1bda8','#f6b51e','#eaf1f5','#df3727','#ef862d','#228da2','#d68631','#ece7dc'];
const cars=[];
function carMesh(type){return cars[type]??=(type===6?bus():type>=10?extraVehicle(type):vehicle(paints[type],type===3,type===4))}
function driveTraffic(car,dt){
 if(car.oncoming)return;
 const heavy=car.type===3||car.type===6;
 if(car.cruise==null)car.cruise=car.v;
 const phase=rideTime*.19;
 let target=region===3?18+1.6*Math.sin(phase):car.cruise+.72*Math.sin(phase);
  // Bridge approach: anticipate steering radius and reduce traffic speed before
  // narrow curved spans. Road centreline remains the single geometry source.
  const bridge=bridgeSystem?.at(region,routePhase(travel+car.z+car.v*2));
  if(bridge){
    const curve=region?Math.abs(Math.sin(sample(travel+car.z+18)[3]-sample(travel+car.z)[3])):Math.abs(bend());
    target=Math.min(target,Math.max(9,19-curve*42));
  }
 let warning=false;
 for(const lead of traffic){
  const gap=lead.z-car.z;
  if(lead.oncoming||gap<=0)continue;
  const shared=Math.abs(lead.x-car.x)<2.7||lead.laneTarget===car.x||car.laneTarget===lead.x||car.laneTarget!==undefined&&lead.laneTarget===car.laneTarget;
  if(!shared)continue;
  const closing=Math.max(0,car.v-lead.v),safe=24+closing*1.2+closing*closing/(heavy?4:7);
  if(gap<safe+8)warning=true;
  if(gap<safe)target=Math.min(target,Math.max(0,lead.v+(gap-25)*.32));
 }
 const braking=target<car.v-.001;
 car.brakeLead=braking||warning?(car.brakeLead||0)+dt:0;
 car.braking=warning||braking||Math.cos(phase+.05)<-.2;
 if(!braking||car.brakeLead>.13)car.v+=clamp(target-car.v,-dt*(heavy?2.4:4.4),dt*(heavy?1.2:2.6));
}
function laneClear(car){
 return !traffic.some(o=>o!==car&&!o.oncoming&&Math.abs(o.z-car.z)<26+Math.abs(o.v-car.v)*4);
}
function suspension(car){return .012*Math.sin((car.roll||0)*1.35)+.006*Math.sin((car.roll||0)*2.79)-(car.braking?.012:0)}
// Distant traffic uses a cached silhouette only under sustained load.
const distantCars=[];
function distantCar(type){
 if(distantCars[type])return distantCars[type];
 const [w,l]=vehicleSize(type),m=[],body=rgb(paints[type]),glass=rgb('#273b48');
 const tall=type===3||type===6,h=tall?3.44:type===14||type===4?2.4:type===7?1.88:1.55;
 if(isMoto(type)){
  box(m,0,.04,0,.28,.61,l,rgb('#191c20'));
  box(m,0,.58,0,.52,.28,l*.87,body);
  box(m,0,.82,0,.42,.52,.36,glass);
  box(m,0,1.34,0,.32,.32,.32,body);
 }else{
  box(m,0,.13,0,w*.94,.69,l,body);
  box(m,0,.82,0,w*.87,h-.82,l*(tall?.98:.67),type===3?body:glass);
  box(m,0,h-.08,0,w*.87,.08,l*(tall?.98:.67),body);
 }
 for(const side of [-1,1])for(const end of [-1,1])
  box(m,w*side*.33,.61,end*l*.5,w*.2,.14,.08,rgb(end===1?'#ffe9bf':'#a62b21'),4);
 return distantCars[type]=mesh(m);
}
function drawTraffic(car){
 scalar(loc.uTwoWheels,isMoto(car.type)?1:0);
 scalar(loc.uSuspension,suspension(car)); scalar(loc.uCarRoll,car.roll||0);scalar(loc.uCarYaw,car.oncoming?3.14159265:(car.yaw||0));scalar(loc.uCarLean,car.lean||0);scalar(loc.uTraffic,1);scalar(loc.uTrafficSignal,car.indicator&&Math.floor(rideTime*2.5)%2===0?car.indicator:0);scalar(loc.uTrafficBrake,car.braking?1:0);scalar(loc.uTrafficFlash,(car.type===9||car.type===14)?(Math.floor(rideTime*3.2)%4<2?-1:1):0);
 draw(preference==='Auto'&&farDetail<2&&car.z>105+farDetail*42?distantCar(car.type):carMesh(car.type),car.x,0,car.z);scalar(loc.uCarYaw,0);scalar(loc.uCarLean,0);scalar(loc.uTraffic,0);scalar(loc.uSuspension,0);
}
function shadowMesh(w,l){const m=[];ground(m,-w,w,-l,l,.022,[w,l,0],5);return mesh(m);}
const shadowMeshes=gpu?[shadowMesh(1.65,3.15),shadowMesh(2.05,5.25),shadowMesh(.66,1.5)]:[];
function drawContactShadows(){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(const car of visibleTraffic){if(car.z<-8||car.z>180)continue;draw(shadowMeshes[isMoto(car.type)?2:(car.type===3||car.type===6)?1:0],car.x+(night?0:.20),0,car.z+(night?.35:.48));}gl.depthMask(true);gl.disable(gl.BLEND);}
let night=false,evening=false,muted=false,timeMode=0;
try{timeMode=[0,1,2].includes(Number(localStorage.getItem('fr-time')))?Number(localStorage.getItem('fr-time')):0}catch{}
const lightsOn=()=>night||evening;
let rideTime=0,topSpeed=0,boostTime=0,totalXP=0,nearMisses=0,missionDistance=0,missionNitro=0,pauseFrom="play",settingsFrom="play",countRemaining=0,crashTime=0,hudLast=0,renderDirty=true,priorMode="";
const missions=[{id:'distance',name:'Road trip',goal:5,reward:100},{id:'near',name:'Close call',goal:3,reward:150},{id:'nitro',name:'Nitro test',goal:5,reward:150}];
try{const p=JSON.parse(localStorage.getItem('fr-missions')||'{}');missionDistance=Number(p.distance)||0;nearMisses=Number(p.near)||0;missionNitro=Number(p.nitro)||0}catch{}
function saveMissions(){try{localStorage.setItem('fr-missions',JSON.stringify({distance:missionDistance,near:nearMisses,nitro:missionNitro}))}catch{}}
try{totalXP=Math.max(0,Number(localStorage.getItem("roadline-xp"))||0)}catch{}
let hydroSpawn=0,oncomingSpawn=0;
let W=0,H=0,ratio=1,cockpitRatio=1,playerX=0,steer=0,speed=0,travel=0,nitro=100,traffic=[],mode='menu',last=0,countEnd=0,best=0,keys={},drag=null,boostHeld=false,brakeHeld=false,allowPortrait=false,pending=false,spawn=0,passed=0,crash=0;
let trafficStyle=0,cameraLean=0,cameraPitch=0,cameraHeight=1.66,cameraSide=0;
try{trafficStyle=Math.max(0,Math.min(2,Number(localStorage.getItem('fr-traffic-style'))||0))}catch{}
const trafficStyleNames=['Mixed','Heavy vehicles','Two-wheel traffic'];
function updateTrafficStyle(){const el=$('trafficStyleName');if(el)el.textContent=trafficStyleNames[trafficStyle];}
if($('trafficStyle'))$('trafficStyle').onclick=()=>{trafficStyle=(trafficStyle+1)%3;try{localStorage.setItem('fr-traffic-style',String(trafficStyle))}catch{}updateTrafficStyle();reset();};
updateTrafficStyle();
try{best=Number(localStorage.getItem('roadline-best')||0)}catch{}
const lanes=[-4,0,4],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function trafficVehicle(x,z,type,v,difficulty=0){const car={x,z,type,v};if(Math.random()<.18+difficulty*.40){const lane=[0,4].indexOf(x),choices=[lane-1,lane+1].filter(i=>i>=0&&i<2).map(i=>[0,4][i]);if(choices.length){car.laneTarget=choices[Math.floor(Math.random()*choices.length)];car.laneStarted=false;car.yaw=0;car.lean=0;}}return car;}
const garage=window.ForestGarage,models=garage.models;
let selectedBike=0,bikePaint='',bikeDesign='factory',garageFrom='menu',garageFocus=false,garageLayout=null,garageView='live';
try{selectedBike=Math.max(0,Math.min(models.length-1,Number(localStorage.getItem('forest-bike'))||0));bikePaint=localStorage.getItem('forest-paint-'+selectedBike)||'';bikeDesign=localStorage.getItem('forest-design-'+selectedBike)||'factory';}catch{}
let equipped=selectedBike,studioParts=null,studioRoom=null,studioKey='',studioYaw=-1.05,studioPitch=.22,studioZoom=1,studioAuto=true,studioLights=true,studioAngle='orbit',studioTouched=0,studioSoundUntil=0,studioLastFrame=0;
const studioPointers=new Map(),galleryCards=Array.from(document.querySelectorAll('[data-bike-preview]'));
function selectedModel(){return models[selectedBike];}
function chosenPaint(){return bikePaint||(selectedBike===0?'#174b33':selectedModel().color);}
function chosenDesign(){return ['factory','race','carbon','two-tone'].includes(bikeDesign)?bikeDesign:'factory';}
function bikeRadius(){return selectedModel().form===3?.53:.46;}
function loadBike(){rebuildCockpit();studioKey='';renderDirty=true;}
function saveBike(){try{localStorage.setItem('forest-bike',String(equipped));localStorage.setItem('forest-paint-'+selectedBike,bikePaint);localStorage.setItem('forest-design-'+selectedBike,bikeDesign);}catch{}}
function selectBike(i){selectedBike=(i+models.length)%models.length;try{bikePaint=localStorage.getItem('forest-paint-'+selectedBike)||'';bikeDesign=localStorage.getItem('forest-design-'+selectedBike)||'factory';}catch{bikePaint='';bikeDesign='factory';}loadBike();garageUI();if(mode==='garage')galleryCards[selectedBike]?.scrollIntoView?.({block:'nearest',inline:'nearest'});}
function garageTab(tab){
 $('garage').dataset.tab=tab;
 $('showSpecs').setAttribute('aria-pressed',String(tab==='specs'));
 $('showPaint').setAttribute('aria-pressed',String(tab==='paint'));
 layoutGarage();
}
$('showSpecs').onclick=()=>garageTab('specs');
$('showPaint').onclick=()=>{garageView='live';garageStageUI();garageTab('paint')};
function garageUI(){$('garageXP').textContent=totalXP.toLocaleString()+' XP';const m=selectedModel();$('bikeName').textContent=m.name;$('bikeType').textContent=m.type;$('bikeNumber').textContent=(selectedBike+1)+' / '+models.length;$('bikeTop').textContent=m.top+' km/h';$('bikeAccel').textContent=m.acc+'/100';$('bikeHandling').textContent=m.hand+'/100';$('bikeSelected').textContent=models[equipped].name;$('equippedName').textContent=models[equipped].name;
 for(const [id,value] of [['bikeTop',m.top/2],['bikeAccel',m.acc],['bikeHandling',m.hand]])$(id).parentElement?.style.setProperty('--rating',value+'%');
 for(const b of document.querySelectorAll('[data-paint]'))b.setAttribute('aria-pressed',String(b.dataset.paint===chosenPaint()));
 for(const b of document.querySelectorAll('[data-design]'))b.setAttribute('aria-pressed',String(b.dataset.design===chosenDesign()));
 for(const b of galleryCards){const i=Number(b.dataset.bikePreview);b.setAttribute('aria-pressed',String(i===selectedBike));b.style.setProperty('--swatch',i===selectedBike?chosenPaint():models[i].color);}
 $('garagePreviewName').textContent=m.name;garageStageUI();layoutGarage();}
function openGarage(){if(mode!=='menu'&&mode!=='over')return;loadGallery();garageTab('specs');garageFrom=mode;garageFocus=false;garageView='live';mode='garage';setState();release();$('start').classList.add('hidden');$('result').classList.add('hidden');$('garage').classList.remove('hidden');selectBike(equipped);setStudioAngle('orbit');$('garageStage').focus?.({preventScroll:true});}
function closeGarage(){if(selectedBike!==equipped)selectBike(equipped);studioPointers.clear();studioSoundUntil=0;garageFocus=false;mode=garageFrom;setState();restoreRideScene();$('garage').classList.add('hidden');$(mode==='over'?'result':'start').classList.remove('hidden');renderDirty=true;}
$('garageBtn').onclick=openGarage;$('resultGarage').onclick=openGarage;$('collectionBack').onclick=closeGarage;
$('garageUse').onclick=()=>{equipped=selectedBike;saveBike();garageUI();closeGarage();};
$('collectionPrev').onclick=()=>selectBike(selectedBike-1);$('collectionNext').onclick=()=>selectBike(selectedBike+1);
for(const b of galleryCards)b.onclick=()=>selectBike(Number(b.dataset.bikePreview));
for(const b of document.querySelectorAll('[data-paint]'))b.onclick=()=>{garageView='live';bikePaint=b.dataset.paint;saveBike();loadBike();garageUI();};
for(const b of document.querySelectorAll('[data-design]'))b.onclick=()=>{garageView='live';bikeDesign=b.dataset.design;saveBike();loadBike();garageUI();};
function layoutGarage(){
 if(mode!=='garage')return;
 const q=$('garageStage').getBoundingClientRect?.();
 garageLayout=q&&Number.isFinite(q.width)&&q.width>0?{x:q.left,y:q.top,w:q.width,h:q.height}:{x:0,y:0,w:W,h:H};
 garageLayout.shift=!garageFocus&&innerWidth>innerHeight?-.13:0;renderDirty=true;
}
function garageRiderFrame(){return {cx:W/2,baseY:H,w:W,h:H}}
function garageStageUI(){
 const el=$('garage');el.dataset.focus=String(garageFocus);el.dataset.view=garageView;
 $('viewBike').textContent=garageView==='live'?'Reference photo':'Rotate 3D bike';
 $('garageExpand').setAttribute('aria-pressed',String(garageFocus));$('garageExpand').setAttribute('aria-label',garageFocus?'Exit fullscreen inspection':'Fullscreen inspection');
 $('garageAuto').setAttribute('aria-pressed',String(studioAuto));$('garageHeadlight').setAttribute('aria-pressed',String(studioLights));
 for(const b of document.querySelectorAll('[data-angle]'))b.setAttribute('aria-pressed',String(b.dataset.angle===studioAngle));
}
function toggleGarageFocus(){if(mode!=='garage')return;garageFocus=!garageFocus;garageStageUI();layoutGarage();}
$('garageExpand').onclick=toggleGarageFocus;
function setStudioAngle(angle){
 const presets={orbit:[1.99,.18],front:[Math.PI,.15],side:[-Math.PI/2,.10],rear:[0,.12],cockpit:[0,.45]};
 if(!presets[angle])return;garageView='live';studioAngle=angle;[studioYaw,studioPitch]=presets[angle];studioZoom=1;studioTouched=performance.now();garageStageUI();renderDirty=true;
}
for(const b of document.querySelectorAll('[data-angle]'))b.onclick=()=>setStudioAngle(b.dataset.angle);
function studioAdjust(dx,dy,zoom){if(mode==='garage'&&garageView!=='live')return;garageView='live';
 if(studioAngle==='cockpit'){setStudioAngle('orbit');}
 studioAngle='orbit';studioYaw=(studioYaw-dx*.008)%(Math.PI*2);studioPitch=clamp(studioPitch+dy*.006,-.055,1.10);studioZoom=clamp(studioZoom*zoom,.70,1.75);studioTouched=performance.now();garageStageUI();renderDirty=true;
}
$('garageZoomIn').onclick=()=>studioAdjust(0,0,1.15);$('garageZoomOut').onclick=()=>studioAdjust(0,0,1/1.15);
$('garageAuto').onclick=()=>{studioAuto=!studioAuto;if(studioAuto&&studioAngle!=='orbit')setStudioAngle('orbit');studioTouched=performance.now();garageStageUI();};
$('garageHeadlight').onclick=()=>{studioLights=!studioLights;garageStageUI();renderDirty=true;};
$('garageSound').onclick=()=>{if(muted){$('garageSound').textContent='🔇';setTimeout(()=>$('garageSound').textContent='♪',1500);return;}initAudio(false);playFx('engine-rev',.68);studioSoundUntil=performance.now()+2200;$('studioHelp').textContent='Engine preview';};
const studioStage=$('garageStage');
studioStage.addEventListener('pointerdown',e=>{if(mode!=='garage'||e.target.closest?.('button'))return;studioPointers.set(e.pointerId,[e.clientX,e.clientY]);studioStage.setPointerCapture?.(e.pointerId);studioTouched=performance.now();});
studioStage.addEventListener('pointermove',e=>{const old=studioPointers.get(e.pointerId);if(!old)return;const next=[e.clientX,e.clientY];let zoom=1;if(studioPointers.size>1){const other=[...studioPointers].find(([id])=>id!==e.pointerId)?.[1];if(other){const a=Math.hypot(old[0]-other[0],old[1]-other[1]),b=Math.hypot(next[0]-other[0],next[1]-other[1]);zoom=b/Math.max(8,a);}}studioPointers.set(e.pointerId,next);studioAdjust(studioPointers.size===1?next[0]-old[0]:0,studioPointers.size===1?next[1]-old[1]:0,zoom);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])studioStage.addEventListener(event,e=>studioPointers.delete(e.pointerId));
studioStage.addEventListener('wheel',e=>{if(mode==='garage'){e.preventDefault();studioAdjust(0,0,Math.exp(-e.deltaY*.0015));}},{passive:false});
function studioMeshes(){
 const key=selectedBike+'|'+chosenPaint()+'|'+chosenDesign()+'|'+qualityLevel;if(studioParts&&studioKey===key)return studioParts;
 if(studioParts&&gpu)for(const p of studioParts)gl.deleteBuffer(p.mesh.buffer);
 const makeMesh=a=>{
  if(!gpu)return {data:a,count:a.length/10};
  const out=mesh(a),coords=[];
  for(let i=0;i<a.length;i+=10)coords.push(a[i],a[i+1],a[i+2]);
  out.support=new Float32Array(coords);
  return out;
 };
 studioParts=garage.make(selectedBike,chosenPaint(),{rgb,box,roundedBox,mesh:makeMesh,quad,tri,detail:!!gpu&&qualityLevel>0},chosenDesign());studioKey=key;return studioParts;
}
function studioArchitecture(){
 if(studioRoom)return studioRoom;
 const m=[],dark=rgb('#304044'),wall=rgb('#b7b5ad'),trim=rgb('#efede6'),light=rgb('#d8eee9');
 ground(m,-15,15,-15,15,-.012,rgb('#aaa9a3'),7);
 // Recessed graphite display platform and concentric metal trim.
 const point=(r,t)=>[r*Math.cos(t),-.004,r*Math.sin(t)];
 for(let i=0;i<128;i++){
  const a=i*Math.PI/64,b=(i+1)*Math.PI/64;
  tri.call(m,[0,-.004,0],point(1.46,b),point(1.46,a),rgb('#303235'),7);
  for(const [r,R,color] of [[1.46,1.48,'#17191b'],[1.48,1.51,'#f6f6f4'],[1.51,1.55,'#707377'],[1.55,1.56,'#262829']])
   quad(m,point(r,a),point(r,b),point(R,b),point(R,a),rgb(color),7);
 }
 for(const x of [-5.6,5.6])for(const z of [-4.2,4.2]){
  cylinder(m,x,0,z,.22,.43,rgb('#b06543'),.31,18);
  for(let i=0;i<24;i++){
   const t=i*2.4,h=.65+(i%6)*.135,r=.54-i%6*.06;
   const leaf=rgb(['#457242','#75944c','#314f33'][i%3]);
   tri.call(m,[x,.36,z],[x+Math.sin(t)*.11,.58,z-Math.cos(t)*.11],[x+r*Math.cos(t),h,z+r*Math.sin(t)],leaf);
  }
 }
 // Four-sided concrete and glass studio, open sightline around the motorcycle.
 for(const side of [-1,1]){
  box(m,side*8,-.02,0,.18,4.6,16,wall);
  box(m,0,-.02,side*8,16,4.6,.18,wall);
  for(let k=-6;k<=6;k+=3){
   box(m,side*7.8,0,k,.16,4.6,.14,trim,3);
   box(m,k,0,side*7.8,.14,4.6,.16,trim,3);
   box(m,side*7.78,.58,k,.075,3.1,2.67,rgb('#b4d3e6'),8);
   for(const y of [1.35,2.94])box(m,side*7.7,y,k,.1,.045,2.75,trim);
   box(m,side*7.65,0,k+1.45,.54,4.6,.35,trim);
   box(m,k+1.45,0,side*7.65,.35,4.6,.54,trim);
   box(m,k,0,side*7.78,2.67,3.55,.075,rgb('#686964'));
   for(let y=.45;y<3.55;y+=.45)box(m,k,y,side*7.72,2.67,.018,.05,dark);
   box(m,side*7.72,3.94,k,.07,.10,2.4,light,8);
   box(m,k,3.94,side*7.72,2.4,.10,.07,light,8);
  }
  box(m,side*7.65,.11,0,.16,.13,15,trim);
  box(m,0,.11,side*7.65,15,.13,.16,trim);
 }
 box(m,0,6.0,0,16,.10,16,dark);
 for(let x=-6;x<=6;x+=3){box(m,x,4.48,0,.55,.10,13,light,8);box(m,x+.48,4.46,0,.08,.14,13,trim);}
 // Low equipment benches against the walls rather than around the bike.
 for(const side of [-1,1]){box(m,side*6.8,0,3,1.05,.82,2.9,dark,3);box(m,side*6.8,.82,3,1.15,.10,3.0,trim,3);}
 studioRoom=gpu?mesh(m):{data:m,count:m.length/10};return studioRoom;
}
function studioCamera(q){
 const aspect=Math.max(.2,q.w/q.h),model=selectedModel();
 if(studioAngle==='cockpit')return {yaw:0,pitch:.40,cam:[0,1.46,-.63],aspect};
 // Fit a conservative motorcycle envelope for the chosen orbit angle, rather
 // than leaving a wide empty border around the side profile.
 const cy=Math.cos(studioYaw),sy=Math.sin(studioYaw),cp=Math.cos(studioPitch),sp=Math.sin(studioPitch);
 let fit=2.08;const halfX=model.form===3?.62:.56,halfZ=model.form===3?1.27:1.20;
 for(const x of [-halfX,halfX])for(const y of [-.67,.88])for(const z of [-halfZ,halfZ]){
  const xx=x*cy+z*sy,zz=-x*sy+z*cy,yy=y*cp+zz*sp,depth=zz*cp-y*sp;
  fit=Math.max(fit,Math.abs(xx)*1.55/(aspect*.80*(1-2*Math.abs(q.shift||0)))-depth,Math.abs(yy)*1.55/.80-depth);
 }
 const d=fit/studioZoom;
 return {yaw:studioYaw,pitch:studioPitch,cam:[Math.sin(studioYaw)*Math.cos(studioPitch)*d,.67+Math.sin(studioPitch)*d,-Math.cos(studioYaw)*Math.cos(studioPitch)*d],aspect};
}
function studioDraw(){
 if(gpu)scalar(loc.uCrashView,0);
 const now=performance.now();
 const q=garageLayout||{x:0,y:0,w:W,h:H},view=studioCamera(q),parts=studioMeshes(),room=studioArchitecture();
 if(!gpu){softwareStudio(q,view,parts,room);return;}
 scalar(loc.uShowroom,1);scalar(loc.uStudioShift,2*(q.shift||0));scalar(loc.uBikeMode,1);scalar(loc.uNight,0);scalar(loc.uEvening,0);scalar(loc.uStudioLamp,studioLights?1:0);
 scalar(loc.uAspect,view.aspect);gl.uniform2f(loc.uOrbit,Math.cos(view.yaw),Math.sin(view.yaw));gl.uniform3f(loc.uCam,...view.cam);gl.uniform4f(loc.uView,Math.cos(view.pitch),Math.sin(view.pitch),1,0);
 for(const n of ['uWheel','uBikeYaw','uBikeLean','uFork','uBounce','uPart','uCarRoll'])scalar(loc[n],0);
 const viewport=(w,h)=>gl.viewport(Math.round(q.x/W*w),Math.round((H-q.y-q.h)/H*h),Math.max(1,Math.round(q.w/W*w)),Math.max(1,Math.round(q.h/H*h)));
 const reflect=ReflectAvailable();refStatus=reflect?reflectTarget.w+"×"+reflectTarget.h:"off";scalar(loc.uStudioReflect,reflect?1:0);
 if(reflect&&now-lastReflect>=40){lastReflect=now;gl.bindFramebuffer(gl.FRAMEBUFFER,reflectTarget.fb);viewport(reflectTarget.w,reflectTarget.h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);bindMaps(true);scalar(loc.uReflection,1);for(const p of parts)draw(p.mesh);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);viewport(canvas.width,canvas.height);bindMaps(!reflect);scalar(loc.uReflection,0);gl.uniform2f(loc.uResolution,canvas.width,canvas.height);
 draw(room);for(const p of parts)draw(p.mesh);scalar(loc.uShowroom,0);scalar(loc.uBikeMode,0);gl.viewport(0,0,canvas.width,canvas.height);
}
function ReflectAvailable(){return setupReflect()}
let studioRaster=null;
function softwareStudio(q,view,parts,room){
 const g=soft;g.setTransform(ratio,0,0,ratio,0,0);if(room)g.clearRect(0,0,W,H);
 // CPU depth-tested rendering for browsers without WebGL. Cap pixel work
 // independently of display resolution but interpolate normals and lighting.
 const scale=Math.min(1,680/Math.max(q.w,q.h)),w=Math.max(1,Math.round(q.w*scale)),h=Math.max(1,Math.round(q.h*scale));
 if(!studioRaster||studioRaster.w!==w||studioRaster.h!==h){
  const surface=sprite(w,h),ctx=surface.getContext('2d');studioRaster={w,h,surface,ctx,img:ctx.createImageData(w,h),depth:new Float32Array(w*h)};
 }
 const {surface,ctx,img,depth}=studioRaster,pixels=img.data;depth.fill(Infinity);
 if(!room)pixels.fill(0);else  for(let y=0;y<h;y++){const t=y/h,rr=26+Math.round(35*t),gg=38+Math.round(36*t),bb=42+Math.round(38*t);for(let x=0;x<w;x++){const k=(y*w+x)*4;pixels[k]=rr;pixels[k+1]=gg;pixels[k+2]=bb;pixels[k+3]=255;}}
 const cy=Math.cos(view.yaw),sy=Math.sin(view.yaw),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch),f=h*.775;
 let pose=null;
 function vertex(data,i){
  const m=pose,X=data[i],Y=data[i+1],Z=data[i+2];
  const wx=m?m[0]*X+m[4]*Y+m[8]*Z+m[12]:X,wy=m?m[1]*X+m[5]*Y+m[9]*Z+m[13]:Y,wz=m?m[2]*X+m[6]*Y+m[10]*Z+m[14]:Z;
  const mat=data[i+9],x=wx-view.cam[0],y=wy-view.cam[1],z=wz-view.cam[2],xx=x*cy+z*sy,zz=-x*sy+z*cy;
  const nx=data[i+3],ny=data[i+4],nz=data[i+5],vd=Math.hypot(x,y,z)||1;
  const hx=-.43-x/vd,hy=.81-y/vd,hz=-.4-z/vd,hl=Math.hypot(hx,hy,hz)||1;
  const paint=mat===9,metal=mat===3,shine=Math.pow(Math.max(0,(nx*hx+ny*hy+nz*hz)/hl),paint?30:metal?18:7)*(paint?.58:metal?.31:.04);
  let light=.42+.83*Math.max(0,nx*-.43+ny*.81-nz*.4)+.24*Math.max(0,nx*.6+ny*.5+nz*.6);
  if(mat===2)light*=.70;
  if(mat===4)light=data[i+6]>data[i+7]*1.7?1.7:studioLights?1.9:.45;
  if(mat===8)light=1.9;
  if(mat===7)light=.78;
  return {x:xx,y:y*cp+zz*sp,z:zz*cp-y*sp,wx,wz,mat,r:Math.min(255,(data[i+6]*light+shine)*255),g:Math.min(255,(data[i+7]*light+shine)*255),b:Math.min(255,(data[i+8]*light+shine)*255)};
 }
 function mix(a,b,t){const v={mat:a.mat};for(const k of ['x','y','z','wx','wz','r','g','b'])v[k]=a[k]+(b[k]-a[k])*t;return v;}
 function raster(a,b,c){
  const ax=w*(.5+(q.shift||0))+a.x*f/a.z,ay=h*.5-a.y*f/a.z,bx=w*(.5+(q.shift||0))+b.x*f/b.z,by=h*.5-b.y*f/b.z,cx=w*(.5+(q.shift||0))+c.x*f/c.z,cy=h*.5-c.y*f/c.z;
  const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(area)<.0001)return;
  const minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxX=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx))),minY=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxY=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
  if(minX>maxX||minY>maxY)return;
  const ia=1/a.z,ib=1/b.z,ic=1/c.z,inv=1/area,floor=a.mat===7;
  for(let yy=minY;yy<=maxY;yy++)for(let xx=minX;xx<=maxX;xx++){
   const p=((by-cy)*(xx+.5-cx)+(cx-bx)*(yy+.5-cy))*inv;if(p<-.0001||p>1.0001)continue;
   const t=((cy-ay)*(xx+.5-cx)+(ax-cx)*(yy+.5-cy))*inv,u=1-p-t;if(t<-.0001||u<-.0001)continue;
   const z=1/(p*ia+t*ib+u*ic),idx=yy*w+xx;if(z>=depth[idx])continue;depth[idx]=z;
   const A=p*ia*z,B=t*ib*z,C=u*ic*z;let shade=1,beam=0;
   if(floor){const X=a.wx*A+b.wx*B+c.wx*C,Z=a.wz*A+b.wz*B+c.wz*C;
    shade=1-.52*Math.exp(-Math.pow(X/.38,2)-Math.pow(Z/1.05,4));const seam=Math.min(Math.abs(X/2-Math.round(X/2)),Math.abs(Z/2-Math.round(Z/2)));if(seam<.004)shade*=.84;
    if(studioLights&&Z>1&&Z<5)beam=25*Math.exp(-Math.pow(X/(.40+Z*.23),2))*(1-(Z-1)/4);
   }
   const k=idx*4;pixels[k+3]=255;pixels[k]=(a.r*A+b.r*B+c.r*C)*shade+beam;pixels[k+1]=(a.g*A+b.g*B+c.g*C)*shade+beam*.92;pixels[k+2]=(a.b*A+b.b*B+c.b*C)*shade+beam*.70;
  }
 }
 function drawData(data){for(let i=0;i<data.length;i+=30){let p=[vertex(data,i),vertex(data,i+10),vertex(data,i+20)];if(p.every(v=>v.z<.08))continue;
   if(p.some(v=>v.z<.08)){const out=[];for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length],inside=a.z>=.08,next=b.z>=.08;if(inside)out.push(a);if(inside!==next)out.push(mix(a,b,(.08-a.z)/(b.z-a.z)));}p=out;}
   for(let j=1;j<p.length-1;j++)raster(p[0],p[j],p[j+1]);
  }}
 if(room)drawData(room.data);for(const p of parts){pose=p.m;drawData(p.mesh.data)}
 ctx.putImageData(img,0,0);g.imageSmoothingEnabled=true;g.drawImage(surface,q.x,q.y,q.w,q.h);
}
// Screen-relative motion steering. Sensor values stay on the device.
let tiltAuthorized=false,tiltState='off',controlMode='buttons',tiltZero=null,tiltValue=0,tiltAngle=null,tiltTimer=0,tiltRequest=0;
const recenterButton=$('recenter');
try{if(localStorage.getItem('forest-rider-controls')==='tilt')controlMode='tilt';}catch{}
let controlFeedback='';
function saveControlMode(){try{localStorage.setItem('forest-rider-controls',controlMode);}catch{}}
function clearSteering(){drag=null;for(const key of ['arrowleft','arrowright','a','d'])keys[key]=false;steer=0;}
function useButtons(message=''){controlMode='buttons';controlFeedback=message;saveControlMode();clearSteering();stopTilt(message);}
function chooseControls(choice){if(choice==='buttons'){useButtons();return;}controlMode='tilt';controlFeedback='';saveControlMode();clearSteering();tiltUI();return enableTilt();}
function steeringInput(){const dir=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0);if(controlMode==='tilt'&&tiltState==='active')return tiltValue;return drag?clamp((drag.target-playerX)*3,-1,1):dir;}
function screenAngle(){const a=screen.orientation?.angle??window.orientation??(innerWidth>innerHeight?90:0);return ((Number(a)%360)+360)%360;}
function screenRoll(beta,gamma,angle){
  const b=beta*Math.PI/180,g=gamma*Math.PI/180,a=angle*Math.PI/180;
  // Gravity projected onto the screen's rightward axis, including both landscape directions.
  const x=Math.cos(b)*Math.sin(g),y=Math.sin(b);
  return Math.asin(clamp(x*Math.cos(a)+y*Math.sin(a),-1,1))*180/Math.PI;
}
function tiltNotice(message){$('notice').textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',3500);}
function tiltUI(){const active=controlMode==='tilt'&&tiltState==='active',waiting=tiltState==='waiting',selected=controlMode==='tilt';
  recenterButton.classList.toggle('hidden',!active);$('game').dataset.controls=active?'tilt':'buttons';
  const status=controlFeedback||(selected?(active?'Tilt left or right to steer.':waiting?'Waiting for motion access…':'Motion access will be requested on start.'):'Hold arrows or swipe to steer.');
  for(const prefix of ['start','settings']){$(prefix+'Buttons').setAttribute('aria-pressed',String(!selected));$(prefix+'Tilt').setAttribute('aria-pressed',String(selected));$(prefix+'ControlStatus').textContent=status;}
}
function calibrateTilt(){tiltZero=null;tiltAngle=null;tiltValue=0;}
function stopTilt(message){tiltRequest++;clearTimeout(tiltTimer);tiltState='off';tiltAuthorized=false;calibrateTilt();tiltUI();if(message)tiltNotice(message);}
async function enableTilt(){
  if(controlMode!=='tilt'||tiltState!=='off')return;
  const api=window.DeviceOrientationEvent;
  if(!api||!window.isSecureContext){useButtons('Motion sensors unavailable · buttons selected');return;}
  const request=++tiltRequest;tiltState='waiting';calibrateTilt();tiltUI();
  try{if(typeof api.requestPermission==='function'&&(await api.requestPermission())!=='granted')throw Error('permission denied');}
  catch{if(request===tiltRequest)useButtons('Motion permission denied · buttons selected');return;}
  if(request!==tiltRequest)return;
  tiltAuthorized=true;
  if(tiltState==='waiting')tiltTimer=setTimeout(()=>{if(tiltState==='waiting')useButtons('No motion signal · buttons selected');},3500);
}
function readTilt(event){
  if(!tiltAuthorized||tiltState==='off'||document.hidden||!Number.isFinite(event.beta)||!Number.isFinite(event.gamma))return;
  const angle=screenAngle(),roll=screenRoll(event.beta,event.gamma,angle);
  if(tiltState==='waiting'){clearTimeout(tiltTimer);tiltState='active';clearSteering();tiltUI();tiltNotice('Tilt steering on · hold phone level');}
  if(tiltZero===null||angle!==tiltAngle){tiltZero=roll;tiltAngle=angle;tiltValue=0;return;}
  const delta=roll-tiltZero,mag=Math.max(0,Math.abs(delta)-3);
  tiltValue=Math.sign(delta)*clamp(mag/22,0,1);
}
addEventListener('deviceorientation',readTilt);
addEventListener('orientationchange',calibrateTilt);
if(screen.orientation?.addEventListener)screen.orientation.addEventListener('change',calibrateTilt);
for(const prefix of ['start','settings']){$(prefix+'Buttons').onclick=()=>chooseControls('buttons');$(prefix+'Tilt').onclick=()=>chooseControls('tilt');}
recenterButton.onclick=()=>{calibrateTilt();tiltNotice('Hold your phone in the neutral position');};
function tiltIntent(){return tiltState==='active'?tiltValue:0;}
function resize(){
 if(!canvas.clientWidth||!canvas.clientHeight)return;
 const oldW=W,oldH=H;W=canvas.clientWidth;H=canvas.clientHeight;
 const pixelCap=gpu?(mobileDevice?1500000:2100000):(quality?840000:460000);
 ratio=Math.min(devicePixelRatio||1,!gpu?1:mobileDevice?1.35:1.5,Math.sqrt(pixelCap/Math.max(1,W*H)));
 const rw=Math.max(1,Math.round(W*ratio)),rh=Math.max(1,Math.round(H*ratio));
 renderDirty=true;
 if(canvas.width!==rw||canvas.height!==rh){
  canvas.width=rw;canvas.height=rh;
  gl.viewport(0,0,rw,rh);lastReflect=-Infinity;c.setTransform(ratio,0,0,ratio,0,0);
 }
 cockpitRatio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1400000/Math.max(1,W*H)));
 const cw=Math.max(1,Math.round(W*cockpitRatio)),ch=Math.max(1,Math.round(H*cockpitRatio));
 if(cockpit.width!==cw||cockpit.height!==ch){cockpit.width=cw;cockpit.height=ch;}
 c.setTransform(cockpitRatio,0,0,cockpitRatio,0,0);
 if(night&&(oldW!==W||oldH!==H))syncSky();
 if(mode==='garage')layoutGarage();if(pending&&!needsDisplay()&&(!portrait()||allowPortrait))begin();
}

function portrait(){return matchMedia('(pointer:coarse)').matches&&innerHeight>innerWidth;}
function reset(){finishReplay();stopGameOver();gameOverPlayed=false;visualLean=0;visualBounce=0;visualPitch=0;visualPrevSpeed=0;simAccumulator=0;hydroSpawn=0;playerX=0;steer=0;speed=0;travel=0;nitro=100;passed=0;spawn=3.8;crash=0;rideTime=0;topSpeed=0;boostTime=0;crashTime=0;renderDirty=true;oncomingSpawn=1.4;nitroAudioOn=false;lastGear=0;cameraLean=0;cameraPitch=0;cameraHeight=1.66;traffic=[trafficVehicle(0,115,10+region%3,16),trafficVehicle(4,215,3,15)];
 if(region>=3)for(const vehicle of traffic)vehicle.v=18;
}
function begin(){calibrateTilt();pending=false;$('rotate').classList.add('hidden');$('start').classList.add('hidden');$('result').classList.add('hidden');reset();mode='count';lastCue=0;setState();restoreRideScene();countEnd=performance.now()+2700;$('count').classList.remove('hidden');playFx('countdown-full',.68);if(needsDisplay()||document.hidden){pauseRide();displayStatus(true);return}if(!localStorage.getItem('fr-tutorial-seen')){$('tutorial').classList.remove('hidden');$('tutorialSkip').focus({preventScroll:true});}}
$('tutorialSkip').onclick=()=>{$('tutorial').classList.add('hidden');try{localStorage.setItem('fr-tutorial-seen','1')}catch{}};
function fullscreenActive(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
let fullOnly=mobileDevice&&!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
try{
 const saved=localStorage.getItem('fr-fullscreen-only');
 if(saved==='1'||saved==='0')fullOnly=saved==='1';
}catch{}
let wake=null,locking=false;
const riding=()=>mode==='count'||mode==='play';
const needsDisplay=()=>fullOnly&&!fullscreenActive();
async function syncWake(){
 if(!riding()||document.hidden||needsDisplay()){
  const old=wake;wake=null;
  try{await old?.release()}catch{}
  return;
 }
 if(wake||locking||!window.navigator?.wakeLock)return;
 locking=true;
 try{
  const lock=await window.navigator.wakeLock.request('screen');
  wake=lock;
  lock.addEventListener('release',()=>{if(wake===lock)wake=null});
  if(!riding()||document.hidden||needsDisplay())syncWake();
 }catch{}finally{locking=false}
}
function displayStatus(denied=false){
 $('fullOnly').setAttribute('aria-pressed',String(fullOnly));
 $('fullOnlyState').textContent=fullOnly?'On':'Off';
 $('displayHint').hidden=!needsDisplay();
 $('displayHint').textContent=denied?'Fullscreen unavailable. Retry or turn off Fullscreen only in Settings.':'Return to fullscreen to continue your ride.';
 const caption=$('resume').querySelector('span');
 if(caption)caption.textContent=needsDisplay()?'RESUME IN FULLSCREEN':'RESUME';
}
$('fullOnly').onclick=()=>{
 fullOnly=!fullOnly;
 try{localStorage.setItem('fr-fullscreen-only',fullOnly?'1':'0')}catch{}
 displayStatus();
};
function displayChanged(){
 fullscreenUI();displayStatus();
 if(needsDisplay()&&riding())pauseRide();
 syncWake();
 requestAnimationFrame(()=>{resize();renderDirty=true});
}
displayStatus();
function fullscreenUI(){const active=fullscreenActive(),label=active?'Exit fullscreen':'Enter fullscreen';for(const id of ['menuFullscreen','fullscreen']){const button=$(id);button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',label);button.title=label;}$('fullscreenState').textContent=active?'On':'Off';const path=$('menuFullscreen').querySelector('path');if(path)path.setAttribute('d',active?'M3 9h6V3m12 6h-6V3M3 15h6v6m12-6h-6v6':'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6');}
async function landscape(){
 try{if(!fullscreenActive()){const el=document.documentElement,request=el.requestFullscreen||el.webkitRequestFullscreen;if(request)await request.call(el);}}catch{}
 try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape');}catch{}
 fullscreenUI();return fullscreenActive();
}
async function toggleFullscreen(){
 if(fullscreenActive()){try{const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);screen.orientation?.unlock?.();}catch{}}
 else if(!await landscape())tiltNotice('Fullscreen is unavailable in this browser. Try opening Forest Rider in Chrome.');
 fullscreenUI();
}
document.addEventListener('fullscreenchange',displayChanged);document.addEventListener('webkitfullscreenchange',displayChanged);
async function requestStart(){if(pending)return;const displayRequest=landscape();if(controlMode==='tilt')enableTilt();initAudio();say('Ready');if(needsDisplay()){
  pending=true;
  await displayRequest;
  if(!pending)return;
 }
 pending=true;$('start').classList.add('hidden');$('result').classList.add('hidden');if(portrait()){$('rotate').classList.remove('hidden');await displayRequest;if(!portrait()&&pending)begin();}else begin();}
$('startBtn').onclick=requestStart;$('retry').onclick=requestStart;
$('rotateBtn').onclick=async()=>{await landscape();if(!portrait()&&pending)begin();};$('portraitBtn').onclick=()=>{allowPortrait=true;begin();};$('fullscreen').onclick=$('menuFullscreen').onclick=toggleFullscreen;
function setState(){ if(mode!=='over')finishReplay();$('game').dataset.state=mode;renderDirty=true;resetMeter();lastReflect=-Infinity;
 syncWake();
 if(mode==='menu'||mode==='paused'||mode==='settings')quietEffects(); }
function formatTime(t){const sec=Math.floor(Math.max(0,t));return Math.floor(sec/60).toString().padStart(2,'0')+':'+(sec%60).toString().padStart(2,'0');}
function pauseRide(){if(mode!=='play'&&mode!=='count')return;displayStatus();pauseFrom=mode;if(mode==='count')countRemaining=Math.max(0,countEnd-performance.now());mode='paused';setState();release();$('count').classList.add('hidden');$('pauseDistance').textContent=(travel/1000).toFixed(2)+' km';$('pauseTime').textContent=formatTime(rideTime);$('pauseMenu').classList.remove('hidden');$('resume').focus({preventScroll:true});if('speechSynthesis' in window)speechSynthesis.cancel();}
async function resumeRide(){if(mode!=='paused'&&mode!=='confirm')return;
 if(needsDisplay()){
  if(mode==='confirm'){$('exitConfirm').classList.add('hidden');mode='paused';setState();$('pauseMenu').classList.remove('hidden')}
  await landscape();
  if(mode!=='paused'||document.hidden)return;
  if(needsDisplay()){displayStatus(true);return}
 }
 $('pauseMenu').classList.add('hidden');$('settingsMenu').classList.add('hidden');$('exitConfirm').classList.add('hidden');initAudio();calibrateTilt();mode=pauseFrom;setState();if(mode==='count'){countEnd=performance.now()+countRemaining;$('count').classList.remove('hidden');}else say('Ride on');$('pause').focus({preventScroll:true});}
function showExit(){if(mode!=='paused')return;mode='confirm';setState();$('pauseMenu').classList.add('hidden');$('exitConfirm').classList.remove('hidden');$('exitNo').focus({preventScroll:true});}
function home(){pending=false;mode='menu';setState();release();reset();for(const id of ['pauseMenu','settingsMenu','exitConfirm','result','rotate','count'])$(id).classList.add('hidden');$('start').classList.remove('hidden');if('speechSynthesis' in window)speechSynthesis.cancel();$('startBtn').focus({preventScroll:true});}
function openSettings(){if(mode==='over'||mode==='confirm'||mode==='garage')return;settingsFrom=mode;if(mode==='count')countRemaining=Math.max(0,countEnd-performance.now());if(mode==='paused')$('pauseMenu').classList.add('hidden');mode='settings';setState();$('settingsMenu').classList.remove('hidden');$('settingsResume').querySelector('span').textContent=settingsFrom==='menu'?'BACK TO MENU':'CONTINUE RIDE';$('settingsResume').focus({preventScroll:true});}
function closeSettings(continueRide=false){if(mode!=='settings')return;$('settingsMenu').classList.add('hidden');if(settingsFrom==='paused'){mode='paused';setState();$('pauseMenu').classList.remove('hidden');if(continueRide)resumeRide();else $('resume').focus({preventScroll:true});return;}mode=settingsFrom;setState();if(mode==='count'){countEnd=performance.now()+countRemaining;$('count').classList.remove('hidden');}if(riding()&&needsDisplay()){pauseRide();if(continueRide)resumeRide();return}if(mode==='play'&&continueRide)say('Ride on');$('settings').focus({preventScroll:true});}
$('settings').onclick=openSettings;$('pauseSettings').onclick=openSettings;$('settingsClose').onclick=()=>closeSettings(false);$('settingsResume').onclick=()=>closeSettings(true);
$('pause').onclick=()=>{if(mode==='paused')resumeRide();else pauseRide();};
$('resume').onclick=resumeRide;$('exitGame').onclick=showExit;$('exitYes').onclick=home;$('exitNo').onclick=resumeRide;$('resultHome').onclick=home;
addEventListener('resize',resize);addEventListener('orientationchange',resize);
addEventListener('keydown',e=>{if(picker.open)return;if(mode==='garage'&&e.key==='Escape'){e.preventDefault();if(garageFocus)toggleGarageFocus();else closeGarage();return;}if(mode==='garage'){if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&e.target===$('garageStage')){e.preventDefault();studioAdjust(e.key==='ArrowLeft'?-18:e.key==='ArrowRight'?18:0,e.key==='ArrowUp'?-18:e.key==='ArrowDown'?18:0,1);}return;}if(e.key.toLowerCase()==='p'&&!e.repeat){e.preventDefault();if(mode==='paused')resumeRide();else pauseRide();return;}if(e.key==='Escape'&&mode==='settings'){e.preventDefault();closeSettings(false);return;}if(e.key==='Escape'&&mode==='confirm'){e.preventDefault();resumeRide();return;}if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','a','d','s'].includes(e.key))e.preventDefault();keys[e.key.toLowerCase()]=true;});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function release(){calibrateTilt();drag=null;keys={};boostHeld=false;brakeHeld=false;}
addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden){release();finishReplay();if(mode==='play'||mode==='count')pauseRide();quietEffects();syncWake();}else displayChanged();});
addEventListener('pageshow',displayChanged);
canvas.addEventListener('pointerdown',e=>{if(mode!=='play'||(controlMode==='tilt'&&tiltState==='active'))return;drag={id:e.pointerId,x:e.clientX,base:playerX,target:playerX};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id)drag.target=clamp(drag.base+(e.clientX-drag.x)*12/Math.max(W*.65,240),-6.8,6.8);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag&&drag.id===e.pointerId)drag=null});
function hold(id,fn){const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);fn(true)});for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,()=>fn(false));}
hold('left',v=>keys.arrowleft=v);hold('right',v=>keys.arrowright=v);hold('boost',v=>boostHeld=v);hold('brake',v=>brakeHeld=v);
// The ride is scored once at impact. A separate visual clock drives the replay.
const impactRig=window.ForestImpact,gearMeshes=new Map();
let replay=null,viewCrash=null,scrapeSource=null,scrapeBuffer=null;
function gearMesh(name){
 if(gearMeshes.has(name))return gearMeshes.get(name);
 const colors={jacket:'#374552',armor:'#222a34',helmet:'#dde4e7',visor:'#294456',stripe:'#bbef58',suit:'#191f27',glove:'#11161a',boot:'#242526'};
 const a=[],col=rgb(colors[name]),mat=['visor','helmet','armor'].includes(name)?3:0;
 function vertex(i,j){
  const x=i*Math.PI/8,y=j*Math.PI/8;
  const p=[Math.sin(x)*Math.cos(y),Math.cos(x),Math.sin(x)*Math.sin(y)];
  a.push(...p,...p,...col,mat);
 }
 for(let i=0;i<8;i++)for(let j=0;j<16;j++){
  vertex(i,j);vertex(i,j+1);vertex(i+1,j);vertex(i+1,j);vertex(i,j+1);vertex(i+1,j+1);
 }
 const shape=gpu?mesh(a):{data:a};gearMeshes.set(name,shape);return shape;
}
function impactAudio(force){
 if(muted||document.hidden)return;
 playFx(force>.57?'hit-hard':'hit-soft',.32);
 playFx('tire-skid',.13);
 if(!ac?.createBufferSource)return;
 if(!scrapeBuffer){
  scrapeBuffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const samples=scrapeBuffer.getChannelData(0),random=rng(42);
  for(let i=0;i<samples.length;i++)samples[i]=(random()*2-1)*(.4+.6*Math.sin(i*.005)**2);
 }
 const node=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
 node.buffer=scrapeBuffer;filter.type='bandpass';filter.frequency.value=2300;filter.Q.value=2;
 const when=ac.currentTime+.62;
 gain.gain.setValueAtTime(.09*force,when);gain.gain.exponentialRampToValueAtTime(.001,when+1);
 node.connect(filter);filter.connect(gain);gain.connect(ac.destination);
 node.onended=()=>{node.disconnect();filter.disconnect();gain.disconnect();if(scrapeSource===node)scrapeSource=null};
 scrapeSource=node;node.start(when);
}
function finishReplay(){
 if(!replay)return;
 replay=null;viewCrash=null;renderDirty=true;
 $('game').classList.remove('replaying');$('skipCrash').hidden=true;
 if(scrapeSource){scrapeSource.stop();scrapeSource=null}
 for(const k of ['hit-hard','hit-soft','tire-skid'])for(const voice of effectPool.get(k)?.voices||[])voice.pause();
 if(mode==='over')$('retry').focus({preventScroll:true});
}
$('skipCrash').onclick=finishReplay;
function startReplay(reason,other){
 if(replay)finishReplay();
 const edge=!other,relative=Math.abs(speed/3.6-(other?.v||0));
 const side=edge?-Math.sign(playerX||steer||1):Math.sign(playerX-other.x||-steer||1);
 const force=clamp((relative*(edge?.72:other.oncoming?1.25:1)+Math.abs(steer)*6)/49,.21,1);
 const otherMass=other?(isMoto(other.type)?240:other.type===3||other.type===6?7500:1500):0;
  const impact=other&&bridgeSystem?bridgeSystem.resolveImpact({playerSpeed:speed/3.6,otherSpeed:other.v,otherMass,side,headOn:!!other.oncoming}):null;
  replay={speed,force,side,reason,relative,other,impact,origin:playerX,offset:0,elapsed:0,started:false,
  distance:Math.min(22,(speed/3.6)*(.21+.24*force)),slow:speed>=120,
  kind:edge?'edge':other.oncoming?'head-on':Math.abs(other.x-playerX)>.7?'side':'rear'};
 $('game').classList.add('replaying');$('skipCrash').hidden=false;
 $('tutorial').classList.add('hidden');
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)finishReplay();
}
function crashPose(r,t){
 const {force,side:s,origin}=r,{smooth}=impactRig;
 const slide=1-(1-Math.min(1,t/2.12))**2,split=smooth(t/.69);
 const parts=studioMeshes(),bike=impactRig.bikePose(parts,t,s,force),rider=impactRig.riderPose(t,s,force);
 const x=clamp(origin+s*split*(.35+.62*force),-5.28,5.28);
 const bx=clamp(x-s*.79*split,-4.9,4.9),rx=clamp(x+s*1.18*split,-4.86,4.86);
 const bz=3.7,rz=bz-.19+split*(Math.abs(origin)>2?.92:-.55);
 const items=parts.map((part,i)=>({mesh:part.mesh,m:bike.matrices[i]}));
 for(const {m} of items){m[12]+=bx;m[14]+=bz}
 for(const {m,color} of rider.shapes){m[12]+=rx;m[14]+=rz;items.push({mesh:gearMesh(color),m})}
 const focus=(bx+rx)/2,z=(bz+rz)/2,shake=force*Math.exp(-9*t);
 const sweep=smooth(t/1.6),distance=Math.max(3.55,3.1*H/W);
 const angle=(Math.abs(origin)>2?-Math.sign(focus):-s)*(.28+.72*sweep)*(gpu?1:.35);
 const camX=clamp(focus+distance*Math.sin(angle),-5.35,5.35);
 const camZ=!gpu?0:z-Math.sqrt(Math.max(1,distance**2-(camX-focus)**2));
 const height=1.48-.59*sweep+.11*shake*Math.sin(91*t);
 const pitch=Math.atan2(height-(.96-.61*split),distance)+.04*shake*Math.cos(71*t);
 const yaw=Math.atan2(camX-focus,z-camZ);
 return {cam:[camX,height,camZ],height,yaw,pitch,lean:0,items,t,bx,bz,rx,rz,slide,
  scraping:t>.57&&bike.air<.025&&t<2,light:t<1.4?(.45+.55*Math.cos(43*t)):0};
}
function advanceReplay(dt){
 const r=replay;
 if(!r.started){impactAudio(r.force);r.started=true}
 r.elapsed+=Math.min(.1,dt);
 const t=r.elapsed-(r.slow?.48*Math.min(.72,r.elapsed):0);
 if(t>=2.32){finishReplay();return}
 viewCrash=crashPose(r,t);r.offset=r.distance*viewCrash.slide-3.7;
}
function drawImpact(){
 const v=viewCrash;
 if(!gpu){
  softwareStudio({x:0,y:0,w:W,h:H},v,v.items,null);
  return;
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 draw(shadowMeshes[2],v.bx,0,v.bz);draw(shadowMeshes[2],v.rx,0,v.rz);
 gl.depthMask(true);gl.disable(gl.BLEND);
  scalar(loc.uRig,1);scalar(loc.uFlash,v.light);
 for(const item of v.items){gl.uniformMatrix4fv(loc.uPose,false,item.m);draw(item.mesh)}
 scalar(loc.uRig,0);
}
function projectImpact(x,y,z){
 const {cam,pitch,yaw}=viewCrash;
 x-=cam[0];y-=cam[1];z-=cam[2];
 const xx=x*Math.cos(yaw)+z*Math.sin(yaw),zz=z*Math.cos(yaw)-x*Math.sin(yaw);
 const f=H*.775/Math.max(.09,zz*Math.cos(pitch)-y*Math.sin(pitch));
 return [W*.5+xx*f,H*.5-(y*Math.cos(pitch)+zz*Math.sin(pitch))*f];
}
function impactOverlay(){
 const {t,bx,bz,rx,rz,scraping,light,items}=viewCrash;
 const {side,force,distance}=replay;
 c.setTransform(cockpitRatio,0,0,cockpitRatio,0,0);c.clearRect(0,0,W,H);
 c.save();c.lineCap='round';
 const length=Math.min(2.6,distance*viewCrash.slide);
 for(const dx of [0,.075]){
  const a=projectImpact(bx+dx,.025,bz-1.12),b=projectImpact(bx+dx-side*.38,.025,bz-1.12-length);
  path([a,b],dx?'#e3dbbb55':'#191b1c96',dx?1.3:3.7);
 }
 if(!gpu)for(const [x,z] of [[bx,bz],[rx,rz]]){
  const [px,py]=projectImpact(x,.01,z);
  softHalo(px,py,H*.19,H*.031,'#12151672','#12151638');
 }
 if(light>0)for(const end of [-1,1]){
  const p=impactRig.at(items[0].m,0,.86,end*.85);
  const [x,y]=projectImpact(...p);c.globalAlpha=light;
  glowAt(x,y,H*.08,end===1?'#f4f6e46a':'#ff422277',end===1?'#ffffee':'#fe5235');
 }
 c.globalAlpha=1;
 for(let i=0;i<40;i++){
  const p=particles[i],u=(t+i*.127)% .54;
  if(i<10&&t<1.12){
   const [x,y]=projectImpact(bx+p.dx*t*.9,.035+Math.abs(Math.sin(9*t))*(1.12-t)*.43,bz-t*(1+p.dy));
   c.fillStyle=i%3?'#23282c':'#a3a9a9';c.fillRect(x,y,3,2);
  }
  if(i<9&&t<2){
   const [x,y]=projectImpact(bx+p.dx*.32,.06+u*.72,bz-.3-u*2.3);
   c.globalAlpha=.38*(1-u/.54)*(1-t/2);softHalo(x,y,H*(.04+u*.21),H*(.03+u*.17),region===1?'#e0bc89aa':'#d6ddde88','#adb5bb48');
  }
  if(!scraping||u>.32)continue;
  const spark=a=>projectImpact(bx+side*.23+p.dx*a,.03+a*(.32-a)*(1+i%5)*force,bz-.32-a*(2+i%6));
  c.globalAlpha=(1-u/.32)*(1-t/2.2);path([spark(u),spark(u+.023)],i%3?'#ffae40':'#fff6bf',1.7);
 }
 c.restore();
}
function renderReplay(){
 const before=travel,original=traffic,r=replay;
 try{
  travel+=r.offset;
  traffic=original.map(o=>{
    const result={...o,z:o.z+(o.v||0)*viewCrash.t-r.offset};
    if(o===r.other&&r.impact){
      const t=Math.max(0,viewCrash.t),ease=1-Math.exp(-4*t),slide=Math.min(1,t/1.7);
      result.x=clamp(o.x+r.impact.lateral*slide,-4.95,4.95);
      result.z=Math.max(3.2,result.z+r.impact.vehicleDelta*slide*(o.oncoming?-1:1));
      result.impactVictim=true;
      result.yaw=(o.yaw||0)+r.impact.yaw*ease;
      result.lean=(o.lean||0)+(r.impact.fall?r.impact.lean*Math.min(1,t*2):r.impact.lean*Math.exp(-t*2));
      result.braking=true;
    }else if(r.other&&Math.abs(o.z-r.other.z)<23&&viewCrash.t<1.6){
      // Localized emergency braking during the short crash replay.
      result.braking=true;
      result.z-=Math.min(2,viewCrash.t*viewCrash.t*1.8);
    }
    return result;
  }).filter(o=>o.impactVictim||o.z>4.67+vehicleSize(o.type)[1]/2);
  scene();drawImpact();impactOverlay();
 }finally{travel=before;traffic=original}
}
function end(reason='Traffic collision',other=null){if(mode!=='play')return;startReplay(reason,other);mode='over';setState();crash=1;crashTime=performance.now();speed=0;release();updateAudio();renderDirty=true;const km=travel/1000,record=km>best,score=Math.floor(travel)+passed*100,xp=Math.floor(score/10);if(record)best=km;missionDistance+=km;missionNitro+=boostTime;const missionBonus=missions.reduce((sum,m)=>sum+(m.id==='distance'&&missionDistance>=m.goal?m.reward:m.id==='near'&&nearMisses>=m.goal?m.reward:m.id==='nitro'&&missionNitro>=m.goal?m.reward:0),0);totalXP+=xp+missionBonus;saveMissions();try{localStorage.setItem('roadline-best',best);localStorage.setItem('roadline-xp',totalXP)}catch{}
$('resultLabel').textContent='RIDE ENDED';$('resultText').textContent=reason;$('finalScore').textContent=score.toLocaleString();$('earnedReward').textContent='+'+xp.toLocaleString()+' XP';$('totalReward').textContent=totalXP.toLocaleString()+' XP total';$('statDistance').textContent=km.toFixed(2)+' km';$('statPassed').textContent=passed;$('statDuration').textContent=formatTime(rideTime);$('statSpeed').textContent=Math.round(topSpeed)+' km/h';$('statNitro').textContent=boostTime.toFixed(1)+' s';$('statBest').textContent=best.toFixed(2)+' km';$('resultHighlight').textContent=record?'✦ New personal best distance!':passed>0?'✦ '+passed+' successful overtakes':'✦ Top speed '+Math.round(topSpeed)+' km/h';$('result').classList.remove('hidden');playGameOver();$(replay?'skipCrash':'retry').focus({preventScroll:true});release();}
function update(dt,t){if(mode==='settings')return;if(mode==='count'){let n=Math.min(3,Math.ceil((countEnd-t)/900));$('count').textContent=n>0?n:'GO';if(n!==lastCue&&n>0){lastCue=n;say(String(n));}if(t>=countEnd){mode='play';setState();$('count').classList.add('hidden');say('Go!');}return;}if(mode!=='play')return;
const intent=steeringInput();steer+=(intent-steer)*Math.min(1,dt*9);const prevX=playerX;playerX+=steer*dt*(5.4+speed*.017)*(.85+selectedModel().hand/600);if(Math.max(Math.abs(prevX),Math.abs(playerX))+bikeRadius()>=6){playerX=Math.sign(playerX)*(6-bikeRadius());
 const edge=routeSection(travel);
 end(edge.kind==='tunnel'?'Tunnel wall collision':edge.kind==='bridge'?'Bridge guardrail collision':isHydro(edge)?'Barrier collision':'Road edge collision');return;}
const boost=(keys[' ']||boostHeld)&&nitro>0,brake=keys.s||keys.arrowdown||brakeHeld;if(boost&&!nitroAudioOn)nitroAudioOn=true;if(boost)loopFx('nitro-loop',true,.08,1);else if(nitroAudioOn){loopFx('nitro-loop',false);nitroAudioOn=false;}nitro=clamp(nitro+dt*(boost?-22:4),0,100);const target=brake?42:boost?selectedModel().top:selectedModel().top*.68;speed+=(target-speed)*Math.min(1,dt*(brake?2.6:.6+selectedModel().acc*.0025));speed-=grade()*25*dt;const delta=speed/3.6*dt;travel+=delta;rideTime+=dt;const difficulty=clamp((rideTime-35)/240,0,1);topSpeed=Math.max(topSpeed,speed);if(boost)boostTime+=dt;const currentGear=Math.min(6,Math.max(1,Math.floor(speed/31)+1));if(lastGear&&currentGear!==lastGear)playFx(currentGear>lastGear?'gear-up':'gear-down',.44);lastGear=currentGear;
for(const car of traffic){
 driveTraffic(car,dt);
 const carPrevX=car.x,prev=car.z;car.z+=(car.v-speed/3.6)*dt;car.roll=(car.roll||0)+Math.abs(car.v)*dt;
 if(car.laneTarget!==undefined){if(!car.laneStarted&&car.z<100&&car.z>55&&!bridgeSystem?.at(region,routePhase(travel+car.z))&&laneClear(car)){car.laneStarted=true;car.indicator=Math.sign(car.laneTarget-car.x);car.signalTime=0;car.changeTime=0;car.changeStart=car.x;}if(car.laneStarted){car.signalTime+=dt;if(car.signalTime>1.0&&(car.changeTime>0||laneClear(car))){car.changeTime+=dt;const t=clamp(car.changeTime/(car.type===6?4.5:car.type===3?4:3),0,1),ease=t*t*(3-2*t);car.x=car.changeStart+(car.laneTarget-car.changeStart)*ease;if(t>=1){car.x=car.laneTarget;delete car.laneTarget;delete car.indicator;}}}}
 const lateralSpeed=(car.x-carPrevX)/Math.max(dt,.001),yawTarget=-Math.atan2(lateralSpeed,Math.max(8,car.v))*.95;car.yaw=(car.yaw||0)+(yawTarget-(car.yaw||0))*Math.min(1,dt*9);const leanTarget=-car.yaw*(isMoto(car.type)?1.65:.29);car.lean=(car.lean||0)+(leanTarget-(car.lean||0))*Math.min(1,dt*7);
 if(prev>0&&car.z<=0){passed++;if(Math.abs(car.x-playerX)<1.35)nearMisses++;if(car.oncoming)playFx(car.type===3||car.type===6||car.type===7?'traffic-truck':'traffic-car',.62);}const [width,length]=vehicleSize(car.type);
 if(sweptHit(prevX-carPrevX,playerX-car.x,prev,car.z,0,width*.5+bikeRadius(),length*.5+.82)){end('Traffic collision',car);return;}}
if(travel>=5000){oncomingSpawn-=dt;if(oncomingSpawn<=0){oncomingSpawn=4.4+Math.random()*1.4-difficulty*1.2;const z=220+Math.random()*24;if(!traffic.some(v=>v.oncoming&&v.z>z-60&&v.z<z+60)){const fleet=[0,1,2,3,4,6,7,8,10,11,12,13,14],type=fleet[Math.floor(Math.random()*fleet.length)];traffic.push({x:-4,z,type,v:-(9+Math.random()*5),oncoming:true,yaw:0,lean:0});}}}
traffic=traffic.filter(o=>o.z>-35&&o.z<320);spawn-=dt;
if(spawn<=0){
 spawn=3.6+Math.random()*1.6-difficulty*1.4;
 const x=[0,4][Math.floor(Math.random()*2)],z=region>=3?226:185;
 // A shared cruise speed keeps the reserved gaps stable even under braking.
 if(region>=3){
  if(traffic.some(o=>Math.abs(o.z-z)<(o.x===x?55:30)))return;
const fleet=trafficStyle===1?[3,3,6,6,4,13,14,0,1]:trafficStyle===2?[10,11,12,0,1,2]:region===3?[0,1,2,3,4,6,7,7,9,10,11,12,13,14]:[0,1,2,3,6,8,8,8,10,11,12,13,14];
  const type=isHydro(routeSection(travel+z))?[3,1,6,8,0,4][hydroSpawn++%6]:fleet[Math.floor(Math.random()*fleet.length)];
  traffic.push(trafficVehicle(x,z,type,region===3?18+1.6*Math.sin(rideTime*.19):18,difficulty));
}else if(!traffic.some(o=>!o.oncoming&&o.z>143)){const fleet=trafficStyle===1?[3,3,6,6,4,13,14,0,1]:trafficStyle===2?[10,11,12,0,1,2]:[0,1,2,3,4,5,6,7,10,11,12,13,14];traffic.push(trafficVehicle(x,z,fleet[Math.floor(Math.random()*fleet.length)],x<0?16:x>0?20:23,difficulty));}
}}
const referenceBikes=new Image(),showroomPhotos=[new Image(),new Image(),new Image()];
function loadGallery(){
 for(const [img,file] of [[referenceBikes,'bikes.webp'],[showroomPhotos[2],'showroom-3.webp']]){
  if(img.src)continue;
  img.onload=async()=>{
   try{await img.decode?.()}catch{}
   for(const photo of document.querySelectorAll('.bike-photo[data-photo]')){
    if(photo.dataset.photo===file)photo.style.backgroundImage='url('+file+')';
   }
   renderDirty=true;
  };
  img.src=file;
 }
}
$('viewBike').onclick=()=>{if(garageView==='live'){garageView='showroom';studioPointers.clear();garageStageUI();}else setStudioAngle('orbit');renderDirty=true};
function riderGarageDraw(){
 const q=garageLayout||{x:0,y:0,w:W,h:H},oldW=W,oldH=H,photo=selectedBike<8?referenceBikes:showroomPhotos[Math.floor(selectedBike/4)];
 c.save();c.translate(q.x,q.y);c.fillStyle='#182225';c.fillRect(0,0,q.w,q.h);
 try{
  W=q.w*(1+2*(q.shift||0));H=q.h;
  if(garageView==='showroom'&&photo.naturalWidth){
   const w=photo.naturalWidth/2,h=photo.naturalHeight/(selectedBike<8?4:2),scale=Math.min(W/w,H/h);
   c.drawImage(photo,selectedBike%2*w+2,(selectedBike<8?Math.floor(selectedBike/2):Math.floor(selectedBike/2)%2)*h+2,w-4,h-4,(W-w*scale)/2,(H-h*scale)/2,w*scale,h*scale);
  }else if(cockpitReady)photographicCockpit(true);
 }finally{W=oldW;H=oldH;c.restore()}
}
function rideCamera(){
 const now=performance.now(),dt=Math.min(.05,Math.max(.001,(now-(rideCamera.last||now))/1000));rideCamera.last=now;
 const impact=mode==='over'?Math.max(0,1-(now-crashTime)/500):0;
 const pace=clamp(speed/175,0,1),targetLean=visualLean*.12+steer*.055+Math.sin(now*.045)*.025*impact;
 const targetPitch=.054-grade()*.87+visualPitch+pace*.012+visualBounce*.003;
 cameraLean+=(targetLean-cameraLean)*Math.min(1,dt*10);
 cameraPitch+=(targetPitch-cameraPitch)*Math.min(1,dt*8);
 cameraHeight+=(1.66+pace*.045+visualBounce*.012-cameraHeight)*Math.min(1,dt*7);
 cameraSide+=(steer*.055-cameraSide)*Math.min(1,dt*9);
 return {lean:cameraLean,pitch:cameraPitch,height:cameraHeight,side:cameraSide};
}
function scene(){
 visibleTraffic.length=0;
 for(const car of traffic){
  if(car.z<=-10||car.z>=235)continue;
  if(gpu&&!viewCrash&&car.z>14){
   const [x,,z]=routePoint(car.x,0,car.z);
   if(z<-6||Math.abs(x-playerX)>Math.max(0,z)*W/H*.78+10)continue;
  }
  visibleTraffic.push(car);
 }
 if(visibleTraffic.length>24){visibleTraffic.sort((a,b)=>a.z-b.z);visibleTraffic.length=24}
 if(gpu&&!texMaps)texMaps=maps();if(mode==='garage'){if(garageView==='live')studioDraw();return;}if(!gpu){softwareScene();return;}scalar(loc.uShowroom,0);scalar(loc.uBikeMode,0);uploadRoad();scalar(loc.uRoute,routePhase(travel));const {lean,pitch,height}=viewCrash||rideCamera();scalar(loc.uCrashView,viewCrash?1:0);if(viewCrash)gl.uniform2f(loc.uOrbit,Math.cos(viewCrash.yaw),Math.sin(viewCrash.yaw));scalar(loc.uNight,night?1:0);scalar(loc.uEvening,evening?1:0);scalar(loc.uTravel,routePhase(travel));scalar(loc.uLampTravel,travel%LAMP_SPACE);gl.uniform4fv(loc['uCarLights[0]'],vehicleLightData());scalar(loc.uAspect,Math.max(.3,W/H));gl.uniform4f(loc.uView,Math.cos(pitch),Math.sin(pitch),Math.cos(lean),Math.sin(lean));gl.uniform3f(loc.uCam,...(viewCrash?.cam||[playerX,height,0]));const base=Math.floor(travel/TILE),offset=travel%TILE;
const reflected=mode==='play'&&!inTunnel(travel)&&setupReflect();
const now=performance.now();
refStatus=reflected?reflectTarget.w+'×'+reflectTarget.h:reflectionFailed?'fallback':'off';
if(reflected&&now-lastReflect>=1000/25){lastReflect=now;gl.bindFramebuffer(gl.FRAMEBUFFER,reflectTarget.fb);gl.viewport(0,0,reflectTarget.w,reflectTarget.h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);scalar(loc.uReflection,1);scalar(loc.uQuality,0);gl.uniform2f(loc.uResolution,reflectTarget.w,reflectTarget.h);bindMaps(true);for(const car of visibleTraffic)if(car.z>-10&&car.z<235)drawTraffic(car);for(let j=0;j<=1;j++){const section=routeSection((base+j)*TILE),z=j*TILE-offset;drawTrees(terrainFor(base+j),z);
 if(section.kind==='crest'||(section.kind==='shore'&&routePhase((base+j)*TILE)===1440)){
  scalar(loc.uReflection,2);draw(terrainFor(base+j),0,0,z);scalar(loc.uReflection,1);
 }
 if(section.kind==='tunnel')draw(structures.tunnel,0,0,z);else if(lightsOn())draw(streetLamps[1],0,0,z);}}
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);scalar(loc.uReflection,0);scalar(loc.uQuality,qualityLevel>0?1:0);scalar(loc.uPlanarReady,reflected?1:0);gl.uniform2f(loc.uResolution,canvas.width,canvas.height);bindMaps(!reflected);for(let j=offset<9?-1:0;j<=2;j++){const idx=base+j,section=routeSection(idx*TILE),z=j*TILE-offset,t=terrainFor(idx);draw(t,0,0,z);drawTrees(t,z);if(section.kind==='tunnel'){draw(structures.tunnel,0,0,z);if(routePhase(idx*TILE)===section.start)draw(structures.portal,0,0,z);if(routePhase((idx+1)*TILE)===section.end)draw(structures.portal,0,0,z+TILE);}else{draw(streetLamps[lightsOn()?1:0],0,0,z);if(section.kind==='bridge'&&region!==3)draw(structures.bridge,0,0,z);}}if(qualityLevel)drawContactShadows();for(const car of visibleTraffic)if(car.z>-10&&car.z<235)drawTraffic(car);}
const sceneryCache={trees:[],sky:{},road:null,vehicles:[]};
function sprite(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a;}
function rng(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function treeSprite(variant){const a=sprite(280,500),g=a.getContext('2d'),r=rng(281+variant*179),cx=140,bottom=495;
const bark=g.createLinearGradient(130,0,153,0);bark.addColorStop(0,'#25291e');bark.addColorStop(.45,'#6f6248');bark.addColorStop(1,'#2e3025');
g.fillStyle=bark;g.beginPath();g.moveTo(cx-10,bottom);g.lineTo(cx-2,38);g.lineTo(cx+3,38);g.lineTo(cx+9,bottom);g.closePath();g.fill();
for(let tier=0;tier<24;tier++){const y=400-tier*15,extent=(107-tier*4.05)*(0.82+r()*.35);for(const side of [-1,1]){const tipX=cx+side*extent,tipY=y+(10+r()*22);g.strokeStyle='#373d2d';g.lineWidth=Math.max(1,4-tier*.12);g.beginPath();g.moveTo(cx,y);g.quadraticCurveTo(cx+side*extent*.6,y-19,tipX,tipY);g.stroke();for(let j=0;j<65;j++){const f=r(),x=cx+side*extent*f+(r()-.5)*16,yy=y-14*Math.sin(f*Math.PI)+f*(tipY-y)+(r()-.5)*(33-tier*.6),len=(4+r()*17)*(1-tier*.022);g.strokeStyle=['#142b21','#203c2a','#314e32','#456344','#60794c'][Math.floor(r()*5)];g.lineWidth=.8+r()*2;g.beginPath();g.moveTo(x,yy);g.lineTo(x+(r()-.5)*len*2,yy-len);g.stroke();g.fillStyle=['#243e2b','#304c33','#405d36'][Math.floor(r()*3)];g.globalAlpha=.45;g.fillRect(x,yy,1.5+r()*2,1+r()*3);g.globalAlpha=1;}}}
return a;}
function winterPineSprite(variant,night){
 const key='winterPine'+variant+night;if(sceneryCache[key])return sceneryCache[key];
 const a=sprite(300,520),g=a.getContext('2d'),r=rng(921+variant*51),cx=150;
 g.fillStyle=night?'#574d4a':'#776052';
 g.beginPath();g.moveTo(cx-8,510);g.lineTo(cx-2,29);g.lineTo(cx+4,29);g.lineTo(cx+8,510);g.closePath();g.fill();
 for(let tier=0;tier<24;tier++){
  const y=437-tier*17,extent=(127-tier*4.85)*(.83+r()*.27);
  for(const side of [-1,1]){
   for(let j=0;j<93;j++){
    const f=r(),px=cx+side*extent*f+(r()-.5)*11,py=y-18*Math.sin(f*Math.PI)+f*18+(r()-.5)*(23-tier*.37);
    const len=(7+r()*15)*(1-tier*.022);
    g.strokeStyle=(night?['#1e3036','#344b50','#456069']:['#203a30','#2e4c3c','#496759','#68816c'])[Math.floor(r()*3.99)% (night?3:4)];
    g.lineWidth=.6+r()*2;g.beginPath();g.moveTo(px,py);g.lineTo(px+(r()-.5)*len*1.6,py-len);g.stroke();
   }
   // Irregular overlapping clumps create a softer, natural snow edge.
   for(let j=0;j<37;j++){
    const f=j/36,px=cx+side*extent*f,py=y-18*Math.sin(f*Math.PI)+f*14-7+(r()-.5)*6;
    const rx=4+r()*9*(1-tier*.025),ry=2+r()*6*(1-tier*.02);
    g.fillStyle=night?'#8fa5bb':'#b8cad7';g.beginPath();g.ellipse(px,py+3,rx,ry,side*.13,0,6.283);g.fill();
    g.fillStyle=night?['#a6b9ca','#c1cfe0'][j%2]:['#fafdff','#e3edf5','#ffffff'][j%3];
    g.beginPath();g.ellipse(px,py,rx*.93,ry*.85,side*.13,0,6.283);g.fill();
   }
  }
 }
 sceneryCache[key]=a;return a;
}
function winterGrain(){
 if(sceneryCache.snowGrain)return sceneryCache.snowGrain;
 const a=sprite(384,384),g=a.getContext('2d'),r=rng(421),img=g.createImageData(384,384);
 for(let y=0;y<384;y++)for(let x=0;x<384;x++){
  const v=Math.max(0,Math.min(255,128+(r()-.5)*148+22*Math.sin(x*.083+Math.sin(y*.047)*2)+12*Math.sin(y*.1-x*.13)));
  const i=(y*384+x)*4;img.data[i]=v;img.data[i+1]=v;img.data[i+2]=v;img.data[i+3]=255;
 }
 g.putImageData(img,0,0);sceneryCache.snowGrain=a;return a;
}
function distantScenery(g,night,dusk,r){
 const pick=(day,evening,late)=>night?late:dusk?evening:day;
 const shape=(points,color)=>{g.fillStyle=color;g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill()};
 if(region===3||region===2||region===0){
  // Layered irregular peaks; individual ridge faces and snow gullies.
  for(const side of [-1,1])for(let i=0;i<5;i++){
   const center=36+i*64+(r()-.5)*28,w=48+r()*53,h=44+r()*77,base=364-i*3;
   const x=v=>side<0?v:1024-v;
   const apex=[x(center),base-h],left=[x(center-w),base],right=[x(center+w),base];
   const rock=pick('#a5b7bd','#8c8ca8','#3a4e67'),shadow=pick('#8198a6','#77798f','#304158');
   const snow=pick('#ecf3f4','#e9bdb4','#657991');
   shape([left,[x(center-w*.48),base-h*.55],apex,[x(center+w*.35),base-h*.52],right],rock);
   shape([apex,[x(center+w*.12),base-h*.42],right,[x(center+w*.35),base-h*.52]],shadow);
   if(region===3){
    shape([apex,[x(center-w*.48),base-h*.55],[x(center-w*.06),base-h*.65],[x(center-w*.11),base-h*.31],[x(center+.09*w),base-h*.48],[x(center+.23*w),base-h*.35],[x(center+.35*w),base-h*.52]],snow);
   }
  }
  // Pine ridges and distant cottages; leave central approach unobstructed.
  for(const side of [-1,1])for(let i=0;i<43;i++){
   const x0=r()*351,x=side<0?x0:1024-x0,y=345+r()*35,h=6+r()*17;
   if(region!==3||i%3===0)shape([[x-h*.29,y],[x-h*.16,y-h*.39],[x-h*.2,y-h*.39],[x,y-h],[x+h*.2,y-h*.39],[x+h*.13,y-h*.39],[x+h*.30,y]],pick('#667f78','#776f70','#263d4b'));
   if(region===2&&i%8===0){
    g.fillStyle=pick('#c4b8a0','#a68b88','#435164');g.fillRect(x,y-13,14,12);
    shape([[x-2,y-13],[x+7,y-20],[x+16,y-13]],pick('#a06b57','#86635f','#374350'));
   }
  }
 }
 if(region===1){
  for(const side of [-1,1])for(let i=0;i<4;i++){
   const base=370,x=side<0?i*83+18:1006-i*83,w=60+r()*36,h=26+r()*53;
   shape([[x-w,base],[x-w*.72,base-h*.7],[x-w*.37,base-h],[x+w*.31,base-h*.96],[x+w*.56,base-h*.53],[x+w,base]],pick('#bc7956','#aa645d','#4e3747'));
   shape([[x-w*.72,base-h*.7],[x+w*.56,base-h*.53],[x+w,base],[x+w*.31,base-h*.96]],pick('#9f5f43','#8e5253','#3d303d'));
  }
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=side<0?70+i*84:954-i*84,y=354-i*9;
   g.strokeStyle=pick('#9b807a','#785b65','#536176');g.lineWidth=1.8;g.beginPath();g.moveTo(x,y+24);g.lineTo(x,y-13);g.stroke();
   for(let j=0;j<3;j++){const a=j*2.094+variantAngle(i);g.beginPath();g.moveTo(x,y-13);g.lineTo(x+Math.cos(a)*12,y-13+Math.sin(a)*12);g.stroke()}
  }
 }
}
// A waterfront horizon, not a billboard of towers across the driving direction.
// All tall silhouettes are confined to the outer thirds of the shared sky.
function cityHorizon(g,night,dusk,r){
 const pick=(day,evening,late)=>night?late:dusk?evening:day;
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const shape=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill()};
 // Open, misty river horizon: low contours fade down into the clear centre.
 for(let layer=0;layer<2;layer++){
  const base=372+layer*5;
  const points=[[0,384]];
  for(let x=0;x<=1024;x+=8){
   const edge=Math.min(1,Math.abs(x-512)/250);
   points.push([x,base-edge*(7+layer*3+5*Math.sin(x*.024+layer)+3*Math.sin(x*.061))]);
  }
  points.push([1024,384]);
  shape(points,layer?pick('#9caba2','#b29890','#364c59'):pick('#bbc6bf','#c8aaa2','#455666'));
 }
 // Broken waterfront districts, mirrored in layout but not in building shape.
 for(const side of [-1,1]){
  const xAt=(x,w=0)=>side<0?x:1024-x-w;
  for(let layer=0;layer<3;layer++)for(let x=0;x<303;){
   const w=Math.min(22+Math.floor(r()*38),303-x);
   const taper=Math.max(.15,1-x/335);
   const h=17+(36+r()*105)*taper*(1-layer*.12),y=369-h+layer*3;
   const ink=[pick('#b7b8b1','#b5a0a0','#38495e'),pick('#899b9d','#8b8792','#283b50'),pick('#697d82','#726f7a','#1c2e40')][layer];
   const xx=xAt(x,w);
   // gaps between blocks prevent a continuous wall
   if(w>12&&r()>.18){
    rect(xx,y,w,384-y,ink);
    rect(xx+w*.22,y-4,w*.56,5,ink);
    for(let j=y+7;j<369;j+=9)for(let k=xx+4;k<xx+w-4;k+=7)
     rect(k,j,3,4,(night||dusk)&&r()<(night?.27:.16)?'#ffcd8b':'#43596055');
   }
   x+=w+8+Math.floor(r()*18);
  }
  // Low ghat steps, riverside tree canopies and small ferry shelters.
  for(let i=0;i<5;i++){
   const x=35+i*47,w=27+r()*14,xx=xAt(x,w),y=365+r()*5;
   rect(xx,y,w,384-y,pick('#b6a68e','#a18b83','#48545a'));
   for(let j=0;j<3;j++)rect(xx-j*1.5,y+j*3,w+j*3,1,pick('#d2c2a4','#c2a196','#647077'));
   const tx=xAt(x+10),ty=y-5,h=6+r()*11;
   rect(tx,ty-h*.5,2,h*.7,pick('#697768','#68636a','#374a51'));
   g.fillStyle=pick('#849b8e','#827f78','#354b52');g.beginPath();g.ellipse(tx,ty-h*.6,h*.62,h*.43,0,0,Math.PI*2);g.fill();
  }
  const bx=xAt(250,39),by=373;
  shape([[bx,by],[bx+39,by],[bx+33,by+5],[bx+7,by+5]],pick('#7b8c90','#8c7b80','#354754'));
  rect(bx+9,by-7,21,7,pick('#c5c5b5','#c7aa92','#52646b'));
  rect(bx+7,by-9,25,2,pick('#8d9f9f','#947b80','#465b6b'));
  if(night||dusk)rect(bx+15,by-5,9,3,'#efbf7d');
 }
 // A thin glint of the distant river, low enough to keep the forward view open.
 for(let i=0;i<9;i++){
  const x=340+r()*344,y=378+r()*5;
  rect(x,y,8+r()*25,.6,pick('#d1dfe0','#e8bcaa','#536e84'));
 }
}
function variantAngle(i){return .4+i*.8}
function cloudLayer(night,dusk){
 const cloud=sprite(512,192),g=cloud.getContext('2d'),img=g.createImageData(512,192),r=rng(679+region*31),grids=[8,16,32,64].map(n=>({n,values:Float32Array.from({length:n*n},r)}));
 const smooth=t=>t*t*(3-2*t);
 function sampleNoise(grid,u,v){const n=grid.n,x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j),get=(x,y)=>grid.values[((y%n+n)%n)*n+(x%n+n)%n];return (get(i,j)*(1-a)+get(i+1,j)*a)*(1-b)+(get(i,j+1)*(1-a)+get(i+1,j+1)*a)*b;}
 for(let y=0;y<192;y++)for(let x=0;x<512;x++){
  const u=x/512,v=y/192,dist=Math.sin(Math.PI*clamp(v,0,1)),alt=v*.56;
  const n=sampleNoise(grids[0],u,alt)*.53+sampleNoise(grids[1],u,alt)*.25+sampleNoise(grids[2],u,alt)*.14+sampleNoise(grids[3],u,alt)*.08;
  const density=clamp((n-(region===3?.42:.50))*3.6,0,1)*dist,lit=.75+.25*clamp((n-.42)*3,0,1),i=(y*512+x)*4;
  const tone=night?[119,143,170]:dusk?[249,192,166]:[245,247,249];
  img.data[i]=tone[0]*lit;img.data[i+1]=tone[1]*lit;img.data[i+2]=tone[2]*lit;img.data[i+3]=density*(night?58:dusk?145:180);
 }
 g.putImageData(img,0,0);return cloud;
}
function moonStretch(){
 const w=canvas.width/ratio||innerWidth,h=canvas.height/ratio||innerHeight;
 return (gpu?1.06*w/(.72*h):w/(.43*h+4))*384/1024;
}
function skySprite(night){const dusk=evening&&!night,key=region+(night?'night':dusk?'evening':'day');if(sceneryCache.sky[key]&&(!night||sceneryCache.sky[key].stretch===moonStretch()))return sceneryCache.sky[key];const a=sprite(1024,384),g=a.getContext('2d'),r=rng(night?78:195),sky=g.createLinearGradient(0,0,0,384);
if(dusk){
 sky.addColorStop(0,region===3?'#586f9a':'#4a577c');sky.addColorStop(.39,'#9d8eaa');
 sky.addColorStop(.67,region===1?'#ee9c62':'#eeb3a0');sky.addColorStop(1,'#ffd2a0');
}else if(night){sky.addColorStop(0,'#061426');sky.addColorStop(.65,'#1a3049');sky.addColorStop(1,'#485b6b');}else if(region){sky.addColorStop(0,region===1?'#5085b0':region===3?'#b6cde0':'#648bb2');sky.addColorStop(.7,region===1?'#ffdfad':region===4?'#ffcea1':region===3?'#f1f7fc':'#c2ebfa');sky.addColorStop(1,region===1?'#ffba70':'#e2f1eb')}else{sky.addColorStop(0,'#506c83');sky.addColorStop(.50,'#c0a79a');sky.addColorStop(1,'#f4cf9e');}g.fillStyle=sky;g.fillRect(0,0,1024,384);if(region===3&&!night&&!dusk){g.fillStyle='#f3f8f85c';g.fillRect(0,0,1024,384);}
g.drawImage(cloudLayer(night,dusk),0,0,1024,384);
const sunX=night?695:dusk?680:360,sunY=night?76:dusk?124:84,glow=g.createRadialGradient(sunX,sunY,3,sunX,sunY,night?170:300);glow.addColorStop(0,night?'#d5e7f7ed':dusk?'#fff0cadf':'#fff6d9f0');glow.addColorStop(.12,night?'#98c6f36b':dusk?'#f8dd9ba1':'#f8dd9ba4');glow.addColorStop(1,'#ffffff00');g.fillStyle=glow;g.fillRect(0,0,1024,384);
if(night){
 // Counteract the stretch of the sky layer so the lunar disc stays circular.
 const stretch=moonStretch(),crater=rng(892);
 g.save();g.translate(sunX,sunY);g.scale(1/stretch,1);
 const disc=g.createRadialGradient(-7,-9,2,0,0,25);
 disc.addColorStop(0,'#fffef5');disc.addColorStop(.84,'#e0ecfd');disc.addColorStop(1,'#adcae8');
 g.shadowColor='#adcfff';g.shadowBlur=17;g.fillStyle=disc;
 g.beginPath();g.arc(0,0,25,0,Math.PI*2);g.fill();g.clip();g.shadowBlur=0;
 for(let j=0;j<43;j++){
  const x=crater()*48-24,y=crater()*48-24,radius=1+crater()**3*7;
  const mark=g.createRadialGradient(x,y,0,x,y,radius);
  mark.addColorStop(0,'#57729844');mark.addColorStop(1,'#819bc500');
  g.fillStyle=mark;g.fillRect(x-radius,y-radius,radius*2,radius*2);
 }
 g.restore();
}else{const sunFill=g.createRadialGradient(sunX-5,sunY-5,1,sunX,sunY,24);sunFill.addColorStop(0,'#fffef0');sunFill.addColorStop(.52,dusk?'#ffdfaa':'#fff2c5');sunFill.addColorStop(1,dusk?'#ffad58':'#ffe4a0');g.fillStyle=sunFill;g.beginPath();g.arc(sunX,sunY,dusk?21:18,0,6.283);g.fill();}
if(night){for(let i=0;i<144;i++){g.globalAlpha=.22+r()*.68;g.fillStyle='#dae9ff';const sx=r()*1024,sy=r()*242,size=r()<.9?1:2;if(Math.hypot((sx-sunX)*moonStretch(),sy-sunY)>31)g.fillRect(sx,sy,size,size);}g.globalAlpha=1;}
for(let i=0;i<72;i++){const x=r()*1024,y=40+r()*185,w=45+r()*165,h=3+r()*14,cloud=g.createRadialGradient(x,y,0,x,y,w);cloud.addColorStop(0,night?'#9cb4c717':dusk?'#ffc5ac49':'#f4f0df3d');cloud.addColorStop(1,'#ffffff00');g.save();g.translate(x,y);g.scale(1,h/w);g.translate(-x,-y);g.fillStyle=cloud;g.fillRect(x-w,y-w,w*2,w*2);g.restore();}
// Layered soft cloud banks, baked once per region and time of day.
for(let i=0;i<13;i++){const x=r()*1024,y=26+r()*126,width=40+r()*100;for(let j=0;j<5;j++){const px=x+(j-2)*width*.33,py=y+Math.sin(j*1.7+i)*7,rx=width*(.43+r()*.32),ry=9+r()*18;g.save();g.translate(px,py);g.scale(rx,ry);const mist=g.createRadialGradient(0,0,0,0,0,1);mist.addColorStop(0,night?'#a2b6cc12':dusk?'#ffcfba44':region===3?'#f8fcff91':'#f4f8ff60');mist.addColorStop(.55,night?'#a2b6cc08':dusk?'#ffcfba20':'#f4f8ff24');mist.addColorStop(1,'#ffffff00');g.fillStyle=mist;g.fillRect(-1,-1,2,2);g.restore();}}
if(region<3)for(let j=0;j<4;j++){g.fillStyle=(night?['#35485c','#293c50','#1e303b','#172a2b']:region===1?['#ce9170','#c57f55','#b76038','#964627']:['#8a9ca2','#758e93','#607d7b','#496a5f'])[j];g.beginPath();g.moveTo(0,384);for(let x=0;x<=1024;x+=8){let y=284+j*14+Math.sin(x*.007+j*1.9)*23+Math.sin(x*.027+j)*9+(r()-.5)*9;g.lineTo(x,y);}g.lineTo(1024,384);g.closePath();g.fill();}
if(region===3){
 // Faded distant peaks only at the sides of the winter horizon.
 for(let layer=0;layer<3;layer++)for(const side of [-1,1]){
  g.fillStyle=night?['#536577','#3d5064','#293b4d'][layer]:['#c7d4d9','#b8c8d0','#a4b7bf'][layer];
  g.beginPath();g.moveTo(side<0?0:1024,384);
  for(let i=0;i<=30;i++){
   const x=i*12,y=164+layer*35+i*3+(Math.sin(i*.46+layer*2+side)*32+Math.sin(i*1.13)*13)*(1-i/35);
   g.lineTo(side<0?x:1024-x,y);
  }
  g.lineTo(side<0?372:652,384);g.closePath();g.fill();
 }
}
if(region===4)cityHorizon(g,night,dusk,r);
distantScenery(g,night,dusk,r);if(night)a.stretch=moonStretch();sceneryCache.sky[key]=a;return a;}
let skySource=null,skyBackground='';
function syncSky(){
 const layer=$('rideSky'),sky=skySprite(night);
 layer.classList.toggle('night',night);layer.classList.toggle('evening',evening);
 if(skySource!==sky){
  skySource=sky;skyBackground='';
  try{if(typeof sky.toDataURL==='function'){const url=sky.toDataURL('image/png');if(typeof url==='string'&&url.startsWith('data:image/'))skyBackground='url("'+url+'")';}}catch{}
 }
 if(skyBackground)layer.style.setProperty('--forest-sky',skyBackground);
 else layer.style.removeProperty('--forest-sky');
}
// Reset both drawing surfaces on every transition to riding, including
// garage -> result -> restart and fullscreen/orientation changes at start.
function restoreRideScene(){
 syncSky();
 cockpit.width=cockpit.width; // clears garage pixels, clip, transform and compositing state
 c.setTransform(ratio,0,0,ratio,0,0);
 if(gpu){
  gl.useProgram(prog);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
  gl.colorMask(true,true,true,true);gl.depthMask(true);gl.clearColor(0,0,0,0);
  for(const name of ['uShowroom','uBikeMode','uStudioReflect','uReflection','uInstanced','uTraffic','uCarYaw','uCarLean','uCarRoll'])scalar(loc[name],0);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 }else{
  canvas.width=canvas.width;
  soft.setTransform(ratio,0,0,ratio,0,0);
 }
 renderDirty=true;
}
function roadSprite(){
 if(sceneryCache.road)return sceneryCache.road;
 const a=sprite(512,512),g=a.getContext('2d'),r=rng(198),img=g.createImageData(512,512);
 const field=Float32Array.from({length:64*64},r);
 const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,at=(xx,yy)=>field[((yy+64)%64)*64+(xx+64)%64];return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;};
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const i=(y*512+x)*4,grain=(r()-.5)*68,patch=(noise(x/8,y/8)-.5)*38+(noise(x/32,y/32)-.5)*25;
  const lane=(x%170.67)-85.33,wear=12*Math.exp(-Math.pow((Math.abs(lane)-26)/11,2));
  const crack=Math.abs(Math.sin(y*.027+Math.sin(x*.041)*.85))<.014&&noise(x/16,y/16)>.56?23:0;
  const stone=r()<.023?30:0,v=clamp(131+grain+patch-wear-crack+stone,45,210);
  img.data[i]=v;img.data[i+1]=v;img.data[i+2]=v+2;img.data[i+3]=255;
 }
 g.putImageData(img,0,0);sceneryCache.road=a;return a;
}
function vehicleSprite(type,front=false){const key=type+(front?32:0);if(sceneryCache.vehicles[key])return sceneryCache.vehicles[key];const truck=type===3,van=type===4||type===6||type===14,a=sprite(240,290),g=a.getContext('2d'),base=paints[type],bottom=280,top=truck?10:van?32:65,x=18,w=204;
if(isMoto(type)){motorcycleSprite(g,type,front);return sceneryCache.vehicles[key]=a}
function fillPath(points,color){g.fillStyle=color;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
function rect(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();}
const body=g.createLinearGradient(x,top,x+w,top+220);body.addColorStop(0,'#b5c7cc');body.addColorStop(.14,base);body.addColorStop(.4,base);body.addColorStop(.68,base);body.addColorStop(1,'#20272a');
for(const tx of [30,170]){rect(tx,198,37,80,10,'#11191b');for(let y=203;y<265;y+=7){g.fillStyle='#344043';g.fillRect(tx+2,y,28,2);}}
const shape=truck||van?[[25,bottom-17],[17,top+18],[31,top],[209,top],[223,top+18],[215,bottom-17]]:[[25,bottom-22],[15,162],[27,140],[55,top+10],[77,top],[163,top],[185,top+10],[213,140],[225,162],[215,bottom-22]];fillPath(shape,body);
const glass=g.createLinearGradient(50,top+18,175,top+96);glass.addColorStop(0,'#243e4b');glass.addColorStop(.48,'#65808a');glass.addColorStop(.5,'#304954');glass.addColorStop(1,'#172b35');
if(truck&&front){rect(37,top+26,166,90,7,glass);rect(40,top+124,160,48,8,'#202a2f');for(let i=0;i<6;i++)rect(48,top+129+i*6,144,2,1,'#8a9899');}else if(!truck){fillPath([[54,top+18],[186,top+18],[202,top+88],[38,top+88]],glass);fillPath([[61,top+23],[178,top+23],[183,top+30],[56,top+30]],'#b9d1dc60');}else{for(let y=top+13;y<190;y+=16){g.fillStyle='#ffffff18';g.fillRect(30,y,180,2);}g.fillStyle='#1b252a';g.fillRect(118,top+8,3,192);}
if(truck&&!front){for(const xx of [41,188]){rect(xx,top+22,8,173,2,'#8f9b9d');for(let j=0;j<3;j++)rect(xx-3,top+34+j*54,14,5,2,'#59666a');}rect(106,top+136,28,7,2,'#5d6a6b');}
if(!truck){const shine=g.createLinearGradient(0,top,0,240);shine.addColorStop(0,'#ffffff28');shine.addColorStop(.46,'#ffffff03');shine.addColorStop(1,'#00000042');fillPath(shape,shine);for(const xx of [14,211])rect(xx,top+76,15,17,5,'#222d30');if(front){rect(72,top+117,96,9,4,'#263338');rect(42,221,156,14,5,'#151f23');}else{g.fillStyle='#e3e5df45';g.fillRect(44,top+109,152,2);}}
g.strokeStyle='#12212a77';g.lineWidth=2;g.beginPath();g.moveTo(29,truck?209:top+104);g.lineTo(211,truck?209:top+104);g.stroke();
const lamp=g.createLinearGradient(0,192,0,210);lamp.addColorStop(0,front?'#bbbcae':'#9b3432');lamp.addColorStop(.32,front?'#e1dfcd':'#be4038');lamp.addColorStop(.65,front?'#b9bec0':'#9f2625');lamp.addColorStop(1,front?'#747b7d':'#571e20');
for(const xx of [27,171]){rect(xx,190,43,23,5,'#1c2428');rect(xx+2,192,39,18,4,lamp);g.fillStyle=front?'#e1e3d16b':'#e47b6350';g.fillRect(xx+5,195,33,3);}
rect(28,242,184,19,5,'#222d30');rect(91,218,58,19,3,'#d4d7c8');g.fillStyle='#636b63';g.font='bold 9px sans-serif';g.textAlign='center';g.fillText('FR 028',120,231);g.fillStyle='#080e13';g.fillRect(180,258,18,5);
if(type===9){rect(19,158,202,38,3,'#24548c');rect(85,35,34,14,2,'#e73b39');rect(121,35,34,14,2,'#266ddc');g.fillStyle='white';g.font='bold 15px Arial';g.fillText('POLICE',120,181)}
if(type===8){rect(88,42,64,25,4,'#ffdf5c');g.fillStyle='#283439';g.font='bold 16px Arial';g.fillText('TAXI',120,60)}
if(type===7){rect(49,58,142,16,3,'#1d2326');rect(62,49,116,7,2,'#252831')}
if(type===13&&!front){rect(22,146,196,39,4,'#a45b28');rect(32,151,176,6,2,'#473933');rect(96,168,48,6,2,'#302d28')}
if(type===6){rect(26,41,188,95,7,glass);rect(29,46,182,20,3,'#12202b');rect(119,67,3,68,1,'#93a2a6');for(let j=0;j<5;j++)rect(50,147+j*6,140,3,1,'#122331')}
if(!isMoto(type))for(const side of [-1,1]){
 rect(116+side*102,top+60,10,5,1,'#1a2026');rect(110+side*109,top+53,18,16,4,'#313d48');
 rect(45+side*4+71,242,11,3,1,'#94a7aa');
 rect(108+side*65,252,23,10,4,'#697279');rect(110+side*65,254,19,6,3,'#10171c');
}
if(type===14){rect(22,149,196,19,1,'#bb4233');rect(96,132,44,52,2,'#f3f3eb');rect(112,136,12,44,1,'#c6322a');rect(100,151,36,12,1,'#c6322a');rect(65,24,110,15,3,'#3766ac')}
sceneryCache.vehicles[key]=a;return a;}

const fallbackFills=new Map();
function groundFill(top,bottom){
 const key=H+'|'+top+'|'+bottom;
 if(!fallbackFills.has(key)){
  const g=soft.createLinearGradient(0,H*.43,0,H);g.addColorStop(0,top);g.addColorStop(1,bottom);
  if(fallbackFills.size>24)fallbackFills.clear();
  fallbackFills.set(key,g);
 }
 return fallbackFills.get(key);
}
function softwareScene(){
 const s=soft,hor=H*.43,f=H*.83;
 s.setTransform(ratio,0,0,ratio,0,0);s.clearRect(0,0,W,H);
 const origin=region?sample(travel):null,slope=grade();const project=(x,y,z)=>{if(viewCrash)return projectImpact(x,y,z);const [xx,yy,zz]=region?localPoint(x,y,z,travel,origin):routePoint(x,y,z);return [W/2+(xx-playerX)*f/Math.max(.2,zz),hor+(1.66-yy+slope*zz*.87)*f/Math.max(.2,zz)];};
 function poly(points,color){s.fillStyle=color;s.beginPath();points.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();s.fill();}
 function rect(x,y,w,h,color){s.fillStyle=color;s.fillRect(x,y,w,h);}
 s.drawImage(skySprite(night),0,0,W,hor+4);
 const grass=groundFill(region===3?(night?'#758c9f':'#dfe8eb'):THEMES[routeSection(travel).kind].land,region===3?(night?'#8b9eac':'#ffffff'):THEMES[routeSection(travel+100).kind].land);rect(0,hor,W,H-hor,grass);
 if(region===4)for(let z=220;z>2;z-=4){
  const kind=routeSection(travel+z).kind;
  if(['bridge','ghat','crest','shore','ravine','river'].includes(kind))for(const side of kind==='shore'?[-1]:['river','ravine','ghat'].includes(kind)?[1]:[-1,1]){
   const b=Math.max(.6,z-4),x=side*7;
   poly([project(x,0,z),project(side*160,0,z),project(side*160,0,b),project(x,0,b)],night?'#112933':'#507d91');
  }
 }
 if(region<3){
  const widths=[25,32,42,57,77,101,139],step=9,heightCache=new Map();const relief=(x,z)=>{let row=heightCache.get(z);if(!row){row=new Map();heightCache.set(z,row);}if(!row.has(x))row.set(x,scenicHeight(x,travel+z));return row.get(x);};
  for(let z=225;z>2;z-=step){const near=Math.max(2,z-step),section=routeSection(travel+z);
   if(['tunnel','bridge'].includes(section.kind))continue;
   const theme=THEMES[section.kind],land=rgb(theme.land),stone=rgb(theme.rock);
   for(const side of [-1,1])for(let j=widths.length-2;j>=0;j--){
    if(section.kind==='lake'&&side>0)continue;
    const a=side*widths[j],b=side*widths[j+1],ya=relief(a,z),yb=relief(b,z),yc=relief(a,near),yd=relief(b,near),dx=(yb-ya)/(b-a),dz=(ya-yc)/step;
    const light=clamp(.89+.23*(-dx+dz)/Math.hypot(dx,1,dz),.68,1.11),fog=clamp(z/255,0,1)*.49,rockiness=clamp(Math.abs(dx)*.6+j*.065,0,.74);
    const haze=night?[.23,.30,.40]:evening?[.74,.57,.51]:[.62,.72,.77],illum=night?.52:1;
    const col=land.map((v,k)=>Math.round(clamp(((v*(1-rockiness)+stone[k]*rockiness)*light*illum*(1-fog)+haze[k]*fog)*255,0,255)));
    poly([project(a,ya,z),project(b,yb,z),project(b,yd,near),project(a,yc,near)],'rgb('+col.join(',')+')');
   }
  }
 }
 if(region===3){
  // Far-to-near painter order, using the same longitudinal and lateral
  // terrain coordinates as WebGL. The road is drawn last over the valley.
  const widths=[6.55,9,15,24,34,46,60,77,94,115,139],step=qualityLevel?6:12;
  for(let z=232;z>1;z-=step){
   const near=Math.max(1,z-step);
   for(const side of [-1,1])for(let j=widths.length-2;j>=0;j--){
    const a=side*widths[j],b=side*widths[j+1],p=(x,d)=>project(x,winterHeight(x,travel+d),d);
    const frozen=routeSection(travel+z).kind==='bridge'&&j<3;
    const rocky=j>=4&&Math.sin((travel+z)*.041+j*2.7+side)+.52*Math.cos((travel+z)*.092+j)>.75;
    const dx=(winterHeight(b,travel+z)-winterHeight(a,travel+z))/(b-a);
    const dz=(winterHeight(a,travel+z)-winterHeight(a,travel+near))/Math.max(1,z-near);
    const light=clamp(.93+.28*(-dx+dz)/Math.hypot(dx,1,dz),.68,1.12),fog=clamp(z/260,0,1)*.39,flake=.97+.035*Math.sin((travel+z)*.22+j*2.1+side);
    const raw=frozen?(night?[65,99,125]:[147,191,208]):night?(rocky?[72,87,105]:[153,173,194]):rocky?[121,135,148]:[250,253,255];
    const haze=night?[74,91,119]:[206,224,235],col=raw.map((v,i)=>Math.round(clamp(v*light*flake*(1-fog)+haze[i]*fog,0,255)));const color=`rgb(${col.join(',')})`;
    poly([p(a,z),p(b,z),p(b,near),p(a,near)],color);
    s.strokeStyle=color;s.lineWidth=.85;s.stroke();
   }
  }
  if(qualityLevel&&!night){
   s.save();s.globalCompositeOperation='soft-light';s.globalAlpha=.24;
   s.fillStyle=s.createPattern(winterGrain(),'repeat');s.fillRect(0,hor*.45,W,H-hor*.45);s.restore();
  }
 }
 // Composite the reservoir below the continuous road silhouette.
 if(region<4)for(let z=228-travel%12;z>1;z-=12){
  const section=routeSection(travel+z+.01);if(!section.added)continue;
  for(const side of [-1,1]){
   const x=side*7.5,level=section.dam&&side<0?-1.3:-8;
   poly([project(x,level,z),project(95*side,level,z),project(95*side,level,z+12),project(x,level,z+12)],night?'#193746':region===3?'#9dcddc':'#43858b');
  }
 }
 const road=groundFill(region===3?'#78858a':'#858987',region===3?'#323c43':'#474b4b');
 const outline=w=>{const left=[],right=[];for(let d=235;d>=2;d-=3){left.push(project(-w,0,d));right.push(project(w,0,d));}left.push(project(-w,0,.65));right.push(project(w,0,.65));return left.concat(right.reverse());};
 poly(outline(6.55),region===3?(night?'#8797a5':'#e5eff5'):region===1?'#b8a188':'#a49f90');poly(outline(6),road);
 if(qualityLevel){
  s.save();s.clip();s.globalCompositeOperation='soft-light';s.globalAlpha=night?.65:.86;
  const tex=roadSprite();for(let z=220;z>1;){const near=Math.max(.85,z-Math.max(.45,z*.115)),p=project(0,0,z),q=project(0,0,near),l=project(-6,0,near),r=project(6,0,near),wide=Math.max(1,Math.abs(r[0]-l[0])),y=Math.min(p[1],q[1]),h=Math.abs(q[1]-p[1])+1.5,sy=((routePhase(travel+near)*18)%470+470)%470;
   if(y<H&&y+h>0&&h>0.5)s.drawImage(tex,0,sy,512,42,(l[0]+r[0])*.5-wide*.53,y,wide*1.06,h);z=near;
  }
  s.restore();
 }
 if(region===3){
 for(let z=140;z>2;z-=4){
  const b=Math.max(1.5,z-4),phase=routePhase(travel+z);
  if(inTunnel(travel+z)||routeSection(travel+z).kind==='bridge')continue;
  for(const side of [-1,1]){
   const e=d=>side*(5.62+.17*Math.sin(routePhase(travel+d)*.32+side));
   poly([project(e(z),.006,z),project(side*6.5,.006,z),project(side*6.5,.006,b),project(e(b),.006,b)],night?'#839aa8':'#d8e5ec');
   const ridge=d=>.36+.14*Math.sin(routePhase(travel+d)*.054+side);
   poly([project(side*6.55,.01,z),project(side*7.5,ridge(z),z),project(side*7.5,ridge(b),b),project(side*6.55,.01,b)],night?'#a2b4c1':'#f7fcff');
   poly([project(side*7.5,ridge(z),z),project(side*8.6,.02,z),project(side*8.6,.02,b),project(side*7.5,ridge(b),b)],night?'#758c9e':'#d6e4ee');
   if(qualityLevel&&z<55){
    const x=side*(5.15+.3*Math.sin(phase*2.1+side)),p=project(x,.014,z);
    rect(p[0],p[1],Math.max(1,1.2*f/z*.05),Math.max(.5,1.2*f/z*.025),night?'#9cabb3':'#eff5fa');
   }
  }
 }
 }
 for(let z=220;z>1;z-=3)for(const x of [-5.85,5.85]){const b=Math.max(.65,z-3);poly([project(x-.055,0,z),project(x+.055,0,z),project(x+.055,0,b),project(x-.055,0,b)],'#e8e6d7');}
 for(let j=29;j>=0;j--){let z=1+((j*10-travel%300+300)%300);for(const x of [-2,2])poly([project(x-.056,0,z),project(x+.056,0,z),project(x+.056,0,z+4),project(x-.056,0,z+4)],'#dedfd4');}
 // continuous roadside crash barriers, reflecting the horizon and headlights.
 for(const side of [-1,1])for(let z=220;z>1.5;z-=8){if(isHydro(routeSection(travel+z))){
  const x=side*6,b=Math.max(1.5,z-8),h=routeSection(travel+z).kind==='crest'?1.02:.8;
  poly([project(x,0,z),project(x,h,z),project(x,h,b),project(x,0,b)],night?'#3e4952':'#b8ab98');
  poly([project(x,h-.07,z),project(x,h,z),project(x,h,b),project(x,h-.07,b)],night?'#94a6ac':'#ebe3ce');continue;
 }if(region===3&&routeSection(travel+z).kind==='bridge'){
 const b=Math.max(1.5,z-8),x=side*6;
 poly([project(x,0,z),project(x,.54,z),project(x,.54,b),project(x,0,b)],night?'#485764':'#abbcc2');
 poly([project(x,.54,z),project(x,.69,z),project(x,.69,b),project(x,.54,b)],night?'#829eae':'#526c7b');continue;
 }if(inTunnel(travel+z))continue;const end=Math.max(1.5,z-8),x=side*(region===3?6.06:7.05);poly([project(x,.61,z),project(x,.76,z),project(x,.76,end),project(x,.61,end)],night?'#384651':'#b2b7b1');poly([project(x,.48,z),project(x,.61,z),project(x,.61,end),project(x,.48,end)],night?'#1b303a':'#58645f');}
 if(lightsOn()){s.save();s.globalCompositeOperation='screen';s.globalAlpha=evening?.5:1;for(const lamp of lampPositions(170)){const z=lamp.z,pts=[project(lamp.head-4,0,z+12),project(lamp.head+4,0,z+12),project(lamp.head+5,0,Math.max(1.5,z-11)),project(lamp.head-5,0,Math.max(1.5,z-11))];const [px,py]=project(lamp.head,0,z),r=Math.max(3,Math.min(W,6*f/z));s.save();s.beginPath();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();s.clip();s.translate(px,py);s.scale(1,.5);const g=s.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#ffce7885');g.addColorStop(.45,'#eaae4d35');g.addColorStop(1,'#eaae4d00');s.fillStyle=g;s.fillRect(-r,-r,2*r,2*r);s.restore();}s.restore();}
 if(region<4)for(let z=228-travel%12;z>1;z-=12){
  const section=routeSection(travel+z+.01);if(!section.added)continue;
  const dam=section.dam,steel=night?'#486171':region===1?'#a34e31':'#49646b';
  function line(a,b,width,col){s.strokeStyle=col;s.lineWidth=Math.max(.6,width*f/z);s.beginPath();s.moveTo(...a);s.lineTo(...b);s.stroke()}
  for(const side of [-1,1]){
   const x=side*7.5;

   if(dam){
    if(Math.round(routePhase(travel+z))%60===0){
     const [u,v]=project(side*10,0,z+4),p=f/(z+4);
     rect(u-p*2.2,v-p*6,p*4.4,p*7,night?'#525d69':'#b5b3aa');
     rect(u-p*2.36,v-p*7.4,p*4.72,p*1.4,'#344854');
     rect(u-p*2,v-p*6.8,p*4,p*.16,lightsOn()?'#ffdb8c':'#899b9e');
     rect(u-p*2.5,v-p*7.85,p*5,p*.46,night?'#63717c':'#dbdbd4');
    }
    line(project(x,1,z),project(x,1,z+12),.5,night?'#515c60':'#bdbbb1');
   }else{
    line(project(x,0,z),project(x,8,z),.38,steel);
    line(project(x,8,z),project(x,1,z+12),.24,steel);
    line(project(x,1,z),project(x,8,z+12),.24,steel);
    line(project(x,8,z),project(x,8,z+12),.4,steel);
    if(side>0)line(project(-x,8,z),project(x,8,z),.5,steel);
   }
  }
 }
 if(region===4)for(let z=216-travel%12;z>1;z-=12){
  if(routeSection(travel+z).kind!=='bridge')continue;
  const beam=(a,b,w)=>{s.beginPath();s.moveTo(...a);s.lineTo(...b);s.lineWidth=Math.max(1,w*f/z);s.strokeStyle=night?'#739bb4':'#586e83';s.stroke()};
  beam(project(-8,9,z),project(8,9,z),.55);
  for(const side of [-1,1]){
   beam(project(8*side,0,z),project(8*side,18,z),.62);
   beam(project(8*side,1,z),project(8*side,18,z+12),.58);
   beam(project(8*side,5,z),project(4*side,9,z),.5);
  }
 }
 // Project the actual tunnel section in strips; roof and sidewalls use the road's curve.
 for(let z=220;z>2;z-=4){const b=Math.max(1.8,z-4);if(!inTunnel(travel+(z+b)*.5))continue;
  poly([project(-6,0,z),project(6,0,z),project(6,0,b),project(-6,0,b)],z%20<8?'#69655b':'#4a4b48');
  for(const x of [-5.8,-2,2,5.8])if(Math.abs(x)>3||z%8<4)poly([project(x-.045,.012,z),project(x+.045,.012,z),project(x+.045,.012,b),project(x-.045,.012,b)],'#c9c7b3');
  for(const side of [-1,1]){const x=side*6.62;poly([project(x,0,z),project(x,4.5,z),project(x,4.5,b),project(x,0,b)],z%12<4?'#626968':'#747974');poly([project(x,1.48,z),project(x,1.88,z),project(x,1.88,b),project(x,1.48,b)],'#b9b9a9');if(z%20<4)poly([project(x,.4,z),project(x,2.4,z),project(x,2.4,b),project(x,.4,b)],'#365e50');}
  for(let i=0;i<12;i++){const a=i/12*Math.PI,d=(i+1)/12*Math.PI,point=(angle,zz)=>project(6.8*Math.cos(angle),4.5+2.8*Math.sin(angle),zz);poly([point(a,z),point(d,z),point(d,b),point(a,b)],z%12<4?'#535854':'#85857b');}
  if(z%20<4)for(const x of [-2.35,2.35]){const a=project(x-.34,6.85,z),d=project(x+.34,6.85,z),e=project(x+.34,6.85,Math.max(b,z-.65)),f=project(x-.34,6.85,Math.max(b,z-.65));poly([a,d,e,f],'#fff0c7');}
 }
 const scenery=lampPositions(240).map(l=>({...l,lamp:true}));for(let j=0;j<54;j+=quality?1:2){let z=3+((j*5-travel%270+270)%270);if(region<3&&region!==1&&!inTunnel(travel+z)&&routeSection(travel+z).kind!=='bridge'&&(j%3!==0||THEMES[routeSection(travel+z).kind].trees>20))for(const side of [-1,1])scenery.push({z,x:side*(9+((j*13)%29)),h:5+((j*11)%8),type:j%3,tree:true});if(j%2===0)for(const side of [-1,1])scenery.push({z,x:side*(region===3?6.06:7),h:.65,post:true});} if(region)for(let i=0;i<24;i++){
  const z=3+routePhase(i*10-travel-3)%240,kind=routeSection(travel+z).kind;
  if(['tunnel','bridge'].includes(kind))continue;
  for(const side of [-1,1]){
   if(region===3){
    const absolute=Math.round(routePhase(travel+z));
    if(absolute%30===0)scenery.push({winter:'pine',z,x:side*(14+5*Math.sin(absolute*.1)),h:5+3*Math.abs(Math.sin(absolute))});
    if(absolute%60===0&&(kind==='hamlet'||kind==='chai'||kind==='plateau'))scenery.push({winter:'house',z,x:side*19});
    if(absolute%40===0)scenery.push({winter:'pole',z,x:side*11});
   }
   if(isHydro(routeSection(travel+z))){
    const u=Math.round(routePhase(travel+z)),deck=kind==='crest';
    if(deck&&u%60===20)scenery.push({hydro:'tower',x:side*10.7,z});
    if(!deck&&u%30===0)scenery.push({hydro:'pole',x:side*12,z});
    if(u%20===0)scenery.push({hydro:'rock',x:side*(deck?65:kind==='shore'&&side<0||kind==='ravine'&&side>0||kind==='river'&&side>0?56:32),h:11+Math.abs(Math.sin(u))*15,z});
    if(side>0&&kind==='ravine'&&u<2880&&u%20===0)scenery.push({hydro:'outlet',x:40,z});
    if(side<0&&[1020,1740,1980,3660].includes(u))scenery.push({hydro:'plant',x:-26,z});
   }else if(region===4&&!(kind==='ghat'&&side>0))scenery.push({block:true,z,x:side*19});
   if(region===1)scenery.push({land:true,kind,z,x:side*(kind==='canyon'?21:32),side});
   if(['town','fuel','cafe','village'].includes(kind)&&Math.round(routePhase(travel+z))%40===20&&side===(Math.floor(routePhase(travel+z)/120)%3===1?-1:1))
    scenery.push({house:true,kind,z,x:side*15});
  }
 }
if(region===3)for(let j=0;j<=2;j++){
 const tileId=Math.floor(routePhase(Math.floor(travel/TILE)*TILE+j*TILE)/TILE),tileZ=j*TILE-travel%TILE,kind=routeSection(tileId*TILE).kind;
 for(const side of [-1,1])for(const obj of winterExtras(tileId,kind,side)){
  const z=tileZ+obj.z;if(z>5&&z<240)scenery.push({winter:obj.kind==='lodge'?'house':obj.kind,z,x:obj.x});
 }
}
for(let j=0;j<3;j++){
 const start=(Math.floor(travel/TILE)+j)*TILE,kind=routeSection(start).kind,id=routePhase(start)/TILE;
 const stop=stopAt(region===4?id%6:id,kind);
 if(stop&&!isHydro(routeSection(start))){const z=start-travel+stop.z;if(z>3&&z<235)scenery.push({...stop,z})}
}
visibleTraffic.forEach(o=>{if(o.z>1.2)scenery.push(o)});scenery.sort((a,b)=>b.z-a.z);
 for(const obj of scenery){const z=obj.z,k=f/z,[x,y]=project(obj.x,0,z);
 if(obj.label){
  s.save();s.translate(x,y);s.scale(k,k);
  rect(-3.5,-3.7,7,3.7,night?'#4a4848':['#a57851','#dbb884','#d2c1a4','#946f54','#c2aa94'][region]);
  rect(-3.8,-4,7.6,.3,region===3?'#f2f6fa':'#394449');
  rect(-3.47,-3.65,6.94,1,obj.color);
  for(const side of [-1,1])rect(side*2-1,-2.2,2,1.65,lightsOn()?'#f7c683':'#455e68');
  rect(-.6,-2.2,1.2,2.2,'#283e49');
  for(let i=0;i<14;i++)rect(-3.5+i*.5,-2.65,.5,.38,i%2?'#eee3ca':obj.color);
  s.fillStyle='#fff4dc';s.font='bold 0.68px Arial';s.textAlign='center';s.fillText(obj.label,0,-2.91,6.45);s.restore();continue;
 }
 if(obj.winter){
  const [px,py]=project(obj.x,winterHeight(obj.x,travel+z),z),snow=night?'#aabdc9':'#ffffff',wood=night?'#4c4a4a':'#7f7064';
  if(obj.winter==='pine'){
   const h=obj.h*k,w=h*.58,variant=Math.abs(Math.round(routePhase(travel+z)/30))%3;
   s.globalAlpha=Math.max(.58,1-z/520);s.drawImage(winterPineSprite(variant,night),px-w*.5,py-h,w,h);s.globalAlpha=1;
  }else if(obj.winter==='house'){
   const side=Math.sign(obj.x),depth=1.8*k*side,bx=px+side*3.5*k;
   poly([[bx,py],[bx+depth,py-1.05*k],[bx+depth,py-5.45*k],[bx,py-4.4*k]],night?'#343c45':'#62584e');
   const wall=s.createLinearGradient(px-3.5*k,0,px+3.5*k,0);wall.addColorStop(0,wood);wall.addColorStop(.62,wood);wall.addColorStop(1,night?'#343b45':'#665a4e');
   rect(px-3.5*k,py-4.4*k,7*k,4.4*k,wall);
   for(let j=0;j<12;j++)rect(px-3.5*k,py-j*.35*k,7*k,Math.max(.35,.045*k),night?'#83796e55':'#c8bca26b');
   poly([[px-4*k,py-4.4*k],[px+4*k,py-4.4*k],[px,py-7.5*k]],snow);
   poly([[px,py-7.5*k],[px+4*k,py-4.4*k],[px+4*k+depth,py-5.45*k],[px+depth,py-8.55*k]],night?'#849bb0':'#cbdbe2');
   rect(px-4*k,py-4.55*k,8*k,.15*k,night?'#4c5458':'#6d6359');
   for(const wx of [-2.5,.85]){rect(px+(wx-.13)*k,py-3.23*k,1.66*k,1.66*k,night?'#747875':'#e0d8c9');rect(px+wx*k,py-3.1*k,1.4*k,1.4*k,lightsOn()?'#d8b98a':'#455c65');rect(px+(wx+.65)*k,py-3.1*k,.09*k,1.4*k,wood);rect(px+wx*k,py-2.45*k,1.4*k,.09*k,wood);}
   rect(px-.6*k,py-2.1*k,1.2*k,2.1*k,'#41464b');rect(px-.82*k,py-.1*k,1.64*k,.12*k,night?'#8496a3':'#c0c5c3');
  }else if(obj.winter==='tower'){
   s.strokeStyle=night?'#6e8496':'#657783';s.lineWidth=Math.max(1,k*.16);
   for(const d of [-1,1]){s.beginPath();s.moveTo(px+d*1.25*k,py);s.lineTo(px+d*.45*k,py-10*k);s.stroke();}
   for(let i=0;i<5;i++){s.beginPath();s.moveTo(px-1.15*k,py-i*2*k);s.lineTo(px+1.15*k,py-(i*2+2)*k);s.stroke()}
   rect(px-1.7*k,py-12.6*k,3.4*k,2.6*k,wood);rect(px-2*k,py-12.84*k,4*k,.24*k,snow);
   rect(px-1.05*k,py-12*k,2.1*k,1.15*k,lightsOn()?'#ffe0ab':'#465560');
  }else if(obj.winter==='flags'){
   const p=project(obj.x,2.5+winterHeight(obj.x,travel+z),z),q=project(obj.x,2.5+winterHeight(obj.x,travel+z+10),z+10);
   s.strokeStyle=wood;s.lineWidth=Math.max(.6,k*.09);s.beginPath();s.moveTo(px,py);s.lineTo(...p);s.lineTo(...q);s.stroke();
   for(let i=0;i<9;i++){const t=i/9,xx=p[0]+(q[0]-p[0])*t,yy=p[1]+(q[1]-p[1])*t+Math.sin(t*Math.PI)*k*.25;
    rect(xx,yy,k*.36,k*.48,['#bb4644','#e8bc46','#e4edf0','#3c7eaa','#47946a'][i%5]);}
  }else if(obj.winter==='outcrop'){
   for(let i=0;i<3;i++){const xx=px+(i-1)*k*1.3,yy=py-i*.22*k;
    poly([[xx-1.2*k,yy],[xx-.65*k,yy-1.3*k],[xx+.55*k,yy-1.6*k],[xx+1.2*k,yy]],'#83909a');
    poly([[xx-.65*k,yy-1.3*k],[xx+.55*k,yy-1.6*k],[xx+.94*k,yy-.77*k],[xx,yy-.9*k]],snow);}
  }else{
   rect(px-.1*k,py-8*k,.2*k,8*k,wood);
   rect(px-1.4*k,py-7.5*k,2.8*k,.13*k,wood);
   for(const dx of [-1,0,1]){
    const a=project(obj.x+dx,7.5,z),b=project(obj.x+dx,6.6,z+20),d=project(obj.x+dx,7.5,z+40);
    s.strokeStyle='#59666d';s.lineWidth=Math.max(.6,k*.018);s.beginPath();s.moveTo(...a);s.quadraticCurveTo(b[0],b[1]+k*.6,d[0],d[1]);s.stroke();
   }
  }
  continue;
 }
 if(obj.hydro){
  const lit=night?'#ffc678':'#354851',cement=night?'#434e58':'#d3c5ae',shadow=night?'#202c3a':'#938978';
  if(obj.hydro==='rock'){
   const h=k*obj.h,w=11*k;
   poly([[x-w,y],[x-w*.69,y-h*.76],[x-w*.17,y-h],[x+w*.86,y-h*.64],[x+w,y]],night?'#362e31':'#b28c72');
   poly([[x-w,y],[x-w*.17,y-h],[x+w*.27,y-h*.38],[x+w,y]],night?'#212630':'#8d6551');
  }else if(obj.hydro==='tower'){
   rect(x-3*k,y-13*k,6*k,14*k,cement);rect(x-3*k,y-13*k,k,13*k,shadow);
   for(const h of [9,13])rect(x-3.4*k,y-h*k,6.8*k,k*.55,shadow);
   rect(x-2.4*k,y-12*k,4.8*k,1.9*k,lit);
   rect(x-.2*k,y-14*k,.4*k,.45*k,'#fb6742');
   if(obj.x<0)poly([project(-8,9,z),project(8,9,z),project(8,9.6,z),project(-8,9.6,z)],shadow);
  }else if(obj.hydro==='outlet'){
   rect(x-8*k,y-12*k,16*k,21*k,cement);
   for(const dx of [-6,0,6]){
    rect(x+(dx-1.8)*k,y-4*k,3.6*k,10*k,shadow);
    rect(x+(dx-1)*k,y-2*k,2*k,8*k,night?'#465767':'#b9d4df');
   }
  }else if(obj.hydro==='plant'){
   rect(x-9*k,y-10*k,18*k,10*k,cement);rect(x-9.4*k,y-10*k,18.8*k,.55*k,shadow);
   for(let j=-3;j<=3;j++)rect(x+(j*2-.65)*k,y-8*k,1.25*k,5.8*k,lit);
   for(let i=0;i<3;i++)rect(x+(5+i)*k,y-4*k,.65*k,4*k,shadow);
  }else{
   rect(x-.1*k,y-9*k,.2*k,9*k,shadow);rect(x-2*k,y-8*k,4*k,.16*k,shadow);
   const [a,b]=project(obj.x,8,z+30);s.strokeStyle=shadow;s.lineWidth=1;s.beginPath();s.moveTo(x,y-8*k);s.lineTo(a,b);s.stroke();
   rect(x-k,y-k,2*k,k,night?'#24312a':'#79763d');
  }
  continue;
 }
 if(obj.block){
  const h=10+Math.abs(Math.sin(Math.round(routePhase(travel+z))))*23;
  rect(x-5*k,y-h*k,k*10,h*k,night?'#1f3043':'#bba18c');
  for(let j=2;j<h;j+=3)for(let a=-3;a<=3;a+=3)rect(x+(a-.8)*k,y-j*k,1.6*k,1.2*k,lightsOn()?'#ffd586':'#485761');
  continue;
 }
 if(obj.land){
  const cliff=obj.kind==='canyon',h=k*(cliff?21:8),w=k*(cliff?12:23);
  poly([[x-w,y],[x-w*.65,y-h*.84],[x-w*.4,y-h],[x+w*.55,y-h*.96],[x+w,y]],night?'#352832':cliff?'#ac6038':'#efbc6a');
  if(cliff)rect(x-w*.62,y-h*.75,w*1.28,h*.16,night?'#392923':'#ba7843');
  continue;
 }
 if(obj.house){
  const fuel=obj.kind==='fuel',h=k*5;
  if(!fuel)rect(x-4*k,y-h,8*k,h,night?'#373534':'#e2c4a2');
  rect(x-4.3*k,y-h,8.6*k,.72*k,'#b83a23');
  for(let j=-1;j<=1;j++){
   if(fuel)rect(x+j*2.6*k,y-h*.86,k*.38,h*.86,'#d4cabc');
   rect(x+j*2.6*k-k*.7,y-k*(fuel?1.6:3.6),k*1.4,k*1.5,fuel?'#ce5532':lightsOn()?'#ffca78':'#375360');
  }
  if(obj.kind==='cafe'||fuel){s.fillStyle='white';s.font='bold '+(.62*k)+'px Arial';s.fillText(obj.kind.toUpperCase(),x-k,y-h+.61*k)}
  continue;
 }
 if(obj.lamp){const [ax,ay]=project(obj.x,LAMP_HEIGHT,z),[bx,by]=project(obj.head,LAMP_HEIGHT,z);s.lineCap='round';s.strokeStyle=night?'#596673':'#7b8588';s.lineWidth=Math.max(.8,k*.12);s.beginPath();s.moveTo(x,y);s.lineTo(ax,ay);s.lineTo(bx,by);s.stroke();rect(bx-k*.30,by-k*.06,Math.max(1,k*.6),Math.max(1,k*.13),lightsOn()?'#fff3d4':'#697780');continue;}
 if(obj.tree){const h=obj.h*k,w=h*.56,[tx,ty]=project(obj.x,scenicHeight(obj.x,travel+z),z);if(tx+w<0||tx-w>W||h<3)continue;const tree=sceneryCache.trees[obj.type]||(sceneryCache.trees[obj.type]=treeSprite(obj.type));s.globalAlpha=Math.max(.3,1-z/580);s.drawImage(tree,tx-w/2,ty-h,w,h);s.globalAlpha=1;continue;}
 if(obj.post){let h=k*.65;rect(x-k*.08,y-h,k*.16,h,'#797f79');rect(x-k*.12,y-h,k*.25,k*.12,'#d1d5c9');continue;}
 const truck=obj.type===3||obj.type===6,van=obj.type===4||obj.type===14,w=k*vehicleSize(obj.type)[0],h=k*(truck?3.6:van?2.4:isMoto(obj.type)?1.82:obj.type===13?1.85:1.5);if(x+w<0||x-w>W)continue;
 if(lightsOn()&&quality){
  const trail=haloSprite(obj.oncoming?'#dae0eb1c':'#ac2d2613','#0000',.96);
  for(const side of [-1,1])s.drawImage(trail,x+(side*.36-.11)*w,y,w*.22,h*.42);
 }
 if(quality)s.drawImage(haloSprite('#101817b0','#111a1880',.52),x-w*.68,y-w*.1972,w*1.36,w*.3944);
 const car=vehicleSprite(obj.type,!!obj.oncoming);
 s.save();s.translate(x,y);s.rotate(-(obj.lean||0));s.drawImage(car,-w*.57,-h*1.02-k*suspension(obj),w*1.14,h*1.02+k*suspension(obj));s.restore();
 // Signals, brake lamps and police lights are painted on the actual sprite.
 const lampY=y-h*1.02+h*1.02*(isMoto(obj.type)?167:201)/290;
 if(!obj.oncoming)for(const side of [-1,1]){
  const lampX=x+side*w*1.14*.30;
  if(obj.braking){s.fillStyle='#d34d4388';s.fillRect(lampX-w*.078,lampY-h*.023,w*.156,h*.046);}
  if(obj.indicator===side&&Math.floor(rideTime*2.5)%2===0){s.fillStyle='#cba151';s.fillRect(lampX-w*.071,lampY-h*.022,w*.142,h*.044);}
 }
 if(obj.type===9){const left=Math.floor(rideTime*3.2)%4<2;s.fillStyle=left?'#bb3835':'#406eae';s.fillRect(x+(left?-.162:.005)*w,y-h*1.02+h*1.02*35/290,w*.15,h*.048);}


 }
 if(evening&&!night&&!inTunnel(travel)){
  s.save();s.globalCompositeOperation='multiply';
  if(!sceneryCache.dusk){
   const tint=sprite(1,256),ctx=tint.getContext('2d'),g=ctx.createLinearGradient(0,0,0,256);
   g.addColorStop(0,'#ffffff');g.addColorStop(.23,'#f5e1e4');g.addColorStop(1,'#c4b6bd');
   ctx.fillStyle=g;ctx.fillRect(0,0,1,256);sceneryCache.dusk=tint;
  }
  s.drawImage(sceneryCache.dusk,0,hor*.78,W,H-hor*.78);s.restore();
 }
}
function ellipse(x,y,rx,ry,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function path(points,stroke,width){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();}
function polygon(points,fill){c.fillStyle=fill;c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill();}
function mirror(x,y,side){c.save();c.translate(x,y);c.rotate(side*.07);c.fillStyle='#1c2425';c.beginPath();c.roundRect(-88,-48,176,96,18);c.fill();const metal=c.createLinearGradient(0,-48,0,48);metal.addColorStop(0,'#f2f6ef');metal.addColorStop(.35,'#aaaead');metal.addColorStop(1,'#5c6464');c.fillStyle=metal;c.beginPath();c.roundRect(-85,-46,170,92,16);c.fill();c.save();c.beginPath();c.roundRect(-76,-37,152,74,10);c.clip();const sky=c.createLinearGradient(0,-37,0,37);sky.addColorStop(0,night?'#101e34':'#bdced0');sky.addColorStop(.5,night?'#26374a':'#e2e1d1');sky.addColorStop(.51,night?'#142521':'#65774c');sky.addColorStop(1,night?'#101a1d':'#54634b');c.fillStyle=sky;c.fillRect(-76,-37,152,74);polygon([[-12,-3],[13,-3],[76,37],[-76,37]],'#686a66');path([[0,0],[0,37]],'#e9e6d4',2);for(let i=0;i<6;i++){const x=-65+i*24;polygon([[x,-25],[x-9,5],[x+9,5]],'#32483a');}for(const car of traffic.filter(v=>v.z<0)){let xx=(car.x-playerX)*6,yy=clamp(-car.z*.6+4,4,30);c.fillStyle='#485457';c.fillRect(xx-8,yy-5,16,7);}c.restore();c.restore();}
// Original artwork is preloaded once. The cluster and mirrors remain live.
const cockpitArt=new Image();let cockpitReady=false,paintedCockpit=null,paintKey='';
function rebuildCockpit(){if(!cockpitReady)return;const paint=chosenPaint(),design=chosenDesign(),key=paint+'|'+design;if(key===paintKey&&paintedCockpit)return;
 const w=cockpitArt.naturalWidth||1152,h=cockpitArt.naturalHeight||768;const work=document.createElement('canvas');work.width=w;work.height=h;const g=work.getContext('2d',{willReadFrequently:true});if(!g)return;g.drawImage(cockpitArt,0,0,w,h);
 // The source sleeves reach the image edges. Continue their fabric along the
 // original forearm direction instead of fading the cropped edges into the road.
 const finish=()=>{const pad=Math.ceil(w*.085),extended=document.createElement('canvas');extended.width=w+pad*2;extended.height=h;const out=extended.getContext('2d');if(!out){paintedCockpit=work;return;}
  out.drawImage(work,pad,0);const shoulderStart=Math.round(h*.775);
  for(let y=shoulderStart;y<h;y++){
   const t=(y-shoulderStart)/(h-shoulderStart),reach=Math.min(pad,Math.round(pad*t*t*(2-t)));
   if(!reach)continue;
   // Reflect the existing sleeve texture into the missing outer contour; the
   // source alpha still masks the natural outline and keeps the gloves intact.
   out.save();out.translate(pad,0);out.scale(-1,1);out.drawImage(work,0,y,reach,1,0,y,reach,1);out.restore();
   out.save();out.translate(pad+w,0);out.scale(-1,1);out.drawImage(work,w-reach,y,reach,1,-reach,y,reach,1);out.restore();
  }
  paintedCockpit=extended;};
 if(paint==='#174b33'&&design==='factory'){finish();paintKey=key;renderDirty=true;return;}
 try{const img=g.getImageData(0,0,w,h),data=img.data,raw=/^#[0-9a-f]{6}$/i.test(paint)?paint:'#174b33',target=[parseInt(raw.slice(1,3),16),parseInt(raw.slice(3,5),16),parseInt(raw.slice(5,7),16)];
 for(let y=Math.floor(h*.79);y<h;y++)for(let x=Math.floor(w*.16);x<w*.84;x++){let i=(y*w+x)*4,r=data[i],gr=data[i+1],b=data[i+2];if(data[i+3]<35)continue;const chroma=Math.min(gr-r,gr-b*.96),mask=clamp((chroma-2)/10,0,1);if(mask<.01)continue;
 const u=(x/w-.5),v=(y/h-.79)/.21,lum=.2126*r+.7152*gr+.0722*b;const light=clamp((lum-39)/130,-.32,1.15);let col=target,shade=light;
 if(design==='race'){const stripe=Math.abs(Math.abs(u)-(.024+.018*v))<.012+.006*v;if(stripe)col=[229,234,224];}
 else if(design==='carbon'){const weave=((Math.floor(x/3)+Math.floor(y/3))%2===0?1:-1);col=target.map(c=>c*.43+14);shade+=weave*.035;}
 else if(design==='two-tone'&&Math.abs(u)>(.115+.02*v)){col=[30,35,39];}
 for(let k=0;k<3;k++){const base=col[k],fresh=shade>=0?base+(255-base)*Math.min(.82,shade):base*(1+shade);data[i+k]=Math.round(data[i+k]*(1-mask)+clamp(fresh,0,255)*mask);}
 }
 g.putImageData(img,0,0);
 }catch{}finish();paintKey=key;renderDirty=true;}
cockpitArt.onload=async()=>{try{await cockpitArt.decode?.()}catch{}cockpitReady=true;rebuildCockpit();renderDirty=true;};cockpitArt.onerror=()=>{cockpitReady=false;renderDirty=true;};
if(window.FOREST_ART?.cockpit)cockpitArt.src=window.FOREST_ART.cockpit;
const mirrorCache=new Map();
function realMirror(side){
 const now=performance.now(),key=side+'|'+region+'|'+timeMode+'|'+qualityLevel;
 const scale=(mobileDevice||!quality) ? .6 : 1,x=side<0?12:1240;
 let entry=mirrorCache.get(side);
 if(entry?.key!==key){
  const surface=sprite(310*scale,185*scale),background=sprite(surface.width,surface.height);
  entry={key,surface,background,ctx:surface.getContext('2d'),updated:-Infinity};
  mirrorCache.set(side,entry);
  const screen=c;c=background.getContext('2d');
  try{c.scale(scale,scale);c.translate(-x,-245);renderMirror(side,true)}finally{c=screen}
 }
 if(now-entry.updated>=(quality?50:1000/15)){
  const screen=c;c=entry.ctx;
  try{
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,310,185);c.drawImage(entry.background,0,0);
   c.scale(scale,scale);c.translate(-x,-245);renderMirror(side,false);
  }finally{c=screen}
  entry.updated=now;
 }
 c.drawImage(entry.surface,x,245,310,185);
}
function renderMirror(side,background){
 const pts=[[20,292],[45,274],[106,262],[176,261],[219,281],[278,337],[283,350],[266,377],[232,399],[192,413],[140,410],[78,399],[60,389],[42,359],[20,310]];
 c.save();c.beginPath();pts.forEach(([x,y],i)=>{let xx=side<0?x:1536-x;i?c.lineTo(xx,y):c.moveTo(xx,y);});c.closePath();c.clip();const x=side<0?12:1240;
 const mid=x+142,vanish=mid;
 if(background){
 c.drawImage(skySprite(night),x,245,285,95);
 const road=c.createLinearGradient(0,321,0,430);road.addColorStop(0,night?'#293b4e':region===3?'#dfe8ec':'#81928a');road.addColorStop(1,night?'#14242e':region===3?'#c3d3d9':'#454b45');c.fillStyle=road;c.fillRect(x,328,285,108);
polygon([[vanish-8,326],[vanish+8,326],[x+280,430],[x,430]],night?'#38424c':'#737773');
 for(const edge of [-1,1])path([[vanish+edge*7,326],[mid+edge*139,430]],night?'#66727b':'#d5d5c8',1.5);
 for(let j=0;j<8;j++){const z=7+j*12,f=7/z,y=326+85*f,xx=vanish+(mid-vanish)*f;path([[xx,y],[xx+(mid-vanish)*f*.4,y+Math.max(1,18*f*f)]],night?'#adb4b5':'#f0f0df',Math.max(.7,f*2.6));}
 if(region!==1&&region!==4)for(let i=0;i<14;i++){const z=8+(i*13%115),f=8/z,sign=i%2?1:-1,tx=vanish+sign*(8+f*130),tree=sceneryCache.trees[i%3]||(sceneryCache.trees[i%3]=treeSprite(i%3)),th=18+58*f;c.drawImage(region===3?winterPineSprite(i%3,night):tree,tx-th*.28,326+f*44-th,th*.56,th);}
 }else{
 for(const car of traffic){if(car.z>=1)continue;const d=Math.max(6,-car.z+5),w=Math.max(9,Math.min(62,270/d)),xx=mid+(car.x-playerX)*9,yy=329+Math.min(75,135/d);c.fillStyle=night?'#65798b':'#4d5b59';c.beginPath();c.roundRect(xx-w/2,yy-w*.45,w,w*.5,3);c.fill();c.fillStyle=night?'#dcecff':'#faf5c8';c.fillRect(xx-w*.38,yy-w*.1,w*.19,Math.max(2,w*.09));c.fillRect(xx+w*.19,yy-w*.1,w*.19,Math.max(2,w*.09));if(night){c.save();c.globalCompositeOperation='screen';for(const side of [-1,1]){const px=xx+side*w*.285,py=yy-w*.06,r=Math.max(3,w*.36),g=c.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'#fffbe2e8');g.addColorStop(.35,'#b8d7ff70');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(px-r,py-r,2*r,2*r);}c.restore();}}
 }
 c.fillStyle=night?'#15243c55':'#cfedef15';c.fillRect(x,248,286,170);c.restore();}
let tintedSource,tintedTime,tintedArt;
function cockpitSurface(){
 const source=paintedCockpit||cockpitArt;
 if(!evening&&!night)return source;
 if(tintedSource!==source||tintedTime!==timeMode){
  tintedArt=sprite(source.naturalWidth||source.width,source.naturalHeight||source.height);
  const ctx=tintedArt.getContext('2d');
  ctx.filter=night?'brightness(.79) saturate(.88) contrast(1.04)':'brightness(.91) saturate(.93) sepia(.09)';
  ctx.drawImage(source,0,0);tintedSource=source;tintedTime=timeMode;
 }
 return tintedArt;
}
function photographicCockpit(preview=false){
 const v=preview?garageRiderFrame():null,cx=preview?v.cx:W*.5;
 const lean=preview?0:visualLean,angle=lean*.10;
 const h=preview?v.h:Math.min(H*.77,(region===3?W*.94/(1.68+2*Math.abs(Math.sin(angle))):W*.96/(1.5+2*Math.abs(Math.sin(angle))))),w=preview?v.w:h*1.5;
 const baseY=preview?v.baseY:H+3+Math.abs(Math.sin(angle))*w*.60;
 c.save();c.translate(cx,baseY);c.rotate(angle);c.translate(lean*18,mode==='play'&&!preview?visualBounce:0);c.scale(w/1536,h/1024);c.translate(-768,-1024);
 c.save();const surface=cockpitSurface();if(paintedCockpit){const sourceW=cockpitArt.naturalWidth||1152,pad=(paintedCockpit.width-sourceW)/2,extra=pad/sourceW*1536;c.drawImage(surface,-extra,0,1536+extra*2,1024);}else c.drawImage(surface,0,0,1536,1024);c.restore();
 realMirror(-1);realMirror(1);
 // Readout is painted onto the actual dashboard screen, never baked into the image.
 c.save();c.beginPath();c.roundRect(669,496,199,106,2);c.clip();const panel=c.createLinearGradient(0,496,0,602);panel.addColorStop(0,night?'#09151c':'#172a2b');panel.addColorStop(1,'#0a1519');c.fillStyle=panel;c.fillRect(668,495,202,108);
 c.fillStyle='#e7fff0';c.font='900 49px Arial';c.textAlign='left';c.fillText(String(Math.round(speed)).padStart(2,'0'),685,559);c.font='bold 12px Arial';c.fillStyle='#c3d8d0';c.fillText('KM/H',689,577);c.fillStyle='#bcfa6d';c.font='bold 24px Arial';c.textAlign='center';c.fillText(String(Math.min(6,Math.max(1,Math.floor(speed/31)+1))),840,558);c.font='bold 10px Arial';c.fillText('GEAR',840,574);
 c.fillStyle='#394c4d';c.fillRect(683,509,170,6);c.fillStyle='#bdff6f';c.fillRect(683,509,170*Math.min(1,speed/175),6);c.fillStyle='#7ca6a5';c.fillRect(685,587,163,2);c.restore();c.restore();
}
function speedStreaks(){if((keys[' ']||boostHeld)&&mode==='play'&&nitro>0){c.save();c.globalAlpha=.25;c.strokeStyle='#efffdb';c.lineWidth=1.3;for(let i=0;i<18;i++){let a=i*2.399,t=(travel*.09+i*.13)%1,x=W/2+Math.cos(a)*W*t,y=H*.43+Math.sin(a)*H*t;c.beginPath();c.moveTo(x,y);c.lineTo(x+(x-W/2)*.17,y+(y-H*.43)*.17);c.stroke();}c.restore();}}

function cockpitDraw(){c.setTransform(cockpitRatio,0,0,cockpitRatio,0,0);c.clearRect(0,0,W,H);if(mode==='garage'){if(garageView!=='live')riderGarageDraw();return;}if(mode==='play'||mode==='count'||mode==='over'){motionFx();if(night){nightGlow();if(quality)lightBloom();}else if(evening){c.save();c.globalAlpha=.62;if(quality)lightBloom();if(!gpu)softHalo(W*(.5+steer*.13),H*.67,H*.52,H*.22,'#fff0cb19','#e9e6d40d');c.restore();}if(quality)tunnelBloom();winterTrafficFx();if(quality||region===3)weatherFx();if(quality)cinematicFx();}if(cockpitReady){photographicCockpit();if(quality)speedStreaks();return;}const scale=Math.min(W/920,H/480)*1.04,originX=W/2,originY=H; c.save();c.translate(originX,originY);c.scale(scale,scale);c.rotate(visualLean*.075);c.translate(visualLean*7,visualBounce);
const chrome=c.createLinearGradient(0,-210,0,-66);chrome.addColorStop(0,'#f9faf5');chrome.addColorStop(.16,'#aeb8b6');chrome.addColorStop(.36,'#e6ece9');chrome.addColorStop(.55,'#535e61');chrome.addColorStop(.72,'#bec6c3');chrome.addColorStop(1,'#2c393c');
const tank=c.createLinearGradient(-110,0,110,0);tank.addColorStop(0,'#1c292c');tank.addColorStop(.25,'#778581');tank.addColorStop(.48,'#d5dbd5');tank.addColorStop(.70,'#83908e');tank.addColorStop(1,'#223034');
ellipse(0,8,118,170,tank);ellipse(0,-108,57,59,chrome);ellipse(0,-112,43,45,'#293638');ellipse(0,-118,34,32,'#abbebf');const bars=[[-358,-137],[-285,-156],[-202,-194],[-174,-191],[-55,-100],[-25,-92],[25,-92],[55,-100],[174,-191],[202,-194],[285,-156],[358,-137]];path(bars,'#313b3c',20);path(bars,chrome,14);path(bars.map(([x,y])=>[x,y-3]),'#e6ebe6',3);
for(const side of [-1,1]){const x=side*326;path([[side*280,-161],[side*319,-246],[side*340,-265]],'#515e5c',7);mirror(side*340,-265,side);c.save();c.translate(x,-144);c.rotate(side*.11);c.fillStyle='#252a29';c.beginPath();c.roundRect(-55,-24,110,48,11);c.fill();for(let j=-43;j<49;j+=9)path([[j,-20],[j,20]],'#414947',2);c.fillStyle='#161b1b';c.fillRect(side*-35-18,-29,36,58);c.fillStyle='#b5b9b0';c.fillRect(side*-35-10,-24,20,5);c.restore();const glove=c.createLinearGradient(side*350,-170,side*450,-70);glove.addColorStop(0,'#776c57');glove.addColorStop(.45,'#262b29');glove.addColorStop(1,'#111819');polygon([[side*490,-65],[side*427,-67],[side*376,-109],[side*344,-128],[side*344,-159],[side*366,-172],[side*393,-150],[side*490,-116]],glove);for(let k=0;k<3;k++)path([[side*(352+k*9),-153],[side*(358+k*9),-132]],'#6b6758',2);}
path([[-235,-174],[-135,-137],[-48,-108],[0,-88]],'#202729',3);path([[235,-174],[125,-144],[38,-98]],'#202729',3);
ellipse(0,-63,62,65,chrome);ellipse(0,-63,49,52,'#252d2c');ellipse(0,-63,44,46,'#131c1d');for(let i=0;i<=12;i++){const a=(-220+i*260/12)*Math.PI/180;const x=Math.cos(a),y=Math.sin(a);path([[x*36,-63+y*36],[x*42,-63+y*42]],i>9?'#e8a24c':'#e2e7da',i%2?1:2);}const a=(-220+clamp(speed/180,0,1)*260)*Math.PI/180;path([[0,-63],[Math.cos(a)*35,-63+Math.sin(a)*35]],'#e45c39',3);ellipse(0,-63,4,4,'#e8ece0');c.fillStyle='#d9e3df';c.font='bold 9px Arial';c.textAlign='center';c.fillText('KM/H',0,-44);if(night){ellipse(0,-63,43,45,'#0b213424');c.fillStyle='#e7c27c';c.fillText('KM/H',0,-44);}c.restore();
if((keys[' ']||boostHeld)&&mode==='play'&&nitro>0){c.save();c.globalAlpha=.22;c.strokeStyle='#f4e9c8';c.lineWidth=1.6;for(let i=0;i<14;i++){let a=i*2.399,t=(travel*.08+i*.13)%1,x=W/2+Math.cos(a)*W*t,y=H*.43+Math.sin(a)*H*t;c.beginPath();c.moveTo(x,y);c.lineTo(x+(x-W/2)*.16,y+(y-H*.43)*.16);c.stroke();}c.restore();}}
let audioTick=0,audioMode='',fpsAvg=60,simAccumulator=0,visualLean=0,visualBounce=0,visualPitch=0,visualPrevSpeed=72,skyLast=0;
let minimapCache=null;
function updateMap(){const map=$('minimap');let g=map.getContext('2d');if(!g)return;const w=map.width,h=map.height;g.clearRect(0,0,w,h);const point=a=>{if(region){const [x,,z]=sample(a*LOOP/(Math.PI*2)),b=regions[region].bounds;return [w*.5+(x-b.x)*b.scale,h*.5-(z-b.z)*b.scale]}const r=radial(a)/RADIUS;return [w*.5+Math.cos(a)*w*.32*r,h*.5+Math.sin(a)*h*.32*r];};const target=g,key=region+'|'+w+'|'+h;
if(!minimapCache||minimapCache.key!==key){const surface=document.createElement('canvas');surface.width=w;surface.height=h;g=surface.getContext('2d');
g.lineWidth=6;g.strokeStyle='#182a2c';g.beginPath();for(let i=0;i<=240;i++){const p=point(i/240*Math.PI*2);i?g.lineTo(...p):g.moveTo(...p);}g.closePath();g.stroke();g.lineWidth=2.5;for(const section of ROUTE_SECTIONS){g.strokeStyle=isHydro(section)?(section.kind==='crest'?'#ffffff':section.kind==='tunnel'?'#ffa34a':'#38dce2'):section.kind==='tunnel'?'#e8bd72':section.kind==='bridge'||section.kind==='lake'||(region===3&&section.kind==='ice')?'#8cc9dc':'#b9f962';g.beginPath();const start=section.start/LOOP*Math.PI*2,end=section.end/LOOP*Math.PI*2;for(let i=0;i<=24;i++){const p=point(start+(end-start)*i/24);i?g.lineTo(...p):g.moveTo(...p);}g.stroke();}minimapCache={key,surface};}g=target;g.drawImage(minimapCache.surface,0,0);const p=point(routePhase(travel)/LOOP*Math.PI*2);g.fillStyle='#fff';g.beginPath();g.arc(...p,4,0,Math.PI*2);g.fill();$('routeLabel').textContent=regions[region].name+' · '+(isHydro(routeSection(travel))?'Dam & Reservoir · ':'')+routeZone(travel)+' · Lap '+(Math.floor(travel/LOOP)+1);$('routeProgress').textContent=(routePhase(travel)/1000).toFixed(2)+' / '+(LOOP/1000).toFixed(2)+' km';}
function frame(t){
 if(document.hidden){last=0;requestAnimationFrame(frame);return}
 if(fullOnly&&riding()&&!fullscreenActive())pauseRide();
 const elapsed=last?Math.max(0,(t-last)/1000):0;last=t;
 const span=Math.min(.25,elapsed),start=performance.now();steps=0;
 if(mode==='play'){
  simAccumulator=Math.min(simAccumulator+span,4/60);
  while(simAccumulator>=1/60&&steps<4&&mode==='play'){
   update(1/60,t);simAccumulator-=1/60;steps++;
  }
 }else{simAccumulator=0;update(span,t)}
 simMs=performance.now()-start;
const motionEase=1-Math.exp(-span*7.5),leanTarget=mode==='play'?clamp(steer+bend()*.9,-1.35,1.35):0,pace=clamp(speed/150,0,1),bounceTarget=mode==='play'?(Math.sin(travel*.21)*.72+Math.sin(travel*.71)*.22)*pace:0,accel=mode==='play'&&span>0?(speed-visualPrevSpeed)/span:0;visualPrevSpeed=speed;visualLean+=(leanTarget-visualLean)*motionEase;visualBounce+=(bounceTarget-visualBounce)*(1-Math.exp(-span*11));visualPitch+=(clamp(-accel*.00055,-.018,.018)-visualPitch)*(1-Math.exp(-span*4.5));if(mode!=='garage'&&t-skyLast>110){skyLast=t;$('rideSky').style.setProperty('--sky-drift',(Math.sin(t*.00022)*10).toFixed(1)+'px');}
if(((mode==='play'||mode==='count'||mode==='garage')&&t-audioTick>=33)||audioMode!==mode){updateAudio();audioTick=t;audioMode=mode;}const moving=mode==='play'||mode==='count'||!!replay;
if(replay)advanceReplay(span);
if(mode==='play'&&priorMode==='play')measureFrame(elapsed);
const renderStart=performance.now();
if(mode==='garage'&&studioSoundUntil&&t>=studioSoundUntil){studioSoundUntil=0;$('studioHelp').textContent='Drag to orbit · Scroll or pinch to zoom';}
if(mode==='garage'&&garageView==='live'&&studioAuto&&studioAngle==='orbit'&&!studioPointers.size&&t-studioTouched>1800&&!matchMedia('(prefers-reduced-motion: reduce)').matches){studioYaw=(studioYaw+Math.min(span,.05)*.25)%(Math.PI*2);if(t-studioLastFrame>(gpu?32:85)){renderDirty=true;studioLastFrame=t;}}
if(mode!=='menu'&&(moving||renderDirty||priorMode!==mode)){
 draws=0;refStatus='off';
 if(replay)renderReplay();else{scene();cockpitDraw();}renderDirty=false;priorMode=mode;renderMs=performance.now()-renderStart;
}
if((moving||diagnostics)&&t-hudLast>100){hudLast=t;if(diagnostics){
 const panel=$('diagnostics');panel.hidden=false;
 panel.textContent=[
  (gpu?'WebGL':'Canvas')+' · '+$('qualityName').textContent+' · '+canvas.width+'×'+canvas.height,
  fpsAvg.toFixed(1)+' FPS · '+(elapsed*1000).toFixed(1)+' ms/frame',
  'Sim '+simMs.toFixed(2)+' ms ('+steps+') · Render CPU '+renderMs.toFixed(2)+' ms',
  'Draws '+(gpu?draws:'–')+' · Traffic '+traffic.length+' · Reflections '+refStatus
 ].join('\n');
}
updateMap();$('speed').textContent=Math.round(speed);$('distance').innerHTML=(travel/1000).toFixed(2)+' <small>km</small>';$('nitro').style.width=nitro+'%';$('best').textContent='BEST '+best.toFixed(2)+' KM';$('liveScore').textContent=(Math.floor(travel)+passed*100).toLocaleString();$('gear').textContent=Math.min(6,Math.max(1,Math.floor(speed/31)+1));$('revBar').style.setProperty('--rev',Math.min(100,speed/175*100)+'%');$('fps').textContent=Math.round(fpsAvg)+' FPS';}
requestAnimationFrame(frame);}
const icons={"play": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m8 5 12 7-12 7z\" fill=\"currentColor\"/></svg>", "retry": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12a8 8 0 1 1 3 6m-3-6V5m0 7h7\"/></svg>", "moon": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z\"/></svg>", "sun": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2\"/></svg>", "audio": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 10v4h4l5 4V6l-5 4zM16 9q4 3 0 6m2-9q7 6 0 12\"/></svg>", "mute": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 10v4h4l5 4V6l-5 4zM17 9l5 6m0-6-5 6\"/></svg>", "fullscreen": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6\"/></svg>", "pause": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 5v14m8-14v14\" stroke-width=\"4\"/></svg>", "left": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m15 5-7 7 7 7\"/></svg>", "right": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m9 5 7 7-7 7\"/></svg>", "brake": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6\" y=\"4\" width=\"12\" height=\"16\" rx=\"3\"/><path d=\"M9 9h6m-6 3h6m-6 3h6\"/></svg>", "boost": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m13 2-9 12h7l-1 8 10-13h-7z\" fill=\"currentColor\"/></svg>", "rotate": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"8\" y=\"5\" width=\"8\" height=\"14\" rx=\"1\" transform=\"rotate(-35 12 12)\"/><path d=\"M4 10a8 8 0 0 1 9-7m-4 0 4 0-1 4m8 7a8 8 0 0 1-9 7m4 0h-4l1-4\"/></svg>", "portrait": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"7\" y=\"2\" width=\"10\" height=\"20\" rx=\"2\"/><path d=\"M11 18h2\"/></svg>"};
function icon(id,name,label){const b=$(id);b.innerHTML=icons[name];b.setAttribute('aria-label',label);b.title=label;}
function setRetry(resume){icon('retry',resume?'play':'retry',resume?'Resume ride':'Ride again');}
icons.sunset='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 17h20M4 21h16M7 17a5 5 0 0 1 10 0M12 2v5M4 10l3 3m13-3-3 3M9 5l3 3 3-3"/></svg>';
const timeNames=['Day','Evening','Night'];
function setTimeMode(value,announce=false){
 timeMode=(value+3)%3;night=timeMode===2;evening=timeMode===1;
 renderDirty=true;canvas.classList.toggle('night',night);canvas.classList.toggle('evening',evening);
 $('start').classList.toggle('menu-night',night);$('start').classList.toggle('menu-evening',evening);
 $('menuTime').textContent=timeNames[timeMode].toUpperCase()+' MODE';
 $('night').setAttribute('aria-label',timeNames[timeMode]+' mode · switch to '+timeNames[(timeMode+1)%3].toLowerCase());$('night').querySelector('strong').textContent=timeNames[timeMode];
 $('night').dataset.time=timeNames[timeMode].toLowerCase();
 $('night').removeAttribute('aria-pressed');
 $('timeName').textContent=timeNames[timeMode];
 try{localStorage.setItem('fr-time',String(timeMode))}catch{}
 syncSky();
 if(announce){$('notice').textContent=timeNames[timeMode]+' mode'+(lightsOn()?' · streetlights & headlights on':'');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',2000);}
}
$('night').onclick=()=>setTimeMode(timeMode+1,true);
let noticeTimer=0,lastCue=0,ac=null,engine=null,engine2=null,motorGain=null,motorFilter=null,music=null,playingMusic=false,musicStartPending=false,musicStartToken=0,musicBlocked=false,nitroAudioOn=false,lastGear=0;
let musicSelection=0,gameOverClip=null,gameOverPlayed=false,gameOverEnabled=true;
try{gameOverEnabled=localStorage.getItem('fr-game-over-sound')!=='off'}catch{}
function gameOverSettingUI(){$('gameOverChoice').textContent=gameOverEnabled?'On · once':'Off';$('gameOverSound').setAttribute('aria-pressed',String(gameOverEnabled))}
$('gameOverSound').onclick=()=>{gameOverEnabled=!gameOverEnabled;if(!gameOverEnabled)stopGameOver();try{localStorage.setItem('fr-game-over-sound',gameOverEnabled?'on':'off')}catch{}gameOverSettingUI()};gameOverSettingUI();
try{musicSelection=Number(localStorage.getItem('fr-music-track'))===1?1:0}catch{}
const musicTracks=[window.ROADLINE_MUSIC,'audio/music/music-2.mp3'];
function stopGameOver(){if(gameOverClip){gameOverClip.pause();gameOverClip.currentTime=0}}
function prepareGameOver(){if(!gameOverClip){gameOverClip=new Audio('audio/sfx/game-over-once.mp3');gameOverClip.loop=false;gameOverClip.preload='auto';gameOverClip.volume=.65;gameOverClip.load?.()}}
function playGameOver(){if(gameOverPlayed)return;gameOverPlayed=true;if(muted||!gameOverEnabled)return;prepareGameOver();stopGameOver();if(window.speechSynthesis)speechSynthesis.cancel();try{const pending=gameOverClip.play();pending?.catch(()=>{});}catch{}}
$('musicChoice').textContent='Music '+(musicSelection+1);
$('musicSelect').onclick=()=>{
 stopBackgroundMusic();musicSelection=1-musicSelection;music=null;musicBlocked=false;
 try{localStorage.setItem('fr-music-track',String(musicSelection))}catch{}
 $('musicChoice').textContent='Music '+(musicSelection+1);initAudio(false);
};
const fxFiles={'hit-hard':'vehicle/fr_collision_heavy.ogg','hit-soft':'vehicle/fr_collision_light.ogg','engine-idle':'engine/fr_engine_idle_loop.ogg','engine-drive':'engine/fr_engine_drive_loop.ogg','engine-rev':'engine/fr_engine_rev.ogg','gear-up':'engine/fr_gear_shift_up.ogg','gear-down':'engine/fr_gear_shift_down.ogg','nitro-start':'nitro/fr_nitro_start.ogg','nitro-loop':'nitro/fr_nitro_boost.ogg','nitro-end':'nitro/fr_nitro_end.ogg','tire-skid':'vehicle/fr_tire_skid.ogg','tire-skid-loop':'vehicle/fr_tire_skid_loop.ogg','traffic-car':'world/fr_traffic_pass_car.ogg','traffic-truck':'world/fr_traffic_pass_truck.ogg','traffic-horn':'world/fr_traffic_pass_horn.ogg','road-ambience':'world/fr_road_ambience_loop.ogg','countdown-go':'race/fr_countdown_go.ogg','countdown-beep':'race/fr_countdown_beep.ogg','countdown-full':'race/fr_countdown_full.ogg','victory':'race/fr_victory.ogg','defeat':'race/fr_defeat.ogg','checkpoint':'race/fr_checkpoint.ogg','menu-select':'ui/fr_menu_select.ogg','menu-back':'ui/fr_menu_back.ogg','menu-move':'ui/fr_menu_move.ogg'};const fxLoops={};
function loopFx(key,on,volume=.3,rate=1){if(muted)on=false;let a=fxLoops[key];if(!a&&!on)return;if(!a){const file=fxFiles[key];if(!file)return;a=new Audio('audio/sfx/'+file);a.preload='auto';a.loop=true;fxLoops[key]=a;}a.volume=volume;a.playbackRate=rate;if(on){if(a.paused)a.play().catch(()=>{});}else if(!a.paused){a.pause();a.currentTime=0;}}
const effectPool=new Map();
function playFx(key,volume=.72){
 const file=fxFiles[key];if(muted||document.hidden||!file)return;
 const now=performance.now();
 let pool=effectPool.get(key);
 if(!pool){pool={last:-Infinity,voices:[]};effectPool.set(key,pool)}
 if(now-pool.last<90)return;
 let voice=pool.voices.find(a=>a.paused||a.ended);
 if(!voice){
  if(pool.voices.length>=(key.startsWith('traffic-')?3:1))return;
  voice=new Audio('audio/sfx/'+file);pool.voices.push(voice);
 }
 pool.last=now;voice.volume=volume;voice.currentTime=0;voice.play().catch(()=>{});
}
function quietEffects(){
 window.speechSynthesis?.cancel?.();
 for(const pool of effectPool.values())for(const voice of pool.voices)voice.pause();
 if(document.hidden)stopGameOver();
 updateAudio();
}
function startBackgroundMusic(){if(!music||muted||musicBlocked)return;if(!music.paused){playingMusic=true;return;}if(musicStartPending)return;musicStartPending=true;const token=++musicStartToken;let request;try{request=music.play();}catch{musicStartPending=false;musicBlocked=true;return;}Promise.resolve(request).then(()=>{if(token!==musicStartToken||muted){music.pause();return;}playingMusic=true;musicStartPending=false;}).catch(()=>{if(token===musicStartToken){playingMusic=false;musicStartPending=false;musicBlocked=true;}});}
function stopBackgroundMusic(){if(musicStartPending){musicStartToken++;musicStartPending=false;}if(music&&!music.paused)music.pause();playingMusic=false;}
function initAudio(startMusic=true){if(startMusic)prepareGameOver();musicBlocked=false;try{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A){ac=new A();engine=ac.createOscillator();engine2=ac.createOscillator();motorGain=ac.createGain();motorFilter=ac.createBiquadFilter();engine.type='sawtooth';engine2.type='triangle';motorFilter.type='lowpass';motorFilter.frequency.value=260;motorGain.gain.value=0;engine.connect(motorFilter);engine2.connect(motorFilter);motorFilter.connect(motorGain);motorGain.connect(ac.destination);engine.start();engine2.start();}}if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});}catch{}if(!music&&window.ROADLINE_MUSIC){music=new Audio(musicTracks[musicSelection]);music.loop=true;music.preload=startMusic?'auto':'none';music.volume=.30;}if(startMusic)startBackgroundMusic();}
// Recheck device voices on each cue. Some mobile browsers
// return an empty list until the speech service has been initialized.
function englishVoices(){
 try{return window.speechSynthesis.getVoices().filter(v=>/^en([-_]|$)/i.test(v.lang))}
 catch{return []}
}
function say(words,gameOver=false){
 if(muted||!window.speechSynthesis)return;
 try{
  const synth=window.speechSynthesis,voices=englishVoices();
  const regular=voices.find(v=>v.default&&/^en[-_]US$/i.test(v.lang))||
    voices.find(v=>/^en[-_]US$/i.test(v.lang))||voices.find(v=>v.default)||voices[0];
  let voice=regular;
  if(gameOver){
   const alternatives=voices.filter(v=>v!==regular&&v.name!==regular.name);
   voice=alternatives.find(v=>v.localService&&/^en[-_]GB$/i.test(v.lang))||
     alternatives.find(v=>v.localService)||alternatives[0]||regular;
  }
  const u=new SpeechSynthesisUtterance(words);
  if(voice)u.voice=voice;
  u.lang=voice?.lang|| (gameOver?'en-GB':'en-US');
  u.rate=gameOver?.72:1.1;
  u.pitch=gameOver?.48:.88;
  u.volume=gameOver?.70:.8;
  synth.cancel();synth.speak(u);
 }catch{}
}
function updateAudio(){const active=!document.hidden&&(mode==='play'||mode==='count'),preview=!document.hidden&&mode==='garage'&&performance.now()<studioSoundUntil;if(ac&&motorGain){const t=ac.currentTime,rev=preview?22+selectedModel().acc*.65*Math.sin(Math.PI*Math.max(0,studioSoundUntil-performance.now())/2200):speed;engine.frequency.setTargetAtTime(28+rev*.52,t,.1);engine2.frequency.setTargetAtTime(56+rev*1.04,t,.1);motorFilter.frequency.setTargetAtTime(140+rev*2.6,t,.1);motorGain.gain.setTargetAtTime((active||preview)&&!muted?.013:0,t,.08);}const driveMix=clamp((speed-52)/68,0,1);loopFx('engine-idle',active,.28*(1-driveMix),.8+speed/180);loopFx('engine-drive',active,.32*driveMix,clamp(.72+speed/230,.75,1.55));loopFx('road-ambience',active,.18,.95);loopFx('tire-skid-loop',active&&speed>92&&Math.abs(steer)>.84,.16,1);if(!active&&nitroAudioOn){loopFx('nitro-loop',false);nitroAudioOn=false;}if(active&&!muted)startBackgroundMusic();else stopBackgroundMusic();}
document.addEventListener('click',e=>{if(e.target.closest('button')&&!muted)playFx('menu-select',.22);},true);
$('audio').setAttribute('aria-pressed','false');$('audio').onclick=()=>{muted=!muted;$('audio').setAttribute('aria-pressed',String(muted));$('audioName').textContent=muted?'Muted':'On';$('audio').setAttribute('aria-label',muted?'Unmute sound':'Mute sound');if(muted){quietEffects();stopGameOver();if('speechSynthesis' in window)speechSynthesis.cancel();}else if(mode==='play'||mode==='count')initAudio();};
function nightGlow(){
 const x=W*(.5+steer*.13),y=H*.68;
 if(!gpu){
  if(!sceneryCache.vignette){
   const overlay=sprite(512,512),ctx=overlay.getContext('2d'),g=ctx.createRadialGradient(256,256,12,256,256,256);
   g.addColorStop(0,'rgba(9,17,33,.06)');g.addColorStop(.3,'rgba(9,18,34,.24)');g.addColorStop(.65,'rgba(4,12,26,.67)');g.addColorStop(1,'rgba(2,6,17,.83)');
   ctx.fillStyle=g;ctx.fillRect(0,0,512,512);sceneryCache.vignette=overlay;
  }
  const radius=H*.85;
  c.drawImage(sceneryCache.vignette,x-radius,y-radius,2*radius,2*radius);
  c.fillStyle='rgba(2,6,17,.83)';
  if(x>radius)c.fillRect(0,0,x-radius,H);
  if(x+radius<W)c.fillRect(x+radius,0,W-x-radius,H);
 }
 c.save();c.globalCompositeOperation='screen';
 // Soft headlamp halo; actual illumination stays in the 3D road shader.
 if(!gpu)softHalo(x,y,H*.62,H*.32,'#fff2cf26','#e9e6d411');
 c.restore();
}
function lightProject(x,y,z){const p=routePoint(x,y,z);x=p[0];y=p[1];z=p[2];if(z<.12)return null;
 if(!gpu){const f=H*.83;return [W/2+(x-playerX)*f/z,H*.43+(1.66-y+grade()*z*.87)*f/z,f/z];}
 const {pitch,lean,height}=rideCamera();
 const dy=y-height,vx=x-playerX,vy=dy*Math.cos(pitch)+z*Math.sin(pitch),depth=z*Math.cos(pitch)-dy*Math.sin(pitch);
 if(depth<.12)return null;
 const k=H*.775/depth;return [W/2+(vx*Math.cos(lean)-vy*Math.sin(lean))*k,H/2-(vx*Math.sin(lean)+vy*Math.cos(lean))*k,k];
}
// Vehicle lamp positions use the same local-to-world rotations as traffic meshes.
function vehicleLamp(v,x,y,z){const yaw=v.oncoming?Math.PI:(v.yaw||0),roll=v.lean||0,xx=x*Math.cos(yaw)-z*Math.sin(yaw),zz=x*Math.sin(yaw)+z*Math.cos(yaw);return lightProject(v.x+xx*Math.cos(roll)-(y-.32)*Math.sin(roll),suspension(v)+.32+xx*Math.sin(roll)+(y-.32)*Math.cos(roll),v.z+zz);}
const halos=new Map();
function haloSprite(core,color,stop){
 const key=core+'|'+color+'|'+stop;
 if(halos.has(key))return halos.get(key);
 const a=sprite(128,128),g=a.getContext('2d'),gradient=g.createRadialGradient(64,64,0,64,64,64);
 gradient.addColorStop(0,core);gradient.addColorStop(stop,color);gradient.addColorStop(1,'#0000');
 g.fillStyle=gradient;g.fillRect(0,0,128,128);
 if(halos.size>=32)halos.delete(halos.keys().next().value);
 halos.set(key,a);return a;
}
function glowAt(px,py,r,color,core){
 if(!Number.isFinite(px+py+r)||r<=0||px+r<0||px-r>W||py+r<0||py-r>H)return;
 c.drawImage(haloSprite(core,color,.22),px-r,py-r,2*r,2*r);
}
function softHalo(x,y,rx,ry,center,mid){
 if(rx>0&&ry>0)c.drawImage(haloSprite(center,mid,.48),x-rx,y-ry,2*rx,2*ry);
}
function tunnelBloom(){c.save();c.globalCompositeOperation='screen';const phase=(20-routePhase(travel)%20)%20;for(let z=phase;z<(qualityLevel===2?145:85);z+=20){if(z<1.5||!inTunnel(travel+z))continue;for(const x of [-2.35,2.35]){const p=lightProject(x,6.85,z);if(p)glowAt(p[0],p[1],clamp(p[2]*.55,2,45),'#ffcc7a48','#fff2c8c0');}}c.restore();}
function lightBloom(){
 c.save();c.globalCompositeOperation='screen';
 for(const lamp of lampPositions(qualityLevel===2?170:100)){const pt=lightProject(lamp.head,LAMP_HEIGHT-.09,lamp.z);if(!pt)continue;const [x,y,k]=pt,r=clamp(k*.34,1.8,28);glowAt(x,y,r,'#ffcc7744','#fff6cd96');
  if(qualityLevel===2){const ground=lightProject(lamp.head,0,lamp.z);if(ground&&y>-H*.3){const [gx,gy]=ground;softHalo((x+gx)*.5,y+(gy-y)*.34,clamp(k*.95,4,85),Math.max(5,Math.abs(gy-y)*.43),'#ffe2a412','#ffdb9206');}}

 }
 c.restore();
}
// Peripheral speed trails: no WebGL canvas readback or ghosted traffic.
function motionFx(){if(!quality||mode!=='play'||speed<92)return;const intensity=clamp((speed-92)/110,0,1),cx=W*.5,cy=H*.42;c.save();c.globalAlpha=intensity*.14;c.strokeStyle=night?'#a2cbea':'#eaf1ed';c.lineWidth=1.2;c.beginPath();for(let i=0;i<12+qualityLevel*8;i++){const side=i%2?1:-1,t=(travel*.021+i*.618)%1,x=cx+side*W*(.33+t*.19),y=cy+H*(.15+((i*.371)%1)*.40)*t;c.moveTo(x,y);c.lineTo(x+(x-cx)*(.05+.06*intensity),y+(y-cy)*.10);}c.stroke();c.restore();}
let cinematicGradient=null,cinematicKey='';
const particles=Array.from({length:64},(_,i)=>({
 dx:Math.cos(i*2.399),dy:Math.sin(i*2.399),sx:i*.618,sy:i*.373,layer:i%3
}));
function cinematicFx(){const key=W+'|'+H+'|'+night;if(cinematicKey!==key){cinematicKey=key;const v=c.createRadialGradient(W*.5,H*.47,H*.29,W*.5,H*.47,Math.max(W,H)*.69);v.addColorStop(0,'#00000000');v.addColorStop(.7,night?'#04071330':'#121d2111');v.addColorStop(1,night?'#01030a8c':'#101e2850');cinematicGradient=v;}c.fillStyle=cinematicGradient;c.fillRect(0,0,W,H);
if(mode==='play'&&!night&&speed>95){for(let i=0;i<16;i++){let z=2+((i*8.1-travel*.5)%80+80)%80,x=W*.5+(Math.sin(i*10.73)*8-playerX)*H*.6/z,y=H*.43+H*.95/z,r=Math.min(3,8/z);if(y>H)continue;c.fillStyle='rgba(226,216,187,'+Math.max(0,.18-z/500)+')';c.beginPath();c.arc(x,y,Math.max(.5,r),0,6.283);c.fill();}}
if(mode==='over'&&crashTime){const t=(performance.now()-crashTime)/1000;if(t<.85){const cx=W*.5,cy=H*.63;c.save();c.globalCompositeOperation='screen';for(let i=0;i<(qualityLevel===2?34:16);i++){let x=cx+particles[i].dx*t*(70+i*5),y=cy+particles[i].dy*t*(60+i*2)+t*t*95;c.strokeStyle='rgba(255,171,65,'+(1-t/.85)*.8+')';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x-particles[i].dx*15,y-particles[i].dy*15);c.stroke();}c.restore();for(let i=0;i<(qualityLevel===2?8:4);i++){let x=cx+(i-3.5)*15+t*15,y=cy-t*(70+i*8),r=15+t*28;c.save();c.globalAlpha=(1-t/.85)*.16;softHalo(x,y,r,r,'#5f6568','#5f656880');c.restore();}}}}
function winterTrafficFx(){
 c.save();
 for(const v of traffic){
  if(v.changeTime>0&&v.changeTime<3.0&&v.z>2&&v.z<100){const progress=v.changeTime/3.0,fade=Math.min(1,progress*4,(1-progress)*4),tone=region===3?'#dce9ee':region===2?'#d7c29a':'#bfc9c6';for(let wheelSide of [-1,1])for(let puff=0;puff<2;puff++){const drift=(Math.sin(rideTime*17+puff*2.7+wheelSide)*.14),p=lightProject(v.x+wheelSide*.62-v.indicator*(.28+puff*.35)+drift,.18+puff*.10,v.z-1.7-puff*.48);if(p){c.globalAlpha=fade*(.16-puff*.045);c.fillStyle=tone;c.beginPath();c.ellipse(p[0],p[1],Math.max(.65,p[2]*(.12+puff*.045)),Math.max(.5,p[2]*(.035+puff*.012)),-.18*v.indicator,0,Math.PI*2);c.fill();}}c.globalAlpha=1;}
  if(region!==3||v.z<3||v.z>125)continue;
  if(qualityLevel&&v.z<62)for(const side of [-1,1])for(let i=0;i<5;i++){
   const p=lightProject(v.x+side*(.72+i*.09),.16+i*.045,v.z-2.4-i*.54);
   if(p){c.fillStyle='#d8e4e72e';c.beginPath();c.ellipse(p[0],p[1],Math.max(.4,p[2]*(.075+i*.025)),Math.max(.3,p[2]*.05),0,0,Math.PI*2);c.fill();}
  }
 }
 c.restore();
}
function weatherFx(){
 if(region===3){
  const distance=routePhase(travel),zone=routeSection(distance);
  if(zone.kind==='tunnel')return;
  {
   const time=performance.now()/1000;
   c.save();c.fillStyle='#fff';
   for(let j=0;j<16+qualityLevel*23;j++){
    const {layer,sx,sy}=particles[j], size=.55+layer*.62;
    c.globalAlpha=(zone.kind==='snow'?.65:.44)*(layer===2?.9:.6);
    const x=((sx+time*(.011+layer*.009))%1)*W+12*Math.sin(j+time*.7),y=((sy+time*(.045+.024*layer)+travel*.0005)%1)*H;
    c.beginPath();c.ellipse(x,y,size,size*(1.15+speed*.002),-.28,0,6.283);c.fill();
   }
   c.restore();
  }
  return;
 }
 if(region===1&&!night){
  const t=performance.now()*.001;
  c.save();
  for(let i=0;i<(qualityLevel===2?38:19);i++){
   const x=((t*.11+i*.617)%1)*W,y=H*(.48+.25*Math.sin(i*7+t*.22)**2);
   c.fillStyle='#ffd49756';c.fillRect(x,y,1+i%6,1);
  }
  if(qualityLevel===2){c.globalAlpha=.045;c.strokeStyle='#ffdfa5';c.lineWidth=1;c.beginPath();for(let i=0;i<7;i++){const y=H*(.42+i*.006);for(let j=0;j<=12;j++){const x=j*W/12,py=y+Math.sin(j*1.3+i+t*3)*2;j?c.lineTo(x,py):c.moveTo(x,py);}}c.stroke();}
  c.restore();return;
 }
 if(!night)return;const hx=W*(.5+steer*.09),hor=H*.43;for(let i=0;i<36;i++){let z=3+((i*7.13-travel*.8)%105+105)%105,px=hx+Math.sin(i*2.41)*W*.12*(20/z),py=hor+H*.22*(9/z)+Math.sin(i*.7)*H*.06,r=Math.max(.4,Math.min(2.4,10/z)),alpha=Math.max(0,1-Math.abs(px-hx)/(W*.29))*.15; if(py<hor||py>H*.84)continue;c.fillStyle='rgba(247,227,186,'+alpha+')';c.beginPath();c.ellipse(px,py,r,r*.7,0,0,Math.PI*2);c.fill();let reflect=hor+(py-hor)*1.9;if(reflect<H){c.fillStyle='rgba(196,186,154,'+(alpha*.25)+')';c.fillRect(px-r,reflect,r*2,r*3);}}
}
// Warm shared maps after the menu is interactive, or on demand if the ride starts first.
if(gpu&&window.requestIdleCallback)window.requestIdleCallback(()=>{if(!texMaps)texMaps=maps()});
const visibleTraffic=[];
graphicsLabel();
$('graphics').onclick=()=>chooseGraphics(choices[(choices.indexOf(preference)+1)%choices.length]);
fullscreenUI();

function chooseRegion(index){
 lastReflect=-Infinity;
 region=index;
 const r=regions[index];
 ROUTE_SECTIONS=r.sections;LOOP=r.sections.at(-1).end;
 trackPoints=index?(r.path??=makePath(index)):null;
 if(index&&!r.bounds){
  const x=trackPoints.map(p=>p[0]),z=trackPoints.map(p=>p[2]);
  const minX=Math.min(...x),maxX=Math.max(...x),minZ=Math.min(...z),maxZ=Math.max(...z);
  r.bounds={x:(minX+maxX)/2,z:(minZ+maxZ)/2,scale:Math.min(108/(maxX-minX),78/(maxZ-minZ))};
 }
 $('regionName').textContent=r.name;
 $('minimap').setAttribute('aria-label',r.name+' minimap');
 document.querySelectorAll('[data-region]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.region)===index)));
 try{localStorage.setItem('fr-region',index)}catch{}
 renderDirty=true;syncSky();updateMap();
}
const picker=$('regions');
$('regionOpen').onclick=$('garageRegion').onclick=()=>{picker.showModal();picker.querySelector('[aria-pressed=true]').focus()};
$('regionClose').onclick=()=>picker.close();
picker.querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{chooseRegion(Number(b.dataset.region));picker.close()});
chooseRegion(region);
setTimeMode(timeMode);
reset();setState();tiltUI();garageUI();loadBike();resize();syncSky();requestAnimationFrame(frame);
$('loadStage').textContent='Preparing cockpit…';
Promise.allSettled([cockpitArt.decode?.(),document.querySelector?.('.brand-crest')?.decode?.()]).then(()=>{$('loadingRide').hidden=true});
})();
