'use strict';
const Recognition={
 remember(g){
  g.memory=30;
  g.recognition=0
 },
 tick(g,dt,sees,eligible,distance){
  // Only the part of this step before expiry counts toward recognition.
  const remaining=g.memory||0;
  g.memory=Math.max(0,remaining-dt);
  if(g.memory<1e-9)g.memory=0;
  if(sees&&eligible&&remaining>0){
   // From the close detection radius to the edge of patrol vision.
   const fraction=Math.max(0,Math.min(1,(distance-22)/100));
   g.recognition+=Math.min(dt,remaining)/(1.2+1.2*fraction);
   if(g.recognition>=1-1e-9){
    g.memory=g.recognition=0;
    return true
   }
   if(g.memory)return false
  }
  g.recognition=0;
  return false
 }
};
if(typeof module!=='undefined')module.exports=Recognition;
