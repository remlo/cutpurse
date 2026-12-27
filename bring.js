'use strict';
// A web server can fail for a moment. Ask three times before giving up.
async function bring(file,rest=600){
 for(let turn=1;;turn++){
  let res;
  try{res=await fetch(file)}catch{}
  if(res?.ok)return res;
  if(turn===3)throw Error('Could not load '+file);
  await new Promise(done=>setTimeout(done,rest*turn))
 }
}
