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
 {name:'Bronze Trail',type:'Cruiser',color:'#424248',rim:'#ab8556',top:155,acc:80,hand:75,form:3}
 ];
 const palette=['#d5222d','#648e9c','#e4e0d6','#34383e','#d59b46','#477b56'];
 function make(index,paint,api,design="factory"){
 const {rgb,box,roundedBox,mesh,quad,tri}=api,m=models[index],sport=m.form===0,trail=m.form===1,cruiser=m.form===3;
 const body=rgb(paint||m.color),black=rgb('#141a1e'),steel=rgb('#929b9e'),engine=rgb('#333b40'),rubber=rgb('#17191b'),gold=rgb(m.rim),lamp=rgb('#fff3d1'),seat=rgb(cruiser?'#504037':'#252a2d');
 const carbon=design==='carbon',accent=rgb(design==='race'?'#f4ece0':design==='two-tone'?'#20262a':paint||m.color),paintMat=carbon?6:3;
 const wheelbase=cruiser?1.78:index===4?1.63:1.58,front=wheelbase/2,rear=-front,r=trail?.365:.33,barY=cruiser?1.12:sport?.99:1.19;
 const chunks=[[],[],[],[]];const [root,fork,fw,rw]=chunks;
 function tube(out,a,b,r,col,mat=3,n=12){const d=b.map((v,i)=>v-a[i]),len=Math.hypot(...d);if(len<.0001)return;const axis=d.map(v=>v/len),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],u=[axis[1]*ref[2]-axis[2]*ref[1],axis[2]*ref[0]-axis[0]*ref[2],axis[0]*ref[1]-axis[1]*ref[0]],l=Math.hypot(...u);for(let i=0;i<3;i++)u[i]/=l;const v=[axis[1]*u[2]-axis[2]*u[1],axis[2]*u[0]-axis[0]*u[2],axis[0]*u[1]-axis[1]*u[0]];const pt=(base,t)=>base.map((q,i)=>q+r*(Math.cos(t)*u[i]+Math.sin(t)*v[i]));for(let i=0;i<n;i++){let t=i/n*6.2831853,k=(i+1)/n*6.2831853;quad(out,pt(a,t),pt(a,k),pt(b,k),pt(b,t),col,mat);tri.call(out,a,pt(a,k),pt(a,t),col,mat);tri.call(out,b,pt(b,t),pt(b,k),col,mat);}}
 function ring(out,z,w){const n=64,sections=12;for(let i=0;i<n;i++)for(let j=0;j<sections;j++){const p=(u,v)=>{const a=u/n*6.2831853,b=v/sections*6.2831853,rr=r-.043+.043*Math.cos(b);return [w*.5*Math.sin(b),r+rr*Math.cos(a),z+rr*Math.sin(a)]};quad(out,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),rubber,2);}
 for(const x of [-w*.38,w*.38]){for(let i=0;i<n;i++){const a=i/n*6.2831853,b=(i+1)/n*6.2831853,point=(s,t)=>[x,r+s*Math.cos(t),z+s*Math.sin(t)];quad(out,point(r*.86,a),point(r*.86,b),point(r*.72,b),point(r*.72,a),gold,3);}for(let i=0;i<(trail?12:7);i++){const a=i/(trail?12:7)*6.2831853;tube(out,[x,r,z],[x,r+r*.76*Math.cos(a),z+r*.76*Math.sin(a)],trail?.008:.016,gold,3,6);}}tube(out,[-w*.6,r,z],[w*.6,r,z],.07,steel,3);
 for(let i=0;i<24;i++){const a=i/24*6.2831853;if(trail)box(out,0,r+(r-.015)*Math.cos(a),z+(r-.015)*Math.sin(a),w*.84,.036,.045,black,2);}
 }
 ring(fw,front,trail?.16:.145);ring(rw,rear,cruiser?.23:.20);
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
 for(const x of [-.12,.12]){tube(root,[x,.49,rear],[x,.62,.2],.032,steel);tube(root,[x,.51,-.12],[x,.92,.37],.03,trail?body:steel);tube(root,[x,.51,-.12],[x,.90,-.46],.027,trail?body:steel);tube(fork,[x,r,front],[x,barY-.08,.42],.036,sport?gold:steel);tube(root,[x,.61,-.18],[x,.43,rear],.029,steel);}
 roundedBox(root,0,.42,0,.33,.34,.40,engine,3,.055);
 for(let i=0;i<8;i++)box(root,0,.49+i*.026,.025,.39,.012,.38,steel,3);
 for(const x of [-.17,.17]){tube(root,[x,.5,.12],[x,.32,.34],.043,steel);tube(root,[x,.32,.34],[x,.31,-.54],.037,steel);tube(root,[x,.31,-.54],[x,.43,-.95],.061,engine);}
 // Sculpt the tank from elliptical sections rather than a rectangular block.
 function shell(out,sections,col,mat,shift=0){const N=32;for(let i=0;i<sections.length-1;i++)for(let j=0;j<N;j++){const p=(sec,k)=>{const [z,y,rx,ry]=sec,t=k/N*Math.PI*2;return [shift+rx*Math.cos(t),y+ry*Math.sin(t),z]};quad(out,p(sections[i],j),p(sections[i],j+1),p(sections[i+1],j+1),p(sections[i+1],j),col,mat);}}
 const tankY=cruiser?.88:.98;
 shell(root,[[-.34,tankY-.02,.02,.03],[-.23,tankY-.01,.13,.10],[-.05,tankY+.02,cruiser?.245:.215,.145],[.14,tankY+.01,.20,.13],[.30,tankY-.03,.13,.09],[.37,tankY-.06,.012,.015]],body,paintMat);
 tube(root,[0,tankY+.14,.03],[0,tankY+.151,.03],.058,steel,3,24);
 tube(root,[0,tankY+.151,.03],[0,tankY+.158,.03],.041,engine,3,24);
 if(design!=='factory')for(const side of [-1,1])shell(root,[[-.18,tankY+.10,.055,.01],[.02,tankY+.155,.065,.008],[.19,tankY+.095,.044,.008]],accent,paintMat);
 // Exposed crankcase covers, fasteners, layered cylinder heads and shock springs.
 for(const side of [-1,1]){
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
 
 roundedBox(root,0,cruiser?.72:.87,-.51,cruiser?.36:.30,.10,.48,seat,0,.05);
 shell(root,[[-1.03,cruiser?.79:.94,.015,.018],[-.91,cruiser?.80:.93,.115,.055],[-.72,cruiser?.77:.89,.16,.075],[-.59,cruiser?.75:.88,.09,.04]],body,paintMat);
 box(root,0,cruiser?.76:.87,-1.00,.22,.055,.04,rgb('#ff3626'),4);
 tube(root,[-.12,.56,-.55],[-.12,.84,-.39],.04,gold);tube(root,[.12,.56,-.55],[.12,.84,-.39],.04,gold);
 if(sport){for(const side of [-1,1]){
  // Tapered aero fairing with an integrated lower belly and dark intake.
  const x=side*.155;
  shell(root,[[-.31,.55,.01,.025],[-.20,.59,.066,.15],[-.04,.60,.105,.22],[.17,.61,.115,.24],[.37,.64,.10,.195],[.55,.68,.052,.10],[.65,.75,.01,.02]],body,paintMat,x);
  shell(root,[[-.28,.38,.012,.012],[-.1,.32,.07,.048],[.17,.33,.09,.07],[.37,.38,.045,.05],[.48,.42,.01,.01]],design==='factory'?engine:accent,design==='carbon'?6:3,side*.105);
  shell(root,[[.04,.66,.008,.008],[.17,.66,.016,.065],[.34,.69,.022,.070],[.43,.72,.008,.009]],black,0,side*.257);
  for(let i=0;i<3;i++)tube(root,[side*.25,.66-i*.024,.15],[side*.267,.69-i*.025,.33],.006,steel,3,6);
 }shell(fork,[[.29,.83,.08,.09],[.46,.83,.235,.18],[.64,.84,.235,.145],[.84,.85,.13,.075],[.91,.87,.04,.02]],body,paintMat);shell(fork,[[.36,1.07,.10,.045],[.45,1.09,.16,.075],[.58,1.08,.14,.055],[.68,1.02,.05,.02]],rgb('#40565f'),3);for(const x of [-.13,.13])box(fork,x,.85,.82,.16,.06,.04,lamp,4);}
 else{tube(fork,[0,barY-.18,.49],[0,barY-.18,.64],.12,black);tube(fork,[0,barY-.18,.64],[0,barY-.18,.66],.10,lamp,4);}
 roundedBox(fork,0,r+.26,front,.23,.09,.43,body,3,.04);
 const handleWidth=cruiser?.54:trail?.47:sport?.40:.44;
 for(const side of [-1,1]){const x=side*handleWidth;tube(fork,[0,barY,.39],[x*.60,barY+.03,.36],.022,steel);tube(fork,[x*.60,barY+.03,.36],[x,barY+.06,.22],.024,steel);tube(fork,[x*.76,barY+.05,.25],[x*1.04,barY+.06,.22],.037,black);tube(fork,[x*.65,barY+.03,.36],[x*.97,barY+.31,.30],.015,steel);roundedBox(fork,x,barY+.26,.30,.19,.10,.055,steel,3,.024);box(fork,x,barY+.278,.268,.155,.066,.006,rgb('#43606d'),3);}
 roundedBox(fork,0,barY-.04,.36,.22,.07,.15,black,0,.028);box(fork,0,barY+.027,.36,.15,.006,.09,rgb('#b5edb5'),4);
 for(let j=0;j<20;j++){const z=-.82+j*.038;box(root,-.185,.365,z,.027,.022,.030,engine,3);box(root,-.185,.455,z,.027,.022,.030,steel,3);}
 for(let j=0;j<12;j++){const z=-.66+j*.026;for(const side of [-1,1])box(root,side*.105,cruiser?.815:.965,z,.006,.003,.012,rgb('#777471'),0);}
 return chunks.map((a,i)=>({mesh:mesh(a),part:i,pivot:i===2?front:i===3?rear:.42,wheelY:r}));
 }
 return {models,palette,make};
})();
