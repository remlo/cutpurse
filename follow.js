'use strict';
// Following Nell's merchant and taking his purse at the right moment. The rules are in
// shadow.js, his walk in round.js and his figure in poses.js. This connects them to the
// game through parts.js, for one man and only on ?trial=shadow. Everyone else keeps the needle.
const Follow=(()=>{
 const KEY='follow.v1';                          // Set once the first purse is taken.
 const reachable=.75,slipped=.6;                 // Ease at which the purse can be had, and at which it no longer can.
 const strolls=typeof Round!=='undefined'&&Round.pace||23;
 const sight=110,face=.3;                        // He sees whoever is in front of him, this near.
 const robbedAfter=7,patting=2.4,looking=2.6;    // He walks on, feels for his purse, then looks round.
 const outcry=120,shouting=2.8,sulk=12;          // How far he recognizes a thief, and how long he is of no use after.
 const risk={watch:85,witness:24,robbed:34,shout:65}; // As for the needle in heist.js.
 const show={near:75,rise:9,fall:5};             // The mark on screen only while following.

 let man=null,s=null,gentle=true,learned=false;   // The merchant, what he feels, and whether this is a lesson.
 let clock=0,life=0,since=-1,pose='',poseLeft=0; // His walk, his hands, seconds since he was robbed.
 let up=false;                                   // The thief walked up to him. Standing where he happens to pass is not following.
 let last=null,ripe=false,shown=0,cut=0,open=0,line='',next='',waited=0,said=0;

 const lesson=()=>gentle&&!learned;
 const here=()=>!!man&&man===run.folk[0];
 const watchers=()=>run.guards.filter(g=>run.canSee(g,point)||run.canSee(g,man));
 // He stops to look round and to hold his purse. A man with his feet still must not slide.
 const halted=()=>!!pose||s.stage==='glance'||s.stage==='clutch';
 function fresh(){
  learned=learned||storage(KEY)==='done';
  // Every try at Nell's first job is a gentle one. After that he is like anyone else.
  gentle=!learned||run.seal==='hunt'||run.seal==='offer'||Memory.active();
  s=Shadow.start(gentle?Shadow.novice:Shadow.temper(man.id),{gentle});
  since=-1;up=ripe=false;pose='';poseLeft=0;line=next='';waited=said=0
 }
 function load(){return trial==='shadow'?Poses.load():undefined}
 function begin(){
  man=trial==='shadow'?run.folk[0]:null;last=null;clock=life=shown=cut=open=0;
  if(!man)return;
  fresh();
  const p=Round.at(0);
  Object.assign(man,{x:p.x,y:p.y,facing:p.facing,start:false})
 }

 function moves(a,dt){
  if(!here()||a!==man)return false;
  life+=dt;
  if(poseLeft>0&&(poseLeft-=dt)<=0)pose='';
  a.moving=false;
  if(halted())return true;
  clock+=dt;
  const p=Round.at(clock),d=p.facing-a.facing;
  a.moving=p.moving;
  if(p.moving)a.steps=(a.steps+Math.hypot(p.x-a.x,p.y-a.y)/41)%1;
  a.x=p.x;a.y=p.y;
  // After a halt he turns back to his walk instead of jumping.
  a.facing+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*12));
  return true
 }
 function strike(name,seconds){pose=name;poseLeft=seconds}

 function update(dt,walking){
  if(!here()||!(dt>0))return;
  const speed=last?distance(last,point)/dt:0;last={x:point.x,y:point.y};
  if(since>=0)robbed(dt);
  // His purse is full again, or a guard gave it back to him.
  if((s.taken||s.stage==='shout')&&!man.empty)fresh();
  // A chase is no time to follow anyone. Whoever comes back starts from nothing.
  if(run.wanted&&!s.taken&&s.stage!=='shout'&&(s.ease||s.stage!=='calm'))fresh();
  // Guards keep clear of the first job all along, also after a chase has ended.
  if(gentle&&run.seal==='hunt'&&!run.wanted&&!s.taken)run.quiet=man;
  const clear=!run.hidden&&!run.wanted&&streets.line(point,man);
  const away=clear?distance(point,man):Infinity;
  up=away<show.near?up||walking:up&&away<show.near*1.5;
  const gap=up?away:Infinity,front=bearing(man,point),was=s.stage;
  if(!s.taken&&!run.wanted&&s.stage!=='shout'){
   const alert=halted();
   Shadow.step(s,{dt,distance:gap,behind:-front,pace:speed/strolls,
    seen:gap<sight&&(front>face||alert),distracted:alert?0:Round.at(clock).distracted});
   if(s.stage!==was)noticed(was)
  }
  ripe=!s.taken&&s.stage!=='clutch'&&s.ease>=(ripe?slipped:reachable);
  const following=!s.taken&&!run.wanted&&!run.hidden&&!man.empty&&(gap<show.near&&s.ease>.03||gap<sight&&s.stage!=='calm'&&s.stage!=='shout');
  const settle=(v,to,rate)=>reduce?to:v+(to-v)*(1-Math.exp(-dt*rate));
  shown=settle(shown,following?1:0,following?show.rise:show.fall);
  cut=settle(cut,Math.min(1,s.ease/reachable),14);
  open=settle(open,mindless()?1:0,14);
  speak(dt,away,front)
 }
 const mindless=()=>s.stage==='calm'&&s.busy>=.55;
 // One press takes it now, for certain.
 const good=()=>ripe&&Shadow.odds(s)>=1;
 function noticed(was){
  const worse=Shadow.stages.indexOf(s.stage)>Shadow.stages.indexOf(was);
  if(!worse)return;
  if(s.stage==='clutch')Parts.tell('heard','gasp',{x:man.x,y:man.y});
  if(s.stage==='shout')cry(s.why,risk.shout)
 }
 // What gave the thief away, said on the spot. A capture is always explained.
 const reasons={run:'He heard you running',crowd:'You came too close',front:'He saw you',stay:'You followed him too long',grab:'He felt your hand',robbed:'He missed his purse'};
 function cry(why,cost){
  strike('shout',shouting);
  if(!s.taken)man.empty=sulk;
  const watch=watchers();
  run.expose(man,point,{why:watch.length?'watch':why,risk:watch.length?risk.watch:cost,watch,guard:watch[0]?.officer||''});
  if(run.wanted)floaters.push({x:man.x,y:man.y,msg:reasons[why],type:'alarm',t:performance.now()})
 }
 // He walks on none the wiser, then his hand finds nothing. Be gone by then.
 function robbed(dt){
  const was=since;since+=dt;
  const passed=t=>was<t&&since>=t;
  if(passed(robbedAfter))strike('clutch',patting);
  if(passed(robbedAfter+patting)){
   const near=!run.hidden&&!run.wanted&&distance(point,man)<outcry&&streets.line(point,man);
   if(near&&!gentle)cry('robbed',risk.robbed);else strike('glance',looking);
   since=-1
  }
 }

 // Close behind him, a press is meant for him and not for whoever walks past.
 const meant=a=>here()&&!man.empty&&!s.taken&&!run.wanted&&!run.hidden&&(a===man||!!a?.tier&&ripe&&run.near(point,man));
 function take(a){
  if(!meant(a))return;
  const watch=watchers();
  // Nell's first job never ends in an arrest, so nobody steals under a guard's nose.
  if(gentle&&watch.length){toast('Not while a guard is looking');return true}
  // A hand out of nowhere is felt too.
  if(!up){up=true;Shadow.step(s,{dt:1/60,distance:distance(point,man),behind:-bearing(man,point)})}
  const sure=Shadow.odds(s)>=1,was=s.stage,r=Shadow.take(s);
  if(r.win){
   const witness=gentle||sure?null:run.witness(point,man);
   run.award(man,{caught:!!(watch.length||witness)});
   since=shown=0;learned=true;storage(KEY,'done');
   if(watch.length||witness){
    since=-1;
    run.expose(man,point,{why:watch.length?'watch':'witness',risk:watch.length?risk.watch:risk.witness,watch,witness,guard:watch[0]?.officer||''})
   }
  }else if(s.stage!==was){chime('miss');noticed(was)}
  dirty=true;return true
 }
 function offer(a){
  if(!meant(a))return;
  if(!ripe||s.stage!=='calm')return {none:true};
  const verb=run.seal==='hunt'?'Lift the seal':'Lift purse';
  if(gentle&&watchers().length)return {at:man,verb,short:'Lift',icon:'purse',shut:true,detail:'A guard is looking'};
  if(good())return {at:man,verb,short:'Lift',icon:'purse',hint:'',detail:''};
  // The lesson says it already, and later the purse does. Only someone who stands and hesitates gets a word.
  if(moving||lesson())return {none:true};
  return {at:man,verb:'Wait',short:'Wait',icon:'purse',idle:true,hint:'',detail:'He would feel it'}
 }

 // Bystanders do not count in the first job, so none is marked.
 const unseen=a=>gentle&&here()&&(a===man||ripe);

 // --- The figure -----------------------------------------------------------
 const beats={stand:5,haggle:2.4,count:2.2,wave:1.8,lean:5,sit:5,sleep:5,glance:2.6,clutch:1.6,shout:1.2};
 function figure(c,a,size){
  if(!here()||a!==man)return false;
  const doing=Round.at(clock).activity;
  // Nobody counts coins that are gone.
  const act=pose||(s.stage==='glance'||s.stage==='clutch'?s.stage:s.taken&&doing==='count'?'stand':doing);
  const paces=act==='walk'||act==='carry',phase=paces?a.steps:reduce?.2:life/(beats[act]||4);
  return Poses.draw(c,{trade:'merchant',design:engravingId(a),activity:act,phase,facing:a.facing,size})
 }

 // --- The mark -------------------------------------------------------------
 // His purse on three cords. They are cut one by one while you follow well. When his
 // mind is elsewhere the purse falls open. On its last thread and open is the moment.
 const INK='#181a1b',PAPER='#f2f3f0',WARM='#e2cc95';
 let shapes=null;
 function carve(){
  const p=d=>new Path2D(d);
  return shapes??={
   belt:p('M-16.4 -21.6L-4 -22.4L16.6 -21.4L16 -16.2L3 -15.7L-16 -16.4Z'),
   nicks:p('M-14 -19.6L-6.6 -20L-6.8 -18.6L-13.8 -18.2Z M6.8 -19.9L14 -19.5L13.8 -18.1L7 -18.4Z'),
   shut:p('M-6.8 -7.4L-2.4 -5L.4 -7.8L3.2 -4.8L7.2 -6.6L4.2 -1.2Q13 3 12.9 9.6Q11.8 17 .3 17.2Q-12 17 -12.9 9.4Q-12.8 2.8 -4.2 -1.3Z'),
   shine:p('M-4.6 -1L4.5 -1.2L4 .8L-4.3 .9Z M-4 3L-9.7 9.8L-8.4 11.8L-3 3.8Z M5.8 4L10 9.2L8.9 10.6L4.9 4.8Z M-6.4 13.2L-.2 14.8L0 13.6L-5.8 12Z'),
   agape:p('M-12.6 -5.2Q0 -11 12.8 -5.4L9.4 .6Q14.2 4.4 13.6 10.2Q12 17.4 .2 17.6Q-12.6 17.4 -13.6 10Q-14 4.2 -9.2 .6Z'),
   lip:p('M-10.2 -4.5Q0 -8.9 10.4 -4.6Q7.4 .4 0 .6Q-7.4 .4 -10.2 -4.5Z'),
   folds:p('M-6.8 3.4L-10.2 10L-8.8 11.9L-5.2 4.1Z M6.8 3.6L10.4 9.4L9.2 10.9L5.8 4.3Z M-6 14.2L0 15.6L.2 14.4L-5.4 13.1Z')
  }
 }
 function cord(c,x1,y1,x2,y2,wide){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);
  c.strokeStyle=PAPER;c.lineWidth=wide+3.6;c.stroke();c.strokeStyle=INK;c.lineWidth=wide;c.stroke()
 }
 function block(c,path){c.strokeStyle=PAPER;c.lineWidth=3.8;c.stroke(path);c.fillStyle=INK;c.fill(path)}
 // cut runs from 0 to 1, and 1 leaves a single thread.
 function purse(c,x,y,k,{cut=0,open=0,ready=false,time=0}={}){
  const o=carve(),part=clamp(cut,0,1)*3,done=Math.min(2,Math.floor(part)),thread=cut>.98;
  // Each cord wears thin before it goes, so there is always something moving forward.
  const worn=i=>3-1.8*clamp(part-i,0,1);
  // Held on one side it hangs crooked, and on its last thread it swings.
  const lean=done===1?.24:ready&&!reduce?Math.sin(time*7)*.2:0,hang=done?thread?6:4:1,px=done===1?3:-Math.sin(lean)*12;
  c.save();c.translate(x,y);c.scale(k,k);c.lineJoin='round';c.lineCap='butt';
  block(c,o.belt);
  // The left cord goes first, then the right one.
  for(const i of [0,1]){
   const out=i?1:-1;
   if(done>i)cord(c,out*11,-16.6,out*13.4,-10.4,2.6);else cord(c,out*11,-16.6,out*5+(done?px:0),hang-4,worn(i))
  }
  cord(c,0,-16.6,px,hang-4,worn(2));
  c.fillStyle=INK;c.fill(o.belt);c.fillStyle=PAPER;c.fill(o.nicks);
  c.translate(px,hang);c.rotate(lean);
  if(open>.5){
   block(c,o.agape);c.fillStyle=PAPER;c.fill(o.folds);c.fill(o.lip);
   for(const [u,v] of [[-4.4,-4],[4.2,-4.2],[0,-2.5]]){
    c.beginPath();c.arc(u,v,3.7,0,Math.PI*2);c.fillStyle=WARM;c.fill();c.strokeStyle=INK;c.lineWidth=1.2;c.stroke()
   }
  }else{block(c,o.shut);c.fillStyle=PAPER;c.fill(o.shine)}
  c.restore();
  if(!ready)return;
  // Short cuts round it, as round anything that calls for a hand.
  c.save();c.translate(x,y+6*k);c.scale(k,k);c.lineCap='butt';
  for(const [color,wide] of [[PAPER,6],[INK,3]])for(const a of [-2.75,-.39,.08,3.06,.55,2.59]){
   c.beginPath();c.moveTo(Math.cos(a)*20,Math.sin(a)*20);c.lineTo(Math.cos(a)*27,Math.sin(a)*27);
   c.strokeStyle=color;c.lineWidth=wide;c.stroke()
  }
  c.restore()
 }
 let side=1;
 function light(c,{x,y,z},t){
  if(!here()||run.lift)return;
  const X=x+man.x*z,Y=y+man.y*z,px=x+point.x*z,r=figureSize(2,z,man.id)*.6,k=clamp(z*.55,1.1,1.5);
  if(shown>.02){
   // On the far side from the thief, and it does not hop from side to side.
   if(px-X>r*.5)side=-1;else if(X-px>r*.5)side=1;
   const off=r+(s.stage==='clutch'?26:22)*k,sx=X+side*off<28||X+side*off>w-28?X-side*off:X+side*off;
   c.save();c.globalAlpha*=shown;
   if(s.stage==='glance')Stamps.notice(c,sx,Y,k*1.35,'glance',clamp((s.unease-.14)/.5,0,1));
   else if(s.stage==='clutch')Stamps.notice(c,sx,Y,k*1.25,'clutch');
   else purse(c,sx,Y,k,{cut,open,ready:good(),time:t/1000});
   c.restore()
  }
  if(line&&said>0)lettering(line,clamp(px,90,w-90),y+point.y*z+feet(z)+22,16,Math.min(1,said*6))
 }

 // --- The lesson -----------------------------------------------------------
 // The thief thinks aloud: one short line, only while it is true, never after the first purse.
 function thought(gap,front){
  if(!lesson()||s.taken||!walked||run.wanted||run.hidden||run.pocket||Story.open())return '';
  if(s.stage==='clutch')return gap<60?'Step back':'He will calm down';
  if(s.stage==='glance')return s.why==='run'||s.why==='front'?'Stand still':'Step back';
  if(gap>170)return '';
  if(ripe)return gap>=reach?'A little closer':good()?'Now':'Wait until he looks away';
  if(front>.1||gap>show.near||!up)return 'Walk behind him';
  return gap<14?'Not so close':'Stay with him'
 }
 function speak(dt,gap,front){
  const want=thought(gap,front),now=want==='Now'||want==='Step back'||want==='Stand still'||line==='Now';
  if(want!==next){next=want;waited=0}else waited+=dt;
  if(next!==line&&(now||waited>.35||!line)){line=next;said=0}
  said+=dt
 }
 return {load,begin,moves,update,take,offer,unseen,figure,light,mark:purse,
  // For checks: what he feels and what is said right now.
  look:()=>man&&{...s,gentle,learned,ripe,good:good(),shown,line,since,pose,clock,man}}
})();
if(typeof module!=='undefined')module.exports=Follow;
