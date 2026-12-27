const Districts=(()=>{
 const names=new Map([
  ['Clothesline','rookery'],['Net shed','fish'],['Awning','market'],
  ['Cargo stack','customs'],['Cloister','abbey'],['Linden','bank']
 ]);
 const labels=new Map([
  ['rookery','The Rookery'],['fish','Fish Quay'],['market','Market Cross'],
  ['customs','Customs Quay'],['abbey','Black Abbey'],['bank','High Bank']
 ]);
 function of(refuge){
  return names.get(Array.isArray(refuge)?refuge[2]:refuge?.name)??null;
 }
 function key(refuge){
  const id=of(refuge);
  if(!id)return null;
  const [x,y]=Array.isArray(refuge)?refuge:[refuge.x,refuge.y];
  return Number.isFinite(x)&&Number.isFinite(y)?id+':'+x+','+y:null;
 }
 return {of,key,label:id=>labels.get(id)??null};
})();
if(typeof module!=='undefined')module.exports=Districts;
