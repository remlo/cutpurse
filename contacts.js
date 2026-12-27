'use strict';
const Harbor=(()=>{
 const crew=[
  ['market','Moss','Fence','Stash once at Market Cross.','Keeps your stash safe.'],
  ['fish','Ivo','Smuggler','Stash 30 coins in all.','Lets you a room at Fish Quay.'],
  ['customs','Bess','Customs clerk','Finish Ivo’s test. Hide at a marked Customs stack.','The collector walks from Customs over the east bridge to High Bank.'],
  ['rookery','Kit','Rookery gang','After the room, stash in the Rookery.','Marks the gang’s chest with a chalk knot.'],
  ['abbey','Ash','Undertaker','Stash at Black Abbey.','You stash in one second at the abbey.'],
  ['bank','Vale','Bank insider','Stash a noble’s purse at High Bank.','Tells you where a noble is before your first lift.']
 ];
 const paths={
  fish:['Bring Ivo in','Fish Quay','Senn eases off at Customs. Rusk watches the east bridge more closely.'],
  market:['Find the pay page','Market Cross','Rusk eases off at the east bridge. Senn watches Customs more closely.']
 };
 const current=()=>profile.casebook?.resolution?(profile.casebook.resolution.ally==='senn'?'fish':'market'):Object.hasOwn(paths,profile.pact)?profile.pact:null;
 const ready=()=>!!run.stashSites&&!!profile.contacts.customs;
 const collecting=()=>!!run.stashSites&&profile.unlocks.fishRoom&&!profile.unlocks.collectorLead;
 const visiting=()=>!!run.stashSites&&profile.unlocks.collectorLead&&!ready();
 const stack=()=>Stashes.nearest(run,point,true,run.stacks);
 const dest=()=>run.errand&&run.banks.find(a=>Districts.of(a)===run.errand);
 const missing=()=>[1,2,3].filter(i=>!(run.samples&(1<<(i-1))));
 function merge(a,b){
  for(const p of [a,b])if(!p.contacts||typeof p.contacts!=='object'||Array.isArray(p.contacts))p.contacts={};
  for(const [key] of crew)if(a.contacts[key]===true||b.contacts[key]===true)a.contacts[key]=b.contacts[key]=true;
  for(const k of ['fishRoom','rookery','collectorLead','ledger'])if(a.unlocks[k]||b.unlocks[k])a.unlocks[k]=b.unlocks[k]=true;
  Casebook.merge(a,b);Casebook.merge(b,a);
  if(a!==b){
   Law.merge(a,b);
   if(b.secured>=a.secured-unsaved&&('wallet' in b||unsavedWallet)){
    a.wallet=b.wallet=Progress.balance(b)+unsavedWallet
   }
   if(b.casebook||a.casebook){
    const record={...a.casebook,...b.casebook};
    if(a.casebook?.resolution||b.casebook?.resolution)record.resolution=b.casebook?.resolution||a.casebook.resolution;
    a.casebook=b.casebook=record
   }
  }
  if(Object.hasOwn(paths,b.pact))a.pact=b.pact;
  else if(Object.hasOwn(paths,a.pact))b.pact=a.pact
 }
 function intro(){
  if(profile.secured>0)profile.contacts.market=true;
  if(profile.unlocks.fishRoom)profile.contacts.fish=true
 }
 function effects(){
  if(!ready())return;
  for(const g of run.guards){
   const p=g.line[0],s=p.x===1229&&p.y===1246;
   if(!s&&!(p.x===1959&&p.y===687))continue;
   g.officer=s?'Senn':'Rusk';
   g.bias=!current()?0:current()===(s?'fish':'market')?-36:Aftermath.peace(profile,g.officer)?0:36
  }
 }
 function init(){
  merge(profile,profile);intro();effects();
  run.samples=0;run.rich=false;run.stacks=run.hideouts.filter(a=>Districts.of(a)==='customs');
  if(profile.contacts.abbey)run.stashSites.find(a=>Districts.of(a)==='abbey').delay=1
 }
 function meet(id){
  if(profile.contacts[id])return;
  profile.contacts[id]=true;run.newFace=crew.find(p=>p[0]===id)[1];run.noticeUntil=run.time+5;chime('job')
 }
 function lift(a){
  if(a.tier===3)run.rich=true;
  if(collecting())run.samples|=1<<(a.tier-1)
 }
 function bank(hadRoom){
  intro();
  const id=Districts.of(run.hidden);
  if(hadRoom){
   if(id==='rookery'||id==='abbey'||id==='bank'&&run.rich)meet(id);
   if(run.samples===7&&collecting())profile.unlocks.collectorLead=true
  }
  run.rich=false;
  if(visiting()&&id==='customs')meet('customs');
  effects()
 }
 function hide(){
  const clerk=visiting()&&Districts.of(run.hidden)==='customs';
  if(!clerk&&(!run.errand||dest()!==run.hidden))return;
  const latest=Progress.load(storage);
  if(Arrest.replaced(latest))return;
  merge(profile,latest);
  if(latest.secured>profile.secured-unsaved){profile=latest;Progress.deposit(profile,unsaved);Stashes.sync(run,profile)}
  if(clerk)meet('customs');
  else{
   if(profile.casebook?.resolution){run.errand=null;effects();return}
   Casebook.record(profile,run.errand);profile.pact=run.errand;run.meeting=run.errand==='fish'?'senn':'rusk';run.errand=null;run.noticeUntil=0;run.changedUntil=run.time+6;chime('guild')
  }
  effects();run.book=!Progress.save(storage,profile);if(!run.book)unsaved=unsavedWallet=0
 }
 function tracker(){
  if(run.errand)return ['Bess · A way through',run.guards.some(g=>run.canSee(g,dest()))?'Chest watched · Wait':run.hidden?'Leave cover for trail':'Hide at '+paths[run.errand][1]];
  if(run.time<run.changedUntil)return ['Patrols changed',current()==='fish'?'Safer at Customs':'Safer at east bridge'];
  if(run.time<run.noticeUntil&&!run.pocket)return ['New contact · '+run.newFace,run.newFace==='Bess'?'Choose a lead':'On your side'];
  if(ready()){const t=Deals.tracker();if(t)return t}
  if(visiting())return ['Ivo’s job · 3/3',run.pocket?'Stash before you meet Bess':stack()?'Hide at Customs Quay':'Stacks watched · Wait'];
  if(collecting()){
   const need=missing();
   return ['Ivo’s job · '+(need.length?'1':'2')+'/3',!need.length?'Stash the last purse':need.length===3?'Lift 3 purse types':'Need '+need.map(i=>jobs[i].toLowerCase()).join(' + ')]
  }
  if(ready()&&!current())return ['Bess · A way through','Choose a lead']
 }
 function report(){
  if(!profile.contacts.bank||run.lifts)return '';
  const a=run.closest(point,run.folk.filter(a=>a.tier===3),Infinity,false);
  if(!a)return '';
  return 'Vale spotted a noble near '+Districts.label(Districts.of(run.closest(a,run.hideouts,Infinity,false)))+'.'
 }
 function directory(prefix){
  const count=crew.filter(([id])=>profile.contacts[id]).length;
  const book=el(prefix+'Book'),list=el(prefix+'List');
  book.hidden=!count;book.open=false;
  if(!count)return;
  label(prefix+'Count','Contacts · '+count+' of 6');
  list.replaceChildren();
  for(const [id,name,role,condition,benefit] of crew){
   const known=profile.contacts[id],line=document.createElement('div'),head=document.createElement('b'),body=document.createElement('p');
   head.textContent=(known?name+' · ':'')+role;
   body.textContent=known?(id==='bank'&&report()||benefit):condition;
   line.className=known?'met':'unknown';line.append(head,body);list.append(line)
  }
 }
 function leads(){
  const book=el('favorBook'),id=current();
  book.hidden=!ready()||Story.active()||!!profile.casebook?.resolution;
  if(book.hidden)return;
  book.open=!!run.errand||!id&&!Casebook.knownClues(profile).length;
  label('favorTitle',id?'The other lead':'Bess’s leads');
  label('favorStatus',id?paths[id][2]:'“Tomas drowned last winter. Someone still draws his wages. His sister Senn guards Customs. Rusk signed the payroll.” Bess');
  for(const [key,[title,place,why]] of Object.entries(paths)){
   const b=el('lead'+key),selected=run.errand===key;
   b.disabled=id===key||!!run.lift;b.className=selected?'chosen':'';
   label('lead'+key+'Title',title);label('lead'+key+'Text',why);
   label('lead'+key+'Label',id===key?'In effect':selected?'Stop tracking':'Track · '+place);
   b.onclick=()=>{
    if(b.disabled||!Objectives.logOpen())return;
    run.errand=selected?null:key;stop();
    if(run.errand&&run.hidden===dest())hide();
    Objectives.toggle()
   }
  }
 }
 function sign(a,x,y,s){
  if(!run.stashSites)return;
  const id=Districts.of(a);
  if(a===Aftermath.target()||a===Deals.target())Stamps.sign(ctx,x,y,s,'meeting');
  else if(id==='customs'&&visiting()&&!Story.active())Stamps.sign(ctx,x,y,s,'stack');
  else if(a.banks&&profile.contacts[id]&&(id==='rookery'||id==='abbey'))Stamps.sign(ctx,x,y,s,id==='abbey'?'hourglass':'knot')
 }
 function map(x,y,z){
  if(visiting()&&!Story.active())for(const h of run.stacks)Stamps.sign(ctx,x+h.x*z,y+h.y*z-14,.8,'stack')
 }
 // The two guards whose habits you have changed.
 function badge(g,x,y,s){
  if(g.bias&&g.mode==='patrol'&&!run.wanted)Stamps.notice(ctx,x,y,s,g.bias>0?'foe':'ally',1)
 }
 return {merge,effects,init,bank,lift,hide,collecting,visiting,missing,stack,tracker,report,directory,sign,map,badge,leads,current,ready,dest}
})();
