'use strict';
const Seal=(()=>{
 const KEY='nell.v1';
 const available=trial=>trial==null||trial===''||trial==='story'||trial==='shadow'||trial==='smuggler'||trial==='customs'||trial==='bargain'||trial==='payday'||trial==='hatch'||trial==='senn'||trial==='rusk'||trial==='crown';
 function init(run,profile,trial,storage){
  if(!available(trial))return run.seal='';
  if(profile.unlocks?.rookery===true)return run.seal='done';
  let choice;
  try{choice=storage(KEY)}catch{}
  return run.seal=choice==='hunt'||choice==='free'?choice:'offer';
 }
 function choose(run,storage,accept){
  if(!['offer','hunt','free'].includes(run.seal))return;
  run.seal=accept?'hunt':'free';
  try{storage(KEY,run.seal)}catch{}
 }
 function lift(run,source){
  if(run.seal!=='hunt'||!source||source!==run.folk[0])return false;
  run.seal='carry';run.quiet=null;run.pardon=false;
  return true;
 }
 // Called during the stash signal, before Heist empties the pocket.
 function deliver(run,profile){
  if(run.seal!=='carry'||!run.hidden||run.hidden.banks===false||run.alert||run.over||!(run.pocket>0))return false;
  run.seal='done';
  if(profile.unlocks?.rookery===true)return false;
  profile.unlocks??={};
  profile.unlocks.rookery=true;
  return true;
 }
 return {available,init,choose,lift,deliver};
})();
if(typeof module!=='undefined')module.exports=Seal;
