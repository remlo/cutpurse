'use strict';
// A small arrow beside the thief. It never moves anyone and never draws a path.
// It points along the street toward the job, a chosen place or cover in a chase.
const Compass=(()=>{
 let lead=null,cache=null,angle=null,faint=0,last=0,bright=0,scout=Cover.scout();
 function reset(){lead=cache=angle=null;faint=bright=0;scout=Cover.scout()}
 function show(a=null){if(a)lead=a;bright=performance.now()+1700;dirty=true}
 // Runs with the street clock, so a pause or an open map never spends time here.
 function update(){
  if(lead&&(run.near(point,lead)||lead.empty))lead=null;
  if(!run.wanted||run.hidden||classic){if(scout.door)scout=Cover.scout();return}
  scout.step(run,point,zone.speed*1.48)
 }
 function target(){
  if(run.over||run.hidden||run.lift)return null;
  if(run.wanted&&!classic)return scout.door;
  if(lead&&!(run.wanted&&lead.tier))return lead;
  return Objectives.target()
 }
 // The farthest bend of the real street route that is still in plain view.
 function bearing(){
  const a=target();
  if(!a||run.near(point,a))return null;
  if(!cache||cache.target!==a||distance(cache.end,a)>7||distance(cache.start,point)>8&&run.time-cache.time>.12){
   const end={x:a.x,y:a.y};
   cache={target:a,end,start:{...point},time:run.time,path:streets.line(point,end)?[end]:streets.route(point,end)||[]}
  }
  let aim=null;
  for(const p of cache.path)if(distance(p,point)>1&&streets.line(point,p))aim=p;
  aim??=cache.path.find(p=>distance(p,point)>1);
  return aim?Math.atan2(aim.y-point.y,aim.x-point.x):null
 }
 function draw(X,Y,z,t){
  const dt=clamp((t-last)/1000,0,.1);last=t;
  const to=bearing(),a=target(),lit=bright>t;
  // The door or purse speaks for itself once it is close.
  const close=a&&distance(a,point)*z<(mobile?84:110);
  const want=to===null||close?0:lit?1:run.wanted?.9:.68;
  faint=reduce?want:faint+(want-faint)*(1-Math.exp(-dt*9));
  if(to!==null){
   if(angle===null||reduce||faint<.04)angle=to;
   else angle+=Math.atan2(Math.sin(to-angle),Math.cos(to-angle))*(1-Math.exp(-dt*11))
  }
  if(angle===null||faint<.03)return;
  // Keep clear of the coins and words under the thief when pointing down.
  const words=run.pocket&&shown.counters>0||shown.ring>0?16*Math.max(0,Math.sin(angle)):0;
  const r=figureSize(0,z)*.575+(run.wanted?38:shown.ring>0?32:25)+words;
  Stamps.arrow(ctx,X+Math.cos(angle)*r,Y+Math.sin(angle)*r,angle,lit?1.3:1,{strong:lit||run.wanted,show:faint})
 }
 function map(x,y,z){
  const a=target();
  if(a)Stamps.target(ctx,x+a.x*z,y+a.y*z,13)
 }
 return {reset,show,update,target,bearing,draw,map,lead:()=>lead,covered:()=>scout.safe}
})();
