'use strict';
const Tips=(()=>{
 const lines={
  lost:'Getting caught costs loose coins. Stash them at a chest first.',
  corner:'Turn a corner before you hide at a door.',
  pass:'Missed the band on the way out? Lift as the needle comes back.',
  still:'Stay hidden until your coins are stashed. Moving takes you out.',
  bank:'Hide at a chest and wait there to stash your coins.',
  behind:'After your first try, approach from behind for a wider timing band.',
  gold:'Aim for the middle of the band to earn extra coins.',
  shift:'Steer with WASD or the arrow keys. Hold Shift to run.',
  drag:'Drag to steer. Drag farther to run.',
  search:'Move away from where the watch last saw you while they search.'
 };
 function choose(run,{mobile,caught,recap,earned,previous,watch}={}){
  const steering=mobile?'drag':'shift';
  const candidates=[];
  if(caught&&run.pocket)candidates.push('lost','bank');
  if(!recap&&!caught&&run.hidden)candidates.push(run.pocket?'still':'behind');
  else if(run.wanted||caught){
   if(!caught&&!run.seen&&run.wanted&&run.since>.8)candidates.push('search');
   candidates.push('corner',watch&&'search',steering)
  }
  if(run.misses)candidates.push('pass');
  if(run.pocket&&!run.hidden)candidates.push('bank');
  if(!run.attempts&&!earned)candidates.push(steering);
  candidates.push(run.lifts&&'gold','behind',steering);
  const id=candidates.find(key=>key&&key!==previous);
  return {id,text:lines[id]}
 }
 // One plain sentence for the recap. What gave the thief away, then what helps.
 function why(run){
  const b=run.blame;
  if(!b)return '';
  const who=b.guard||'A guard',mark=(b.mark||'mark').toLowerCase();
  return {
   watch:who+' saw the lift. Wait until the guard looks away.',
   miss:'You missed the band and the '+mark+' cried out. Aim for the middle.',
   slow:'The needle ran out and the '+mark+' cried out. Lift on the first pass.',
   face:'The '+mark+' was facing you. Come from behind.',
   witness:'A bystander saw the lift. A perfect one fools them.',
   // Someone who was followed.
   run:'The '+mark+' heard you running. Walk at the same pace.',
   crowd:'You came too close and the '+mark+' cried out. Leave a little room.',
   front:'The '+mark+' saw you coming. Stay behind.',
   stay:'You followed the '+mark+' for too long. Drop back and try again later.',
   grab:'The '+mark+' felt your hand. Wait until something takes their attention.',
   robbed:'The '+mark+' missed the purse and saw you. Be gone before then.',
   recognized:who+' knew your face. Stay away until they forget.'
  }[b.why]||''
 }
 return {choose,why}
})();
if(typeof module!=='undefined')module.exports=Tips;
