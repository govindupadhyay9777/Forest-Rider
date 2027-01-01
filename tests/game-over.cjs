const assert=require('node:assert'),fs=require('fs');
global.window=global;global.innerWidth=844;global.innerHeight=390;global.screen={orientation:{angle:90}};global.devicePixelRatio=1;
let tags={},mem={},events={},skySerial=0;
const fake=()=>new Proxy(function(){},{get:(t,k)=>k in t?t[k]:fake(),apply:()=>fake()});
function el(id){
 if(tags[id])return tags[id];
 let e=fake();const properties={},classes=new Set();
 Object.assign(e,{style:{setProperty:(k,v)=>properties[k]=v,removeProperty:k=>delete properties[k],getPropertyValue:k=>properties[k]||''},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},toDataURL:()=> 'data:image/png;base64,'+(++skySerial),clientWidth:844,clientHeight:390,width:124,height:92,dataset:{},addEventListener:(n,f)=>events[id+n]=f,getContext:t=>t==='webgl'?null:fake(),querySelectorAll:()=>[],open:false});return tags[id]=e
}
global.document={getElementById:el,querySelectorAll:()=>[],createElement:()=>el(Math.random()),hidden:false,addEventListener(){}};
global.localStorage={setItem:(k,v)=>mem[k]=String(v),getItem:k=>mem[k]};global.matchMedia=()=>({matches:true});global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.Image=class{};global.Audio=class{play(){return Promise.resolve();}pause(){}};
require(process.cwd()+'/bikes.js');
require(process.cwd()+'/music.js');
eval(fs.readFileSync('script.js','utf8').replace('chooseRegion(region);','window.run=src=>eval(src);chooseRegion(region);'));

const calls=[],effects=[];
global.Audio=class{constructor(src){this.src=src}play(){effects.push(this.src);return Promise.resolve()}pause(){}};
global.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
const main={name:'Main',lang:'en-US',default:true},other={name:'Second',lang:'en-GB',localService:true};
global.speechSynthesis={getVoices:()=>[main,other],speak:u=>calls.push(u),cancel(){}};
run(`
muted=false;reset();mode='play';end();end();
assert.equal(effects.filter(x=>x.includes('game-over-once')).length,1);
playGameOver();assert.equal(effects.length,1);assert.equal(calls.length,0);
assert(!$('result').classList.contains('hidden'));
muted=true;mode='play';end();assert.equal(effects.length,1);
muted=false;reset();mode='play';end();assert.equal(effects.length,2);
$('gameOverSound').onclick();reset();mode='play';end();assert.equal(effects.length,2);assert.equal(mem['fr-game-over-sound'],'off');
$('gameOverSound').onclick();reset();mode='play';end();assert.equal(effects.length,3);
$('musicSelect').onclick();assert.equal(musicSelection,1);assert.equal(music.src,'audio/music/music-2.mp3');
assert.equal(mem['fr-music-track'],'1');
$('musicSelect').onclick();assert.equal(musicSelection,0);
console.log('Uploaded game-over cue, duplicate guard, mute, restart, music selection and persistence passed');
`);
