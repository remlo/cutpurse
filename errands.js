'use strict';
// Where everyone is at any minute of the day, and what they are busy with.
// The answer depends on the minute alone, so the game can jump in time.
// Who does what is data: errands-market.js, and one such file per district.
const Errands=(()=>{
 const parts=['morning','midday','evening','night'],length=180,day=length*parts.length;
 // People turn and look up over half a second instead of in one frame.
 const ease=.5,TAU=Math.PI*2;
 // How much of someone's attention each activity takes.
 const focus={stand:.15,walk:.1,carry:.35,haggle:.85,count:.9,sit:.2,lean:.2,wave:.8,sleep:1};
 const lifting=.75,listening=.3;
 const folk=new Map();
 function prepare(person){
  // Night before the day and morning after it, so no turn is cut at midnight.
  // A part that is not written yet repeats midday.
  const track=[];
  for(let k=-1;k<=parts.length;k++){
   const own=person.day[parts[(k+parts.length)%parts.length]]||person.day.midday;
   for(const [t,x,y,activity,facing,mate] of own)track.push({t:t+k*length,x,y,activity,facing,with:mate||null})
  }
  let last=0;
  track.forEach((a,i)=>{
   const b=track[i+1]||a;
   a.span=b.t-a.t;a.dx=b.x-a.x;a.dy=b.y-a.y;
   a.moving=!!(a.dx||a.dy);
   if(a.moving)a.facing=Math.atan2(a.dx,-a.dy);
   // Unwind the angle, so a turn always goes the short way round.
   last=a.facing=last+Math.atan2(Math.sin(a.facing-last),Math.cos(a.facing-last));
   a.focus=a.activity==='carry'&&!a.moving?lifting:a.activity==='stand'&&a.with?listening:focus[a.activity]??focus.stand
  });
  return {...person,track}
 }
 function load(data){
  for(const [id,p] of folk)if(p.district===data.district)folk.delete(id);
  for(const p of data.people)folk.set(p.id,{...prepare(p),district:data.district});
  return data.people.map(p=>p.id)
 }
 const second=minute=>((minute*60)%day+day)%day;
 function find(track,t){
  let lo=0,hi=track.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;if(track[m].t<=t)lo=m;else hi=m-1}
  return lo
 }
 // The average of a value over the half second around t.
 function smooth(track,i,t,key){
  const from=t-ease/2,to=t+ease/2;
  let sum=0;
  while(track[i].t>from)i--;
  for(;i<track.length&&track[i].t<to;i++){
   const a=track[i];
   sum+=a[key]*(Math.min(to,a.t+a.span)-Math.max(from,a.t))
  }
  return sum/ease
 }
 function at(id,minute){
  const p=folk.get(id);
  if(!p)return null;
  const t=second(minute),i=find(p.track,t),a=p.track[i],f=a.moving?(t-a.t)/a.span:0;
  const turn=smooth(p.track,i,t,'facing');
  return {x:a.x+a.dx*f,y:a.y+a.dy*f,facing:turn-TAU*Math.round(turn/TAU),moving:a.moving,activity:a.activity,with:a.with}
 }
 // Where they should be a few seconds from now. To send someone back to
 // their errand, walk them to the place they will have reached by then.
 const later=(id,minute,seconds)=>at(id,minute+seconds/60);
 // 0 is watchful and 1 is lost to the world. Over a half is a chance.
 function distracted(id,minute){
  const p=folk.get(id);
  if(!p)return 0;
  const t=second(minute);
  return Math.min(1,Math.max(0,smooth(p.track,find(p.track,t),t,'focus')))
 }
 const people=district=>[...folk.values()].filter(p=>!district||p.district===district).map(({track,day,...who})=>who);
 return {load,at,later,distracted,people}
})();
if(typeof module!=='undefined')module.exports=Errands;
