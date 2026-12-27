'use strict';
// Vane House, the visit. Vane.open({job,ally,touch}) puts the house over the page
// and resolves once with {outcome,objective,loot,alarms,knockouts,why}.
(Vane=>{
 const {tau,clamp,dist,jobs,allies,belts,gate}=Vane;
 const ink='#191b1c',ivory='#eee9db',gold='#f1cf80';
 const here=(typeof document!=='undefined'&&document.currentScript?.src||'vane/scene.js').replace(/[^/]*$/,'');
 const moves=['a','s','d','w','shift','arrowleft','arrowright','arrowup','arrowdown'];
 let visiting=false,art=null;
 const words={
  stamp:{title:'The pay stamp',quote:'“Tomas drowned last winter. Every Friday since, Vane has stamped his wages as paid. Bring me the brass stamp. There’s a nick in it I’d know anywhere.”',
   plan:'It lies in the northeast study. Bring it out through the south gate.'},
  ledger:{title:'The ledger',quote:'“Vane says the stamp went missing before Tomas drowned. His ledger will put a date to that lie.”',
   plan:'It lies in the northwest archive. Vane moved a guard there after your last visit. Bring it out through the south gate.'}
 };
 const favors={
  senn:'Senn left the east hatch open. Rusk has lit the servants’ door to the west.',
  rusk:'Rusk calls the courtyard patrol to the west. Senn left a lamp burning in the east hall.'
 };
 const packs=['4 decoy coins · 2 water flasks','2 decoy coins · 4 water flasks'];

 // The drawings are loaded once. A failed load can be tried again.
 function pieces(){
  return art??=Promise.all(Vane.pieces.map(async id=>{
   const e=new Image();e.src=here+id+'.svg';await e.decode();return [id,e]
  })).then(Object.fromEntries).catch(e=>{art=null;throw e})
 }
 function make(tag,props={},...kids){
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(props))if(k in e||k.startsWith('on'))e[k]=v;else e.setAttribute(k,v);
  e.append(...kids);return e
 }

 function visit(job,ally,touch,done){
  const house=Vane.house({job,ally}),player=house.player,back=document.activeElement;
  const keys=new Set(),pointers=new Map(),heard=[];
  let mode='load',plate=null,ended=false,frame=0,last=0,dirty=true,stick=null,zoom=1,scale=1,w=1,h=1,dpr=1,view={x:800,y:1335};
  let pack=0,lead=null,leadAt=-1,leadFor=null,turn=null,shown=0;
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const listen=(on,kind,fn,options)=>{on.addEventListener(kind,fn,options);heard.push([on,kind,fn,options])};

  // A shadow root keeps these styles in and the page's styles out.
  const d=make('dialog',{'aria-label':'Vane House'}),shell=make('div'),root=shell.attachShadow({mode:'open'});
  d.style.cssText='position:fixed;inset:0;margin:0;padding:0;border:0;width:100%;height:100dvh;max-width:none;max-height:none;overflow:hidden;background:#101110';
  shell.style.cssText='display:block;width:100%;height:100%';
  const key=(text,k)=>touch?text:text+' · '+k;
  const press=(text,fn,props={})=>make('button',{type:'button',onclick:fn,...props},text);
  const canvas=make('canvas',{tabIndex:0,'aria-label':'Vane House. '+(touch?'Drag to move.':'WASD to move, Shift to run, E to act, H for help.')}),ctx=canvas.getContext('2d');
  const place=make('small'),aim=make('b'),state=make('span'),bar=make('i'),cash=make('div',{className:'box cash'}),note=make('div',{className:'note',role:'status'});
  const quiet=press(key('Sneak','C'),()=>{house.sneak();home()},{'aria-pressed':'false'}),coin=press('',()=>{house.aim('coin');home()},{'aria-pressed':'false'}),water=press('',()=>{house.aim('water');home()},{'aria-pressed':'false'}),act=press('',()=>{house.act();home()},{className:'primary act'});
  const hud=make('main',{hidden:true},
   make('header',{},make('div',{className:'box'},place,aim),make('div',{className:'box alert'},state,make('div',{className:'bar'},bar)),cash,press('Menu',()=>pause())),
   make('nav',{},press('+',()=>zoomBy(1.2),{'aria-label':'Zoom in'}),press('−',()=>zoomBy(1/1.2),{'aria-label':'Zoom out'}),press('M',()=>atlas(),{'aria-label':'Map'})),
   note,make('footer',{},quiet,coin,water,act));
  const page=make('article'),panel=make('aside',{},page);
  root.append(canvas,hud,panel);d.append(shell);

  // Every way out ends here, and only the first one counts.
  function finish(){
   if(ended)return;
   ended=true;cancelAnimationFrame(frame);
   for(const [on,kind,fn,options] of heard)on.removeEventListener(kind,fn,options);
   if(d.open)d.close();
   d.remove();visiting=false;back?.focus?.({preventScroll:true});
   done(house.result())
  }
  const home=()=>canvas.focus({preventScroll:true});
  function release(){keys.clear();pointers.clear();stick=null;house.steer=null}
  function card(kind,kicker,title,...kids){
   if(ended)return;
   release();mode=kind;dirty=true;hud.hidden=true;panel.hidden=false;panel.className=kind;
   page.replaceChildren(...(kicker?[make('small',{},kicker)]:[]),...(title?[make('h1',{},title)]:[]),...kids);
   panel.scrollTop=0;page.querySelector('button')?.focus({preventScroll:true})
  }
  const leave=text=>press(text,finish);
  const help=()=>make('details',{},make('summary',{},'Controls and fieldcraft'),
   make('p',{},touch?'Drag to move, farther to run. Pinch to zoom. Tap something close to take it. Tap something farther away to point the arrow at it.':'Move with WASD or the arrow keys, or drag. Shift runs, C sneaks, E acts. 1 picks a coin and 2 picks water. E then throws ahead of you, or click where it should land. M opens the map, H the menu.'),
   make('p',{},'Time keeps moving. Watch where the guards turn. Guests call them. Slip behind furniture or into shadow. Carpets soften your steps.'),
   make('p',{},'From behind you can knock a guard out, but the others may find the body.'));
  function brief(){
   const choose=make('select',{id:'pack',onchange:()=>{pack=choose.selectedIndex}},...packs.map(t=>make('option',{},t)));
   card('brief','Vane House · Bess’s job',words[job].title,make('p',{},words[job].quote),make('p',{},words[job].plan),make('p',{},favors[ally]),
    make('label',{htmlFor:'pack'},'Pack your belt'),choose,press('Enter the courtyard',enter,{className:'primary'}),leave('Not now'),help())
  }
  function enter(){
   if(mode!=='brief')return;
   Object.assign(house.belt,belts[pack]);resume();view={x:player.x,y:player.y};
   house.say(touch?'Drag to move, farther to run':'WASD to move · Shift to run',5)
  }
  function resume(){
   if(ended)return;
   mode='play';dirty=true;hud.hidden=false;panel.hidden=true;view={x:player.x,y:player.y};home()
  }
  function pause(){
   if(mode!=='play')return;
   card('pause','Paused · '+house.haul()+' coins','Vane House',make('p',{},house.goal.taken?'Escape through the south gate with the '+house.goal.name.toLowerCase()+'.':words[job].plan),
    ...(house.clue?[make('p',{},'Loose boards near the archive shelves.')]:[]),press('Resume',resume,{className:'primary'}),press('Estate map',atlas),leave('Leave with nothing'),help())
  }
  function atlas(){
   if(mode==='play'||mode==='pause')card('map','','',press(key('Resume','M'),resume))
  }
  function failed(){card('failed','Vane House','The gate is stuck',make('p',{},'The house could not be loaded. Check your connection.'),press('Try again',load,{className:'primary'}),leave('Return to the harbor'))}
  let styled=null;
  const dress=()=>styled??=new Promise((ok,no)=>{
   const e=make('link',{rel:'stylesheet',onload:ok,onerror:()=>{e.remove();styled=null;no(Error('No styles'))},href:here+'vane.css'});
   root.prepend(e)
  });
  function load(){
   card('load','','Vane House',make('p',{},'Waiting for the lamps…'),leave('Not now'));
   Promise.all([pieces(),dress()]).then(([a])=>{
    if(ended)return;
    plate??=Vane.plate(house,a);size();brief()
   }).catch(()=>{if(!ended)failed()})
  }

  function size(){
   w=d.clientWidth||1;h=d.clientHeight||1;dpr=Math.min(3,devicePixelRatio||1,Math.sqrt(8300000/(w*h)));
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);dirty=true
  }
  function zoomBy(k){zoom=clamp(zoom*k,.55,1.9);dirty=true}
  const ground=(x,y)=>({x:view.x+(x-w/2)/scale,y:view.y+(y-h/2)/scale});
  const span=()=>dist(...pointers.values());

  // Keys or the drag, turned into one direction. Letting go stops the thief.
  function steer(){
   const on=(a,b)=>Number(keys.has(a)||keys.has(b)),x=on('d','arrowright')-on('a','arrowleft'),y=on('s','arrowdown')-on('w','arrowup');
   if(x||y)return {x,y,run:keys.has('shift')};
   return stick&&(stick.dx||stick.dy)?{x:stick.dx,y:stick.dy,run:stick.run||keys.has('shift')}:null
  }
  listen(canvas,'pointerdown',e=>{
   if(mode!=='play'||e.button>0)return;
   home();canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
   if(pointers.size>1){stick=null;for(const v of pointers.values())v.used=true}
  });
  listen(canvas,'pointermove',e=>{
   const v=pointers.get(e.pointerId);if(!v)return;
   const before=pointers.size===2?span():0;
   v.x=e.clientX;v.y=e.clientY;
   if(before){zoomBy(span()/before);return}
   if(pointers.size!==1||v.used&&!stick)return;
   const dx=v.x-v.sx,dy=v.y-v.sy,n=Math.hypot(dx,dy);
   if(n>9||stick){v.used=true;stick={x:v.sx,y:v.sy,dx:n>8?dx/n:0,dy:n>8?dy/n:0,run:n>66}}
  });
  const lift=e=>{
   const v=pointers.get(e.pointerId);if(!v)return;
   pointers.delete(e.pointerId);stick=null;
   if(e.type==='pointerup'&&!v.used&&!pointers.size&&mode==='play'){house.tap(ground(e.clientX,e.clientY));leadAt=-1}
  };
  for(const k of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,k,lift);
  listen(canvas,'contextmenu',e=>e.preventDefault());
  listen(canvas,'wheel',e=>{e.preventDefault();if(mode==='play')zoomBy(Math.exp(-.001*e.deltaY))},{passive:false});
  // Keys are taken before the harbor can hear them.
  listen(window,'keydown',e=>{
   e.stopPropagation();
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   const k=e.key.toLowerCase(),button=root.activeElement?.tagName==='BUTTON';
   if(k==='escape')e.preventDefault();
   if(e.repeat&&button&&(k==='enter'||k===' '))e.preventDefault();
   if(mode==='play'&&moves.includes(k)){e.preventDefault();keys.add(k);return}
   if(e.repeat)return;
   if(mode==='map'&&['m','h','escape'].includes(k)||mode==='pause'&&['h','escape'].includes(k)){resume();return}
   if(mode!=='play')return;
   if(k==='e'||k===' '&&!button){e.preventDefault();house.act()}
   else if(k==='c')house.sneak();
   else if(k==='m')atlas();
   else if(k==='escape'&&house.tool)house.aim(house.tool);
   else if(k==='h'||k==='escape')pause();
   else if(k==='='||k==='+')zoomBy(1.2);
   else if(k==='-'||k==='_')zoomBy(1/1.2);
   else if(k==='1')house.aim('coin');
   else if(k==='2')house.aim('water')
  },true);
  listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()),true);
  listen(window,'blur',()=>{pause();release()});
  listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
  listen(window,'resize',size);
  listen(d,'cancel',e=>e.preventDefault());
  listen(d,'close',finish);

  function box(x,y,bw,bh,f,b,t=1){if(f){ctx.fillStyle=f;ctx.fillRect(x,y,bw,bh)}if(b){ctx.lineWidth=t;ctx.strokeStyle=b;ctx.strokeRect(x,y,bw,bh)}}
  function disc(x,y,r,f,b,t=1){ctx.beginPath();ctx.arc(x,y,r,0,tau);if(f){ctx.fillStyle=f;ctx.fill()}if(b){ctx.lineWidth=t;ctx.strokeStyle=b;ctx.stroke()}}
  function line(x,y,u,v,b=ink,t=1){ctx.strokeStyle=b;ctx.lineWidth=t;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
  function text(str,x,y,color=ivory,px=15){ctx.font='bold '+px+'px Georgia,serif';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(str,x,y)}
  function cone(g){
   ctx.beginPath();ctx.moveTo(g.x,g.y);for(const p of house.fan(g,g.a,1.77,g.civil?215:300,35))ctx.lineTo(p.x,p.y);
   ctx.closePath();ctx.fillStyle=g.heat>10?'#fa613a52':g.civil?'#baddf32a':'#ffeab239';ctx.fill()
  }
  function person(g){
   const me=g===player,density=scale*dpr;
   if(g.down){plate.figure(ctx,'watch',g.x,g.y,58,1.4,density);text('Z',g.x+15,g.y-13,ivory,16);return}
   const stride=Math.sin(g.stride);
   if(me){disc(g.x,g.y,24,null,ink,5);disc(g.x,g.y,24,null,house.silent?'#9ed4c4':ivory,2)}
   ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.a+Math.PI/2);
   disc(5,6,20,'#11151b73');
   for(const side of [-1,1])box(side*7-4,-9+side*stride*12,8,15,ink,ivory);
   plate.figure(ctx,me?'cutpurse':g.type,0,0,me?65:61,.07*stride,density);
   if(me||!g.civil){line(-6,-29,0,-35,me?ivory:'#e7ad84',3);line(0,-35,6,-29,me?ivory:'#e7ad84',3)}
   ctx.restore();
   if(!me&&(g.search>0||g.heat>2)){
    const x=g.x,y=g.y-41,hot=g.chase?'#ff866c':gold;
    disc(x,y,13,ink,hot,2);text(g.chase?'!':'?',x,y+6,hot,19);
    if(g.heat>0){box(x-21,y+15,42,5,ink);box(x-20,y+16,.4*g.heat,3,'#f69f7e')}
   }
  }
  function things(t){
   for(const {x,y,on} of house.lights){
    disc(x+4,y+6,10,ink);disc(x,y,10,ink,ivory,1.5);
    if(!on)continue;
    const r=30+Math.sin(t*8+x)*3,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffd87b');g.addColorStop(1,'#ffac3400');disc(x,y,r,g);disc(x,y,5,'#fffad5');
    if(house.tool==='water'&&dist({x,y},player)<Vane.throwing&&house.clear(player,{x,y}))disc(x,y,18,null,'#b4e9ff',2)
   }
   for(const o of house.loot)if(house.known(o)&&(o.main||dist(o,player)<340)){
    const {x,y}=o;
    if(o.note){box(x-13,y-9,26,18,ivory,ink,2);line(x-12,y-8,x,y+1);line(x,y+1,x+12,y-8);disc(x,y,3,'#893830')}
    else if(o.main){
     disc(x,y,18,ink,gold,2);
     if(job==='ledger'){box(x-10,y-12,20,24,'#8a4736',ivory,2);line(x-5,y-11,x-5,y+11,gold,2)}
     else{box(x-10,y+3,20,6,gold);box(x-3,y-5,6,10,gold);disc(x,y-6,6,gold)}
    }else{disc(x,y,8,ink,gold,2);disc(x,y,4,gold)}
    const r=(Math.sin(t*3+x)+1)*4+2;
    line(x+8-r,y-12,x+8+r,y-12,ivory,2);line(x+8,y-12-r,x+8,y-12+r,ivory,2)
   }
   if(house.goal.taken)disc(gate.x,gate.y,56+Math.sin(t*4)*5,null,'#b5f5cd',4);
   const n=house.noise;
   if(n&&t-n.start<.52){const k=(t-n.start)/.52;disc(n.x,n.y,k*n.r*.5,null,'rgba(249,236,213,'+(.5-k*.5)+')',2)}
   const mark=house.aimed();if(mark)disc(mark.x,mark.y,house.tool==='water'?18:11,null,ivory,3)
  }
  function weather(t){
   for(let i=1;i<410;i++){
    const x=(i*397.17+t*47)%1600,y=1034+(i*275.3+t*(278+i%67))%1400;
    line(x,y,x+1.8,y+10,'#e2ecff47',1.1);
    if(i%4===0){const k=(t*.88+i*.79)%1;disc(i*353%1580,1050+i*172%1350,k*9,null,'rgba(222,234,241,'+(.42-k*.42)+')',1)}
   }
   for(const x of [628,946])for(let i=0;i<15;i++){const y=2110+i*25,a=4*Math.sin(t*2+i*7);line(x-13+a,y,x+17+a,y+1,'#dfd7bb40',2)}
  }
  // One small arrow beside the thief. It never moves anyone and draws no path.
  function arrow(X,Y,dt){
   const target=house.target();
   if(target!==leadFor||leadAt<0||house.time-leadAt>.15){lead=house.bearing();leadFor=target;leadAt=house.time}
   const want=lead===null?0:house.mark?1:.72;
   shown=calm?want:shown+(want-shown)*(1-Math.exp(-dt*9));
   if(lead!==null)turn=turn===null||calm||shown<.04?lead:turn+Math.atan2(Math.sin(lead-turn),Math.cos(lead-turn))*(1-Math.exp(-dt*11));
   if(turn===null||shown<.03)return;
   const r=32*scale+20;
   ctx.save();ctx.globalAlpha=shown;ctx.translate(X+Math.cos(turn)*r,Y+Math.sin(turn)*r);ctx.rotate(turn+Math.PI/2);ctx.lineJoin='round';
   ctx.beginPath();ctx.moveTo(-6,5);ctx.lineTo(0,-7);ctx.lineTo(6,5);ctx.lineTo(0,2);ctx.closePath();
   ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.stroke();ctx.fillStyle=house.goal.taken?'#a9dcc6':'#e2cc95';ctx.fill();ctx.restore()
  }
  function render(dt){
   const playing=mode==='play',map=mode==='map',t=house.time;
   const to=playing?player:map?{x:800,y:1000}:{x:w>840?485:800,y:1335};
   scale=map?Math.min(w/1600,h/2000)*.94:playing?Math.max(w/2450,h/2900,clamp(Math.min(w/610,h/670),.65,1.27)*zoom):Math.max(w/1520,h/1120);
   const k=playing?1-Math.exp(-10*dt):1,X=Math.min(800,w/scale*.32),Y=Math.min(1000,h/scale*.3);
   view.x+=(to.x-view.x)*k;view.y+=(to.y-view.y)*k;
   if(playing){view.x=clamp(view.x,X,1600-X);view.y=clamp(view.y,Y,2000-Y)}
   ctx.setTransform(dpr,0,0,dpr,0,0);box(0,0,w,h,'#141618');
   ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-view.x,-view.y);
   plate.draw(ctx,view.x-w/2/scale,view.y-h/2/scale,view.x+w/2/scale,view.y+h/2/scale,scale*dpr);
   if(playing||map)for(const g of house.guards)if(!g.down&&dist(g,player)<640)cone(g);
   things(t);
   for(const g of house.guards){person(g);if(!g.down&&t<g.until){box(g.x-76,g.y-90,152,28,ink);text(g.bark,g.x,g.y-71,ivory,16)}}
   person(player);
   if(!map&&!calm)weather(t);
   if(map)for(const [x,y,s] of [[315,380,'Archive'],[800,340,'Gallery'],[1280,380,'Study'],[800,1200,'Courtyard'],[800,1810,'South gate']]){box(x-129,y-33,258,61,ink);text(s,x,y+11,ivory,36)}
   ctx.restore();
   const edge=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)*.55);edge.addColorStop(.42,'#090c1000');edge.addColorStop(1,'#090c1099');box(0,0,w,h,edge);
   if(!playing)return;
   arrow(w/2+(player.x-view.x)*scale,h/2+(player.y-view.y)*scale,dt);
   if(stick){disc(stick.x,stick.y,52,'#16171755',ivory,2);disc(stick.x+stick.dx*42,stick.y+stick.dy*42,14,stick.run?gold:ivory,ink)}
   status()
  }
  const put=(e,s)=>{if(e.textContent!==s)e.textContent=s};
  function status(){
   const b=house.brightness(player),up=house.guards.filter(g=>!g.down),heat=Math.max(0,...up.map(g=>g.heat));
   put(place,house.zone||'Courtyard');put(aim,house.goal.taken?'Escape south':house.task.aim);
   put(state,up.some(g=>g.chase)?'Pursued':heat>0?'Suspicious · '+Math.round(heat):b<.24?'Deep shadow':b<.59?'Dim light':'Exposed');
   bar.style.width=(heat||b*100)+'%';bar.style.background=heat?'#ff8d6f':'#e5cf9c';
   put(cash,house.haul()+' coins');put(act,key(house.choice()[0],'E'));
   quiet.setAttribute('aria-pressed',String(house.silent));
   for(const [e,k,name,n] of [[coin,'coin','Coin ×','1'],[water,'water','Water ×','2']]){
    put(e,key(name+house.belt[k],n));e.disabled=!house.belt[k];e.setAttribute('aria-pressed',String(house.tool===k))
   }
   put(note,house.note||(house.tool==='water'?'Tap a burning lamp'+(touch?'':' or press E'):house.tool==='coin'?'Tap where the coin should land'+(touch?'':' or press E'):''))
  }
  function loop(now){
   if(ended)return;
   const dt=Math.min(.08,Math.max(0,(now-last)/1000));last=now;
   if(mode==='play'){
    house.steer=steer();
    for(let t=dt;t>0&&!house.over;t-=.016)house.tick(Math.min(t,.016));
    if(house.over){finish();return}
    dirty=true
   }
   if(plate&&mode!=='load'){
    if(dirty){dirty=false;render(dt)}
    if(plate.pump())dirty=true
   }
   frame=requestAnimationFrame(loop)
  }
  document.body.append(d);d.showModal();size();load();last=performance.now();frame=requestAnimationFrame(loop)
 }

 Vane.open=({job,ally,touch=matchMedia('(pointer:coarse)').matches}={})=>{
  if(visiting)return Promise.reject(Error('Vane House is already open'));
  if(!Object.hasOwn(jobs,job)||!Object.hasOwn(allies,ally))return Promise.reject(Error('Unknown job or ally'));
  visiting=true;return new Promise(done=>visit(job,ally,!!touch,done))
 };
 if(typeof module!=='undefined')module.exports=Vane
})(typeof module!=='undefined'?require('./plate.js'):Vane);
