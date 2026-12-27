'use strict';
// A single permanent chest per district. Existing deposits count and are
// never spent. The other doors stay useful as cover from the watch.
const Stashes=(()=>{
 const sites=[
  [1161,935,'Market Cross',0],[303,485,'The Rookery',1],
  [128,1321,'Fish Quay',30],[1270,1292,'Customs Quay',60],
  [1901,217,'Black Abbey',100],[2101,642,'High Bank',150]
 ];
 function sync(run,profile){
  if(!run.stashSites)return [];
  const gained=[];
  for(const h of run.stashSites){
   const before=h.banks;
   h.banks=profile.secured>=h.price||
    h.price===30&&profile.unlocks.fishRoom===true||
    h.price===1&&profile.unlocks.rookery===true;
   if(!before&&h.banks)gained.push(h)
  }
  run.banks=run.stashSites.filter(h=>h.banks);
  return gained
 }
 function init(run,profile){
  for(const h of run.hideouts)h.banks=false;
  run.stashSites=sites.map(([x,y,district,price])=>{
   const place=run.hideouts.find(a=>a.x===x&&a.y===y);
   return Object.assign(place,{district,price})
  });
  sync(run,profile)
 }
 function nearest(run,p,clear=true,sites=run.banks||run.hideouts){
  let best=null,dist=Infinity;
  for(const h of sites){
   const d=(h.x-p.x)**2+(h.y-p.y)**2;
   if(d>=dist)continue;
   if(clear&&run.guards.some(g=>run.canSee(g,h)))continue;
   best=h;dist=d
  }
  return best
 }
 return {init,sync,nearest}
})();
if(typeof module!=='undefined')module.exports=Stashes;
