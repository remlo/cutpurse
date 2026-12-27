'use strict';
const Ranks=(()=>{
 function proof(p){
  const won=p.casebook?.resolution?.proof;
  if(['customsSeal','watchword'].includes(won))return won;
  return ['customsSeal','watchword'].find(k=>p.unlocks?.[k]===true)
 }
 function invited(p){return !!(p.unlocks?.collectorLead&&proof(p))}
 return {proof,invited}
})();
if(typeof module!=='undefined')module.exports=Ranks;
