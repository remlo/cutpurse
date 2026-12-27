'use strict';
const Guild=(()=>{
 function copy(id,base,room){
  if(!room)return String(base);
  const {earned,secured,left}=room;
  const stash=()=> 'Stash '+left+(secured?' more':'')+' coin'+(left===1?'':'s');
  switch(id){
   case 'keyName':
    return earned?'Fish Quay key earned':secured?'Fish Quay key · '+secured+'/30':'Thieves’ Guild trial';
   case 'keyText':
    return earned?'Start at the docks next run':secured?stash()+'.':'Stash 30 coins for a room.';
   case 'roomState':
    return earned?'Thieves’ Guild · Fish Quay key':'Guild trial · '+secured+'/30';
   case 'roomHint':
    return earned?'Choose your starting point after each run.':stash()+' across runs for a room at Fish Quay.';
   case 'goalHelp':
    return earned?String(base):'Nell, the guild fence, slips you a note. “Hide at a door to stash your take. The watch can only seize what you carry.”';
   case 'recapKey':
    return earned?(base==='You earned the Fish Quay key'?'Nell gives you the key':String(base)):secured+' of 30 coins safe';
   case 'nextStep':
    return earned?'You’re in the Guild. Choose your next start.':secured?stash()+' for the Fish Quay key.':'Lift a purse and hide at a door. Stash 30 across runs for the Fish Quay key.';
   default:return String(base);
  }
 }
 return {copy};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Guild;
