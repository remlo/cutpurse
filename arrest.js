'use strict';
// The scene between the guard and the thief. It decides how a capture ends.
const Arrest=(()=>{
 let scene=null,ended=false,gone=null;
 const active=()=>!!run.stashSites&&!Memory.active();
 const open=()=>!!el('arrest').open;
 const friends=()=>({ally:profile.casebook?.resolution?.ally||'',ivo:profile.contacts?.fish===true});
 const offer=()=>Law.quote(profile,scene,friends());
 const coins=n=>n+' coin'+(n===1?'':'s');
 const kept=()=>active()?Progress.balance(profile):run.stash;
 function save(){
  if(Progress.save(storage,profile))unsaved=unsavedWallet=0;
  else toast('Progress is only safe in this tab')
 }
 // Another tab may have banked, paid or lost this thief since we last looked.
 function sync(){
  if(!storage('profile.v1'))return false;
  const latest=Progress.load(storage);
  if(replaced(latest))return true;
  Harbor.merge(profile,latest);
  if(latest.secured>profile.secured-unsaved){profile=latest;Progress.deposit(profile,unsaved)}
  return false
 }
 function replaced(latest){
  if(Law.of(latest).thief<=Law.of(profile).thief)return false;
  profile=latest;unsaved=unsavedWallet=0;forgetCareer();home();
  toast('A new thief has taken over');return true
 }
 function begin(){
  const by=run.captor?.officer||'';
  const at={place:Law.district(point),by,lost:run.pocket,why:Tips.why(run),
   seen:run.folk.some(a=>distance(a,point)<110&&streets.line(a,point)),
   job:run.fullLedger?'ledger':run.recordsKey?'key':run.seal==='carry'?'seal':''};
  stop();forget();chime('caught');
  if(sync())return;
  const l=Law.of(profile);l.haul=Math.max(l.haul,at.lost);
  Law.hold(profile,at);scene=Law.of(profile).held;save();show()
 }
 // Closing the game does not undo an arrest.
 function restore(){
  scene=active()?Law.of(profile).held:null;
  if(!scene)return false;
  put(scene.place);run.over=true;show();return true
 }
 function show(){
  if(guide.open)guide.close();
  clock?.cancel();clock=null;el('toast').hidden=true;
  const o=offer(),here=Law.places[scene.place];
  if(o.over){finish();return}
  el('arrest').className='';
  label('heldTitle',(scene.by?scene.by+' has you ':'Caught ')+(scene.place==='rookery'?'in ':'at ')+here.name);
  label('heldWhy',scene.why||'');el('heldWhy').hidden=!scene.why;
  label('heldLost',(scene.lost?coins(scene.lost)+' taken from your purse.':'Your purse was empty.')+(scene.job==='seal'?' Nell’s seal goes back to the merchant.':''));
  label('heldPrice',o.price);label('heldStash',o.coins);
  const lose=scene.job==='key'||scene.job==='ledger'?' You lose the '+scene.job+'.':'';
  choice('payBribe',o.bribe||!o.rescue,o.canBribe,o.bribe?'Bribe · '+coins(o.bribe):'No bribe',o.canBribe?{
   rookery:'Walk away from here. Word spreads, so the next bribe costs more.',
   market:'Walk away from here. Nobody saw a thing.',
   fish:'A boat puts you ashore at Customs Quay.'+lose,
   customs:'Senn looks the other way. Walk away from here.',
   bank:'Walk away from here. Vane hears of it, and his guards look farther.'}[scene.place]:o.refusal);
  const after={
   market:'Leave by the watch house. The market knows your face for three minutes.',
   bank:'Leave by the watch house. Vane hears of it, and his guards look farther.',
   abbey:'Half price and a penance. Purses at the abbey stay empty for two minutes.'}[scene.place]||'Leave by the watch house.';
  choice('payFine',true,o.canFine,'Fine · '+coins(o.fine),o.canFine?after+lose:'You haven’t stashed enough.');
  choice('payNell',o.rescue,true,'Nell pays '+coins(o.fine),'She takes it from your next stash. She will only do this once.');
  el('payBribe').classList.toggle('primary',o.canBribe);
  el('payFine').classList.toggle('primary',!o.canBribe&&o.canFine);
  label('heldNote',o.rescue?'After this, being caught without enough coins ends this thief’s life.':'Every arrest raises the price.');
  el('heldChoices').hidden=false;el('poster').hidden=el('newThief').hidden=true;
  el('heldFacts').hidden=false;
  if(!open())el('arrest').showModal();
  el('arrest').scrollTop=0
 }
 function choice(id,shown,enabled,title,text){
  el(id).hidden=!shown;el(id).disabled=!enabled;label(id+'Title',title);label(id+'Text',text)
 }
 function pay(kind){
  if(!open()||!scene||ended)return;
  // Read the save again. The coins may have been spent in another tab.
  if(sync()){el('arrest').close();resume();return}
  const o=offer(),place=scene.place;
  if(!Law.settle(profile,kind,o)){if(Law.of(profile).held)show();else{scene=null;el('arrest').close();put(place);resume()}return}
  save();scene=null;el('arrest').close();
  if(kind==='bribe'&&place!=='fish')walkFree();
  else put(kind==='nell'?'rookery':kind==='bribe'?'customs':place);
  if(place==='bank'||place==='market'&&kind==='fine')wary(place);
  if(place==='abbey'&&kind==='fine')for(const a of run.folk)if(Law.district(a)==='abbey')a.empty=Law.penance;
  resume();
  toast(kind==='nell'?'Nell paid · You owe her '+coins(Law.of(profile).debt):'Price on your head · '+coins(Law.price(profile)))
 }
 // The same street and the same moment, with the guards looking elsewhere.
 function walkFree(){
  Object.assign(run,{over:false,wanted:false,seen:false,recalled:false,alert:0,since:10,pocket:0,set:0,samples:0,chain:0,lift:null,captor:null,blame:null});
  for(const g of run.guards){
   g.visible=false;
   if(g.mode!=='patrol'){g.mode='return';g.path=[];g.look=0}
  }
  if(run.seal==='carry'){run.seal='hunt';run.folk[0].empty=0;run.folk[0].coins=run.value(run.folk[0])}
 }
 function put(place){
  home();
  const [x,y]=Law.places[place].at;
  point={x,y};follow(true);pulse()
 }
 // Guards see farther there and people notice more, for a while.
 function wary(place){for(const a of [...run.guards,...run.folk])if(Law.district(a)===place)a.wary=run.time+Law.wary}
 function forgetCareer(){storage('nell.v1','');storage('rank.seen',1);lastTip='';Story.forget();Honors.forget()}
 // The new career is saved before the screen appears. Only the poster is left.
 function finish(){
  const l=Law.of(profile),place=Law.places[scene.place];
  const print={thief:l.thief,arrests:l.arrests,haul:l.haul,lifts:l.lifts,minutes:Math.max(1,Math.round(l.time/60)),place:place.name,by:scene.by||'the watch'};
  storage('poster.v1',JSON.stringify(print));
  profile=Law.heir(profile);unsaved=unsavedWallet=credited=0;save();forgetCareer();
  scene=null;ended=true;
  el('arrest').className='over';
  label('heldTitle','The prison ship');label('heldWhy','Nobody is left to pay for you.');el('heldWhy').hidden=false;
  label('heldLost','Your coins, your friends and your name stay ashore.');
  gone=print;hangLarge();
  el('heldChoices').hidden=el('heldFacts').hidden=true;el('poster').hidden=el('newThief').hidden=false;
  label('heldNote','A new thief starts with nothing.');
  if(!open())el('arrest').showModal();
  el('arrest').scrollTop=0
 }
 // A day is twelve minutes on the street.
 const facts=p=>({number:p.thief,days:Math.max(1,Math.ceil(p.minutes/12)),arrests:p.arrests,haul:p.haul,place:p.place,guard:p.by});
 function last(){
  try{const p=JSON.parse(storage('poster.v1'));return p&&Number.isSafeInteger(p.thief)?p:null}catch{return null}
 }
 function hang(id,p,width,small){
  const canvas=el(id),f=facts(p),sharp=Math.round(width*(window.devicePixelRatio||1));
  canvas.width=sharp;canvas.height=Math.round(sharp/(small?Poster.smallRatio:Poster.ratio));canvas.style.width=width+'px';
  Poster.draw(canvas,{...f,small});
  const words=Poster.describe(f);label(id,words);canvas.setAttribute('aria-label',words)
 }
 // The button below stays in view. A phone held sideways only has room for the small sheet.
 function hangLarge(){
  if(!ended)return;
  const tall=window.innerHeight||800,small=tall<500;
  hang('poster',gone,small?420:Math.round(clamp((tall-405)*Poster.ratio,200,300)),small)
 }
 function again(){
  if(!ended)return;
  ended=false;el('arrest').close();home();resume();Story.show()
 }
 function guideInfo(){
  const on=active(),o=on?Law.price(profile):0,l=on?Law.of(profile):null,old=on?last():null;
  el('menuHead').hidden=!on;el('caughtHelp').hidden=!on;el('oldCapture').hidden=on;
  label('menuPrice',o);
  el('priceLine').hidden=!l?.debt;if(l?.debt)label('priceLine','You owe Nell '+coins(l.debt)+'.');
  el('lastThief').hidden=!old;if(old)hang('lastThief',old,300,true);
  // Leaving the street in the middle of a chase would be a free escape.
  el('leaving').hidden=el('retire').disabled=on&&run.wanted
 }
 function bind(){
  for(const [id,kind] of [['payBribe','bribe'],['payFine','fine'],['payNell','nell']])el(id).onclick=()=>{if(!el(id).disabled&&!el(id).hidden)pay(kind)};
  el('newThief').onclick=again;
  window.addEventListener('resize',hangLarge);
  el('arrest').oncancel=e=>e.preventDefault()
 }
 return {active,open,kept,begin,restore,replaced,guideInfo,bind}
})();
