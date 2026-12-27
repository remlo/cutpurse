'use strict';
// The short round Nell's merchant walks near Market Cross. It depends on the
// second alone, like errands.js, and ends exactly where it begins.
const Round=(()=>{
 const TAU=Math.PI*2,pace=23;                  // A stroll. The thief walks 97.
 const ease=.5;                                // He turns, and looks up, over half a second.
 const focus={stand:.15,walk:.1,haggle:.85,count:.9,wave:.8,lean:.2};
 // Around the east side of the well and back, never turning on his heel, so
 // whoever follows stays behind him. He starts right after counting his coins:
 // the first chance is eight seconds away, time enough to fall in behind him.
 // x, y, then what he does there: activity, seconds, facing.
 const plan=[
  [1244,866,['stand',.3,.86]],
  [1263,846,['stand',1.3,1.2]],                                         // A look at the crates of cloth.
  [1266,820],[1266,790],
  [1264,752,['stand',.5,.5],['haggle',3.2,.5],['stand',1.3,.3]],        // The price of a melon.
  [1261,728],
  [1248,708,['stand',1,0],['wave',2.9,-.2],['stand',1.4,-.6]],          // Someone he knows at the Exchange.
  [1226,706],[1213,720],
  [1218,744,['stand',1.2,2.7],['count',3.2,2.5],['stand',1.3,2.2]],     // His coins, beside the well.
  [1240,755],[1258,764],[1266,788],[1264,818],
  [1252,836,['stand',.7,-2.2],['haggle',3.2,-2],['stand',1.4,-1.8]],    // A word with the baker's boy.
  [1232,841],[1217,850],[1220,862],[1228,866],
  [1244,866,['stand',.8,1.1],['count',3.2,.86],['stand',.2,.86]]        // Once more, to be sure.
 ];
 const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const lap=[];
 let length=0;
 const add=(seconds,row)=>{lap.push({t:length,span:seconds,...row});length+=seconds};
 plan.forEach(([x,y,...stops],i)=>{
  for(const [activity,seconds,facing] of stops)add(seconds,{x,y,dx:0,dy:0,facing,activity,moving:false});
  const next=plan[i+1];
  if(!next)return;
  const dx=next[0]-x,dy=next[1]-y;
  add(Math.hypot(dx,dy)/pace,{x,y,dx,dy,facing:Math.atan2(dx,-dy),activity:'walk',moving:true})
 });
 // The lap before and the lap after, so nothing jumps where it closes.
 const track=[];
 let last=0;
 for(const lapse of [-length,0,length])for(const a of lap){
  last+=turn(a.facing-last);
  track.push({...a,t:a.t+lapse,facing:last,focus:focus[a.activity]})
 }
 // The average of a value over the half second around t.
 function smooth(t,key){
  const from=t-ease/2,to=t+ease/2;
  let sum=0;
  for(const a of track)if(a.t<to&&a.t+a.span>from)sum+=a[key]*(Math.min(to,a.t+a.span)-Math.max(from,a.t));
  return sum/ease
 }
 function at(seconds){
  const t=((seconds%length)+length)%length;
  let a=track[lap.length];
  for(let i=lap.length;i<lap.length*2&&track[i].t<=t;i++)a=track[i];
  const f=a.moving?(t-a.t)/a.span:0,facing=smooth(t,'facing');
  return {x:a.x+a.dx*f,y:a.y+a.dy*f,facing:facing-TAU*Math.round(facing/TAU),moving:a.moving,activity:a.activity,distracted:smooth(t,'focus')}
 }
 return {at,length,pace}
})();
if(typeof module!=='undefined')module.exports=Round;
