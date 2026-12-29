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
 function make(index,paint,api){
 const {rgb,box,roundedBox,mesh,quad,tri}=api,m=models[index],sport=m.form===0,trail=m.form===1,cruiser=m.form===3;
 const body=rgb(paint||m.color),black=rgb('#141a1e'),steel=rgb('#99a1a5'),engine=rgb('#454b4e'),rubber=rgb('#17191b'),gold=rgb(m.rim),lamp=rgb('#fff3d1'),seat=rgb(cruiser?'#504037':'#252a2d');
 const wheelbase=cruiser?1.78:1.58,front=wheelbase/2,rear=-front,r=trail?.365:.33,barY=cruiser?1.12:sport?.99:1.19;
 const chunks=[[],[],[],[]];const [root,fork,fw,rw]=chunks;
 function tube(out,a,b,r,col,mat=3,n=12){const d=b.map((v,i)=>v-a[i]),len=Math.hypot(...d);if(len<.0001)return;const axis=d.map(v=>v/len),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],u=[axis[1]*ref[2]-axis[2]*ref[1],axis[2]*ref[0]-axis[0]*ref[2],axis[0]*ref[1]-axis[1]*ref[0]],l=Math.hypot(...u);for(let i=0;i<3;i++)u[i]/=l;const v=[axis[1]*u[2]-axis[2]*u[1],axis[2]*u[0]-axis[0]*u[2],axis[0]*u[1]-axis[1]*u[0]];const pt=(base,t)=>base.map((q,i)=>q+r*(Math.cos(t)*u[i]+Math.sin(t)*v[i]));for(let i=0;i<n;i++){let t=i/n*6.2831853,k=(i+1)/n*6.2831853;quad(out,pt(a,t),pt(a,k),pt(b,k),pt(b,t),col,mat);tri.call(out,a,pt(a,k),pt(a,t),col,mat);tri.call(out,b,pt(b,t),pt(b,k),col,mat);}}
 function ring(out,z,w){const n=40,sections=8;for(let i=0;i<n;i++)for(let j=0;j<sections;j++){const p=(u,v)=>{const a=u/n*6.2831853,b=v/sections*6.2831853,rr=r-.043+.043*Math.cos(b);return [w*.5*Math.sin(b),r+rr*Math.cos(a),z+rr*Math.sin(a)]};quad(out,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),rubber,2);}
 for(const x of [-w*.38,w*.38]){for(let i=0;i<n;i++){const a=i/n*6.2831853,b=(i+1)/n*6.2831853,point=(s,t)=>[x,r+s*Math.cos(t),z+s*Math.sin(t)];quad(out,point(r*.86,a),point(r*.86,b),point(r*.72,b),point(r*.72,a),gold,3);}for(let i=0;i<(trail?12:7);i++){const a=i/(trail?12:7)*6.2831853;tube(out,[x,r,z],[x,r+r*.76*Math.cos(a),z+r*.76*Math.sin(a)],trail?.008:.016,gold,3,6);}}tube(out,[-w*.6,r,z],[w*.6,r,z],.07,steel,3);
 for(let i=0;i<24;i++){const a=i/24*6.2831853;if(trail)box(out,0,r+(r-.015)*Math.cos(a),z+(r-.015)*Math.sin(a),w*.84,.036,.045,black,2);}
 }
 ring(fw,front,trail?.16:.145);ring(rw,rear,cruiser?.23:.20);
 for(const x of [-.12,.12]){tube(root,[x,.49,rear],[x,.62,.2],.032,steel);tube(root,[x,.51,-.12],[x,.92,.37],.03,trail?body:steel);tube(root,[x,.51,-.12],[x,.90,-.46],.027,trail?body:steel);tube(fork,[x,r,front],[x,barY-.08,.42],.036,sport?gold:steel);tube(root,[x,.61,-.18],[x,.43,rear],.029,steel);}
 roundedBox(root,0,.42,0,.33,.34,.40,engine,3,.055);
 for(let i=0;i<8;i++)box(root,0,.49+i*.026,.025,.39,.012,.38,steel,3);
 for(const x of [-.17,.17]){tube(root,[x,.5,.12],[x,.32,.34],.043,steel);tube(root,[x,.32,.34],[x,.31,-.54],.037,steel);tube(root,[x,.31,-.54],[x,.43,-.95],.061,engine);}
 roundedBox(root,0,cruiser?.78:.84,.04,cruiser?.44:.39,.25,.64,body,3,.12);
 roundedBox(root,0,cruiser?.72:.87,-.51,cruiser?.36:.30,.10,.48,seat,0,.05);
 roundedBox(root,0,cruiser?.72:.83,-.83,.31,.10,.31,body,3,.045);
 box(root,0,cruiser?.76:.87,-1.00,.22,.055,.04,rgb('#ff3626'),4);
 tube(root,[-.12,.56,-.55],[-.12,.84,-.39],.04,gold);tube(root,[.12,.56,-.55],[.12,.84,-.39],.04,gold);
 if(sport){for(const x of [-.18,.18])roundedBox(root,x,.42,.26,.15,.48,.64,body,3,.07);roundedBox(fork,0,.72,.59,.46,.27,.43,body,3,.09);roundedBox(fork,0,.99,.49,.31,.15,.18,rgb('#374b55'),3,.055);for(const x of [-.13,.13])box(fork,x,.85,.82,.16,.06,.04,lamp,4);}
 else{tube(fork,[0,barY-.18,.49],[0,barY-.18,.64],.12,black);tube(fork,[0,barY-.18,.64],[0,barY-.18,.66],.10,lamp,4);}
 roundedBox(fork,0,r+.26,front,.23,.09,.43,body,3,.04);
 const handleWidth=cruiser?.54:trail?.47:sport?.40:.44;
 for(const side of [-1,1]){const x=side*handleWidth;tube(fork,[0,barY,.39],[x*.60,barY+.03,.36],.022,steel);tube(fork,[x*.60,barY+.03,.36],[x,barY+.06,.22],.024,steel);tube(fork,[x*.76,barY+.05,.25],[x*1.04,barY+.06,.22],.037,black);tube(fork,[x*.65,barY+.03,.36],[x*.97,barY+.31,.30],.015,steel);roundedBox(fork,x,barY+.26,.30,.19,.10,.055,steel,3,.024);box(fork,x,barY+.278,.268,.155,.066,.006,rgb('#43606d'),3);}
 roundedBox(fork,0,barY-.04,.36,.22,.07,.15,black,0,.028);box(fork,0,barY+.027,.36,.15,.006,.09,rgb('#b5edb5'),4);
 return chunks.map((a,i)=>({mesh:mesh(a),part:i,pivot:i===2?front:i===3?rear:.42,wheelY:r}));
 }
 return {models,palette,make};
})();
