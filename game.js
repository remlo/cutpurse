'use strict';
const el=id=>document.getElementById(id),game=el('game'),canvas=el('world'),ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),guide=el('guide');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),len=Math.hypot,TAU=Math.PI*2;
const zone={size:15.3,margin:6,home:[1220,880],max:11,min:.56,normal:2.32,speed:97};
const visits=[[333,477,'The Rookery'],[1220,880,'Market Cross'],[2184,744,'High Bank'],[343,1325,'Fish Quay'],[2190,248,'Black Abbey'],[1220,1321,'Customs Quay']];
let w,h,dpr,ratio,streets,bg,actor,loaded=false,atlas=false,run;
let point={x:0,y:0},facing=0,steps=0,moving=false,cam={x:0,y:0,z:1},targetZoom=1,ping=0;
let last=0,dirty=true,messageTimer,stick=null,pinch=null,focus=null;
const keys=new Set(),pointers=new Map(),floaters=[];
const layer=document.createElement('canvas'),paper=layer.getContext('2d',{alpha:false,willReadFrequently:true});
let imprint='',revision=0;
const engraving=new VectorPlate(()=>{dirty=true;revision++});
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const recap=el('recap');
// Playtest links get their own tab-scoped saves, including best scores.
const trial=new URLSearchParams(window.location.search).get('trial');
const classic=trial==='guild'||trial==='escape', watchTrial=trial==='watch';
const rivalTrial=trial==='senn'||trial==='rusk'||trial==='crown';
const heistTrial=trial==='payday'||trial==='hatch';
const testing=rivalTrial||heistTrial||classic||watchTrial||trial==='story'||trial==='shadow'||trial==='smuggler'||trial==='customs'||trial==='bargain';
function storage(key,value){
 if(Memory.active())return key==='nell.v1'?'hunt':null;
 try{
  const db=testing?sessionStorage:localStorage;
  const field=(testing?'cutpurse.test.'+trial+'.':'cutpurse.')+key;
  if(value!==undefined)db.setItem(field,''+value);
  return db.getItem(field)
 }catch{return null}
}
let best=Number(storage('best'))||0,sound=storage('sound')!=='off',audio;
// The run record stays independent of the cumulative sum on this device.
let profile=Progress.load(storage),credited=0,unsaved=0,unsavedWallet=0,atQuay=false,atRook=false;
if((rivalTrial||trial==='smuggler'||trial==='customs'||trial==='bargain'||heistTrial)&&!profile.secured){
 profile.secured=trial==='customs'||trial==='bargain'?90:30;
 profile.unlocks={fishRoom:true,rookery:true,collectorLead:trial==='customs'||trial==='bargain'};
 if(trial==='bargain')Object.assign(profile,{contacts:{market:true,fish:true,customs:true},wallet:12,casebook:{clues:{crewList:true,payPage:true}}});
 if(heistTrial||rivalTrial){
  const front=trial==='payday'||trial==='rusk';
  profile.secured=90;profile.wallet=0;profile.unlocks.collectorLead=true;
  profile.contacts={market:true,fish:true,customs:true};
  profile.casebook={clues:{crewList:true,payPage:true},resolution:{id:'wages',paid:0,...(front?Senn.resolve('favor',true,true):Rusk.resolve('evidence',true,true))}}
 }
 if(rivalTrial){
  profile.secured=170;profile.wallet=80;profile.unlocks.ledger=true;
  if(trial==='crown')Object.assign(profile.contacts,{rookery:true,bank:true,abbey:true})
 }
 Progress.save(storage,profile)
}
let stampUntil=0,justEarned=false;
function bankProgress(){
 if(Memory.active()){
  if(run.seal==='carry'&&run.hidden?.banks&&!run.alert&&run.pocket>0)run.memoryWon=true;
  return
 }
 const pending=profile.pendingLedger||0;
 let delta=run.stash-credited;
 if(delta<=0)return;
 // A separate tab may have banked since this run began.
 const latest=Progress.load(storage);
 if(run.stashSites&&Arrest.replaced(latest))return;
 Harbor.merge(profile,latest);
 const extra=run.book?pending:latest.pendingLedger||0;
 if(extra&&Number.isSafeInteger(extra)&&extra>0){
  run.stash+=extra;delta+=extra;toast('Bess paid '+extra+' extra coins')
 }
 delete latest.pendingLedger;delete profile.pendingLedger;
 credited=run.stash;
 if(latest.unlocks.rookery)profile.unlocks.rookery=true;
 if(latest.secured>profile.secured-unsaved){
  if(profile.unlocks.rookery)latest.unlocks.rookery=true;
  profile=latest;
  Progress.deposit(profile,unsaved)
 }
 const hadRoom=!!profile.unlocks.fishRoom;
 const before=profile.secured,firstKey=Progress.deposit(profile,delta);
 if(run.stashSites&&profile.secured>before&&Progress.creditWallet(profile,delta)){
  const paid=Law.repay(profile,delta);
  unsavedWallet+=delta-paid;
  if(paid)toast('Nell took the '+paid+' you owed her')
 }
 if(run.stashSites){Harbor.bank(hadRoom);run.book=false}
 const delivered=Seal.deliver(run,profile);
 Objectives.deposit(Stashes.sync(run,profile));
 justEarned=justEarned||firstKey;
 unsaved=Progress.save(storage,profile)?0:unsaved+delta;
 if(!unsaved)unsavedWallet=0;
 if(!profile.unlocks.fishRoom||firstKey)stampUntil=run.time+2.5;
 if(run.stash>best){best=run.stash;storage('best',best)}
 if(delivered)Story.show(true)
}
// The play minute of the day, 0 to 12. It is midday until a part keeps the time.
const minute=()=>Parts.first('hour')??4;
const heard=(name,{x,y})=>Parts.tell('heard',name,{x,y});
// Leaving a door and startling someone send no signal, so the game listens in here.
class Rounds extends Heist{
 leave(){
  const door=this.hidden;super.leave();
  if(door)heard('door',door)
 }
 expose(a,p,how){
  heard('gasp',how.why==='witness'&&how.witness||a);
  super.expose(a,p,how)
 }
 finish(p,timeout){
  const mark=this.lift?.target,end=super.finish(p,timeout);
  if(end?.pardoned)heard('gasp',mark);
  return end
 }
}
function chime(note){
 if(!sound||!audio)return;
 const tones={bell:[392,587,784,392],payment:[587,784],job:[294,440],guild:[294,440,587,698,880],ready:[380],coin:[710,1130],perfect:[700,1100,1400],warning:[210,168],alarm:[610,435,610],miss:[230,145],hide:[330,250],escape:[490,650],stash:[550,735,880,1100],caught:[260,220,160,110]};
 (tones[note]||[]).forEach((hz,i)=>{
  const at=audio.currentTime+i*.09,g=audio.createGain(),v=audio.createOscillator();
  v.type=note==='alarm'?'triangle':'sine';v.frequency.value=hz;
  g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.075,at+.012);g.gain.exponentialRampToValueAtTime(.001,at+.2);
  v.connect(g);g.connect(audio.destination);v.start(at);v.stop(at+.21)
 })
}
function unlock(){if(sound&&window.AudioContext)try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}}
window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);
function signal(type,msg,source){
 chime(type);
 if(source){
  const seal=(type==='perfect'||type==='coin')&&Seal.lift(run,source);
  if(seal)msg='Seal · '+msg;
  floaters.push({x:source.x,y:source.y,msg,type,t:performance.now()});
  if(seal)el('toast').hidden=true;
  else if(run.chain===1&&run.lifts===1)toast(trial==='guild'&&!profile.unlocks.fishRoom?'Nell · Stash it at a chest':'Coins are safe once stashed at a chest')
 }
 // Doors, guards and startled people tell their own part.
 else if(msg&&!['hide','stash','alarm'].includes(type)&&!/\+\d+$/.test(msg))toast(msg);else el('toast').hidden=true;
 if(run.stashSites){
  if(type==='hide')Harbor.hide();
  if(source&&(type==='coin'||type==='perfect')){
   Harbor.lift(source);
   if(Arrest.active())Law.of(profile).lifts++
  }
 }
 if(type==='stash'){
  Payday.deposit();bankProgress()
 }
 if(source?.collector&&(type==='coin'||type==='perfect'))toast(run.recordsKey?'Records key · High Bank':'Coins only · Too early');
 if(type==='hide')heard('door',run.hidden);
 if(source&&(type==='coin'||type==='perfect'))heard('coin',source);
 // Whoever sees the thief calls out. A mark who felt the hand stands right beside him.
 if(type==='alarm')heard('shout',run.guards.find(g=>run.canSee(g,point))||point)
}
function size(){
 w=game.clientWidth;h=game.clientHeight;fitStreet();dpr=Math.min(3,devicePixelRatio||1,Math.sqrt(8300000/(w*h)));ratio=devicePixelRatio;
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 layer.width=canvas.width;layer.height=canvas.height;imprint='';
 if(loaded&&!atlas)follow(true);
 if(atlas)layoutStops();
 dirty=true
}
function startZoom(){
 if(w<580)return clamp(w/217,1.52,1.97);
 return zone.normal*clamp(Math.sqrt(w*h)/940,.81,1.23)
}
function home(atDocks=false,rook=false){
 const earned=Progress.roomStatus(profile).earned;
 atRook=!!(rook&&Seal.available(trial)&&profile.unlocks.rookery&&streets.at(333,477));
 atQuay=!!(!atRook&&atDocks&&earned&&streets.at(343,1325));
 credited=0;stampUntil=0;justEarned=false;
 el('keyNote').hidden=true;
 stop();forget();run=new Rounds(streets,traffic,signal);
 run.mover=(a,dt,p)=>Parts.first('moves',a,dt,p);
 run.directional=!classic;run.memory=watchTrial?Recognition:null;
 floaters.length=0;el('toast').hidden=true;quietStreet();
 if(Seal.available(trial)){Stashes.init(run,profile);Harbor.init()}
 Story.begin();Objectives.reset();Compass.reset();
 point=atRook?{x:333,y:477}:atQuay?{x:343,y:1325}:{x:zone.home[0],y:zone.home[1]};facing=-.44;focus=null;
 steps=0;cam.z=targetZoom=startZoom();follow(true);pulse();
 Parts.tell('begin',run)
}
function pulse(){ping=performance.now();dirty=true}
async function openHarbor(){
 try{
  const img=new Image();
  const map=bring('tiles/wharf/overview.webp').then(()=>{img.src='tiles/wharf/overview.webp';return img.decode()});
  const [,bits,sprite]=await Promise.all([map,bring('wharf.bin').then(r=>r.arrayBuffer()),loadWalker(),Parts.load()]);
  bg=img;
  actor=sprite;streets=new Streets(new Uint8Array(bits),zone.margin,bg.width,bg.height);
  home();loaded=true;el('loading').hidden=true;
  canvas.focus({preventScroll:true});last=performance.now();
  if(Memory.interrupted()){endRun(false);Memory.ending('“You came back. The seal is still here, safe in my hand.”')}
  else if(Arrest.restore()){}
  else if(run.seal==='offer')Story.show();
  else if(trial==='crown'){
   draw(performance.now());endRun(false);label('result','Harbor complete');label('haul','Ending preview · Separate save')
  }
  else if(rivalTrial||trial==='smuggler'||trial==='customs'||trial==='bargain'||heistTrial){draw(performance.now());Objectives.show();if(heistTrial)Payday.render(true)}
 }catch(err){
  console.error(err);
  el('loading').querySelector('small').textContent='The map could not load.';
  const again=document.createElement('button');again.textContent='Try again';again.onclick=()=>location.reload();el('loading').append(again)
 }
}
function follow(now=false,dt=0){
 function center(v,n,m,pad1,pad2){
  let a=(n/2-pad1)/cam.z,b=m-(n/2-pad2)/cam.z;
  return a>b?m*.5:clamp(v,a,b)
 }
 const mx=mobile?center(point.x,w,streets.width,inset.left+48,inset.right+96):center(point.x,w,streets.width,46,46);
 const my=mobile?center(point.y,h,streets.height,Math.min(inset.top+105,h*.38),Math.min(inset.bottom+110,h*.40)):
  center(point.y,h,streets.height,Math.min(136,h*.28),Math.min(w>770?216:158,h*.37));
 const amount=(now||reduce)?1:1-Math.exp(-dt*15);
 cam.x+=(mx-cam.x)*amount;cam.y+=(my-cam.y)*amount;
}
function view(){
 if(!atlas)return cam;
 return {x:streets.width/2,y:streets.height/2,z:Math.max(.06,Math.min((w-26)/streets.width,(h-150)/streets.height))}
}
function toMap(x,y){
 const c=view();return {x:c.x+(x-w*.5)/c.z,y:c.y+(y-h*.5)/c.z}
}
function zoomTo(z){
 if(!loaded||atlas)return;
 targetZoom=clamp(z,zone.min,zone.max);dirty=true;
 if(reduce){cam.z=targetZoom;follow(true)}
}
function stop(){moving=false;dirty=true}
function forget(){pointers.clear();keys.clear();stick=null;pinch=null;dirty=true}
function layoutStops(){
 const ui=el('stops');ui.replaceChildren();
 if(!atlas)return;
 // Name every place while the names fit side by side.
 const v=view(),few=v.z<.112;
 visits.slice(0,few?3:visits.length).forEach(([x,y,name])=>{
  const button=document.createElement('button'),here=len(x-point.x,y-point.y)*v.z<15;
  button.textContent=name;
  if(here)button.className='current';
  button.setAttribute('aria-label',here?name+', you are here':'Point the way to '+name);
  button.style.left=clamp(w*.5+(x-v.x)*v.z,55,w-55)+'px';
  button.style.top=(h*.5+(y-v.y)*v.z)+'px';
  button.onclick=()=>{chart({x,y,name});canvas.focus({preventScroll:true})};
  ui.append(button);
 })
}
function toggleMap(){
 if(!loaded||run.over)return;
 forget();atlas=!atlas;if(atlas)pauseClock();else resumeClock();el('atlas').hidden=!atlas;if(atlas)el('actbox').hidden=true;layoutStops();game.classList.toggle('map',atlas);
 el('toast').hidden=true;pulse()
}
function toast(msg){
 clearTimeout(messageTimer);el('toast').textContent=msg;el('toast').hidden=false;
 messageTimer=setTimeout(()=>el('toast').hidden=true,2100)
}
// The needle has its own clock. A browser that skips canvas frames must
// still measure the player's tap against the composited position.
let clock=null;
function startClock(){
 if(!run.lift)return;
 clock?.cancel();
 const motion=el('hand').animate(
  [{transform:'translateX(0)'},{transform:'translateX(100%)'}],
  {duration:run.lift.sweep*1000,iterations:2,direction:'alternate',easing:'linear',fill:'both'});
 const start=performance.now();
 clock={motion,start,paused:null,cancel(){motion.cancel()}};
 hud()
}
function pauseClock(){
 if(clock&&clock.paused===null){clock.paused=performance.now();clock.motion.pause()}
}
function resumeClock(){
 if(clock&&clock.paused!==null&&!atlas&&!guide.open&&!Story.open()&&!document.hidden){
  clock.start+=performance.now()-clock.paused;clock.paused=null;clock.motion.play()
 }
}
function alignClock(){
 if(!clock||!run.lift||clock.paused!==null)return;
 const seconds=(performance.now()-clock.start)/1000;
 const delta=seconds-run.lift.t*run.lift.sweep;
 if(delta>0)run.tick(delta,point)
}
function act(){
 if(!loaded||Story.open()||guide.open||run.over||atlas)return;
 canvas.focus({preventScroll:true});
 if(run.lift){alignClock();if(run.lift)run.finish(point);dirty=true;hud();return}
 if(run.hidden){run.leave();pulse();return}
 if(run.fullLedger&&!run.wanted&&!focus){Payday.step();return}
 let a=actionTarget();
 const job=Payday.here(!!a);
 if(job){job.go();return}
 if(!a&&lesson()){toast('Wait for the merchant to settle');return}
 if(a){approach(a);return}
 if(run.wanted&&!classic){
  Compass.show();
  if(!Compass.covered()){
   const g=run.guards.find(g=>g.visible);
   toast((g?.officer||'The watch')+(g?' still sees you':' is close')+' · Turn a corner')
  }
  return
 }
 a=suggest();
 // The job already points at its own stash and follows the clearest one.
 if(a)Compass.show(a===Objectives.target()?null:a);
 else toast(run.pocket||run.wanted?'Wait for the watch to move':'No full purses · Wait a moment')
}
// Nell's merchant waits beside the thief, so the button never picks a passer-by.
function lesson(){
 const a=run.folk[0];
 return run.stashSites&&run.seal==='hunt'&&!run.wanted&&!run.hidden&&!run.pocket&&a.start&&run.near(point,a)?a:null
}
function actionTarget(){
 let a=run.choice(point);
 if(!run.stashSites||run.hidden||run.lift)return a;
 const mark=lesson();
 if(mark)return mark.empty?null:mark;
 // The seal is all that matters now, so nobody in the way may hide the door.
 if(a?.tier&&run.seal==='carry')a=run.closest(point,run.hideouts.filter(h=>run.near(point,h)),Infinity);
 if(a&&!a.tier&&(run.pocket||run.wanted)&&watchedDoor(a))return null;
 return a
}
function suggest(){
 if(run.fullLedger&&!run.wanted)return Payday.bess();
 if(run.stashSites&&(run.pocket||run.wanted)){
  if(!run.wanted&&!run.seen){
   const bank=Stashes.nearest(run,point);
   if(bank)return bank
  }
  return Stashes.nearest(run,point,true,run.hideouts)
 }
 if(run.wanted||run.pocket&&run.alert>0)return run.closest(point,run.hideouts,Infinity,false);
 return run.closest(point,run.folk,180)||run.closest(point,run.folk,Infinity,false)
}
// The player does all the walking. Out of reach only turns the compass.
function approach(a){
 if(!run.near(point,a)){Compass.show(a);return}
 run.leave();interact(a)
}
function interact(a){
 // A part that takes the purse its own way leaves the player walking.
 if(a.tier&&Parts.first('take',a)){pulse();return}
 stop();stick=null;
 if(run.begin(point,a)){
  if(a.tier){facing=heading(point,a);keys.clear();startClock()}
  else point={x:a.x,y:a.y}
 }
 pulse()
}
function tapPerson(aim){
 const limit=Math.max(14,24/cam.z);
 let target=null,best=limit;
 for(const a of run.wanted?run.hideouts:[...run.hideouts,...run.folk]){
  if(a.empty)continue;
  const d=Math.min(distance(a,aim),a.tier?Math.hypot(a.x-aim.x,a.y-aim.y-tagOffset(cam.z)/cam.z):Infinity);
  if(d<best){target=a;best=d}
 }
 if(!target)return false;
 approach(target);return true
}
function tapAt(x,y){
 if(!loaded)return;
 let aim=toMap(x,y);
 if(atlas){
  if(aim.x<0||aim.x>=streets.width||aim.y<0||aim.y>=streets.height)toggleMap();
  else chart(aim);
  return
 }
 if(run.lift){act();return}
 if(run.hidden&&distance(aim,point)<Math.max(15,23/cam.z)){act();return}
 if(Payday.tap(aim))return;
 if(tapPerson(aim))return;
 toast(mobile?'Drag to move':'Move with WASD or drag')
}
// Pick somewhere on the map. The arrow points there and the player walks.
function chart(aim){
 const spot=streets.nearest(aim.x,aim.y,Math.ceil(Math.max(zone.size*2.9,9/view().z)));
 if(!spot||!streets.route(point,spot)){toast('Choose a nearby street');return false}
 toggleMap();Compass.show({x:spot.x,y:spot.y});
 if(aim.name)toast('Heading for '+aim.name);
 return true
}
function input(){
 let x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 let y=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 if(x||y){const n=len(x,y);return [x/n,y/n,1]}
 if(stick){
  let n=len(stick.dx,stick.dy);if(n<5)return [0,0,0];
  return [stick.dx/n,stick.dy/n,clamp(n/42,.18,1.85)]
 }
 return null
}
// Steer along walls. Never step across disconnected water or a fully blocked corner.
function steer(dx,dy,dist){
 let angle=Math.atan2(dy,dx),step=0;
 while(dist>.00001){
  const s=Math.min(.47,dist);dist-=s;
  let best=null,merit=-1;
  for(let k of [0,1,-1,2,-2,3,-3,4,-4,5,-5]){
   let rad=angle+k*.274;
   let x=point.x+Math.cos(rad)*s,y=point.y+Math.sin(rad)*s;
   let room=streets.at(x,y);
   if(!room)continue;
   // A diagonal can clip a blocked corner even if one adjacent cell is open.
   if(!streets.line(point,{x,y}))continue;
   let score=Math.cos(k*.274)+Math.min(room,zone.margin)*.012;
   if(score>merit){best={x,y};merit=score}
   if(k===0)break;
  }
  if(!best){
   // Only follow an edge if exactly one side opens within the walker's margin.
   // Probe ahead to reject dead ends. Spend the normal step budget on the slide.
   function edge(sign){
    for(let n=1;n<=zone.margin;n++){
     const x=point.x-sign*dy*n,y=point.y+sign*dx*n;
     if(!streets.line(point,{x,y}))break;
     if(streets.line({x,y},{x:x+dx*zone.margin,y:y+dy*zone.margin}))return true
    }
    return false
   }
   const side=Number(edge(1))-Number(edge(-1));
   if(!side)break;
   best={x:point.x-side*dy*s,y:point.y+side*dx*s};
   if(!streets.line(point,best))break;
  }
  point=best;step+=s
 }
 return step
}
function update(dt){
 let command=input(),v=zone.speed*(keys.has('shift')?1.84:run.wanted?1.48:1);
 if(command&&command[2]){run.cancel();run.leave()}
 if(run.lift||run.hidden)command=null;
 const oldX=point.x,oldY=point.y;
 let dist=0;
 if(command)dist=steer(command[0],command[1],Math.min(182,v*command[2])*dt);
 const walking=dist>.001;
 if(!run.hidden)stampUntil=0;
 if(walking){
  const aim=Math.atan2(point.x-oldX,oldY-point.y);
  const da=aim-facing;facing+=Math.atan2(Math.sin(da),Math.cos(da))*Math.min(1,dt*21);
  const stride=steps+dist/(zone.size*2.74);
  // A foot lands at the longest reach of each stride, twice a cycle.
  if(Math.floor(stride*2+.5)>Math.floor(steps*2+.5))heard('step',point);
  steps=stride%1;
  dirty=true
 }else if(moving){dirty=true}
 moving=walking;
 if(run.lift)alignClock();else run.tick(dt,point);
 if(run.memoryWon){Memory.finish('“You put that little bird back in my hand. That was the night I knew I could trust you.”');return}
 if(run.over){if(Arrest.active())Arrest.begin();else endRun(true);return}
 if(Arrest.active()&&Law.tick(profile,dt,!run.hidden&&(walking||run.pocket>0)))toast('The watch is forgetting you · Price '+Law.price(profile));
 if(Arrest.active()){const law=Law.of(profile);law.haul=Math.max(law.haul,run.pocket)}
 if(run.trip)Payday.update();
 Parts.tell('update',dt,walking);
 readStreet(dt,walking);
 Compass.update();dirty=true;
 if(Math.abs(cam.z-targetZoom)>.0005){cam.z+=(targetZoom-cam.z)*(1-Math.exp(-dt*17));dirty=true}else cam.z=targetZoom;
 const ox=cam.x,oy=cam.y;follow(false,dt);
 if(len(ox-cam.x,oy-cam.y)*cam.z>.009)dirty=true;
}
function mark(c,x,y,r){
 c.save();c.translate(x,y);c.rotate(facing);
 c.beginPath();c.moveTo(0,-r*1.9);c.lineTo(r,-r*.3);c.arc(0,0,r,-.28,Math.PI+.28);c.closePath();
 c.lineWidth=3;c.strokeStyle='white';c.stroke();c.fillStyle=ink;c.fill();c.restore()
}
function draw(t){
 const c=view(),z=c.z,x=w*.5-c.x*z,y=h*.5-c.y*z,X=x+point.x*z,Y=y+point.y*z;
 ctx.setTransform(dpr,0,0,dpr,0,0);
 // A still street only needs its SVG plates composited once.
 const stamp=[revision,atlas,x.toFixed(2),y.toFixed(2),z.toFixed(5)].join('/');
 const lead=moving?[Math.round(Math.sin(facing)),Math.round(-Math.cos(facing))]:[0,0];
 if(moving||atlas){
  imprint='';ctx.fillStyle='#1a1c1d';ctx.fillRect(0,0,w,h);
  engraving.paint(ctx,bg,x,y,z,dpr,atlas,lead)
 }else{
  if(imprint!==stamp){
   paper.fillStyle='#1a1c1d';paper.fillRect(0,0,layer.width,layer.height);
   engraving.paint(paper,bg,x,y,z,dpr,atlas,lead);imprint=stamp
  }
  ctx.save();ctx.resetTransform();ctx.drawImage(layer,0,0);ctx.restore()
 }
 ctx.lineWidth=1;ctx.strokeStyle='#dedacc';ctx.strokeRect(x-3,y-3,streets.width*z+6,streets.height*z+6);
 if(atlas){
  mapIcons(ctx,x,y,z);Harbor.map(x,y,z);Compass.map(x,y,z);mark(ctx,X,Y,7);
  ctx.fillStyle='#eff0ee';ctx.font='24px Georgia';ctx.textAlign='center';ctx.fillText('Blackwater Harbor',w/2,Math.max(42,y/2+7))
 }else{
  focus=actionTarget();scene={x,y,z,X,Y};
  paintStreet(x,y,z,X,Y,t);Compass.draw(X,Y,z,t);hud();
 }
 if(stick){
  const n=Math.max(1,len(stick.dx,stick.dy)/52);ctx.save();
  ctx.translate(stick.x,stick.y);
  circle(ctx,0,0,51,null,ivory,4);circle(ctx,0,0,51,null,ink,1.6);
  circle(ctx,stick.dx/n,stick.dy/n,17,ivory,ink,1.6);circle(ctx,stick.dx/n,stick.dy/n,11,ink);ctx.restore()
 }
}
function frame(t){
 const dt=clamp((t-last)/1000,0,.11);last=t;
 // A window dragged to a denser display keeps its size but needs more pixels.
 if(ratio!==devicePixelRatio)size();
 if(loaded&&!Story.open()&&!run.over&&!guide.open&&!document.hidden){
  // Keep the precision input independent of repaints of the whole map.
  if(run.lift&&!dirty&&!atlas&&!input()&&targetZoom===cam.z){
   alignClock();hud();
   if(!run.lift||run.alert>0){draw(t);dirty=false}
  }else{
   if(!atlas)update(dt);
   if(dirty||t-ping<1850){draw(t);dirty=false}
  }
 }else if(loaded&&dirty&&(Arrest.open()||recap.open)){
  // Turning a phone or a late plate must not leave a black street behind.
  draw(t);dirty=false
 }
 requestAnimationFrame(frame)
}
function pairDistance(){
 const [a,b]=[...pointers.values()];return Math.max(8,len(a.x-b.x,a.y-b.y))
}
canvas.onpointerdown=e=>{
 if(!loaded||Story.open()||run.over||e.button!==0)return;
 canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,drag:false});
 if(pointers.size===2){
  pinch={span:pairDistance(),z:targetZoom};stick=null;
  for(let p of pointers.values())p.drag=true;
 }
};
canvas.onpointermove=e=>{
 const p=pointers.get(e.pointerId);if(!p)return;
 p.x=e.clientX;p.y=e.clientY;
 if(pinch){if(pointers.size===2)zoomTo(pinch.z*pairDistance()/pinch.span);return}
 const dx=p.x-p.x0,dy=p.y-p.y0;
 if(len(dx,dy)>7||p.drag){
  p.drag=true;if(atlas)return;
  stick={x:p.x0,y:p.y0,dx,dy};dirty=true;
 }
};
function up(e){
 const p=pointers.get(e.pointerId);if(!p)return;
 if(!p.drag&&!pinch&&e.type==='pointerup')tapAt(e.clientX,e.clientY);
 pointers.delete(e.pointerId);
 if(!pointers.size){stick=null;pinch=null}
 dirty=true;
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=up;
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{e.preventDefault();zoomTo(targetZoom*Math.exp(-clamp(e.deltaY,-120,120)*.0027))},{passive:false});


// Ink and paper. Nothing on the street depends on color.
const ink='#181a1b',ivory='#f2f3f0';
function circle(c,x,y,r,fill,stroke='',width=1){
 c.beginPath();c.arc(x,y,r,0,TAU);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function mapIcons(c,x,y,z){
 for(const a of run.hideouts){
  if(a.banks===true){Stamps.chest(c,x+a.x*z,y+a.y*z,.8,{watched:false});continue}
  Stamps.door(c,x+a.x*z,y+a.y*z,.55,{watched:false})
 }
}
function silhouette(a,x,y,scale,guard){
 // Project the boots, shoulders and crown down the same light vector as
 // the quay. Turning a person never rotates the town's sunlight.
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 const u=Math.cos(a.facing),v=Math.sin(a.facing);
 const stride=a.moving?Math.sin(a.steps*TAU):0;
 const shadow=new Path2D();
 function oval(x,y,w,h,r=0){
  shadow.moveTo(x+Math.cos(r)*w,y+Math.sin(r)*w);
  shadow.ellipse(x,y,w,h,r,0,TAU);shadow.closePath()
 }
 for(let n of [-1,1]){
  const fx=n*(9*u+18*stride*v),fy=n*(9*v-18*stride*u);
  oval(fx,fy,7,15,a.facing);
  const dx=13-fx,dy=20-fy;
  oval(fx+dx/2,fy+dy/2,8,Math.hypot(dx,dy)*.55+5,Math.atan2(-dx,dy))
 }
 oval(13,19,21,17,a.facing);
 oval(19,28,30,12,a.facing);
 oval(26,38,guard?17:14,15);
 if(guard)oval(29*u+13,29*v+19,1.8,51,a.facing);
 ctx.clip(shadow);ctx.fillStyle='#21242770';ctx.fillRect(-92,-92,190,198);
 ctx.beginPath();
 for(let i=-120;i<136;i+=5.4){ctx.moveTo(-92,i+92);ctx.lineTo(95,i-95)}
 ctx.strokeStyle='#1a1c1db3';ctx.lineWidth=2.9;ctx.stroke();ctx.restore()
}
function figureSize(tier,z,id=0){
 const widths=[1,.94,.99,1.02,1.06];
 return Math.max(tier===0?26:22,z*zone.size)*widths[tier]*(tier&&tier!==4?.965+(id*13%8)*.01:1)
}
function engravingId(a){
 const k=a.id;
 if(a.tier===4)return 9;
 if(a.tier===3)return k%3===1?8:7;
 if(a.tier===2)return 4+((k*7+Math.floor(k/3))%3);
 return 1+((k+Math.floor(k/4))%3)
}
function fig(a,x,y,z,tier){
 const me=tier===0,guard=tier===4,s=figureSize(tier,z,a.id);
 const size=s/73;
 const selected=!me&&(a===focus||a===Compass.target());
 ctx.save();ctx.translate(x,y);
 if(me)Stamps.thief(ctx,0,0,s*.575+2,a.facing);else if(selected)Stamps.target(ctx,0,0,s*.575+3);
 if(!me){
  ctx.save();const drawn=Parts.first('figure',ctx,a,s);ctx.restore();
  if(drawn){ctx.restore();return}
 }
 ctx.rotate(a.facing);ctx.scale(size,size);
 actor(ctx,me?0:engravingId(a),a.steps,a.moving,s*dpr);
 ctx.restore()
}
const tagOffset=z=>Math.max(22,z*zone.size)*.65+7;
function paintStreet(x,y,z,X,Y,t){
 const nearby=(a,margin=Math.max(65,z*21))=>a.x*z+x>=-margin&&a.x*z+x<w+margin&&a.y*z+y>=-margin&&a.y*z+y<h+margin;
 if(Seal.available(trial)&&nearby(Washing.anchor,40*z))Washing.draw(ctx,x+z*Washing.anchor.x,y+z*Washing.anchor.y,z,Story.unlocked());
 sights(x,y,z,t,nearby);
 for(const a of run.hideouts)if(nearby(a))doorway(a,x+z*a.x,y+z*a.y,z);
 const actors=[...run.folk,...run.guards].filter(a=>nearby(a));
 for(const a of actors)if(a.tier!==0){
  silhouette(a,x+a.x*z,y+a.y*z,figureSize(a.tier,z,a.id)/73,a.tier===4)
 }
 if(!run.hidden)silhouette({steps,facing,moving},X,Y,figureSize(0,z)/73,false);
 for(const a of actors)fig(a,x+a.x*z,y+a.y*z,z,a.tier);
 if(!run.hidden){
  fig({steps,facing,moving},X,Y,z,0)
 }
 ctx.save();Parts.tell('light',ctx,{x,y,z},t);ctx.restore();
 for(const a of actors)badge(a,x+z*a.x,y+z*a.y,z);
 edges(x,y,z);
 streetFeedback(X,Y,z,t);
 if(run.trip)Payday.draw(x,y,z);
 if(Story.active()){el('keyNote').hidden=true;Story.cue(x,y,z)}
 else roomFeedback(x,y,z,X,Y);
 for(let i=floaters.length-1;i>=0;i--){
  const f=floaters[i],q=(t-f.t)/1650;
  if(q>=1){floaters.splice(i,1);continue}
  if(run.lift||run.hidden)continue;
  const cy=y+z*f.y-tagOffset(z)-18-(reduce?0:q*51);
  lettering(f.msg,clamp(x+z*f.x,80,w-80),Math.max(inset.top+20,Math.min(cy,Y-tagOffset(z)-16)),18,Math.min(1,(1-q)*4))
 }
}


const storyLabels=new Set(['keyName','keyText','roomState','roomHint','goalHelp','recapKey','nextStep']);
function label(id,txt){
 if(trial==='guild'&&storyLabels.has(id))txt=Guild.copy(id,txt,Progress.roomStatus(profile));
 const m=el(id);if(m.textContent!==String(txt))m.textContent=txt
}
const bandHint={Front:'Front · Narrow',Behind:'Behind · Wide',Side:'Side · Normal'};
function approachHint(a,risk){
 const side=run.approachSide(point,a);
 if(side&&(risk==='Unseen'||risk==='Facing you'))return bandHint[side];
 return risk==='Unseen'?'':risk
}
function recognizing(){return watchTrial&&!run.wanted&&run.guards.some(g=>g.recognition>0)}
function hud(){
 Objectives.refresh();
 const l=run.lift,a=run.alert;
 // Read aloud and used by the menu. The street shows the same things itself.
 label('status',run.hidden?'Hidden':run.wanted?run.seen?'Chased':'Searching':recognizing()?'Break sight':run.seen?'Watched':a>0?'Uneasy':'Clear');
 label('pocket',run.pocket);label('stash',Arrest.kept());
 if(!l&&clock){clock.cancel();clock=null}
 if(el('aim').hidden===!!l){
  el('aim').hidden=!l;game.classList.toggle('lifting',!!l)
 }
 if(l){
  const band=el('band').style;
  band.width=l.size*200+'%';band.left=(l.center-l.size)*100+'%';
  label('aimline',l.t>1?'Last pass':run.attempts>3?'':mobile?'Tap inside the band':'Press E inside the band');
  placeMeter()
 }
 prompt();placeNews()
}
let lastTip='';
function showTip(id,earned,caught=false){
 el(id).hidden=classic;
 if(classic)return;
 const tip=Tips.choose(run,{mobile,caught,recap:id==='endTip',earned,previous:lastTip,watch:watchTrial});
 lastTip=tip.id;
 label(id+'Text',run.stashSites&&run.hidden&&!run.canBank(run.hidden)&&run.pocket?'This door only hides you. Your coins need a chest.':tip.text)
}
function help(){
 if(!loaded||Story.open()||atlas||run.over||guide.open)return;
 // The same press of Esc would close the menu again.
 if(window.event?.type==='keydown')window.event.preventDefault();
 forget();
 const room=Progress.roomStatus(profile),fresh=!(run.trip||run.attempts||run.alert||run.hidden||run.pocket||run.stash);
 for(const id of ['howTo','soundView','standing','leaving'])el(id).open=false;
 label('menuPurse',run.pocket);label('menuStash',Arrest.kept());
 const missing=jobs.slice(1,4).filter((_,i)=>!(run.set&(1<<i))),count=3-missing.length;
 const bonus=[run.chain&&'Next lift pays +'+Math.min(50,run.chain*10)+'%.',count&&'Set '+count+'/3, '+missing.join(' and ').toLowerCase()+' missing.'].filter(Boolean);
 el('brief').hidden=!bonus.length;label('brief',bonus.join(' '));
 label('roomState',room.earned?'Fish Quay room unlocked':'Fish Quay room · '+room.secured+'/'+Progress.ROOM_COST);
 label('roomHint',room.earned?'':(room.secured?remaining(room.left):'Stash '+Progress.ROOM_COST+' coins')+' across runs to start at the docks.');
 label('goalHelp','Stashed coins add up from run to run.');
 el('trialNote').hidden=!testing||!!unsaved&&!watchTrial;
 if(watchTrial)label('trialNote','Guard trial. A guard who saw you remembers your face for 30 seconds. Get out of sight before the ring closes.');
 el('sideHelp').hidden=!run.directional;
 showTip('pauseTip',room.earned);
 el('saveWarning').hidden=!unsaved&&!run.book;
 el('swapStart').hidden=!room.earned||!fresh;
 label('swapStart',atQuay?'Start at Market Cross':'Start at Fish Quay');
 label('stats','This run '+run.lifts+(run.lifts===1?' purse':' purses')+', '+run.stash+' stashed. Best stash '+best+'.');
 syncLens();
 label('sound',sound?'Sound on':'Sound off');
 label('leaveTitle','End run');label('retire','End this run');
 label('leaveText',run.pocket?'You lose the '+run.pocket+(run.pocket===1?' coin':' coins')+' in your purse.':'Your stash is safe.');
 Story.guideInfo();Objectives.guideInfo();Honors.paint('pause');Arrest.guideInfo();
 // The next rank already says what the room costs.
 el('roomHint').hidden=!el('roomHint').textContent||!el('pauseRank').hidden;
 if(Memory.active()){
  el('pauseRank').hidden=true;label('roomState','Nell’s memory');
  el('roomHint').hidden=false;label('roomHint','Nothing here counts. Your career is safe.');
  label('leaveTitle','Leave memory');label('leaveText','You return to your own harbor.');label('retire','Leave memory')
 }pauseClock();guide.showModal();guide.scrollTop=0
}
function endRun(caught){
 if(Memory.active()){Memory.finish(caught?'“They caught you in this telling. I remember it differently.”':'“There’s always another night.”');return}
 const attempted=!!run.trip;Payday.end();run.over=true;stop();forget();
 if(guide.open)guide.close();
 if(caught)chime('caught');
 label('result',caught?'Caught by the watch':'Run ended');
 label('haul',run.stash+' stashed · '+run.pocket+' lost');
 const reason=caught&&!classic?Tips.why(run):'';
 el('blame').hidden=!reason;label('blame',reason);
 const room=Progress.roomStatus(profile);
 label('recapKey',room.earned?(justEarned?'You earned the Fish Quay key':'Your room at Fish Quay'):room.secured+' of '+Progress.ROOM_COST+' coins safe');
 label('nextStep',room.earned?'Choose where to start.':room.secured?remaining(room.left)+' to earn a room at Fish Quay.':'Lift a purse, then hide at a door to stash the coins.');
 el('endWarning').hidden=!unsaved&&!run.book;
 el('quayStart').hidden=!room.earned;
 el('again').classList.toggle('primary',!room.earned);
 label('again',room.earned?'Market Cross':'New run');
 const ledger=el('ledger');ledger.replaceChildren();
 for(const [name,value] of [['Pockets picked',run.lifts],['Perfect lifts',run.perfects],['Best streak',run.bestChain],['Full sets',run.sets],['Escapes',run.escapes],['Best stash',best]]){
  if(!value)continue;
  const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=value;ledger.append(dt,dd)
 }
 ledger.hidden=!(run.lifts||run.escapes||best);
 if(run.stashSites&&!room.earned&&!room.secured)label('nextStep','Lift a purse, then hide at the chest at Market Cross.');
 if(run.stashSites&&!Story.active()){
  if(Harbor.collecting())label('nextStep',run.samples===7?'The set was lost. Try all three purses again.':'Ivo wants a worker’s, a merchant’s and a noble’s purse in one run.');
  if(Harbor.visiting())label('nextStep','Hide at a Customs Quay stack to meet Bess.')
 }
 Story.recapInfo(caught);showTip('endTip',room.earned,caught);
 if(attempted)label('nextStep',run.returnedLedger?'Bess has the ledger.':'You can try the heist again next run.');
 Honors.paint('end');Memory.ending();
 if(Progress.rank(profile).level===5)label('nextStep','The harbor is yours. Choose where to start.');
 recap.showModal();recap.scrollTop=0
}
function resume(){resumeClock();last=performance.now();canvas.focus({preventScroll:true});pulse()}
el('help').onclick=help;
el('retire').onclick=()=>endRun(false);
el('dismiss').onclick=el('resume').onclick=()=>guide.close();
el('sound').onclick=()=>{
 sound=!sound;storage('sound',sound?'on':'off');label('sound',sound?'Sound on':'Sound off');
 if(sound){unlock();chime('coin')}
};
el('swapStart').onclick=()=>{
 if(!guide.open||!profile.unlocks.fishRoom||run.attempts||run.alert||run.hidden||run.pocket||run.stash)return;
 home(!atQuay);guide.close()
};
Story.bind();Objectives.bind();Arrest.bind();
el('quayStart').onclick=()=>restart(true);
function restart(docks,rook=false){
 if(!recap.open)return;
 recap.close();home(docks,rook);resume();
};
recap.oncancel=e=>e.preventDefault();
guide.onclick=e=>{if(e.target===guide&&(e.offsetX<0||e.offsetY<0||e.offsetX>guide.clientWidth||e.offsetY>guide.clientHeight))guide.close()};
guide.onclose=()=>{if(!run.over&&!atlas&&!Story.open())resume()};
el('act').onclick=act;
el('openMap').onclick=()=>{
 guide.close();toggleMap();el('back').focus({preventScroll:true})
};
el('back').onclick=()=>{toggleMap();canvas.focus({preventScroll:true})};
function syncLens(){
 label('magnification',Math.round(100*targetZoom/startZoom())+'%');
 el('smaller').disabled=targetZoom<=zone.min+.001;
 el('larger').disabled=targetZoom>=zone.max-.001
}
for(const id of ['resetZoom','smaller','larger']){
 el(id).onclick=()=>{
  zoomTo(id==='resetZoom'?startZoom():targetZoom*(id==='larger'?1.32:1/1.32));
  syncLens()
 }
}
const commands=['a','s','d','w','shift','arrowleft','arrowright','arrowup','arrowdown'];
window.addEventListener('keydown',e=>{
 if(el('countingHouse').open)return;
 if(loaded&&!e.repeat&&e.key.toLowerCase()==='q'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&run.stashSites){
  e.preventDefault();Objectives.toggle();return
 }
 if(!loaded||Story.open()||guide.open||run.over||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(commands.includes(k)){e.preventDefault();if(!atlas)keys.add(k);return}
 if(e.repeat)return;
 if(k==='m'||k==='escape'&&atlas)toggleMap();
 else if(!atlas){
  if(k==='escape'){
   if(run.lift){run.cancel();return}
   help()
  }
  if(k==='e'||(k===' '&&e.target.tagName!=='BUTTON')){e.preventDefault();act()}
  if(k==='-'||k==='_')zoomTo(targetZoom/1.3);
  if(k==='='||k==='+')zoomTo(targetZoom*1.3);
  if(k==='?'||k==='h')help()
 }
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',forget);
document.addEventListener('visibilitychange',()=>{forget();last=performance.now();if(document.hidden)pauseClock();else resumeClock()});
window.addEventListener('resize',size);
streetMode.addEventListener('change',size);
Parts.use(Follow);
size();openHarbor();requestAnimationFrame(frame);
