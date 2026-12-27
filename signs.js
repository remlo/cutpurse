'use strict';
// How visible each sign on the street is, from 0 to 1. Rules only, no drawing.
// Distances are map units, times are seconds. Attention and suspicion are 0 while calm.
const Signs=(()=>{
 // Sight starts to show this far outside a guard's range and is complete at full.
 const near=95,full=45;
 // A guard who sees the purse being taken counts too, so danger starts an arm's length early.
 const reach=33;
 // Quick in, a pause, then slowly out. Counters stay long enough to read.
 const rise=.06,hold=.8,fall=1.5,reading=2.5;
 // A step or two back is no reason to dim a sight, nor to drop it at the outer edge.
 const slack=.4,verge=20;
 const fresh=()=>({v:0,top:0,wait:0});
 const start=()=>({ring:fresh(),counters:fresh(),guards:new Map(),marks:new Map()});
 function settle(s,aim,dt,quick,pause=hold,keep=false){
  const known=s.top;
  if(aim>=s.top){s.top=aim;s.wait=pause}
  else if(keep&&aim>s.top-slack)s.wait=pause;
  else{
   s.top=Math.max(aim,s.top-Math.max(0,dt-s.wait)/fall);
   s.wait=Math.max(0,s.wait-dt)
  }
  // Climb toward what the last step knew, so news plays the same at any frame rate.
  // A frame longer than the climb shows it at once.
  s.v=dt>=quick?s.top:Math.min(s.top,Math.max(s.v,Math.min(known,s.v+dt/quick)));
  return s.v
 }
 // Distance alone decides. A guard can turn, and a corner can open, in one step,
 // so neither facing nor walls may keep sight off the screen. Unknown counts as close.
 function sight(s,g,dt,all){
  const d=g.distance-g.range,aim=all||g.attention>0?1:d>=near?0:d>full?(near-d)/(near-full):1;
  return settle(s,aim,dt,0,hold,d<near+verge)
 }
 // People who left the list are forgotten.
 function each(state,key,list,rule){
  const before=state[key],after=state[key]=new Map(),out={};
  for(const a of list){
   const s=before.get(a.id)||fresh();
   after.set(a.id,s);out[a.id]=rule(s,a)
  }
  return out
 }
 // Call once per update with everyone in play, on screen or not.
 function step(state,{dt=0,wanted=false,suspicion=0,hidden=false,purseChanged=false,stashChanged=false,marks=[],guards=[]}={}){
  dt=dt>0?dt:0;
  const quick=wanted?0:rise,doubt=wanted||suspicion>0||guards.some(g=>g.attention>0);
  return {
   ring:settle(state.ring,doubt?1:0,dt,quick),
   counters:settle(state.counters,wanted||hidden||purseChanged||stashChanged?1:0,dt,quick,reading),
   guards:each(state,'guards',guards,(s,g)=>sight(s,g,dt,wanted)),
   marks:each(state,'marks',marks,(s,a)=>settle(s,a.attention>0?1:0,dt,quick))
  }
 }
 return {near,full,reach,rise,hold,fall,reading,start,step}
})();
if(typeof module!=='undefined')module.exports=Signs;
