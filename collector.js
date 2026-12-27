'use strict';
const Collector=(()=>{
 const startPoint={x:1220,y:1321};
 const stops=[{x:1220,y:880},{x:1410,y:890}];
 const bridge={x:1670,y:898},bank={x:2184,y:744};
 function start(run){
  if(run.trip||run.over||run.lift)return false;
  // Reserve the same two Market patrols even if their purses are empty.
  const merchants=[8,11].map(id=>run.folk.find(a=>a.id===id&&a.tier===2&&!a.start));
  if(!merchants.every(Boolean))return false;
  const path=[];
  let from=startPoint;
  for(const to of [...stops,bridge,bank]){
   const leg=run.nav.route(from,to);
   if(!leg?.length)return false;
   path.push(...leg);from=to
  }
  const homes=merchants.map(({x,y,facing,moving})=>({x,y,facing,moving}));
  merchants.forEach((a,i)=>Object.assign(a,{x:stops[i].x,y:stops[i].y-20,facing:Math.PI,moving:false,tripActor:true}));
  const actor={...startPoint,id:run.folk.length+run.guards.length,name:'Collector',collector:true,tripActor:true,
   tier:2,coins:12,empty:0,noticed:0,moving:false,steps:0,facing:0,speed:31,wait:0};
  run.trip={actor,merchants,homes,path,wait:0,paid:0,stops:0,done:false,missed:false};
  run.folk.push(actor);
  run.signal('bell','Bell · Collector leaving Customs Quay');
  return true
 }
 function release(run){
  const t=run.trip;
  if(!t||t.done)return;
  t.done=true;t.actor.empty=9999;t.actor.moving=false;t.wait=0;
  const i=run.folk.indexOf(t.actor);
  if(i>=0)run.folk.splice(i,1);
  t.merchants.forEach((a,j)=>{
   Object.assign(a,t.homes[j]);
   delete a.tripActor
  })
 }
 function rob(run,a){
  const t=run.trip;
  if(!t||t.done||t.actor!==a)return false;
  if(a.coins===40)run.recordsKey=true;
  release(run);return true
 }
 function tick(run,dt){
  const t=run.trip;
  if(!t||t.done||run.over||run.lift||dt<=0)return;
  const a=t.actor;
  a.moving=false;
  // A failed lift can cool down without rerolling the book's value.
  a.empty=Math.max(0,a.empty-dt);
  while(dt>0){
   const pause=Math.min(t.wait,dt);
   t.wait-=pause;dt-=pause;
   if(dt<=0)return;
   const p=t.path[0],d=Math.hypot(p.x-a.x,p.y-a.y);
   if(!run.walk(a,p,dt*a.speed))return;
   dt-=d/a.speed;t.path.shift();
   const stop=stops[t.stops];
   if(stop&&a.x===stop.x&&a.y===stop.y){
    const merchant=t.merchants[t.stops++];
    a.moving=false;a.facing=0;t.wait=3.5;
    const skipped=!!merchant.empty;
    if(skipped)t.missed=true;
    else{
     merchant.empty=45+merchant.id%15;
     t.paid++;a.coins+=14
    }
    run.signal('payment',skipped?
     'Empty purse · Payment missed':'Payment '+t.stops+' · '+a.coins+' coins')
   }
   if(!t.path.length){
    release(run);run.signal('arrival','Collector reached High Bank');return
   }
  }
 }
 function end(run){release(run);run.trip=null}
 return {start,tick,rob,end}
})();
if(typeof module!=='undefined')module.exports=Collector;
