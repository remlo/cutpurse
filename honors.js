'use strict';
const Honors=(()=>{
 let seen=1;
 function paint(prefix){
  const box=el(prefix+'Rank'),end=prefix==='end',r=Progress.rank(profile);
  const old=Math.max(seen,Number(storage('rank.seen'))||1),promoted=end&&r.level>old;
  box.hidden=!run.stashSites||end&&!promoted&&r.level!==5;
  if(box.hidden)return;
  box.className='honor tier'+r.level;
  label(prefix+'Tier',(promoted?'Promoted · ':'')+(r.level===5?'The highest rank':'Rank '+r.level+' of 5')+(r.level===4?' · '+r.contactCount+'/6 contacts':''));
  label(prefix+'Title',r.title);
  label(prefix+'Action',r.action);
  if(promoted){
   seen=r.level;storage('rank.seen',r.level);chime('guild')
  }
 }
 return {paint,forget(){seen=1}}
})();
