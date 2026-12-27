'use strict';
// Where separate parts plug into the game. A part is an object with any of these hooks:
// load begin moves update take offer unseen attention figure light hour heard.
// Parts are asked in the order they were connected. Without any, the game plays as it always has.
const Parts=(()=>{
 let list=[];
 const answers=(part,hook)=>typeof part[hook]==='function';
 function use(part){if(!list.includes(part))list.push(part)}
 // The first real answer wins. Zero is an answer; undefined, null and false are not.
 function first(hook,...args){
  for(const part of list){
   if(!answers(part,hook))continue;
   const said=part[hook](...args);
   if(said!==undefined&&said!==null&&said!==false)return said
  }
  return null
 }
 function tell(hook,...args){
  for(const part of list)if(answers(part,hook))part[hook](...args)
 }
 // One broken part must not keep the harbor closed.
 async function load(){
  await Promise.all(list.map(async part=>{
   try{if(answers(part,'load'))await part.load()}
   catch(err){
    console.warn('A part could not load and is left out.',err);
    list=list.filter(other=>other!==part)
   }
  }))
 }
 return {use,first,tell,load}
})();
if(typeof module!=='undefined')module.exports=Parts;
