'use strict';
// The key and the original ledger live for one run. Only Bess can sign off a return.
const Payday=(()=>{
 const front={x:1958,y:581,name:'Front door'},side={x:1817,y:580,name:'Side hatch'};
 const stake={x:1460,y:890,name:'Second payment'};
 const gate=()=>Ranks.proof(profile)==='customsSeal'?front:side;
 const bess=()=>run.stashSites?.find(a=>a.x===1270&&a.y===1292);
 const ready=()=>!run.over&&!run.lift&&!run.wanted&&!run.alert;
 const at=a=>!!a&&run.near(point,a);
 const timing=()=>gate()===front||run.time%7<4.5;
 const clear=()=>ready()&&!run.seen&&!run.hidden&&!moving&&at(gate())&&timing();
 const blocked=()=>!ready()||run.hidden?.banks&&run.pocket;
 const lost=()=>run.paydayLoss||(run.trip?.missed?'A merchant had nothing to pay. The collector will never draw the key.':run.trip?.done&&!run.recordsKey&&!run.fullLedger&&!run.returnedLedger?'The collector deposited the key at High Bank.':'');
 const escortCount=()=>run.guards.filter(g=>g.escort).length;
 function target(){
  if(!run.trip||run.returnedLedger||run.wanted||lost())return;
  if(run.fullLedger)return bess();
  if(run.recordsKey)return gate();
  return run.trip.paid===2?run.trip.actor:stake
 }
 function start(){
  if(!Objectives.logOpen()||blocked()||run.trip||!Ranks.invited(profile)||Story.active())return;
  if(!Collector.start(run)){toast('No collector available this run');return}
  Objectives.toggle();stop();run.leave();Compass.show(stake);
  toast('Watch for the second payment')
 }
 function enter(){
  if(!run.recordsKey||!Ranks.invited(profile)||!clear())return false;
  stop();forget();pauseClock();
  const gameRun=run;
  return House.open(Ranks.proof(profile),won=>{
   if(gameRun!==run||run.over)return;
   if(won&&run.recordsKey){
    run.recordsKey=false;run.fullLedger=true;chime('guild');
    toast('Ledger taken · Return to Bess at Customs')
   }else toast('You still have the key');
   resume()
  })
 }
 function step(){
  if(!run.trip||run.over||run.lift||run.wanted)return;
  const t=run.trip,a=target();
  if(!a||run.returnedLedger)return;
  if(run.fullLedger){
   if(run.hidden===a)return;
   if(at(a)&&watchedDoor(a)){toast('Break sight and wait for a clear stack');return}
   approach(a);return
  }
  if(run.recordsKey){
   if(at(a)&&!run.hidden){if(!enter())toast(ready()&&!run.seen?'Wait for the patrol change':'Lose the watch first');return}
   Compass.show(a);return
  }
  if(t.paid===2){if(!a.empty)approach(a);return}
  if(!at(stake)||run.hidden){Compass.show(stake);return}
  // Skip the walk between paydays only when already waiting at the bridge.
  stop();
  for(let i=0;i<1600&&t.stops<2&&!t.missed&&!t.done&&!run.over&&!run.wanted;i++)run.tick(1/30,point);
  dirty=true
 }
 function signOff(){
  if(!run.fullLedger||!run.trip||run.returnedLedger||!Ranks.invited(profile)||!ready()||run.hidden!==bess()||run.wait<1.35)return false;
  run.returnedLedger=true;run.fullLedger=false;profile.unlocks.ledger=true;
  chime('guild');return true
 }
 // Called before bankProgress reconciles the deposit. A locked stack pays later.
 function deposit(){
  if(!run.stashSites)return;
  if(signOff()){
   run.stash+=20;toast('Ledger returned · 20 extra coins')
  }else if(run.fullLedger&&run.hidden!==bess()){
   run.fullLedger=false;run.paydayLoss='You banked elsewhere. Bess never received the ledger.';
   toast('Coins safe · Ledger lost')
  }
 }
 function update(){
  if(run.hidden!==bess()||!run.fullLedger||!signOff())return;
  if(run.hidden.banks){run.stash+=20;bankProgress();toast('Returned to Bess · 20 extra coins')}
  else{
   const latest=Progress.load(storage);
   if(Arrest.replaced(latest))return;
   Harbor.merge(profile,latest);
   if(latest.secured>profile.secured-unsaved){profile=latest;Progress.deposit(profile,unsaved);Stashes.sync(run,profile)}
   profile.pendingLedger=(latest.pendingLedger||0)+20;
   run.book=!Progress.save(storage,profile);
   if(!run.book)unsaved=unsavedWallet=0;
   toast('Bess has the ledger · 20 at your next stash')
  }
 }
 function end(){
  if(!run.trip)return;
  Collector.end(run);Escorts.sync(run);run.recordsKey=run.fullLedger=false
 }
 function tracker(){
  if(!run.trip)return;
  const t=run.trip;
  if(run.returnedLedger)return ['Ledger returned',profile.pendingLedger?'Stash for your bonus':'Read Bess’s report'];
  if(lost())return ['Job missed','See what happened'];
  if(run.fullLedger)return ['Ledger · 3/3',run.hidden===bess()?'Stay for Bess':at(bess())&&watchedDoor(bess())?'Stack watched · Wait':'To Customs stack'];
  if(run.recordsKey)return ['Records key · 2/3',at(gate())?run.seen?'Break sight':timing()?'Tap to enter':'Wait for change':gate().name+' · High Bank'];
  if(t.paid===2)return ['Key ready · 40 coins',t.actor.empty?'Wait for recovery':'Tap to lift the key'];
  return ['Payments · '+t.paid+'/2',at(stake)?'Tap to wait':'Second payment']
 }
 function render(plan=false){
  const t=run.trip,s=gate()===front;
  if(!t&&!plan)return;
  el('payday').hidden=false;
  for(const id of ['casePanel','walletLine','questList','logPay','now','favorBook','logTravel','logWarning'])el(id).hidden=true;
  function btn(id,title,fn,enabled=true){
   const b=el(id);b.hidden=!title;b.disabled=!enabled;label(id,title||'');
   b.onclick=()=>{
    if(b.disabled||b.hidden||!Objectives.logOpen())return;
    fn()
   }
  }
  let title,body,risk,action,warning='',disabled=blocked(),go=()=>{Objectives.toggle();step()};
  const door=s?'Show Senn’s seal at the front door':'Use Rusk’s watchword at the side hatch during the patrol change';
  el('folio').hidden=!!t&&(!!run.returnedLedger||!!lost());
  btn('jobAlt','');
  if(!t){
   title='Steal the payroll';
   body='Two merchants pay the collector. After the second payment he carries the key. Lift it before he reaches High Bank.';
   risk='Each payment can bring another guard. Bess pays 20 coins for the ledger.';
   action='Accept the job';go=start;
   btn('jobAlt','Not now',Objectives.toggle);el('logResume').hidden=true
  }else if(run.returnedLedger){
   title='The missing envelope';
   body='“Five payments went to the children. The sixth bought the supervisor a new coat. Look here. He signed for the buttons, too.”';
   risk=(s?'Rusk wants the supervisor’s signature at the bridge.':'Senn wants the receipt sent to the family through Ivo.')+' You keep the evidence for now.';
   action='Back to the harbor';go=Objectives.toggle;disabled=false;
   warning=profile.pendingLedger?'Bess owes you 20 coins at your next stash.':'Bess paid you 20 coins.'
  }else if(lost()){
   title='The chance has passed';body=lost();risk='You can try again next run.';
   action='Keep stealing';go=Objectives.toggle;disabled=false;
   btn('jobAlt','End run',()=>{Objectives.toggle();endRun(false)},!run.lift)
  }else if(run.fullLedger){
   title='Return the ledger to Bess';
   body='Hide at the middle cargo stack at Customs Quay until the watch is gone.';
   risk='If you stash at any other chest, you lose the ledger. Plain doors are safe.';
   action=run.hidden===bess()?'Wait for Bess':'Show the way to Bess';
   if(run.hidden===bess()){go=Objectives.toggle;disabled=false}
   else if(at(bess())&&watchedDoor(bess())){disabled=true;warning='The stack is watched. Wait for a gap.'}
  }else if(run.recordsKey){
   title='Enter the counting house';
   body=door+'. Search the desk and leave with the ledger.';
   risk='You keep the key if you leave empty handed.';
   action=at(gate())?'Enter the counting house':'Show the way to the '+gate().name.toLowerCase();
   disabled=!!run.wanted||!!run.lift||at(gate())&&!clear();
   if(at(gate())&&disabled)warning=run.seen||run.alert?'Lose the watch first.':'Wait for the patrol change.'
  }else{
   title=t.paid===2?'Lift the key':'Wait for payment '+(t.paid+1)+' of 2';
   body=t.paid===2?'It is on the collector’s belt. Take it before he reaches High Bank.':'Wait at the east end of Market Cross. Leave both merchants’ purses alone.';
   risk=(escortCount()===1?'One guard is':escortCount()===2?'Two guards are':'No guards are')+' escorting him. '+(t.paid===2?'Stay out of their sight.':'If you rob him now, there is no key this run.');
   action=t.paid===2?run.near(point,t.actor)?'Lift the key':'Show the collector':at(stake)?'Wait for the second payment':'Show the second stop';
   if(t.actor.empty){disabled=true;warning='Wait until the collector recovers.'}
   if(t.paid<2)btn('jobAlt','Rob him now · '+t.actor.coins+' coins, no key',()=>{Objectives.toggle();approach(t.actor)},!disabled)
  }
  if(disabled&&!warning)warning=run.lift?'Finish the lift first.':run.pocket&&run.hidden?.banks?'Finish stashing first.':'Lose the watch before continuing.';
  label('jobStage',title);label('jobOrder',body);label('jobStakes',risk);
  btn('jobDo',action,go,!disabled);el('jobWarning').hidden=!warning;label('jobWarning',warning)
 }
 function draw(x,y,z){
  const s=doorScale(z),mark=(a,kind)=>Stamps.sign(ctx,x+a.x*z,y+a.y*z,s,kind);
  if(run.recordsKey)mark(gate(),'stairs');
  if(run.fullLedger)Stamps.sign(ctx,x+bess().x*z,y+bess().y*z-26*s,s,'book');
  if(target()===stake)mark(stake,'meeting')
 }
 // What the job offers on this very spot. A purse within reach goes before the wait.
 function here(busy){
  if(!run.trip||run.returnedLedger||run.over||run.lift||run.wanted||run.hidden||lost())return null;
  if(run.recordsKey&&at(gate()))return {at:gate(),verb:'Use the key',short:'Enter',icon:'refuge',detail:clear()?gate().name:'Wait for a quiet moment',go:step};
  if(!busy&&!run.recordsKey&&!run.fullLedger&&run.trip.paid<2&&at(stake))return {at:stake,verb:'Wait here',short:'Wait',icon:'purse',detail:'For the second payment',go:step};
  return null
 }
 function tap(a){
  if(!run.trip||run.wanted||run.lift)return false;
  if(run.recordsKey){
   for(const d of [front,side])if(distance(a,d)*cam.z<20){
    if(d===gate())step();else toast('Use the '+gate().name.toLowerCase());
    return true
   }
  }
  const actor=run.trip.actor;
  if(!run.trip.done&&!actor.empty&&distance(a,{x:actor.x,y:actor.y-tagOffset(cam.z)/cam.z})*cam.z<17){approach(actor);return true}
  return false
 }
 return {render,start,tracker,update,deposit,target,enter,step,here,draw,tap,end,gate,bess,lost}
})();
