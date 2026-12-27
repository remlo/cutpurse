'use strict';
const Objectives=(()=>{
 let news='',newsUntil=0,unlockText='',until=0,walk=null,arrival='';
 const logOpen=()=>!!el('questLog').open;
 function reset(){
  news=unlockText='';newsUntil=until=0;walk=null;arrival='';
  el('questTab').hidden=true
 }
 function deposit(newSites){
  if(!newSites.length)return;
  arrival='';
  unlockText=newSites.length===1?newSites[0].district+' stash':newSites.length+' new stashes';
  until=run.time+4.5
 }
 function arrive(travelled){
  arrival=travelled?'Arrived in the Rookery':'Stayed at '+(run.hidden?.district||'the stash');
  until=run.time+5
 }
 function state(){
  const carry=run.seal==='carry',mission=Story.active();
  const bank=run.hidden?.banks,cover=run.hidden&&!bank;
  const stowing=run.pocket>0&&bank;
  const next=run.stashSites.find(h=>!h.banks);
  const step=mission?carry?(bank?3:2):1:0;
  let title,action;
  if(mission){
   title='The stolen seal · '+step+'/3';
   action=carry?'Go to a chest':'Lift the marked purse';
   if(carry&&bank)action='Stay hidden to deliver';
   else if(!carry&&run.folk[0]?.empty)action='Wait for the merchant';
   else if(!carry&&run.hidden)action='Leave cover to steal'
  }else{
   title=!next?'Blackwater Harbor':next.price===1?'Market Cross · 1/6':next.district+' · '+profile.secured+'/'+next.price;
   action=next?(next.price===1?'Make your first stash':remaining(next.price-profile.secured)):'Beat your best stash';
   const job=Harbor.tracker();
   if(job)[title,action]=job;
   if(run.pocket&&(!job||stowing))action=stowing?'Stay still to stash':'Go to a chest';
   if(until>run.time&&!run.pocket&&!run.errand&&!(run.time<run.changedUntil)){
    title=arrival?'Seal returned':'Stash unlocked';action=arrival||unlockText
   }
  }
  if(run.lift)action='Time your lift';
  else if(cover&&run.pocket&&run.alert)action='Wait for the all clear';
  else if(run.wanted&&!run.hidden)action=run.seen?'Break sight':'Get into cover';
  else if(run.hidden&&run.alert)action='Wait for the all clear';
  else if(run.pocket&&!bank&&(carry||!mission)){
   if(!Stashes.nearest(run,point))action='Stash watched · Wait';
   else if(cover)action='Leave for a chest';
   else if(run.seen)action='Break sight first'
  }
  if(run.trip){
   [title,action]=Payday.tracker();
   if(run.lift)action='Time your lift';
   else if(run.wanted)action=run.hidden?'Wait for the all clear':run.seen?'Break sight':'Get into cover'
  }
  const favor=Aftermath.tracker();
  if(favor&&!run.lift&&!run.wanted&&!run.alert&&!run.pocket)[title,action]=favor;
  else if(run.returnedLedger&&!favor&&!run.lift&&!run.pocket&&!run.alert){title=Progress.rank(profile).title;action='Ledger returned'}
  return {mission,carry,next,step,action,title}
 }
 function refresh(){
  const tab=el('questTab');
  if(!run.stashSites||run.over){tab.hidden=true;return}
  const s=state();
  // A slip of paper when the job itself changes. After that it is in the menu.
  const now=s.title+(until>run.time?s.action:'');
  if(now!==news){news=now;newsUntil=run.time+5}
  tab.hidden=newsUntil<=run.time||!!run.lift||run.wanted||run.alert>0;
  label('questName',s.title);label('questAction',s.action)
 }
 // The first lines of the menu, and what it says about doors and goals.
 function guideInfo(){
  el('menuJob').hidden=!run.stashSites;
  if(!run.stashSites)return;
  const s=state();
  label('menuJobName',s.title);label('menuJobStep',s.action);
  Harbor.directory('guideCrew');
  label('hideHelp','Turn a corner first, then hide at a door. A plain door only hides you. A chest also takes your coins once the watch is gone. Move to leave.');
  label('goalHelp','Stashed coins add up from run to run.')
 }
 // The step to take now is set large. The steps before and after it are small print.
 function item(n,title,detail,stage){
  const line=el('qItem'+n),now=stage==='current';
  line.hidden=!title||now;
  if(!title)return;
  if(now){label('nowStep',title);label('nowText',detail||'')}
  line.className=stage;
  label('qNumber'+n,stage==='done'?'✓':n);
  label('qStep'+n,title)
 }
 function listSites(){
  label('stashTitle','Stashes · '+run.banks.length+' of '+run.stashSites.length+' open');
  run.stashSites.forEach((h,i)=>{
   const b=el('stash'+i);
   const here=run.hidden===h;
   const watched=h.banks&&!here&&run.guards.some(g=>run.canSee(g,h));
   b.disabled=!h.banks||here||watched||!!run.lift||run.wanted||run.seen||!!run.hidden&&(run.alert>0||run.hidden.banks&&run.pocket>0);
   const end=!h.banks?(h.price===1?'First deposit':h.price+' coins'):here?'Here':watched?'Watched':b.disabled?'Open':'Show the way';
   label('stash'+i,h.district+' · '+(run.fullLedger&&h.banks&&h!==Payday.bess()&&!b.disabled?'Lose ledger':end));
   b.onclick=()=>{if(!b.disabled&&logOpen())go(h)}
  })
 }
 function show(){
  if(!loaded||run.over||atlas||!run.stashSites||Story.open())return;
  pauseClock();forget();
  if(guide.open)guide.close();
  const s=state(),dest=Stashes.nearest(run,point);
  const cash=profile.secured;
  let title,next,prize='',info='',warning='';
  walk=null;
  Harbor.leads();
  el('samples').hidden=s.mission||!Harbor.collecting()||!Harbor.missing().length;
  for(let n=1;n<=3;n++)item(n,'');
  if(s.mission){
   title='The stolen seal';
   item(1,'Lift the marked purse','The merchant carries Nell’s raven.',s.carry?'done':'current');
   item(2,'Take the seal to a chest',!dest?'The chests are watched. Wait for a gap.':'The arrow points to '+dest.district+'.',s.step===3?'done':s.carry?'current':'');
   item(3,'Stay hidden until the watch is gone','Nell collects the seal here.',s.step===3?'current':'');
   prize='Reward · A bed in the Rookery';
   if(!s.carry&&!run.wanted&&!run.hidden){
    const merchant=run.folk[0];
    if(merchant.empty)warning='The merchant will be back in '+Math.ceil(merchant.empty)+' seconds.';
    else if(run.risk(point,merchant)==='Guard watching')warning='A guard can see the lift. Wait until they look away.';
    else if(!run.lift){walk=merchant;next=run.near(point,merchant)?'Start the lift':'Show the way'}
   }
  }else if(Harbor.collecting()||Harbor.visiting()){
   const visit=Harbor.visiting(),need=Harbor.missing(),full=visit||!need.length;
   title='The smuggler’s test';
   item(1,full?'Three purses lifted':'Lift one purse of each kind','All in one run. You can stash between lifts.',full?'done':'current');
   for(let i=1;i<=3;i++){
    const done=!need.includes(i);
    el('sample'+i).className=done?'taken':'';
    label('sample'+i,jobs[i]+(done?' ✓':''))
   }
   item(2,visit?'Coins stashed':'Stash the last purse','Hide at a chest. If you are caught, the set is lost.',visit?'done':full?'current':'');
   item(3,'Meet Bess at Customs Quay','Hide at any marked cargo stack. She will find you.',visit?'current':'');
   prize=visit?'':'Reward · Ivo’s word at Customs';
   if(visit&&!run.pocket&&!run.lift&&!run.wanted){
    if(run.alert&&run.hidden||run.seen)warning='Wait until the watch moves on.';
    else if(!Harbor.stack())warning='The stacks are watched. Wait for a gap.';
    else{walk=Harbor.stack();next='Show the way to Bess'}
   }
  }else if(run.errand){
   title='A way through';
   item(1,'Hide at '+Harbor.dest().district,'Leave no coins loose and let nobody see you go in.','current')
  }else if(Harbor.ready()&&!Harbor.current()){
   title='A way through';
   item(1,'Choose a lead','','current')
  }else{
   title=s.next?'Open more stashes':'All six stashes open';
   const loose=run.pocket&&!run.hidden?1:0;
   if(loose)item(1,'Stash your '+run.pocket+(run.pocket===1?' coin':' coins'),dest?'The nearest clear chest is at '+dest.district+'.':'','current');
   if(!cash)item(1+loose,'Make your first stash','Lift a purse, then hide at the Market Cross chest until the watch is gone.',loose?'':'current');
   else if(s.next)item(1+loose,loose?'Open '+s.next.district+' · '+cash+'/'+s.next.price:remaining(s.next.price-cash),'Any open chest will do. It opens '+s.next.district+'.',loose?'':'current');
   else item(1+loose,'Beat your best stash','Your best is '+best+' coins in one run.',loose?'':'current');
   if(!profile.unlocks.fishRoom){prize='A room at Fish Quay · '+cash+'/30';info='Stash 30 coins in all to start your runs at the docks.'}
  }
  if(run.errand&&!s.mission&&!run.pocket&&!run.wanted&&!run.lift){
   const place=Harbor.dest();
   if(run.hidden&&run.alert||run.seen||run.guards.some(g=>run.canSee(g,place)))warning='Wait until the watch moves on.';
   else{walk=place;next='Show the way to '+place.district}
  }
  if(run.lift)warning='Your lift is paused.';
  else if(run.hidden?.banks&&run.pocket)warning='Stay here until your coins are stashed.';
  else if(run.wanted&&!run.hidden)warning=run.seen?'Turn a corner, then hide at any door.':'Hide at a door until they give up.';
  else if(run.pocket&&(!s.mission||s.carry)){
   if(!dest)warning='The watch can see the chest. Wait or hide.';
   else if(run.seen)warning='Get out of sight before you hide at the chest.';
   else if(run.hidden&&run.alert)warning='Stay hidden until the watch is gone.';
   else{walk=dest;next=run.near(point,dest)?'Hide and stash':'Show the way';if(run.hidden)warning='This door only hides you. Your coins need a chest.';else if(!s.mission&&!el('qItem1').hidden)warning='You carry '+run.pocket+(run.pocket===1?' coin':' coins')+'. The nearest clear chest is at '+dest.district+'.'}
  }
  el('payday').hidden=true;el('logResume').hidden=false;el('now').hidden=el('questList').hidden=false;
  if(Deals.render(s.mission)){
   title=Ranks.invited(profile)?'The sixth payday':'The dead man’s wages';prize='';
   el('now').hidden=el('questList').hidden=true
  }
  label('logTitle',title);label('logPrize',prize);label('logPrizeInfo',info);el('logPay').hidden=!prize;el('logPrizeInfo').hidden=!info;
  el('logWarning').hidden=!warning;label('logWarning',warning);
  el('logTravel').hidden=!walk;label('logTravel',next||'');
  if(Memory.active()){
   label('logPrize','Nell’s memory. Nothing here counts.');el('logPrizeInfo').hidden=true
  }
  if(run.trip)Payday.render();
  Aftermath.render();
  el('stashBook').open=false;listSites();
  const dialog=el('questLog');dialog.showModal();dialog.scrollTop=0
 }
 function close(){
  if(!logOpen())return;
  el('questLog').close();resume()
 }
 function go(a){
  if(!a||!logOpen()||run.lift||run.over||!a.tier&&!a.banks&&a!==Deals.target()&&a!==Aftermath.target()&&!(Harbor.visiting()&&run.stacks.includes(a)))return;
  close();approach(a)
 }
 function toggle(){if(Arrest.open())return;if(logOpen())close();else show()}
 function bind(){
  el('questTab').onclick=el('readQuest').onclick=show;
  el('logClose').onclick=el('logResume').onclick=close;
  el('logTravel').onclick=()=>go(walk);
  el('questLog').oncancel=e=>{e.preventDefault();close()};
  // P opens and closes the menu, like H and Esc.
  window.addEventListener('keydown',e=>{
   if(e.key?.toLowerCase()!=='p'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||el('countingHouse').open)return;
   if(guide.open)guide.close();else help()
  })
 }
 // Where the current job wants the thief, if anywhere. The compass points at it.
 function target(){
  if(!run.stashSites||run.hidden||run.lift||run.wanted||run.over)return null;
  return (Story.active()?Story.target():Payday.target()||(run.pocket?Stashes.nearest(run,point):Harbor.visiting()?Harbor.stack():run.errand&&!watchedDoor(Harbor.dest())?Harbor.dest():Aftermath.target()||Deals.trail()))||null
 }
 return {go,bind,reset,arrive,deposit,target,refresh,show,logOpen,toggle,state,guideInfo}
})();
