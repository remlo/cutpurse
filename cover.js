'use strict';
// Choose a door the thief can really reach. The chase is played forward on copies
// of the guards with the ordinary Heist rules, so nothing here can touch the run.
const Cover=(()=>{
 const reachable=900, most=16, limit=14, step=1/30, slice=40;
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function* rehearsal(run,from,door,speed){
  const path=run.nav.line(from,door)?[{x:door.x,y:door.y}]:run.nav.route(from,door);
  if(!path)return {safe:false,time:0};
  const copy=Object.assign(Object.create(Object.getPrototypeOf(run)),run,{
   folk:[],trip:null,memory:null,lift:null,quiet:null,signal(){},
   guards:run.guards.map(g=>({...g,path:g.path.map(p=>({...p})),trail:g.trail.map(p=>({...p}))}))
  });
  const p={x:from.x,y:from.y};
  let n=0;
  for(let t=0;t<limit;t+=step){
   if(++n%slice===0)yield;
   if(copy.near(p,door))return {safe:!!copy.hide(p,door),time:t};
   let budget=speed*step;
   while(path.length&&budget>.0001){
    const q=path[0],d=gap(p,q);
    if(d<=budget){p.x=q.x;p.y=q.y;budget-=d;path.shift()}
    else{p.x+=(q.x-p.x)/d*budget;p.y+=(q.y-p.y)/d*budget;budget=0}
   }
   copy.tick(step,p);
   if(copy.over)return {safe:false,time:t}
  }
  return {safe:false,time:0}
 }
 function rehearse(...args){
  const play=rehearsal(...args);
  for(;;){const {done,value}=play.next();if(done)return value}
 }
 const nearby=(run,from)=>run.hideouts.filter(h=>gap(from,h)<reachable).sort((a,b)=>gap(from,a)-gap(from,b)).slice(0,most);
 // The nearest door that works. Failing that, the one that buys the most time.
 // Each step plays under a second of one rehearsal, so a chase never stutters.
 function scout(){
  let queue=[],play=null,door=null,best=null,longest=-1,next=0;
  const view={door:null,safe:false,done:false,step};
  function step(run,from,speed){
   if(!play&&!queue.length){
    if(run.time<next)return view;
    queue=nearby(run,from);best=null;longest=-1;
    // Stay with the last answer while it works, unless something is far closer.
    const i=queue.indexOf(view.door);
    if(i>0&&gap(from,view.door)<gap(from,queue[0])*1.7)queue.unshift(...queue.splice(i,1));
    view.door??=queue[0]||null
   }
   if(!play){
    door=queue.shift();
    if(!door)return view;
    play=rehearsal(run,{...from},door,speed)
   }
   const {done,value}=play.next();
   if(!done)return view;
   play=null;
   const {safe,time}=value;
   if(safe||time>longest){best=door;longest=time*(door===view.door?1.25:1)}
   if(safe||!queue.length){view.door=best;view.safe=safe;view.done=true;queue=[];next=run.time+.3}
   return view
  }
  return view
 }
 // The whole search at once.
 function choose(run,from,speed){
  const s=scout();
  do s.step(run,from,speed);while(s.door&&!s.done);
  return {door:s.door,safe:s.safe}
 }
 return {choose,rehearse,scout}
})();
if(typeof module!=='undefined')module.exports=Cover;
