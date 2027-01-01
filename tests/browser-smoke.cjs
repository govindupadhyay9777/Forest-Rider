// Run with Playwright and Chromium. Set CHROME_BIN for a system installation.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader']});
 try{
 for(const path of ['desktop','touch','canvas']){
  const page=await browser.newPage({hasTouch:path!=='desktop',viewport:{width:path==='desktop'?960:844,height:path==='desktop'?540:390}});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.type()==='error'||/INVALID_|GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text())});
  page.on('request',r=>requests.push(r.url()));
  await page.addInitScript(path=>{
   localStorage.setItem('roadline-xp','217');
   if(path==='canvas')localStorage.setItem('fr-fullscreen-only','0');
   if(path==='touch'){
    let active=null;
    Object.defineProperty(document,'fullscreenEnabled',{value:true});
    Object.defineProperty(document,'fullscreenElement',{get:()=>active});
    window.setFull=value=>{
     active=value?document.documentElement:null;
     document.dispatchEvent(new Event('fullscreenchange'));
    };
    Element.prototype.requestFullscreen=async()=>{if(window.deny)throw Error('denied');setFull(true)};
    window.locks=0;
    Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{
     locks++;return {addEventListener(){},release(){locks--}};
    }}});
   }
   // Exercise the capable desktop path even when CI uses a software GPU.
   if(path==='desktop'){
    const get=WebGLRenderingContext.prototype.getExtension;
    WebGLRenderingContext.prototype.getExtension=function(name){return name==='WEBGL_debug_renderer_info'?null:get.call(this,name)};
    Object.defineProperty(navigator,'hardwareConcurrency',{value:8});
    Object.defineProperty(navigator,'deviceMemory',{value:8});
   }
   localStorage.setItem('fr-graphics',path==='canvas'?'Medium':'High');
   if(path==='canvas'){
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:get.call(this,type,...args)};
   }
   // Control the game clock without waiting for hardware-dependent frame intervals.
   const raf=window.requestAnimationFrame;
   window.requestAnimationFrame=fn=>fn.name==='frame'?(window.tick=fn,1):raf(fn);
  },path);
  await page.route('https://forest.test/**',route=>{
   const file=new URL(route.request().url()).pathname.slice(1)||'index.html';
   if(file==='script.js'){
    const body=readFileSync(file,'utf8').replace('chooseRegion(region);','window.inspectRide=()=>({mode,steps,speed,playerX,nitro,qualityLevel,totalXP,refStatus,gpu:!!gpu,error:gpu?.getError()||0});chooseRegion(region);');
    return route.fulfill({body,contentType:'application/javascript'});
   }
   return route.fulfill({path:resolve(file)});
  });
  await page.goto('https://forest.test/?debug=1',{timeout:90000});
  assert.deepEqual(errors,[]);
  await page.waitForSelector('#loadingRide',{state:'hidden',timeout:10000});
  assert(!requests.some(url=>/showroom-|bikes.webp/.test(url)));
  await page.evaluate(async path=>{
   const el=id=>document.getElementById(id),click=id=>el(id).click();
   const states=[];
   let t=performance.now();
   function checkpoint(expected,dt=20){
    tick(t+=dt);
    const q=inspectRide();states.push(q.mode);
    if(q.mode!==expected||q.error||q.steps>4)throw Error(JSON.stringify(q));
    return q;
   }
   const initial=checkpoint('menu');
   if(initial.totalXP!==217||initial.gpu!==(path!=='canvas'))throw Error('startup renderer or XP');
   click('garageBtn');checkpoint('garage');click('garageUse');checkpoint('menu');
   click('regionOpen');document.querySelector('[data-region="1"]').click();
   click('startBtn');click('tutorialSkip');checkpoint('count');
   t=performance.now()+3000;checkpoint('play');
   const q=checkpoint('play',500);
   if(q.steps!==4||(q.refStatus!=='off')!==(path==='desktop'))throw Error(JSON.stringify(q));
   const key=(type,key)=>dispatchEvent(new KeyboardEvent(type,{key}));
   key('keydown',' ');
   for(let i=0;i<7;i++)checkpoint('play',68);
   key('keyup',' ');
   const boost=inspectRide();
   key('keydown','ArrowDown');const brake=checkpoint('play',68);key('keyup','ArrowDown');
   if(boost.nitro>=100||boost.speed<=brake.speed)throw Error('brake or boost');
   click('settings');click('graphics');click('graphics');checkpoint('settings');
   if(localStorage.getItem('fr-graphics')!==(path==='canvas'?'Auto':'Low'))throw Error('quality persistence');
   click('settingsResume');checkpoint('play');click('pause');checkpoint('paused');click('resume');checkpoint('play');
   if(path==='touch'){
    await new Promise(resolve=>setTimeout(resolve,10));
    if(el('fullOnlyState').textContent!=='On'||locks!==1)throw Error('missing mobile defaults '+locks);
    setFull(false);checkpoint('paused');
    if(locks!==0||el('displayHint').hidden)throw Error('lock or hint');
    window.deny=true;await el('resume').onclick();checkpoint('paused');
    window.deny=false;await el('resume').onclick();checkpoint('play');
    click('settings');click('fullOnly');setFull(false);click('settingsResume');checkpoint('play');
    if(localStorage.getItem('fr-fullscreen-only')!=='0')throw Error('fullscreen preference');
   }
   window.advance=checkpoint;
   window.states=states;
  },path);
  if(path==='desktop')await page.keyboard.down('ArrowLeft');
  else{
   const point=await page.locator('#left').boundingBox();
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x+point.width/2,y:point.y+point.height/2}]});
  }
  const results=await page.evaluate(path=>{
   const el=id=>document.getElementById(id),checkpoint=window.advance;
   const start=performance.now()+6000;
   for(let i=0;i<26&&inspectRide().mode==='play';i++)tick(start+68*i);
   checkpoint('over');
   if(!document.getElementById('game').classList.contains('replaying'))throw Error('missing crash replay');
   for(let i=0;i<10;i++)checkpoint('over',100);
   if(path!=='touch'){
    el('skipCrash').click();
    if(!el('skipCrash').hidden)throw Error('skip failed');
   }
   el('retry').click();tick(performance.now());if(inspectRide().mode!=='count')throw Error('restart');states.push('restart');
   if(!el('routeLabel').textContent.includes('Desert Highway'))throw Error('region');
   return states;
  },path);
  assert.deepEqual(errors,[]);
  console.log(path,[...new Set(results)].join(' → '),'incl. brake and nitro');
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
