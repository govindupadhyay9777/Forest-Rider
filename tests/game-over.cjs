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
eval(fs.readFileSync('script.js','utf8').replace('chooseRegion(region);','window.run=src=>eval(src);chooseRegion(region);'));

const calls=[],effects=[];
global.Audio=class{constructor(src){this.src=src}play(){effects.push(this.src);return Promise.resolve()}pause(){}};
global.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
const main={name:'Main',lang:'en-US',default:true},other={name:'Second',lang:'en-GB',localService:true};
global.speechSynthesis={getVoices:()=>[main,other],speak:u=>calls.push(u),cancel(){}};
run(`
muted=false;
say('Ready');
assert.equal(calls[0].voice,main);
for(const reason of ['Traffic collision','Road edge collision','Tunnel wall collision','Barrier collision']){
 reset();mode='play';const n=calls.length;end(reason);end(reason);
 assert.equal(mode,'over');assert.equal(speed,0);assert(!$('result').classList.contains('hidden'));assert.equal(calls.length,n+1);
 assert(calls.at(-1).pitch<.6);assert.equal(calls.at(-1).text,'Game over');assert.equal(calls.at(-1).voice,other);
 assert.equal($('resultText').textContent,reason);
}
assert(!effects.some(src=>src.includes('collision')));
speechSynthesis.getVoices=()=>[main];mode='play';end();
assert.notEqual(calls.at(-1).pitch,calls[0].pitch);
speechSynthesis.getVoices=()=>[];mode='play';end();
assert.equal(calls.at(-1).lang,'en-GB');
const n=calls.length;muted=true;mode='play';end();assert.equal(calls.length,n);
delete window.speechSynthesis;muted=false;mode='play';end();assert.equal(mode,'over');
console.log('Game over cue, alternate voice, single voice, empty voices, unavailable speech, mute and repeated collision guard passed');
`);
