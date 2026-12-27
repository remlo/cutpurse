'use strict';
const Deals=(()=>{
 const officers=[Senn,Rusk];
 const where={customs:'Customs stack',fish:'Fish Quay chest',bank:'East bridge linden'};
 const stage=o=>profile.casebook?.errands?.[o.key];
 function selected(){
  if(!run?.stashSites||!Harbor.ready()||run.errand||profile.casebook?.resolution||Story.active())return;
  const known=Casebook.knownClues(profile),key=run.meeting||profile.casebook?.track||(profile.pact==='market'?'rusk':'senn');
  const valid=officers.filter(o=>known.includes(o.clue));
  return valid.find(o=>o.key===key)||valid[0]
 }
 const place=o=>stage(o)==='away'?o.errand:o.place;
 function target(){
  const o=selected();if(!o)return;
  const id=place(o);
  if(id==='bank')return run.hideouts.find(a=>a.x===1780&&a.y===814);
  return run.stashSites.find(a=>Districts.of(a)===id)
 }
 const safe=()=>!!run.hidden&&run.hidden===target()&&!run.wanted&&!run.alert&&!run.seen&&!run.lift&&!run.over&&!run.pocket&&!moving;
 const clear=h=>h&&!run.guards.some(g=>run.canSee(g,h));
 function trail(){const h=target();return clear(h)?h:null}
 function tracker(){
  if(Aftermath.visible()&&Aftermath.outcome(profile)){
   const r=Progress.rank(profile);return [r.title,r.level===5?'The harbor is yours':r.contactCount+'/6 contacts']
  }
  if(Ranks.invited(profile))return ['Heist plan','The sixth payday'];
  const o=selected();if(!o)return;
  const here=run.hidden===target(),away=stage(o)==='away';
  return [o.name+' · '+(away?'A favor':stage(o)?'Return':'A bargain'),here?(away?'Tap to collect':'Tap to talk'):!clear(target())?'Watched · Wait':where[place(o)]]
 }
 function render(mission,confirm='',planning=false){
  el('casePanel').className='';
  const show=(id,b)=>el(id).hidden=!b;
  const text=(id,value)=>{show(id,!!value);label(id,value||'')};
  const balance=Progress.balance(profile);
  text('walletLine','');
  const o=selected(),invited=Ranks.invited(profile),won=profile.casebook?.resolution;
  const visible=!mission&&!run.errand&&!!(o||invited||won);
  show('casePanel',visible);
  if(!visible)return false;
  const again=(c='',plan=false)=>{render(false,c,plan);el('questLog').scrollTop=0};
  function button(id,caption,act,enabled=true){
   const b=el(id);text(id,caption);b.disabled=!enabled;
   b.onclick=()=>{if(Objectives.logOpen()&&!b.hidden&&!b.disabled)act()}
  }
  for(const id of ['caseWalk','casePay','caseFree','caseOther','caseBack','casePlan','caseError'])show(id,false);
  const clues=Casebook.entries(profile);
  show('caseTabs',!!o&&clues.length===2&&!confirm);
  show('caseSeal',invited);
  if(invited&&planning){show('casePlan',true);Payday.render(true);return true}
  if(invited||won){
   const s=Ranks.proof(profile)==='customsSeal',proof=s?'Customs seal':'Watchword';
   const receipt=won?.paid?'Paid '+won.paid+' coins':won?.method==='favor'?'Ivo signed the list':won?.method==='evidence'?'Bess holds a copy':'Proof secured';
   text('caseWho',invited?'Cutpurse · Nell’s invitation':'The case is closed');
   text('caseClue',proof+' · '+receipt);
   text('caseQuote',invited?'“You used to bring me purses. Now bring me the book that tells me who gets paid.”':'Finish Ivo’s three purses to meet Nell.');
   text('caseGift',s?'Senn looks away at Customs.':'Rusk looks away at the east bridge.');
   text('caseRisk',s?'Rusk fears an audit and sees farther at the east bridge.':'Senn thinks you buried the truth and sees farther at Customs.');
   text('caseAction',invited?'A sixth envelope never reached the children.':'Stash a worker’s, a merchant’s and a noble’s purse in one run.');
   if(profile.unlocks.ledger){
    text('caseWho','Ledger returned · Fish Quay');
    text('caseQuote','“The supervisor bought a coat with the children’s money.”');
    text('caseAction',(s?'Rusk wants the signature at the bridge.':'Senn asks for the receipt for Tomas’s family.')+'')
   }
   if(invited)button('caseWalk',planning?'Fold the plan':'Plan the heist',()=>again('',!planning));
   button('caseBack','Not now',Objectives.toggle);
   return true
  }
  const s=o===Senn,other=s?Rusk:Senn,step=stage(o),away=step==='away',signed=step==='signed';
  const clue=clues.find(c=>c.id===o.clue),h=target(),here=run.hidden===h,can=safe();
  for(const officer of officers){
   const id='case'+officer.name;
   button(id,officer.name,()=>{run.meeting=officer.key;again()},officer!==o);
   el(id).className=officer===o?'chosen':''
  }
  if(can){
   el('casePanel').className='meeting';
   text('walletLine','You have '+balance+' coins stashed.');
   show('caseTabs',false)
  }
  text('caseWho',o.name+' · '+(can?clue.title:o.title.split(' · ').pop()));
  text('caseClue',can?'':clue.title+' · '+clue.source+'. '+clue.detail);
  text('caseQuote',can&&!away&&!confirm?o.quote:'');
  text('caseGift',can&&!confirm&&away?'':o.reward);text('caseRisk',can&&away?'':o.consequence+(can?'':' Only one guard will help.'));
  const q=Bargain.quote(profile,{method:'bribe'}),method=s?'favor':'evidence';
  function commit(m){
   if(selected()!==o||!safe()||!Bargain.commit(profile,{officer:o,method:m,safe:true},storage)){
    text('caseError','No deal made. Check your save and reopen the game before trying again.');return
   }
   run.meeting=o.key;run.changedUntil=0;Harbor.effects();chime('guild');dirty=true;
   Objectives.toggle();Objectives.show()
  }
  if(confirm)el('casePanel').className='meeting confirming';
  if(confirm){
   text('caseAction',(confirm==='bribe'?'Spend 12 coins · '+balance+' → '+q.after+'. ':'No coins spent. ')+other.name+' will become your rival. There is no way back.');
   button('casePay','Confirm · '+o.name,()=>commit(confirm));
   button('caseBack','Go back',()=>again());
   return true
  }
  if(!can){
   const blocked=run.wanted||run.seen||run.alert||run.lift||run.pocket||!clear(h)||here;
   const task=away?o.errandDetail:signed?o.returnLabel+'.':'Meet '+o.name+' in cover. Pay 12 coins or '+(s?'ask Ivo to countersign.':'take a rubbing to Bess.');
   const reason=run.pocket?'Stash loose coins first.':run.lift?'Finish your lift first.':blocked?'Wait until the watch is gone.':'Hide there, then open this page.';
   text('caseAction',task+' '+reason);
   button('caseWalk','Show the way · '+where[place(o)],()=>Objectives.go(h),!blocked)
  }else if(away){
   text('caseAction',s?'“I worked beside Tomas. His children can have my mark.”  Ivo':'“He signed all six. Leave the copy here.”  Bess');
   button('caseWalk',s?'Collect signed list':'Leave the rubbing',()=>commit('collect'))
  }else{
   text('caseAction',(s?'Cover the next envelope. ':'Buy Rusk’s silence. ')+(q.shortfall?'Stash '+q.shortfall+' more to pay.':'12 coins · '+q.after+' left.')+' '+(signed?'Your proof is ready.':s?'Or get Ivo’s mark for the children.':'Or trust Bess with a copy.'));
   button('casePay','Pay 12 coins',()=>again('bribe'),!q.shortfall);
   button('caseFree',signed?(s?'Hand over the signed list':'Show him Bess’s receipt'):o.errandLabel+' · Free',()=>signed?again(method):commit('start'));
   button('caseBack','Leave',Objectives.toggle)
  }
  if(can&&clues.length===2)button('caseOther','Hear '+other.name+'’s side',()=>{run.meeting=other.key;again()});
  if(clues.length===1)button('caseOther','Hear '+other.name+'’s side · '+(s?'Market Cross':'Fish Quay'),()=>el(s?'leadmarket':'leadfish').onclick(),!run.lift);
  return true
 }
 return {target,trail,tracker,render}
})();
