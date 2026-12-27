'use strict';
const Progress=(()=>{
 const KEY='profile.v1',ROOM_COST=30;
 const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
 const coins=value=>Number.isSafeInteger(value)&&value>=0;
 const sessionOnly=new WeakSet();
 function read(storage){
  const raw=storage(KEY);
  try{return JSON.parse(raw)}catch{return null}
 }
 function normalize(data){
  const profile={version:1,secured:0,unlocks:{}};
  if(!record(data)||data.version!==1){
   if(data?.version>1)sessionOnly.add(profile);
   return profile;
  }
  if(!coins(data.secured))data.secured=0;
  if('wallet' in data&&!coins(data.wallet))data.wallet=0;
  if(!record(data.unlocks))data.unlocks={};
  if(data.secured>=ROOM_COST)data.unlocks.fishRoom=true;
  else if(typeof data.unlocks.fishRoom!=='boolean')delete data.unlocks.fishRoom;
  return data;
 }
 function load(storage){
  try{return normalize(read(storage))}catch{return normalize(null)}
 }
 function save(storage,profile){
  if(sessionOnly.has(profile)||profile?.version!==1||!coins(profile.secured)||('wallet' in profile&&!coins(profile.wallet))||!record(profile.unlocks))return false;
  try{
   // Another tab may have upgraded the record since this page loaded.
   if(read(storage)?.version>1)return false;
   const raw=JSON.stringify(profile);
   const result=storage(KEY,raw);
   return result===raw||result===true||(result===undefined&&storage(KEY)===raw);
  }catch{return false}
 }
 function deposit(profile,delta){
  if(!coins(delta)||!delta||!coins(profile.secured+delta))return false;
  const crossed=profile.secured<ROOM_COST&&profile.secured+delta>=ROOM_COST;
  profile.secured+=delta;
  if(!crossed||profile.unlocks.fishRoom===true)return false;
  profile.unlocks.fishRoom=true;
  return true;
 }
 // Legacy profiles have no wallet. Never infer spending money from secured.
 function balance(profile){
  return coins(profile?.wallet)?profile.wallet:0;
 }
 function creditWallet(profile,delta){
  if(!coins(delta)||!delta)return false;
  const next=balance(profile)+delta;
  if(!coins(next))return false;
  profile.wallet=next;
  return true;
 }
 function roomStatus({secured,unlocks}){
  const earned=unlocks.fishRoom===true;
  return {earned,secured,left:earned?0:Math.max(0,ROOM_COST-secured)};
 }
 const titles=['Street rat','Pickpocket','Cutpurse','Master thief','King of thieves'];
 function rank(p){
  const rules=typeof module!=='undefined'&&module.exports?require('./ranks.js'):Ranks;
  const crew=['market','fish','customs','rookery','abbey','bank'];
  const missing=crew.filter(k=>p.contacts?.[k]!==true);
  const contactCount=crew.length-missing.length;
  const level=p.unlocks?.ledger===true?(missing.length?4:5):rules.invited(p)?3:p.unlocks?.fishRoom===true?2:1;
  const banked=p.secured||0;
  let action;
  if(level===1)action='Stash '+Math.max(0,ROOM_COST-banked)+' more coins for the Fish Quay key.';
  if(level===2)action=!p.unlocks?.collectorLead?'Lift all three purse types in one run and stash the last one.':
   !p.contacts?.customs?'Hide at a Customs stack to meet Bess.':
   !p.pact&&!Object.values(p.casebook?.clues||{}).includes(true)?'Follow one of Bess’s leads on the job page.':'Earn Senn’s seal or Rusk’s watchword.';
  if(level===3)action='Return the original payroll ledger to Bess at Customs.';
  if(level===4)action=({
   market:'Stash coins at Market Cross to meet Moss.',
   fish:'Earn the Fish Quay key to meet Ivo.',
   customs:'Hide at the Customs stacks to meet Bess.',
   rookery:'Stash coins in the Rookery to meet Kit.',
   abbey:banked<100?'Stash '+(100-banked)+' more to open Black Abbey.':'Stash at Black Abbey to meet Ash.',
   bank:banked<150?'Stash '+(150-banked)+' more to open High Bank.':'Stash a noble’s purse at High Bank to meet Vale.'
  })[missing[0]];
  if(level===5)action='All six contacts stand with you. Beat your best haul.';
  return {level,title:titles[level-1],next:titles[level]||'',action,contactCount}
 }
 return {load,save,deposit,balance,creditWallet,roomStatus,ROOM_COST,rank};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Progress;
else globalThis.Progress=Progress;
