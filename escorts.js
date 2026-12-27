'use strict';
const Escorts=(()=>{
 const point=({x,y})=>({x,y});
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const length=(g,path)=>path.reduce((sum,p,i)=>sum+dist(i?path[i-1]:g,p),0);
 function release(g){
  g.escort=false;
  if(g.mode==='patrol'){g.mode='return';g.path=[]}
 }
 function recruit(run,trip){
  let best,route,limit=390;
  const target=point(trip.actor);
  for(const g of run.guards){
   if(g.escort||g.mode!=='patrol'||dist(g,target)>=limit)continue;
   const path=run.nav.line(g,target)?[target]:run.nav.route(g,target);
   if(!path?.length||path.some((p,i)=>!run.nav.line(i?path[i-1]:g,p)))continue;
   const d=length(g,path);
   if(d<limit){limit=d;best=g;route=path}
  }
  if(best){
   best.escort=true;best.wait=0;best.trail=[point(best)];best.path=route;
   best.escortGap=145+38*(trip.paidSeen-1)
  }
 }
 function sync(run){
  const trip=run.trip;
  if(!trip||trip.done){
   for(const g of run.guards)if(g.escort)release(g);
   return
  }
  trip.paidSeen??=0;
  while(trip.paidSeen<Math.min(2,trip.paid)){
   trip.paidSeen++;
   recruit(run,trip)
  }
 }
 function walk(run,g,dt){
  if(!g.escort)return false;
  if(g.mode!=='patrol'||!run.trip||run.trip.done){release(g);return false}
  // Extend the approach route with the clerk's footsteps. Keep blind corners.
  const path=g.path,p=point(run.trip.actor);
  if(run.nav.line(path.at(-2)||g,p))path[path.length-1]=p;
  else if(run.nav.line(path.at(-1),p))path.push(p);
  else{
   const route=run.nav.route(path.at(-1),p);
   if(!route?.length){release(g);return false}
   path.push(...route);
  }
  const budget=Math.min(55*dt,length(g,path)-g.escortGap);
  if(budget>0){
   if(!run.nav.line(g,path[0])){release(g);return false}
   if(run.walk(g,path[0],budget))path.shift();
   run.remember(g)
  }
  return true
 }
 return {sync,walk}
})();
if(typeof module!=='undefined')module.exports=Escorts;
