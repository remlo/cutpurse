'use strict';
// The job borrows the usual merchant, pursuit, navigation and deposit. The
// carried seal only exists during this run. Never award it from a coin count.
const Story=(()=>{
 let reward=false, retry=false, lastChoice=null;
 const active=()=>run.seal==='hunt'||run.seal==='carry';
 const open=()=>!!el('story').open||Objectives.logOpen()||!!el('countingHouse').open;
 const unlocked=()=>run.seal==='done'&&profile.unlocks.rookery===true;
 // Every run of the unfinished job opens gently. A chase ends the kindness.
 function ease(){
  const on=run.seal==='hunt'&&!run.wanted;
  run.quiet=on?run.folk[0]:null;run.pardon=on&&!run.pardoned
 }
 function begin(){
  Seal.init(run,profile,trial,storage);
  if(run.seal==='offer'&&lastChoice)run.seal=lastChoice;
  ease();
  retry=false;
 }
 function show(returned=false){
  if(open()||run.over||run.lift)return;
  reward=returned;
  const dialog=el('story');
  stop();forget();el('toast').hidden=true;
  dialog.classList.toggle('returned',returned);
  if(returned){
   const source=run.hidden?.district||'Market Cross';
   label('chapterName','Seal returned');
   label('pitch','“Welcome to the Guild. Your bed in the Rookery is ready.”');
   el('passage').hidden=source==='The Rookery';
   label('fromDistrict',source);
   label('takeJob',source==='The Rookery'?'Continue':'Go to the Rookery');label('passJob','Stay here');
   el('passJob').hidden=source==='The Rookery';
   label('payout','The Rookery chest is open to you.'+(source==='The Rookery'?'':' You keep your coins either way.')+(unsaved?' Progress is only safe in this tab.':''));
   el('payout').hidden=false;
   chime('guild')
  }
  dialog.showModal()
 }
 function choose(yes){
  if(!open())return;
  if(!reward){
   Seal.choose(run,storage,yes);lastChoice=run.seal;ease();
   if(yes)chime('job')
  }else if(yes&&unlocked()&&!el('passage').hidden){
   // A single passage, without restarting or moving any pursuers.
   stop();forget();run.leave();point={x:333,y:477};facing=-.44;
   focus=null;stampUntil=0;floaters.length=0;
   follow(true);toast('The Rookery · Passage opened')
  }
  if(reward)Objectives.arrive(yes&&!el('passage').hidden);
  el('story').close();resume()
 }
 function target(){
  if(!active()||run.hidden||run.lift||run.over)return null;
  if(run.seal==='hunt'){
   const merchant=run.folk[0];
   return !run.wanted&&merchant&&!merchant.empty?merchant:null
  }
  return run.wanted?null:Stashes.nearest(run,point)
 }
 // Nell's raven marks who has the seal, or where it goes.
 function cue(x,y,z){
  const a=open()||atlas||run.lift||run.hidden?null:target();
  if(a)Stamps.sign(ctx,x+z*a.x,y+z*a.y-(a.tier?tagOffset(z)+9:doorScale(z)*26),doorScale(z)*.8,'raven')
 }
 function guideInfo(){
  const canSwitch=!(run.trip||run.attempts||run.alert||run.hidden||run.pocket||run.stash||run.lift);
  el('swapRook').hidden=!unlocked()||!canSwitch;
  label('swapRook',atRook?'Start at Market Cross':'Start in the Rookery');
  el('notchHelp').hidden=!Seal.available(trial);
  el('meetNell').hidden=run.seal!=='free'||!canSwitch;
  if(active()){
   label('roomState','Nell’s offer · A bed in the Rookery');label('roomHint','')
  }else if(unlocked()){
   if(profile.unlocks.fishRoom)label('roomState','Beds in the Rookery and at Fish Quay')
  }
 }
 function recapInfo(caught){
  retry=caught&&run.seal==='carry';
  el('sealResult').hidden=!active();
  el('rookStart').hidden=!unlocked();
  el('retryJob').hidden=!retry;
  if(active()){
   label('sealResult',retry?'The merchant at Market Cross has the seal back.':'Nell still wants her seal.');
   if(retry){el('again').classList.toggle('primary',false);label('again','Free play')}
  }else if(unlocked()){
   label('again','Market Cross')
  }
 }
 function bind(){
  el('takeJob').onclick=()=>choose(true);el('passJob').onclick=()=>choose(false);
  el('story').oncancel=e=>{e.preventDefault();choose(false)};
  el('meetNell').onclick=()=>{if(guide.open&&run.seal==='free'&&!run.lift){guide.close();show()}};
  el('rookStart').onclick=()=>{if(unlocked())restart(false,true)};
  el('swapRook').onclick=()=>{if(guide.open&&unlocked()&&!el('swapRook').hidden){home(false,!atRook);guide.close()}};
  el('retryJob').onclick=()=>{if(retry&&recap.open)restart(false)};
  el('again').onclick=()=>{
   if(!recap.open)return;
   if(retry){lastChoice='free';storage('nell.v1','free')}
   restart(false)
  }
 }
 // A new thief has never met Nell.
 function forget(){lastChoice=null;retry=false}
 return {active,open,begin,forget,show,unlocked,target,cue,guideInfo,recapInfo,bind}
})();
