'use strict';
// Reuse the harbor and the original seal theft. A memory never writes to the career or leaderboard.
const Memory=(()=>{
 let original=null;
 const active=()=>!!original;
 const eligible=()=>!!run.stashSites&&Progress.rank(profile).level===5&&profile.unlocks.rookery===true;
 const key=()=>'cutpurse.ending.'+(trial||'career');
 function mark(on){
  try{if(on)sessionStorage.setItem(key(),'playing');else if(sessionStorage.removeItem)sessionStorage.removeItem(key());else sessionStorage.setItem(key(),'')}catch{}
 }
 function interrupted(){
  let pending=false;
  try{pending=sessionStorage.getItem(key())==='playing'}catch{}
  if(pending)mark(false);
  return pending&&eligible()
 }
 function ending(line){
  el('night').hidden=!eligible();
  if(!eligible())return;
  label('lastWord',line||'“That first night I told you a bed was all I could offer. Now every door in the harbor opens for you.”');
  el('playNight').onclick=begin;
  el('keepPlaying').onclick=()=>restart(false)
 }
 function begin(){
  if(active()||!eligible()||!recap.open)return;
  original={run,profile,best,sound,atQuay,atRook,credited,unsaved,unsavedWallet,justEarned};
  mark(true);recap.close();
  profile={version:1,secured:0,unlocks:{}};best=credited=unsaved=unsavedWallet=0;
  home();run.seal='hunt';resume();
  toast('Nell’s memory · Return the seal')
 }
 function finish(line){
  if(!original)return;
  stop();forget();clock?.cancel();clock=null;
  ({run,profile,best,sound,atQuay,atRook,credited,unsaved,unsavedWallet,justEarned}=original);
  original=null;mark(false);
  if(guide.open)guide.close();
  el('toast').hidden=true;
  ending(line);recap.showModal();recap.scrollTop=0
 }
 return {active,eligible,ending,begin,finish,interrupted}
})();
