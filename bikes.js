// Original procedural motorcycle designs. Mesh parts share one vehicle root.
window.ForestGarage = (() => {
 const models=[
 {name:'Vortex R',type:'Sport',color:'#d5222d',rim:'#ce9b39',top:188,acc:94,hand:89,form:0},
 {name:'Bramble 900',type:'Scrambler',color:'#b62e28',rim:'#a77a43',top:152,acc:76,hand:83,form:1},
 {name:'Glacier GT',type:'Sport',color:'#648e9c',rim:'#d7a740',top:181,acc:90,hand:91,form:0},
 {name:'Silverline',type:'Café racer',color:'#e4e0d6',rim:'#7b8389',top:160,acc:82,hand:88,form:2},
 {name:'Apex R',type:'Super sport',color:'#c32636',rim:'#89929a',top:195,acc:98,hand:92,form:0},
 {name:'Ivory 650',type:'Roadster',color:'#e6dacf',rim:'#899093',top:148,acc:74,hand:80,form:2},
 {name:'Shadow 1000',type:'Cruiser',color:'#3b3f43',rim:'#6e7476',top:146,acc:78,hand:73,form:3},
 {name:'Bronze Trail',type:'Cruiser',color:'#424248',rim:'#ab8556',top:155,acc:80,hand:75,form:3},
 {name:'Atlas 850',type:'Adventure',color:'#ef7529',rim:'#a5afb0',top:171,acc:86,hand:87,form:1},
 {name:'Fern MX',type:'Motocross',color:'#83cf36',rim:'#414749',top:140,acc:93,hand:98,form:1},
 {name:'Lagoon 300',type:'Scooter',color:'#197b91',rim:'#a5afb0',top:128,acc:73,hand:96,form:2},
 {name:'Volt S',type:'Electric',color:'#f4cd20',rim:'#303539',top:185,acc:100,hand:90,form:0}
 ];
 const palette=['#d5222d','#648e9c','#e4e0d6','#34383e','#d59b46','#477b56'];
 function make(index,paint,api,design="factory"){
 const {rgb,box,roundedBox,mesh,quad,tri}=api,m=models[index],sport=m.form===0,trail=m.form===1,cruiser=m.form===3;
 const scooter=index===10,electric=index===11;
 const body=rgb(paint||m.color),black=rgb('#141a1e'),steel=rgb('#929b9e'),engine=rgb('#333b40'),rubber=rgb('#17191b'),gold=rgb(m.rim),lamp=rgb('#fff3d1'),seat=rgb(cruiser?'#504037':'#252a2d');
 const carbon=design==='carbon',accent=rgb(design==='race'?'#f4ece0':design==='two-tone'?'#20262a':paint||m.color),paintMat=carbon?6:9;
 const wheelbase=cruiser?1.78:index===4?1.63:1.58,front=wheelbase/2,rear=-front,r=trail?.365:.33,barY=cruiser?1.12:sport?1.00:1.15;
 const chunks=[[],[],[],[]];const [root,fork,fw,rw]=chunks;
 function tube(out,a,b,r,col,mat=3,n=12){const d=b.map((v,i)=>v-a[i]),len=Math.hypot(...d);if(len<.0001)return;const axis=d.map(v=>v/len),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],u=[axis[1]*ref[2]-axis[2]*ref[1],axis[2]*ref[0]-axis[0]*ref[2],axis[0]*ref[1]-axis[1]*ref[0]],l=Math.hypot(...u);for(let i=0;i<3;i++)u[i]/=l;const v=[axis[1]*u[2]-axis[2]*u[1],axis[2]*u[0]-axis[0]*u[2],axis[0]*u[1]-axis[1]*u[0]];const pt=(base,t)=>base.map((q,i)=>q+r*(Math.cos(t)*u[i]+Math.sin(t)*v[i]));for(let i=0;i<n;i++){let t=i/n*6.2831853,k=(i+1)/n*6.2831853;quad(out,pt(a,t),pt(a,k),pt(b,k),pt(b,t),col,mat);tri.call(out,a,pt(a,k),pt(a,t),col,mat);tri.call(out,b,pt(b,t),pt(b,k),col,mat);}}
 // Indexed angular samples are emitted as smooth-normal triangle data.
 function smoothQuad(out,a,b,c,d,col,mat){
  for(const v of [a,b,c,a,c,d])out.push(...v[0],...v[1],...col,mat);
 }
 function normalize(v){const n=Math.hypot(...v)||1;return v.map(x=>x/n);}
 function ring(out,z,w){
  const N=api.detail===false?48:72,profile=[[-.42,.70],[-.51,.76],[-.52,.86],[-.43,.94],[-.27,.986],[0,1],[.27,.986],[.43,.94],[.52,.86],[.51,.76],[.42,.70],[-.42,.70]];
  function tyre(i,j){const a=i/N*Math.PI*2,[xx,rr]=profile[j],p=profile[(j+profile.length-2)%(profile.length-1)],q=profile[(j+1)%(profile.length-1)],dx=(q[0]-p[0])*w,dr=(q[1]-p[1])*r;
   return [[xx*w,r+rr*r*Math.cos(a),z+rr*r*Math.sin(a)],normalize([-dr,dx*Math.cos(a),dx*Math.sin(a)])];}
  for(let i=0;i<N;i++)for(let j=0;j<profile.length-1;j++)smoothQuad(out,tyre(i,j),tyre(i+1,j),tyre(i+1,j+1),tyre(i,j+1),rubber,2);
  const rimR=r*.748,inner=r*.65;
  for(const side of [-1,1]){
   const x=side*w*.38;
   for(let i=0;i<N;i++){const a=i/N*Math.PI*2,b=(i+1)/N*Math.PI*2,pt=(rad,t,xx=x)=>[xx,r+rad*Math.cos(t),z+rad*Math.sin(t)];
    quad(out,pt(rimR,a),pt(rimR,b),pt(inner,b),pt(inner,a),gold,3);
    quad(out,pt(rimR,a),pt(rimR,a,-x),pt(rimR,b,-x),pt(rimR,b),gold,3);
    if(i%2===0&&sport)quad(out,pt(rimR+.006,a),pt(rimR+.006,b),pt(rimR-.004,b),pt(rimR-.004,a),rgb('#c7caca'),3);
   }
   // Split forged spokes on sports models; thin laced spokes on classics.
   const spokes=trail?18:cruiser?12:5;
   for(let i=0;i<spokes;i++){
    const a=i/spokes*Math.PI*2,p=(rad,t)=>[x,r+rad*Math.cos(t),z+rad*Math.sin(t)];
    if(sport){for(const d of [-1,1]){const A=p(.07,a),B=p(r*.49,a+d*.15),C=p(rimR-.012,a+d*.23);tube(out,A,B,.019,gold,3,8);tube(out,B,C,.013,gold,3,8);}}
    else tube(out,p(.055,a),p(rimR-.013,a+.16),trail?.006:.011,gold,3,6);
   }
  }
  tube(out,[-w*.58,r,z],[w*.58,r,z],.058,engine,3,20);
  // Rubber tread grooves are short dark strips, following the curved profile.
  for(let i=0;i<(trail?44:30);i++){
   const a=i/(trail?44:30)*Math.PI*2;
   for(const side of [-1,1]){
    const p=(x,t,rr)=>[x*w,r+rr*Math.cos(t),z+rr*Math.sin(t)];
    const x1=side*.17,x2=side*.47;
    quad(out,p(x1,a,r*.999),p(x2,a+(side===1?.08:-.08),r*.945),p(x2,a+(side===1?.08:-.08)+.022,r*.946),p(x1,a+.021,r*1.001),rgb('#080b0c'),2);
   }
  }
 }
 ring(fw,front,trail?.16:.14);ring(rw,rear,cruiser?.25:sport?.22:.185);
 // Brake rotors, radial drill marks, calipers and hub hardware.
 for(const [out,z,w] of [[fw,front,.145],[rw,rear,cruiser?.23:.20]]){
  for(const side of [-1,1]){
   const x=side*(w*.48+.013),outer=r*.78,inner=r*.54;
   for(let i=0;i<48;i++){
    const a=i/48*Math.PI*2,b=(i+1)/48*Math.PI*2,pt=(rad,t)=>[x,r+rad*Math.cos(t),z+rad*Math.sin(t)];
    quad(out,pt(inner,a),pt(outer,a),pt(outer,b),pt(inner,b),i%4===0?engine:steel,3);
    if(i%4===0){const t=a+.02;const cy=r+(outer-.027)*Math.cos(t),cz=z+(outer-.027)*Math.sin(t);
     tube(out,[x,cy,cz],[x+side*.003,cy,cz],.009,black,0,6);}
   }
   for(let i=0;i<5;i++){const t=i/5*Math.PI*2,cy=r+.078*Math.cos(t),cz=z+.078*Math.sin(t);tube(out,[x,cy,cz],[x+side*.012,cy,cz],.012,steel,3,6);}
   roundedBox(out,x,r+.12,z-.13,.055,.105,.12,sport?gold:engine,3,.018);
  }
 }
 for(const x of [-.12,.12]){tube(root,[x,.49,rear],[x,.62,.2],.032,trail?body:engine);tube(root,[x,.51,-.12],[x,.92,.37],.035,trail?body:sport?engine:steel);tube(root,[x,.51,-.12],[x,.90,-.46],.035,trail?body:sport?engine:steel);tube(fork,[x,r,front],[x,r+.30,front-.13],.029,steel,3,20);tube(fork,[x,r+.18,front-.08],[x,barY-.08,.42],.046,sport?gold:engine,3,20);tube(fork,[x,r+.18,front-.08],[x,r+.23,front-.10],.051,black,2,20);tube(root,[x,.61,-.18],[x,.43,rear],sport?.043:.029,sport?engine:steel);}
 if(!scooter&&!electric){roundedBox(root,0,.42,0,.33,.34,.40,engine,3,.055);
 for(let i=0;i<8;i++)box(root,0,.49+i*.026,.025,.39,.012,.38,steel,3);
 for(const x of [-.17,.17]){tube(root,[x,.5,.12],[x,.32,.34],.043,steel);tube(root,[x,.32,.34],[x,.31,-.54],.037,steel);tube(root,[x,.31,-.54],[x,.43,-.95],.061,engine);}
 }
 // Sculpt the tank from elliptical sections rather than a rectangular block.
 function shell(out,sections,col,mat,shift=0){
  const N=api.detail===false?24:40,sub=api.detail===false?2:4,M=(sections.length-1)*sub;
  function at(t){const f=Math.max(0,Math.min(sections.length-1,t)),i=Math.min(sections.length-2,Math.floor(f)),u=f-i,p=sections[Math.max(0,i-1)],a=sections[i],b=sections[i+1],q=sections[Math.min(sections.length-1,i+2)];
   return a.map((v,k)=>.5*((2*v)+(-p[k]+b[k])*u+(2*p[k]-5*v+4*b[k]-q[k])*u*u+(-p[k]+3*v-3*b[k]+q[k])*u*u*u));}
  function p(i,j){const [z,y,rx,ry]=at(i/sub),t=j/N*Math.PI*2;return [shift+Math.max(.004,rx)*Math.cos(t),y+Math.max(.004,ry)*Math.sin(t),z];}
  function v(i,j){const P=p(i,j),A=p(i,j+.15),B=p(Math.min(M,i+.1),j),C=p(Math.max(0,i-.1),j),u=A.map((x,k)=>x-P[k]),w=B.map((x,k)=>x-C[k]);return [P,normalize([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]])];}
  for(let i=0;i<M;i++)for(let j=0;j<N;j++)smoothQuad(out,v(i,j),v(i,j+1),v(i+1,j+1),v(i+1,j),col,mat);
 }

 const tankY=cruiser?.88:.98;
 if(!scooter){shell(root,[[-.34,tankY-.02,.02,.03],[-.23,tankY-.01,.13,.10],[-.05,tankY+.02,cruiser?.245:.215,.145],[.14,tankY+.01,.20,.13],[.30,tankY-.03,.13,.09],[.37,tankY-.06,.012,.015]],body,paintMat);
 tube(root,[0,tankY+.14,.03],[0,tankY+.151,.03],.058,steel,3,24);
 tube(root,[0,tankY+.151,.03],[0,tankY+.158,.03],.041,engine,3,24);
 if(design!=='factory')for(const side of [-1,1])shell(root,[[-.18,tankY+.10,.055,.01],[.02,tankY+.155,.065,.008],[.19,tankY+.095,.044,.008]],accent,paintMat);
 }
 // Exposed crankcase covers, fasteners, layered cylinder heads and shock springs.
 if(!scooter&&!electric)for(const side of [-1,1]){
  const x=side*.18;
  tube(root,[x,.57,-.025],[x+side*.045,.57,-.025],.13,engine,3,24);
  tube(root,[x+side*.045,.57,-.025],[x+side*.06,.57,-.025],.105,steel,3,24);
  for(let j=0;j<6;j++){const t=j/6*Math.PI*2;const y=.57+.09*Math.cos(t),z=-.025+.09*Math.sin(t);tube(root,[x+side*.057,y,z],[x+side*.066,y,z],.009,black,3,6);}
  for(let j=0;j<10;j++){const t=j/10*Math.PI*2;const y=.51+j*.028,z=-.46+j*.018;const a=[side*.125+.033*Math.cos(t),y,z+.033*Math.sin(t)],b=[side*.125+.033*Math.cos(t+1.5),y+.025,z+.033*Math.sin(t+1.5)];tube(root,a,b,.008,steel,3,6);}
  tube(root,[side*.19,.35,-.48],[side*.20,.40,-.96],cruiser?.077:.055,steel,3,20);
  tube(root,[side*.20,.40,-.96],[side*.20,.405,-1.01],cruiser?.055:.036,black,0,20);
  tube(root,[side*.15,.42,-.16],[side*.36,.42,-.16],.019,steel,3,10);
  tube(root,[side*.24,.42,-.16],[side*.36,.42,-.16],.026,black,2,10);
 }
 
 shell(root,[[-.80,cruiser?.78:.94,.035,.014],[-.66,cruiser?.80:.95,.15,.045],[-.44,cruiser?.79:.925,.16,.038],[-.29,cruiser?.80:.93,.105,.035],[-.22,cruiser?.80:.94,.021,.01]],seat,0);
 shell(root,[[-1.03,cruiser?.79:sport?1.00:.94,.015,.018],[-.91,cruiser?.80:sport?.99:.93,.115,.055],[-.72,cruiser?.77:sport?.94:.89,.16,.075],[-.59,cruiser?.75:.88,.12,.05]],body,paintMat);
 box(root,0,cruiser?.76:sport?.985:.87,-1.015,sport?.15:.22,.035,.025,rgb('#ff3626'),4);
 tube(root,[-.12,.56,-.55],[-.12,.84,-.39],.04,gold);tube(root,[.12,.56,-.55],[.12,.84,-.39],.04,gold);
 if(sport){shell(root,[[-.30,.84,.04,.03],[-.16,.84,.165,.10],[.04,.85,.20,.11],[.24,.83,.19,.10],[.42,.83,.15,.075],[.55,.83,.045,.023]],body,paintMat);for(const side of [-1,1]){
  // Tapered aero fairing with an integrated lower belly and dark intake.
  const x=side*(index===2?.17:index===4?.16:.15);
  shell(root,[[-.31,.55,.01,.025],[-.20,.59,.066,.15],[-.04,.60,.105,.22],[.17,.61,.115,.24],[.37,.64,.10,.195],[.55,.68,.052,.10],[.65,.75,.01,.02]],body,paintMat,x);
  shell(root,[[-.28,.38,.012,.012],[-.1,.32,.07,.048],[.17,.33,.09,.07],[.37,.38,.045,.05],[.48,.42,.01,.01]],design==='factory'?engine:accent,design==='carbon'?6:3,side*.105);
  shell(root,[[.04,.66,.008,.008],[.17,.66,.016,.065],[.34,.69,.022,.070],[.43,.72,.008,.009]],black,0,side*.257);
  for(let i=0;i<3;i++)tube(root,[side*.25,.66-i*.024,.15],[side*.267,.69-i*.025,.33],.006,steel,3,6);
 }shell(fork,[[.27,.86,.08,.058],[.43,.87,.25,.155],[.60,.87,.235,.13],[.76,.87,.185,.085],[.91,.865,.05,.026],[.95,.86,.005,.004]],body,paintMat);
 const screenRise=index===2?.09:index===4?-.025:0; shell(fork,[[.30,1.15+screenRise,.025,.022],[.36,1.145+screenRise,.108,.03],[.49,1.10+screenRise*.75,.155,.03],[.64,1.026,.145,.018],[.73,.975,.075,.011]],rgb('#263c47'),3);
 for(const side of [-1,1]){
  const p=(x,y,z)=>[side*x,y,z];
  quad(fork,p(.045,.89,.92),p(.19,.94,.79),p(.205,.91,.79),p(.062,.868,.92),black,0);
  quad(fork,p(.054,.89,.924),p(.182,.928,.80),p(.188,.918,.80),p(.068,.88,.924),lamp,4);
  // black aero ducts with short body-colored fins
  quad(fork,p(.07,.82,.92),p(.19,.85,.79),p(.17,.81,.79),p(.09,.80,.90),black,0);
  if(index===4){quad(fork,p(.18,.78,.67),p(.34,.76,.66),p(.34,.76,.48),p(.19,.79,.45),black,6);quad(fork,p(.19,.75,.67),p(.34,.74,.66),p(.34,.74,.48),p(.19,.76,.45),black,6);}else tube(fork,p(.20,.83,.60),p(.27,.82,.59),.012,accent,paintMat,8);
 }
 }
 else{tube(fork,[0,barY-.18,.49],[0,barY-.18,.64],.12,black);tube(fork,[0,barY-.18,.64],[0,barY-.18,.66],.10,lamp,4);}
 for(let i=0;i<28;i++){
  const a=-.80+i/28*1.7,b=-.80+(i+1)/28*1.7;
  const p=(x,t)=>[x,r+(r+.038)*Math.cos(t),front+(r+.038)*Math.sin(t)];
  quad(fork,p(-.115,a),p(-.115,b),p(.115,b),p(.115,a),body,paintMat);
  for(const side of [-1,1])quad(fork,p(side*.115,a),p(side*.115,b),[side*.09,r+(r+.018)*Math.cos(b),front+(r+.018)*Math.sin(b)],[side*.09,r+(r+.018)*Math.cos(a),front+(r+.018)*Math.sin(a)],body,paintMat);
 }

 const handleWidth=cruiser?.54:trail?.47:sport?.40:.44;
 for(const side of [-1,1]){const x=side*handleWidth;tube(fork,[0,barY,.39],[x*.60,barY+.03,.36],.022,steel);tube(fork,[x*.60,barY+.03,.36],[x,barY+.06,.22],.024,steel);tube(fork,[x*.76,barY+.05,.25],[x*1.04,barY+.06,.22],.037,black);const my=barY+(sport?.105:.28),mz=sport?.48:.30; tube(fork,[x*.65,barY+.03,.36],[x*.98,my,mz],.013,black,3);roundedBox(fork,x,my,mz,.19,sport?.064:.10,.055,black,3,.024);box(fork,x,my+.014,mz-.032,.151,sport?.038:.064,.006,rgb('#6a8592'),3);
 tube(fork,[x*.70,barY+.06,.22],[x*.95,barY+.04,.30],.010,steel,3,8);}
 roundedBox(fork,0,barY-.04,.36,.22,.07,.15,black,0,.028);box(fork,0,barY+.027,.36,.15,.006,.09,rgb('#b5edb5'),4);
 for(let j=0;j<20;j++){const z=-.82+j*.038;box(root,-.185,.365,z,.027,.022,.030,engine,3);box(root,-.185,.455,z,.027,.022,.030,steel,3);}
 for(let j=0;j<12;j++){const z=-.66+j*.026;for(const side of [-1,1])box(root,side*.105,cruiser?.815:.965,z,.006,.003,.012,rgb('#777471'),0);}

 // Distinct bodies keep the reference's step-through, sport and cruiser silhouettes.
 if(scooter){
  shell(root,[[-.98,.55,.025,.06],[-.85,.60,.21,.23],[-.60,.65,.25,.23],[-.34,.62,.20,.17],[-.23,.49,.08,.07]],body,paintMat);
  shell(root,[[.12,.47,.08,.04],[.27,.57,.24,.16],[.37,.77,.25,.25],[.48,.86,.20,.22],[.57,.84,.06,.04]],body,paintMat);
  roundedBox(root,0,.34,-.03,.43,.055,.48,black,2,.025);
  for(const x of [-.14,-.07,0,.07,.14])tube(root,[x,.372,-.22],[x,.372,.16],.006,steel,3,8);
  for(const side of [-1,1]){
   for(let j=0;j<4;j++)tube(root,[side*.242,.53+j*.045,-.72],[side*.238,.58+j*.045,-.57],.008,black,0,8);
   tube(root,[side*.15,.30,-.60],[side*.16,.30,-.94],.065,engine,3,16);
  }
  shell(fork,[[.31,1.15,.035,.04],[.40,1.18,.23,.085],[.52,1.16,.15,.08],[.59,1.13,.035,.035]],body,paintMat);
 }
 if(cruiser){
  // Angled, finned V-twin cylinder banks and a round chrome air cleaner.
  for(const dir of [-1,1]){
   tube(root,[0,.49,-.02],[0,.79,dir*.19],.116,engine,3,24);
   for(let j=0;j<7;j++)roundedBox(root,0,.56+j*.03,dir*(.035+j*.022),.29,.012,.16,steel,3,.015);
   tube(root,[.18,.48,dir*.11],[.28,.29,dir*.20],.029,steel,3,16);
  }
  tube(root,[.20,.64,0],[.29,.64,0],.14,steel,3,32);
  tube(root,[.29,.64,0],[.298,.64,0],.11,black,0,32);
  for(const side of [-1,1])tube(root,[side*.22,.28,.10],[side*.24,.28,-.98],.048,steel,3,24);
 }
 if(index===8){
  shell(fork,[[.33,1.36,.02,.025],[.39,1.32,.16,.03],[.50,1.20,.19,.035],[.58,1.04,.15,.025]],rgb('#617983'),3);
  for(const side of [-1,1]){
   roundedBox(root,side*.26,.55,-.65,.24,.34,.42,engine,3,.035);
   roundedBox(root,side*.26,.88,-.65,.25,.035,.43,steel,3,.018);
   tube(root,[side*.29,.42,.20],[side*.29,.73,.28],.018,steel,3,12);
   tube(fork,[side*.32,1.15,.26],[side*.45,1.15,.32],.032,body,paintMat,12);
  }
 }
 if(index===9){
  shell(fork,[[.46,.80,.035,.02],[.64,.82,.12,.035],[.89,.82,.11,.025],[1.08,.79,.015,.01]],body,paintMat);
  roundedBox(fork,0,1.03,.53,.22,.17,.045,body,paintMat,.018);
 }
 if(electric){
  roundedBox(root,0,.39,0,.37,.39,.43,engine,6,.045);
  for(let j=0;j<8;j++)box(root,.19,.44+j*.035,0,.01,.009,.35,steel,3);
 }
 if(sport){
  // Swept graphics, flush fasteners and small amber indicators.
  for(const side of [-1,1]){
   shell(root,[[-.18,.52,.004,.01],[.02,.53,.012,.035],[.26,.64,.012,.04],[.43,.74,.004,.008]],accent,paintMat,side*.265);
   for(const z of [.12,.32])tube(root,[side*.263,.71,z],[side*.274,.71,z],.009,steel,3,8);
   tube(fork,[side*.23,.91,.64],[side*.28,.91,.64],.014,black,0,12);
   tube(fork,[side*.28,.91,.64],[side*.29,.91,.64],.012,rgb('#e69b30'),4,12);
  }
 }
 return chunks.map((a,i)=>({mesh:mesh(a),part:i,pivot:i===2?front:i===3?rear:.42,wheelY:r}));
 }
 return {models,palette,make};
})();

// Column-major transforms shared by the WebGL and CPU impact renderers.
window.ForestImpact=(()=>{
 const {sin,cos,PI}=Math;
 const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,f)=>a.map(v=>v*f);
 const unit=a=>mul(a,1/(Math.hypot(...a)||1));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const basis=(x,y,z,p)=>[...x,0,...y,0,...z,0,...p,1];
 const at=(m,x,y,z,w=1)=>[0,1,2].map(i=>m[i]*x+m[i+4]*y+m[i+8]*z+w*m[i+12]);
 const matrix=fn=>{
  const p=fn(0,0,0),axis=(...a)=>add(fn(...a),mul(p,-1));
  return basis(axis(1,0,0),axis(0,1,0),axis(0,0,1),p);
 };
 function rotate(x,y,z,roll,pitch,yaw){
  [y,z]=[y*cos(pitch)-z*sin(pitch),z*cos(pitch)+y*sin(pitch)];
  [x,y]=[x*cos(roll)-y*sin(roll),y*cos(roll)+x*sin(roll)];
  return [x*cos(yaw)-z*sin(yaw),y,z*cos(yaw)+x*sin(yaw)];
 }
 function smooth(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 function hop(t,d,h){const p=t/d;return p>0&&p<1?4*h*p*(1-p):0}
 function bikePose(parts,t,s,force){
  const drop=smooth((t-.055)/.58),slide=smooth(t/1.75);
  const roll=s*(1.42*drop+sin(14*t)*.3*force*Math.exp(-2*t)+.18*hop(t-.64,.24,1));
  const pitch=-force*(.62*sin(Math.min(PI,t*5.1))+.14*hop(t-.63,.3,1));
  const fork=s*.52*smooth(t/.16)*(1-.42*slide),compression=.115*force*hop(t,.23,1);
  let min=Infinity;
  const matrices=parts.map(({part,pivot,wheelY,mesh})=>{
   const m=matrix((x,y,z)=>{
    if(part>=2){
     const spin=-(9+force*65)*(1-Math.exp(-2*t))*.5;
     [x,y,z]=rotate(x,y-wheelY,z-pivot,0,spin,0);
     y+=wheelY;z+=pivot;
    }
    if(part===1||part===2){
     if(part===2){y+=compression;z-=compression*.34}
     [x,y,z]=rotate(x,y,z-.42,0,0,fork);z+=.42;
    }
    return rotate(x,y-.48,z,roll,pitch,s*(.15*drop+.94*slide));
   });
   const data=mesh.support||mesh.data,stride=mesh.support?3:10;
   for(let i=0;i<data.length;i+=stride)min=Math.min(min,m[1]*data[i]+m[5]*data[i+1]+m[9]*data[i+2]+m[13]);
   return m;
  });
  const air=force*(hop(t-.09,.49,.36)+hop(t-.6,.23,.098)+hop(t-.84,.14,.028));
  for(const m of matrices)m[13]+=.023-min+air;
  return {matrices,air,roll,compression};
 }
 // A constrained fall: fixed bone lengths, local joint angles and ground support.
 function riderPose(t,s,force){
  const release=smooth((t-.045)/.36),fall=smooth((t-.10)/.64),settle=smooth((t-.76)/.94);
  const twist=s*(1.05*fall+(PI-1.05)*settle);
  const rotation=(x,y,z)=>rotate(x*cos(twist)-z*sin(twist),y,x*sin(twist)+z*cos(twist),
   -s*.39*fall*(1-settle),.33+1.16*fall+.08*settle,-s*.42*fall);
  const shapes=[],joints=[];
  function sphere(p,x,y,z,color){
   shapes.push({color,m:basis(rotation(x,0,0),rotation(0,y,0),rotation(0,0,z),p)});
  }
  function bone(a,dir,len,r,color){
   const y=unit(rotation(...dir)),x=unit(cross(y,Math.abs(y[2])<.85?[0,0,1]:[1,0,0])),z=cross(x,y);
   const b=add(a,mul(y,len));
   joints.push({a,b,len});
   shapes.push({color,m:basis(mul(x,r),mul(y,len/2+r*.53),mul(z,r),add(a,mul(y,len/2)))});
   return b;
  }
  const hip=[0,0,0],chest=bone(hip,[0,1,0],.48,.19,'jacket');
  sphere(hip,.19,.14,.15,'suit');
  sphere(add(chest,rotation(0,-.11,-.09)),.18,.225,.098,'armor');
  sphere(add(chest,rotation(0,-.09,-.183)),.143,.025,.014,'stripe');
  const helmet=add(chest,rotation(0,.244,.052));
  sphere(helmet,.159,.181,.188,'helmet');
  sphere(add(helmet,rotation(0,.025,.085)),.163,.092,.132,'visor');
  sphere(add(helmet,rotation(0,.052,-.158)),.095,.021,.032,'stripe');
  for(const side of [-1,1]){
   const flail=side*sin(t*8)*release*(1-settle);
   const shoulder=add(chest,rotation(side*.19,-.03,0));
   sphere(shoulder,.103,.11,.115,'armor');
   const elbow=bone(shoulder,[side*(.39+.5*release),-.95+release*(.93+flail),.16+.6*release-.66*fall],.305,.079,'jacket');
   sphere(elbow,.081,.083,.081,'armor');
   const hand=bone(elbow,[side*(.03+.52*flail),-.17+release*.85,.98-.88*fall],.278,.068,'suit');
   sphere(hand,.067,.079,.086,'glove');
   const pelvis=add(hip,rotation(side*.122,0,0));
   const knee=bone(pelvis,[side*(.36+.25*flail),-.61-.55*release,.94-.72*release+.15*settle],.422,.107,'suit');
   sphere(knee,.099,.112,.098,'armor');
   const foot=bone(knee,[side*.04,-.97,-.87+.56*release+.31*flail],.423,.084,'boot');
   sphere(add(foot,rotation(0,0,.055)),.083,.079,.143,'boot');
  }
  let min=Infinity;
  for(const {m} of shapes)min=Math.min(min,m[13]-Math.hypot(m[1],m[5],m[9]));
  const air=hop(t-.055,.72,.54*force)+hop(t-.79,.21,.082*force)+hop(t-1.01,.14,.028*force);
  const lift=Math.max(.81*(1-fall),.025-min)+air;
  for(const {m} of shapes)m[13]+=lift;
  return {shapes,joints,air};
 }
 return {bikePose,riderPose,smooth,at};
})();
