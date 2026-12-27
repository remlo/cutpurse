'use strict';
// What a thief pays to walk away, and when nobody can pay any more.
// Only stashed coins count. The numbers here are starting values.
const Law=(()=>{
 const first=10,day=720,wary=180,penance=120;
 const places={
  rookery:{name:'the Rookery',at:[333,477],bribe:.5},
  market:{name:'Market Cross',at:[1220,880],bribe:.75},
  bank:{name:'High Bank',at:[2184,744],bribe:2},
  fish:{name:'Fish Quay',at:[343,1325],bribe:.75},
  abbey:{name:'Black Abbey',at:[2190,248],fine:.5},
  customs:{name:'Customs Quay',at:[1220,1321]}
 };
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 const real=n=>Number.isFinite(n)&&n>=0?n:0;
 // The record travels inside the saved career. Repair anything unreadable.
 function of(p){
  const a=p.law;
  if(a&&a.ok===ok)return a;
  const l=a&&typeof a==='object'&&!Array.isArray(a)?a:{};
  const held=l.held&&Object.hasOwn(places,l.held.place)?l.held:null;
  const bribes={};
  for(const k in places)bribes[k]=count(l.bribes?.[k]);
  p.law={thief:count(l.thief)||1,step:Math.min(20,Math.round(real(l.step)*2)/2),arrests:count(l.arrests),spared:l.spared===true,debt:count(l.debt),
   clean:real(l.clean),time:real(l.time),haul:count(l.haul),lifts:count(l.lifts),bribes,held};
  Object.defineProperty(p.law,'ok',{value:ok});
  return p.law
 }
 const ok=Symbol('checked');
 const purse=p=>Number.isSafeInteger(p.wallet)&&p.wallet>0?p.wallet:0;
 const price=p=>Math.round(first*2**of(p).step);
 function district(at){
  let best=null,dist=Infinity;
  for(const k in places){
   const [x,y]=places[k].at,d=Math.hypot(x-at.x,y-at.y);
   if(d<dist){best=k;dist=d}
  }
  return best
 }
 // Who can be bought, and for how much. ally is senn, rusk or nothing.
 function quote(p,{place,seen=false},{ally='',ivo=false}={}){
  const cost=price(p),here=places[place],coins=purse(p);
  let rate=here.bribe||0,refusal='';
  if(place==='fish'&&ivo)rate=.5;
  if(place==='bank'&&ally==='rusk')rate=1;
  if(place==='customs'&&ally==='senn')rate=.75;
  if(place==='customs'&&!rate)refusal='Nobody at Customs takes your coin.';
  if(place==='abbey')refusal='The abbey can’t be bought.';
  if(place==='market'&&seen){rate=0;refusal='Too many people are watching.'}
  const fine=Math.max(1,Math.round(cost*(here.fine||1)));
  const bribe=rate?Math.max(1,Math.round(cost*rate*(1+of(p).bribes[place]*(place==='rookery'?.5:.25)))):0;
  const canFine=coins>=fine,canBribe=!!bribe&&coins>=bribe;
  if(bribe&&!canBribe)refusal='You don’t have enough stashed.';
  const stuck=!canFine&&!canBribe;
  return {price:cost,coins,fine,bribe,canFine,canBribe,refusal,rescue:stuck&&!of(p).spared,over:stuck&&of(p).spared}
 }
 function hold(p,scene){
  const l=of(p);
  if(l.held)return;
  l.held=scene;l.arrests++;l.clean=0
 }
 // Pay once. A second press finds nobody waiting.
 function settle(p,kind,offer){
  const l=of(p),scene=l.held;
  if(!scene)return false;
  if(kind==='bribe'&&offer.canBribe){p.wallet=purse(p)-offer.bribe;l.step+=.5;l.bribes[scene.place]++}
  else if(kind==='fine'&&offer.canFine){p.wallet=purse(p)-offer.fine;l.step+=1}
  else if(kind==='nell'&&offer.rescue){l.debt+=offer.fine;l.spared=true;l.step+=1}
  else return false;
  l.held=null;return true
 }
 // Nell takes what she is owed out of the next deposits.
 function repay(p,delta){
  const l=of(p),paid=Math.min(l.debt,delta,purse(p));
  l.debt-=paid;if(paid)p.wallet-=paid;
  return paid
 }
 // A day on the streets without an arrest takes one step off, never the first.
 function tick(p,dt,out=true){
  const l=of(p);l.time+=dt;
  if(!out||l.step<=1)return false;
  l.clean+=dt;
  if(l.clean<day)return false;
  l.clean=0;l.step=Math.max(1,l.step-1);return true
 }
 // Two tabs may play the same thief. The later arrest is the true record.
 function merge(a,b){
  const x=of(a),y=of(b);
  if(y.thief!==x.thief)return;
  const most={time:Math.max(x.time,y.time),haul:Math.max(x.haul,y.haul),lifts:Math.max(x.lifts,y.lifts)};
  if(y.arrests>x.arrests)a.law=y;
  else if(y.arrests===x.arrests){
   // Paid in the other tab. Nobody pays twice.
   if(x.held&&!y.held){x.held=null;x.step=y.step;x.debt=y.debt;x.bribes=y.bribes}
   else x.debt=Math.min(x.debt,y.debt);
   x.spared=x.spared||y.spared
  }
  Object.assign(a.law,most);
  b.law=a.law
 }
 const heir=p=>({version:1,secured:0,unlocks:{},contacts:{},law:{thief:of(p).thief+1}});
 return {places,day,wary,penance,of,price,district,quote,hold,settle,repay,tick,merge,heir}
})();
if(typeof module!=='undefined')module.exports=Law;
