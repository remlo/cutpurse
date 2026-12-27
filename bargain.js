'use strict';
// All choices belong to one case. A signed list or a copied page can survive a change of mind.
const Bargain=(()=>{
 const cost=12;
 function quote(profile,offer){
  const balance=Progress.balance(profile),price=offer.method==='bribe'?cost:0;
  return {balance,price,after:Math.max(0,balance-price),shortfall:Math.max(0,price-balance)}
 }
 function save(profile,next,storage){
  // Compare the last persisted state again at handoff. Never write a stale purse over another tab.
  let disk;
  try{disk=JSON.parse(storage('profile.v1'))}catch{return false}
  if(disk?.version===1)Casebook.merge(disk,disk);
  if(!disk||disk.version!==1||disk.secured!==profile.secured||Progress.balance(disk)!==Progress.balance(profile)||
     disk.pact!==profile.pact||JSON.stringify(disk.casebook)!==JSON.stringify(profile.casebook))return false;
  if(!Progress.save(storage,next))return false;
  Object.assign(profile,next);return true
 }
 function commit(profile,offer,storage){
  const {officer:o,method,safe}=offer;
  if(!safe||![Senn,Rusk].includes(o)||!profile.contacts?.customs||profile.casebook?.resolution)return false;
  const known=Casebook.knownClues(profile).includes(o.clue);
  if(!known)return false;
  const next=JSON.parse(JSON.stringify(profile));
  Casebook.merge(next,profile);
  const book=next.casebook,stage=book.errands?.[o.key];
  if(method==='start'||method==='collect'){
   if(method==='start'?!!stage:stage!=='away')return false;
   book.errands={...book.errands,[o.key]:method==='start'?'away':'signed'};
   book.track=o.key
  }else{
   const result=o.resolve(method,known,stage==='signed'),q=quote(profile,offer);
   if(!result||q.shortfall)return false;
   next.wallet=q.after;
   book.resolution={...result,id:'wages',paid:q.price};
   delete book.track
  }
  return save(profile,next,storage)
 }
 return {quote,commit}
})();
