'use strict';
// Everything said on the street: marks beside the thing they are about, only while they matter.
// The drawings are in stamps.js and sight.js, and signs.js decides how clearly each one shows.
const streetMode=matchMedia('(max-width:950px), (max-height:570px), (pointer:coarse)');
const inset={left:0,top:0,right:0,bottom:0};
let mobile=false,meterWidth=0,scene={x:0,y:0,z:1,X:0,Y:0};
function fitStreet(){
 mobile=streetMode.matches;
 document.documentElement.classList.toggle('mobile',mobile);
 const style=getComputedStyle(el('vignette'));
 for(const side in inset)inset[side]=parseFloat(style.getPropertyValue('padding-'+side))||0;
 meterWidth=Math.min(268,w-inset.left-inset.right-8);
 el('aim').style.setProperty('--meter-width',meterWidth+'px')
}
const doorScale=z=>clamp(z*.57,1.02,1.7);
const feet=z=>figureSize(0,z)*.575+2;

// What the signs know. Runs with the street clock.
let signs,shown,known,mood,moodUntil=0,rest=0,walked=false;
function quietStreet(){
 signs=Signs.start();shown={ring:0,counters:0,guards:{},marks:{}};
 known={purse:run.pocket,stash:Arrest.kept()};mood='';moodUntil=0;
 walked=storage('walked')==='yes'
}
function readStreet(dt,walking){
 const purse=run.pocket,stash=Arrest.kept();
 shown=Signs.step(signs,{
  dt,wanted:run.wanted,suspicion:run.alert,hidden:!!run.hidden,
  purseChanged:purse!==known.purse,stashChanged:stash!==known.stash,
  marks:run.folk.map(a=>({id:a.id,attention:Math.max(a.noticed>0?1:0,Parts.first('attention',a)??0)})),
  guards:run.guards.map(g=>({id:g.id,distance:distance(point,g),range:run.range(g),
   attention:g.visible?1:g.mode==='chase'||g.mode==='search'||g.recognition>0?.6:0}))
 });
 known={purse,stash};
 // A word when the danger changes, then the street speaks for itself again.
 const now=run.hidden?'':run.wanted?run.seen?'Run':'Out of sight':recognizing()?'Break sight':run.seen?'Watched':'';
 if(now!==mood){mood=now;moodUntil=run.time+1.7}
 rest=run.hidden&&!run.alert&&!run.pocket?rest+dt:0;
 if(walking&&!walked){walked=true;storage('walked','yes')}
}

function watchedDoor(a){
 return !run.hidden&&((run.seen&&run.near(point,a))||run.guards.some(g=>run.canSee(g,a)))
}
function lettering(text,x,y,size=15,show=1){Stamps.words(ctx,text,x,y,{size,show})}

// The one thing that can be done right here, or nothing.
function offer(){
 if(run.over)return null;
 if(run.lift)return mobile?{at:run.lift.target,verb:'Lift',icon:'purse'}:null;
 if(run.hidden)return mobile?{at:run.hidden,verb:'Leave',icon:'refuge'}:null;
 const job=Payday.here(!!focus);
 if(job)return job;
 // A part may offer its own act, or ask for no label at all.
 const other=Parts.first('offer',focus);
 if(other)return other.none?null:other;
 if(focus?.tier){
  const risk=run.risk(point,focus),seal=Story.active()&&focus===Story.target();
  return {at:focus,verb:seal?'Lift the seal':'Lift purse',short:'Lift',icon:'purse',
   hint:approachHint(focus,risk),detail:[focus.name,approachHint(focus,risk)].filter(Boolean).join(' · ')}
 }
 if(focus){
  // Passing a door is not a reason to speak. Stopping there is.
  if(moving&&!run.pocket&&!run.wanted)return null;
  const shut=watchedDoor(focus),bank=run.pocket&&run.canBank(focus);
  return {at:focus,verb:bank?'Stash coins':'Hide',short:bank?'Stash':'Hide',icon:bank?'vault':'refuge',shut,
   detail:shut?'Someone is watching':run.pocket&&!bank?'Only cover':''}
 }
 const mark=lesson();
 return mark?{at:mark,verb:'Wait',icon:'purse',detail:'He is on his guard',idle:true}:null
}
const screen=a=>({x:scene.x+scene.z*a.x,y:scene.y+scene.z*a.y});
// Nell's raven sits above the one it marks.
const ownerRadius=a=>(a.tier?tagOffset(scene.z)+4:doorScale(scene.z)*19)+(Story.active()&&a===Story.target()?doorScale(scene.z)*17:0);
// A phone keeps the act under the thumb. Elsewhere the label stands beside its owner.
function prompt(){
 const box=el('actbox'),d=offer();
 if(box.hidden===!!d)box.hidden=!d;
 if(!d)return;
 label('verb',d.verb);label('detail',d.detail||'');label('thumb',d.short||d.verb);
 const style='slip'+(d.shut?' shut':'')+(d.idle?' idle':'');
 if(el('act').className!==style)el('act').className=style;
 const use=el('act').querySelector('use');
 if(use.getAttribute('href')!=='#'+d.icon)use.setAttribute('href','#'+d.icon);
 const p=screen(d.at);
 if(mobile){
  if(box.style.transform)box.style.transform='';
  const say=d.hint??d.detail;
  if(say&&!moving)lettering(say,clamp(p.x,70,w-70),Math.min(p.y,scene.Y)-ownerRadius(d.at)-14,14);
  return
 }
 const W=box.offsetWidth||150,H=box.offsetHeight||48,gap=ownerRadius(d.at)+10;
 // Never over the thief: go above the owner, below when the thief stands there.
 const covers=y=>Math.abs(scene.X-p.x)<W/2+20&&scene.Y>y-26&&scene.Y<y+H+26;
 let top=p.y-gap-H;
 if(top<inset.top||covers(top))top=p.y+gap;
 if(covers(top))top=scene.Y+30;
 place(box,clamp(p.x-W/2,inset.left,w-inset.right-W),clamp(top,inset.top,h-inset.bottom-H))
}
function place(node,x,y){
 const to='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
 if(node.style.transform!==to)node.style.transform=to
}
function placeMeter(){
 const t=screen(run.lift.target),half=meterWidth/2,r=feet(scene.z),tall=el('aim').offsetHeight||62;
 const cx=clamp((scene.X+t.x)/2,inset.left+half,w-inset.right-half);
 const above=Math.min(scene.Y,t.y)-r-tall-10,below=Math.max(scene.Y,t.y)+r+14;
 place(el('aim'),cx-half,above>=inset.top?above:Math.min(below,h-inset.bottom-tall))
}
// News travels with the thief. It keeps clear of the coins and of the label.
function placeNews(){
 const note=el('toast');
 if(note.hidden)return;
 const W=note.offsetWidth||160,H=note.offsetHeight||38;
 let top=scene.Y+feet(scene.z)+(moodUntil>run.time?70:46);
 const box=el('actbox');
 if(!mobile&&!box.hidden){
  const y=Number((box.style.transform.match(/,(-?\d+)px,0/)||[])[1]),tall=box.offsetHeight||48;
  if(top<y+tall+6&&top+H>y-6)top=y+tall+8
 }
 place(note,clamp(scene.X-W/2,inset.left,w-inset.right-W),Math.min(top,h-inset.bottom-H))
}

function doorway(a,x,y,z){
 const s=doorScale(z),chosen=a===focus||a===Compass.target();
 // Whether a door is watched matters once there is something to hide.
 const watched=(run.pocket||run.wanted||a===focus)&&watchedDoor(a);
 if(a.banks!==false)Stamps.chest(ctx,x,y,s,{watched});else Stamps.door(ctx,x,y,s,{watched});
 if(run.hidden===a){
  const done=run.pocket&&run.canBank(a)?Math.min(1,run.wait/(a.delay??1.35),1-run.alert/100):1-run.alert/100;
  if(run.pocket||run.alert)Stamps.wait(ctx,x,y,18*s,done)
 }else if(chosen)Stamps.target(ctx,x,y,18*s);
 if(profile.unlocks.fishRoom&&a.x===338&&a.y===1035)drawRoomMark(ctx,x+30*s,y-20*s,s);
 Harbor.sign(a,x+18*s,y-15*s,s*.8)
}
function drawRoomMark(c,x,y,s){Stamps.sign(c,x,y,s,Progress.rank(profile).level===5?'seal':profile.unlocks.ledger?'book':'room')}

// What someone is up to, over their head. Quiet people carry nothing.
function badge(a,x,y,z){
 const top=y-tagOffset(z)-3,s=doorScale(z)*.8;
 if(a.collector){Stamps.sign(ctx,x,top,s,a.coins===40?'key':'book');return}
 if(a.tier===4){
  if(a.mode==='chase'||a.mode==='search')Stamps.notice(ctx,x,top,s,a.mode,1);
  else if(a.memory&&!run.wanted)Stamps.notice(ctx,x,top,s,'remember',a.recognition>0?a.recognition:a.memory/30);
  else if(shown.guards[a.id]>0)Harbor.badge(a,x,top,s);
  return
 }
 if(shown.marks[a.id]>0)Stamps.notice(ctx,x,top,s,'shout',shown.marks[a.id]);
 else if(focus?.tier&&a!==focus&&!run.lift&&!Parts.first('unseen',focus)&&run.witness(point,focus)===a)Stamps.notice(ctx,x,top,s,'witness',1)
}
// A guard close enough to matter but outside the picture.
function edges(x,y,z){
 for(const g of run.guards){
  const v=shown.guards[g.id]||0,gx=x+z*g.x,gy=y+z*g.y;
  // In a chase every guard is up, but only those who can soon reach you are news.
  if(!v||gx>=0&&gx<=w&&gy>=0&&gy<=h||distance(g,point)>run.range(g)+Signs.near)continue;
  const l=inset.left+16,r=w-inset.right-16,t=inset.top+16,b=h-inset.bottom-16;
  Stamps.edge(ctx,clamp(gx,l,r),clamp(gy,t,b),Math.atan2(gy-scene.Y,gx-scene.X),1,g.visible||g.mode==='chase'?1:v*.5)
 }
}
// Short cuts round the guard, like the edge of his gaze.
function armsLength(x,y,r){
 const n=Math.round(r/2.6);
 for(const [color,wide] of [[ivory,5],[ink,2]]){
  ctx.beginPath();
  for(let i=0;i<n;i++){
   const a=TAU*i/n,b=a+TAU/n*(i%3?.62:.45);
   ctx.moveTo(x+r*Math.cos(a),y+r*Math.sin(a));ctx.arc(x,y,r,a,b)
  }
  ctx.lineWidth=wide;ctx.strokeStyle=color;ctx.stroke()
 }
}
function sights(x,y,z,t,nearby){
 for(const g of run.guards){
  const show=shown.guards[g.id]||0;
  if(!show||!nearby(g,run.range(g)*z))continue;
  const shape=Sight.shape(streets,g,run.view(g),run.range(g));
  // Within arm's length a guard notices you from any side, so the ground there is his too.
  if(distance(g,point)<62&&!run.hidden)armsLength(x+z*g.x,y+z*g.y,22*z);
  Sight.draw(ctx,g,shape,{x:x+z*g.x,y:y+z*g.y,z,dpr,show,alarm:run.wanted?1:clamp(run.alert/100,0,1),sees:!!g.visible,dark:0,time:t/1000,still:reduce})
 }
}
function streetFeedback(X,Y,z,t){
 const r=feet(z);
 if(run.hidden){
  const s=doorScale(z),bank=run.canBank(run.hidden),low=Y+18*s+22;
  lettering(run.alert?'Lie low':run.pocket?bank?'Stashing':'Only cover':'Hidden',X,Y-18*s-12,16);
  if(run.pocket)Stamps.coins(ctx,X,low,run.pocket,{size:15,show:1});
  else{
   lettering(Arrest.kept()+' stashed'+(Arrest.active()?' · Price on your head '+Law.price(profile):''),X,low,14);
   if(rest>3)lettering(mobile?'Drag to leave':'Walk to leave',X,low+19,13)
  }
  return
 }
 if(shown.ring>0)Stamps.ring(ctx,X,Y,r,run.alert/100,{hot:run.wanted,show:shown.ring,time:t/1000,still:reduce});
 if(run.lift)return;
 let low=Y+r+(run.wanted?40:shown.ring>0?28:18);
 if(run.pocket&&shown.counters>0){Stamps.coins(ctx,X,low,run.pocket,{size:15,show:shown.counters});low+=20}
 if(mood&&moodUntil>run.time||mood==='Break sight'){lettering(mood,X,low+2,16);low+=20}
 if(!walked&&!focus&&!run.pocket&&!run.alert&&el('toast').hidden)lettering(mobile?'Drag to walk · Farther to run':'WASD to walk · Shift to run',X,low+4,15)
}

function remaining(n){return 'Stash '+n+' more coin'+(n===1?'':'s')}
// Progress toward the room, at the door that earned it.
function roomFeedback(x,y,z,X,Y){
 const note=el('keyNote');
 if(!(run.hidden&&stampUntil>run.time&&!run.alert&&!run.pocket)){
  if(!note.hidden)note.hidden=true;
  // The first purse of a new thief: say what the nearest chest is for.
  if(!run.fullLedger&&run.lifts===1&&run.pocket&&!run.stash&&!run.hidden&&!run.lift&&!run.wanted&&!run.alert&&!moving){
   const door=run.closest(point,run.banks||run.hideouts,155);
   if(door&&!watchedDoor(door)&&door!==focus){
    const dx=x+z*door.x,dy=y+z*door.y;
    if(dx>44&&dx<w-44&&dy>68&&dy<h-20&&Math.hypot(dx-X,dy-Y)>62)lettering('Stash here',dx,dy-doorScale(z)*20-11,14)
   }
  }
  return
 }
 const room=Progress.roomStatus(profile);
 label('keyName',room.earned?'Fish Quay key earned':'Fish Quay room · '+room.secured+'/'+Progress.ROOM_COST);
 label('keyText',room.earned?'Start at the docks next run.':room.left+' more to earn the key.');
 const cx=x+z*run.hidden.x,cy=y+z*run.hidden.y,W=note.offsetWidth||238,H=note.offsetHeight||59;
 let top=cy-doorScale(z)*22-32-H;
 if(top<inset.top)top=cy+doorScale(z)*22+48;
 place(note,clamp(cx-W/2,inset.left,w-inset.right-W),top);
 if(note.hidden)note.hidden=false
}
