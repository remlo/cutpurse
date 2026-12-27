'use strict';
const Aftermath=(()=>{
 const rival=p=>p.casebook?.resolution?.rival;
 const outcome=p=>p.casebook?.aftermath?.choice;
 const peace=(p,officer)=>outcome(p)==='peace'&&rival(p)===officer.toLowerCase();
 const eligible=p=>p.unlocks?.ledger===true&&['senn','rusk'].includes(rival(p));
 function visible(){
  return !!run.stashSites&&eligible(profile)&&!Story.active()&&(!run.trip||run.returnedLedger)
 }
 function site(){
  return rival(profile)==='senn'?run.stashSites.find(h=>h.district==='Fish Quay'):run.hideouts.find(h=>h.x===1780&&h.y===814)
 }
 function target(){return visible()&&!outcome(profile)&&run.favor?site():null}
 const clear=h=>!run.guards.some(g=>run.canSee(g,h));
 const safe=()=>!run.over&&!run.alert&&!run.wanted&&!run.lift&&!run.seen&&!run.pocket&&!moving;
 function tracker(){
  if(!visible())return;
  if(outcome(profile)){
   if(!run.justSettled)return;
   return [outcome(profile)==='peace'?'Truce sealed':'Vane’s trail','Read the receipt']
  }
  const s=rival(profile)==='senn',h=site();
  return [s?'Senn’s favor':'Rusk’s favor',!run.favor&&run.hidden!==h?'Read the receipt':run.hidden===h?clear(h)?'Tap to hand over':'Wait for quiet':s?'Meet Ivo at Fish Quay':'East bridge linden']
 }
 function settle(choice){
  if(!Objectives.logOpen()||!visible()||outcome(profile)||!safe()||!['peace','keep'].includes(choice))return false;
  if(choice==='peace'&&(run.hidden!==site()||!clear(site())))return false;
  const latest=Progress.load(storage);
  if(!eligible(latest)||outcome(latest)||rival(latest)!==rival(profile)||latest.secured!==profile.secured||
     Progress.balance(latest)!==Progress.balance(profile)||run.book||unsaved)return false;
  const r=rival(latest);
  latest.casebook.aftermath={rival:r,choice,lead:choice==='keep'?'vanesTailor':null};
  if(!Progress.save(storage,latest))return false;
  profile=latest;run.favor=false;run.justSettled=true;Harbor.effects();chime('guild');dirty=true;
  return true
 }
 function render(confirm=''){
  const panel=el('rivalPanel');panel.hidden=!visible();
  if(panel.hidden)return;
  for(const id of ['payday','casePanel','walletLine','favorBook','now','logPay','questList'])el(id).hidden=true;
  const s=rival(profile)==='senn',name=s?'Senn':'Rusk',beat=s?'Customs':'the east bridge';
  const h=site(),here=run.hidden===h,ending=outcome(profile),give=confirm==='peace';
  const paper=s?'Family wage receipt':'Supervisor’s signature';
  const waiting=!clear(h),ready=safe();
  const message=msg=>{el('rivalNotice').hidden=!msg;label('rivalNotice',msg||'')};
  const refresh=choice=>{render(choice);el('questLog').scrollTop=0};
  function button(id,caption,fn,enabled=true){
   const node=el(id);node.hidden=!caption;node.disabled=!enabled;label(id,caption||'');
   node.onclick=()=>{if(!node.hidden&&!node.disabled&&Objectives.logOpen())fn()}
  }
  label('logTitle',ending==='peace'?'A debt settled':ending?'The tailor’s mark':'The sixth receipt');
  label('paperName',ending==='peace'?'Delivered':paper);
  message('');button('rivalKeep','');button('rivalReplay','');
  const proof=run.returnedLedger?(profile.pendingLedger?'Bess owes you 20 coins at your next stash.':'Bess paid you 20 extra coins.'):'';
  if(ending){
   label('rivalWho',ending==='peace'?name+' · Truce':'Bess · A new lead');
   label('rivalStory',ending==='peace'?(s?'“Ivo read it to the children. They know their father never abandoned them.”':'“It was Vane’s hand, not mine. You’ve given me my name back.”'):'“See the stitching on the back? Vane sends his coats to the tailor beneath the abbey steps. He collects them himself.”');
   label('rivalCost',ending==='peace'?name+' is back to ordinary patrols at '+beat+'. You gave up the only signed copy.':'You kept the evidence. '+name+' still watches '+beat+' closely. The tailor’s address is saved for later.');
   const rank=Progress.rank(profile);
   message(proof||rank.action);
   button('rivalAct','Back to the harbor',Objectives.toggle);
   run.justSettled=false
  }else if(confirm){
   label('rivalWho',give?'Give up the only copy?':'Keep the only copy?');
   label('rivalStory',give?name+' will stop singling you out at '+beat+'. The trail to Vane ends here.':'Bess will trace Vane’s receipt. '+name+' will stay hostile at '+beat+'.');
   label('rivalCost','There is no way back.');
   button('rivalAct',give?'Hand over the receipt':'Keep the evidence',()=>{
    if(settle(confirm))refresh('');
    else message('Nothing was saved. Hide again and retry.')
   });
   button('rivalKeep','Go back',()=>refresh(''));
   return
  }else{
   label('rivalWho',name+' · '+(s?'A father’s name':'A borrowed signature'));
   label('rivalStory',s?'“The supervisor bought a coat with Tomas’s last pay. Give Ivo the receipt at Fish Quay. Let my brother’s children see who took it.”':'“Vane bought a coat with the sixth envelope. The watch thinks I did. Bring his signature to the linden by the east bridge when nobody’s watching.”');
   label('rivalCost','Give up the receipt for a truce at '+beat+', or keep it so Bess can trace Vane. You can decide later.');
   const canWalk=!run.pocket&&!run.wanted&&!run.alert&&!run.lift&&!run.seen;
   button('rivalAct',here?'Offer it to '+(s?'Ivo':'Rusk'):'Show the way to '+(s?'Ivo':'the linden'),()=>{
    if(here){refresh('peace');return}
    run.favor=true;Objectives.go(h)
   },here?ready&&!waiting:canWalk&&!waiting);
   button('rivalKeep','Ask Bess to trace Vane',()=>refresh('keep'),ready);
   message(run.pocket?'Stash your loose coins first.':run.wanted||run.alert||run.seen?'Lose the watch before deciding.':run.lift?'Finish your lift first.':waiting?'The meeting is watched. Wait for a gap.':!ready?'Stop moving to decide.':proof)
  }
  if(!run.trip)button('rivalReplay','Plan another heist',()=>{
   panel.hidden=true;label('logTitle','The sixth payday');Payday.render(true);el('questLog').scrollTop=0
  });
 }
 return {peace,visible,target,site,tracker,settle,render,outcome}
})();
