'use strict';
// Letters, keys and names found in purses. Each points to a person, a place
// and a time. The texts are also in Design/Finds.md, where they are approved.
const Finds=(()=>{
 // How far the case of Tomas's wages has come. It never goes back within a life.
 const stages=['start','wages','ally','ledger','closed'];
 // trade and on say whose purse holds it and when. who, place and part say
 // where it leads. A step with a next is answered by that purse, a step
 // without one by the person named, who speaks the words in end.
 const list=[
  {id:'bootsOffer',kind:'letter',trade:'worker',on:'midday',stage:'start',
   text:'“Moss, I have a drowned man’s boots, good leather. Come to the abbey at dusk, before Ash counts the shed. Pell, sexton.”',
   who:'Pell',place:'abbey',part:'evening',next:'bootsSold'},
  {id:'bootsSold',kind:'letter',trade:'worker',on:'evening',stage:'start',
   text:'“Moss won’t touch them. Sold to Gil the cobbler, Market Cross. He opens in the morning. The name inside the heel is Tomas.”',
   who:'Gil',place:'market',part:'morning',next:'bootsTicket'},
  {id:'bootsTicket',kind:'name',trade:'worker',on:'morning',stage:'start',
   text:'“Tomas’s boots, new soles. Not for sale. They go to Ivo at Fish Quay, after dark, to keep for Tomas’s eldest.”',
   who:'Ivo',place:'fish',part:'night',next:null,
   end:'“He never finished paying me for those boots. I’ll collect them, and keep them dry until the eldest fits them.”'},

  {id:'namesWanted',kind:'letter',trade:'worker',on:'night',stage:'start',
   text:'“One coin for a name from the Rookery, three for Nell’s. Come to Market Cross at midday. Ask for Tully, who sells ink.”',
   who:'Tully',place:'market',part:'midday',next:'namesBought'},
  {id:'namesBought',kind:'name',trade:'merchant',on:'midday',stage:'start',
   text:'“Names from Dob the lamplighter. Nell, three coins. Kit, one. The new thief, one. See him in the Rookery, any evening.”',
   who:'Dob',place:'rookery',part:'evening',next:'nellsKey'},
  {id:'nellsKey',kind:'key',trade:'worker',on:'evening',stage:'start',
   text:'A fresh copy of Nell’s back door key. The tag says: “After dark. Kit watches the stair in the Rookery. Offer Kit five.”',
   who:'Kit',place:'rookery',part:'night',next:null,
   end:'“Five, he offered. I took it and told Nell. Give me the key, and walk home by a street with no lamps.”'},

  {id:'valeAccused',kind:'letter',trade:'noble',on:'evening',stage:'wages',
   text:'“Someone at the bank tells thieves who is carrying. I say it is Vale, and I can prove it. High Bank, midday. Lovell.”',
   who:'Lovell',place:'bank',part:'midday',next:'notaryKey'},
  {id:'notaryKey',kind:'key',trade:'noble',on:'midday',stage:'wages',
   text:'A box key. The tag says: “Orme the notary, Customs Quay. He is at Bess’s counter every morning. Vale’s note is in his box.”',
   who:'Orme',place:'customs',part:'morning',next:'valesNote'},
  {id:'valesNote',kind:'letter',trade:'merchant',on:'morning',stage:'wages',
   text:'“Rings on both hands, no servant, leaves by the side gate. Burn this, or bring it back to High Bank after dark. Vale.”',
   who:'Vale',place:'bank',part:'night',next:null,
   end:'“I signed it. Eleven years in a bank and I still sign everything.”'},

  {id:'slates',kind:'name',trade:'merchant',on:'midday',stage:'ally',ally:'senn',
   text:'“Two slates and chalk, for Tomas’s children. Not paid. Senn says to ask her at Customs Quay, any morning.”',
   who:'Senn',place:'customs',part:'morning',next:null,
   end:'“The eldest can write Tomas now. The youngest puts the S in backward.”'},
  {id:'herring',kind:'letter',trade:'merchant',on:'morning',stage:'ally',ally:'rusk',
   text:'“Rusk, your cat has had nine of my herring. I’ll bring the bill to the east bridge this evening and read it aloud. Marta.”',
   who:'Rusk',place:'bank',part:'evening',next:null,
   end:'“It isn’t my cat. It sits there and I feed it. How much does she want?”'},
  // Only for a thief who kept the receipt. Giving it up ends the trail.
  {id:'coat',kind:'name',trade:'worker',on:'morning',stage:'closed',trail:true,
   text:'A tailor’s ticket. “Edric Vane. Gray coat, new buttons, let out at the waist. He calls for it himself, abbey steps, evening.”',
   who:'Edric Vane',place:'abbey',part:'evening',next:null,
   end:'“Mind the coat. It cost more than your street.”'}
 ];
 const get=id=>list.find(f=>f.id===id),before=f=>list.find(p=>p.next===f.id);
 // A chain that has moved on never offers an earlier step again.
 const passed=(f,had)=>!!f&&(had.has(f.id)||passed(get(f.next),had));
 // What a stolen purse holds besides coins. place is optional. With it, a
 // later step only turns up where the step before it pointed.
 function draw({trade,part,seen,story,place}={}){
  const had=new Set(seen||[]),{stage='start',ally=null,trail=false}=story||{};
  const far=stages.indexOf(stage);
  const fits=list.filter(f=>{
   const prev=before(f);
   return f.trade===trade&&f.on===part&&!passed(f,had)&&
    stages.indexOf(f.stage)<=far&&(!f.ally||f.ally===ally)&&(!f.trail||trail===true)&&
    (!prev||had.has(prev.id)&&(!place||place===prev.place))
  });
  // Finish what was started before starting something new.
  const f=fits.find(before)||fits[0];
  if(!f)return null;
  const {id,kind,text,who,place:to,part:when,next}=f;
  return {id,kind,text,who,place:to,part:when,next}
 }
 // The words that close a find, spoken by the person it led to.
 function end(id){
  const f=get(id);
  return f?.end?{who:f.who,text:f.end}:null
 }
 // Read the case from a saved career.
 function story(p){
  const won=p?.casebook?.resolution,after=p?.casebook?.aftermath,ledger=p?.unlocks?.ledger===true;
  const ally=['senn','rusk'].includes(won?.ally)?won.ally:null;
  const stage=ledger?after?.choice?'closed':'ledger':ally?'ally':p?.contacts?.customs===true?'wages':'start';
  return {stage,ally,trail:stage==='closed'&&after.lead==='vanesTailor'}
 }
 return {draw,end,story}
})();
if(typeof module!=='undefined')module.exports=Finds;
