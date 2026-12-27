'use strict';
// Following someone, waiting, and choosing the moment. Rules only: no drawing,
// no game state and no chance. The same steps always give the same result.
const Shadow=(()=>{
 const stages=['calm','glance','clutch','shout'];
 // Distances are map units, times are seconds, rates are per second.
 const tick=1/120,longest=.25;                     // Inner step, and the most time one call may add.
 const reach=33;                                   // Arm's reach, as in heist.js.
 const near={full:42,none:75};                     // Close enough to follow.
 const crowd={full:8,none:15};                     // Bodies touch.
 const away=55,idle=40,far=85,nowhere=999;         // Backed off: walking, standing still. Past far, nothing matters.
 const front={none:.1,full:.6,side:.5,unseen:.4};  // Stepping into view. Unseen counts less, a seen side half.
 const idler={crowd:.4,front:.2};                  // Standing still makes these weaker.
 const back={none:-.1,full:.35};                   // Which side counts as behind. A shoulder is fine.
 const pace={full:2.4,none:4.4,settle:.9,still:.25,cap:9}; // Averaged, so stopping and starting is fine.
 const sprint={none:4.9,full:6};                   // A walk is 3 to 5 times a stroll, a run 6 to 9.
 const lose={drift:.12,gone:.5,clutch:.7};         // How fast the purse slips out of reach again.
 const slower={glance:.35,wary:.65,touching:.5};   // Ease grows at this share of its speed.
 const gain={run:.62,crowd:.55,front:.42,stay:.15,cling:.13};
 const calmer={away:.32,still:.24,follow:.06};     // How fast unease falls.
 const up=[.34,.67,1],down=[0,.14,.46];            // Unease that moves the stage up, or lets it fall.
 const hold=[0,1.4,1.9],settle=.6;                 // Every warning lasts long enough to be seen and answered.
 const frozen=.75;                                 // Standing still beside a clutched purse goes no higher.
 const leave={gap:8,settle:.25};                   // Drawing away faster than a stroll: 32 a second.
 const waiting=.5;                                 // Standing at a stall is what people do: it tries their patience half as fast.
 const startle=.8;                                 // A look back is not held against you at once.
 const wary={extra:.45,lasts:20,gentle:.5};        // After a clutch they stay on guard for a while.
 const forget=3,share=1.4;                         // How fast staying too long, and its cause, is forgotten.
 const grab={ease:[.25,.72],mind:[.1,.55],alone:.22,glance:.6,linger:.45,again:1,follow:.9,felt:.8};
 const usual={ready:3.4,nerve:1,patience:16,firm:.5};
 // For someone's first theft: slow to worry, and slow to come within reach, so
 // the purse takes a real walk behind him and never just a stop beside him.
 const novice={ready:15,nerve:.75,patience:30,firm:.6};
 const range={ready:[2.4,4.8],nerve:[.75,1.35],patience:[12,21],firm:[.04,.98]};

 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const ramp=(v,a,b)=>clamp((v-a)/(b-a));
 // A lasting temperament from a person's number, so habits can be learned.
 // ready: seconds of good following. patience: seconds before you have stayed
 // too long. nerve: how fast unease grows. firm: how early a grab they feel.
 function temper(id){
  const t={};let n=1;
  for(const k in range){
   let h=Math.imul((id|0)+n*7919,2654435761);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;h=Math.imul(h,3266489917);h^=h>>>16;n++;
   t[k]=range[k][0]+(range[k][1]-range[k][0])*(h>>>0)/4294967296
  }
  return t
 }
 // Gentle never goes past a clutch: he holds his purse until you leave, and
 // then you can try again.
 function start(temperament,{gentle=false}={}){
  const temper={...usual};
  for(const k in usual)if(Number.isFinite(temperament?.[k]))temper[k]=temperament[k];
  return {stage:'calm',ease:0,why:'',taken:false,temper,gentle:!!gentle,
   unease:0,held:0,wary:0,stayed:0,gait:0,busy:0,distance:nowhere,grabbed:false,trail:-1,pause:0,due:0,
   cause:{run:0,crowd:0,front:0,stay:0}}
 }
 function rise(s,why){
  const i=stages.indexOf(s.stage);
  if(s.gentle&&i===2){s.unease=Math.min(s.unease,grab.felt);s.pause=grab.again;return}
  if(!why){why='stay';for(const k in s.cause)if(s.cause[k]>s.cause[why])why=k}
  s.stage=stages[i+1];s.why=why;s.held=0;
  // A press cannot turn a fresh clutch straight into a shout.
  if(i){s.wary=s.gentle?wary.gentle:1;s.pause=grab.again}
 }
 function advance(s,distance,behind,speed,seen,distracted){
  const level=stages.indexOf(s.stage),still=speed<pace.still,late=s.stayed>s.temper.patience;
  s.trail=s.trail<0?distance:s.trail+(distance-s.trail)*(1-Math.exp(-tick/leave.settle));
  const leaving=distance-s.trail>leave.gap;
  const beside=distance<(still?idle:away);
  s.gait+=(speed-s.gait)*(1-Math.exp(-tick/pace.settle));
  s.busy=Math.max(distracted,s.busy-tick/grab.linger);
  s.wary=Math.max(0,s.wary-tick/wary.lasts);
  s.pause=Math.max(0,s.pause-tick);
  s.held+=tick;
  s.stayed=beside?s.stayed+tick*(still?waiting:1):Math.max(0,s.stayed-forget*tick);
  // Unease. Each cause is kept apart, so the figure can show what gave you away.
  const close=1-ramp(distance,near.full,far),touching=1-ramp(distance,crowd.full,crowd.none);
  const ahead=ramp(-behind,front.none,front.full),looked=seen&&!(level===1&&s.held<startle);
  // Only running counts against someone who is already walking off.
  const more={
   run:gain.run*ramp(speed,sprint.none,sprint.full)*close,
   crowd:leaving?0:gain.crowd*touching*(still?idler.crowd:1),
   front:leaving?0:gain.front*(looked?Math.max(ahead,front.side):ahead*front.unseen)*(still?idler.front:1)*close,
   stay:beside&&!leaving?(late?gain.stay:0)+(level===2?gain.cling:0):0
  };
  let total=0;
  for(const k in more){
   total+=more[k];s.cause[k]=s.cause[k]*(1-tick/share)+more[k]*tick
  }
  // Standing still answers a glance. A felt hand or a clutched purse needs you gone.
  const relief=!beside?calmer.away:touching||late||s.grabbed||level===2?0:still?calmer.still:calmer.follow;
  const nerve=s.temper.nerve*(1+wary.extra*s.wary);
  let change=total*nerve-relief;
  // Nobody shouts at someone who only stands there. Freezing leaves room to walk off.
  if(still&&level===2&&change>0)change=s.unease>frozen?-calmer.still:0;
  s.unease=clamp(s.unease+change*tick);
  if(s.unease>=up[level]){
   if(s.held>=(s.grabbed?grab.follow:hold[level])){
    rise(s,s.grabbed?'grab':'');s.grabbed=false;
    if(s.stage==='shout'){s.ease=0;return}
   }else s.unease=up[level]
  }else if(level&&s.unease<=down[level]&&s.held>=settle){
   s.stage=stages[level-1];s.held=0;s.grabbed=false;
   // Once a gentle mark is calm again, the time you stayed is forgotten too.
   if(level===1){s.why='';if(s.gentle)s.stayed=0}
  }
  // Ease. It grows only while following well, and forgives a short slip.
  const fit=(1-ramp(distance,near.full,near.none))*ramp(behind,back.none,back.full)*(1-ramp(s.gait,pace.full,pace.none))*(1-touching*(1-slower.touching));
  const slip=s.stage==='clutch'?lose.clutch:distance>far?lose.gone:lose.drift*(1-fit);
  const grow=s.stage==='clutch'?0:fit/s.temper.ready*(s.stage==='glance'?slower.glance:1)*(1-(1-slower.wary)*s.wary);
  s.ease=clamp(s.ease+(grow-slip)*tick)
 }
 // pace is the thief's speed over the mark's WALKING speed, also while the mark
 // stands at a stall. Dividing by a standing mark's speed would look like a run.
 function step(s,{dt,distance,behind=0,pace:speed=0,seen=false,distracted=0}){
  if(s.taken||s.stage==='shout'||!(dt>0))return s;
  distance=distance>=0?Math.min(distance,nowhere):nowhere;behind=clamp(behind||0,-1,1);
  speed=clamp(speed||0,0,pace.cap);distracted=clamp(distracted||0);
  s.distance=distance;s.due+=Math.min(dt,longest);
  // Equal inner steps give every screen the same answer.
  while(s.due>=tick-1e-9){
   s.due-=tick;advance(s,distance,behind,speed,!!seen,distracted);
   if(s.stage==='shout')break
  }
  return s
 }
 // 0 cannot work, 1 always works, and between them it is a gamble. Everything it
 // depends on can be seen: the purse, what holds their attention, their hand.
 function odds(s){
  if(s.taken||s.distance>=reach||s.stage==='clutch'||s.stage==='shout')return 0;
  return ramp(s.ease,...grab.ease)*(grab.alone+(1-grab.alone)*ramp(s.busy,...grab.mind))*(s.stage==='glance'?grab.glance:1)
 }
 // Out of reach, or a second press right after the first, does nothing.
 function take(s){
  if(s.taken||s.stage==='shout'||s.distance>=reach||s.pause>0)return {win:false,stage:s.stage};
  const chance=odds(s);
  if(chance>=1||chance>s.temper.firm){s.taken=true;return {win:true,stage:s.stage}}
  // A felt hand turns the head first. Stay, and the hand goes to the purse.
  s.grabbed=s.stage==='calm';s.unease=s.grabbed?up[1]:Math.max(s.unease,grab.felt);
  s.ease=0;s.wary=s.gentle?wary.gentle:1;rise(s,'grab');s.pause=grab.again;
  return {win:false,stage:s.stage}
 }
 return {start,step,take,odds,temper,novice,stages,reach}
})();
if(typeof module!=='undefined')module.exports=Shadow;
