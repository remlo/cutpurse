'use strict';
// Time of day, printed over the finished street. Every part of the day is one
// flat ink pulled over the woodcut. Lamplight is carved out of that ink with
// wedge cuts, so it stays sharp at every zoom and needs no gradients.
const Day=(()=>{
 const names=['morning','midday','evening','night'],LENGTH=3,DAY=LENGTH*names.length;
 // Minute, ink red, green, blue and strength, then how dark the street is.
 // Midday has no ink at all. The last row meets the first across midnight.
 const inks=[
  [0,102,112,122,.36,.52],[.9,206,216,224,.34,.08],[2,206,216,224,.34,.08],
  [3,206,216,224,0,0],[6,92,60,26,0,0],
  [7.2,92,60,26,.36,.4],[8.1,92,60,26,.36,.4],
  [9.3,5,8,19,.48,1],[11.4,5,8,19,.48,1],[12,102,112,122,.36,.52]
 ];
 // Market Cross. x and y are where the light starts. It opens over arc on both
 // sides of the heading to, from an edge as wide as the counter or awning.
 const lamps={
  market:[
   {name:'Exchange lantern west',x:1154,y:642,r:48,to:3.3,arc:1.55,wide:0},
   {name:'Exchange lantern east',x:1376,y:646,r:46,to:2.98,arc:1.55,wide:0},
   {name:'Well',x:1220,y:798,r:58,to:0,arc:Math.PI,wide:0},
   {name:'Greengrocer',x:1093,y:760,r:41,to:3.16,arc:.62,wide:54},
   {name:'Draper',x:1396,y:912,r:48,to:.03,arc:.62,wide:64},
   {name:'Baker',x:1116,y:926,r:46,to:-.1,arc:.62,wide:46},
   {name:'Rope row shop',x:1077,y:641,r:38,to:3.16,arc:.35,wide:50},
   {name:'Corner shop',x:1462,y:701,r:35,to:3.23,arc:.2,wide:40},
   {name:'Bridge shop',x:1488,y:867,r:45,to:3.25,arc:.62,wide:40},
   {name:'South shop west',x:1039,y:1073,r:46,to:3.1,arc:.62,wide:54},
   {name:'South shop east',x:1303,y:1051,r:44,to:3.21,arc:.62,wide:46}
  ]
 };
 // Dormer windows the artwork shows uncovered: x, y, degrees and scale.
 const windows={
  market:[
   [938.76,660.14,-5.57,.782],[929.44,1061.83,-7.57,.773],[1521.88,770.24,6.43,.672],
   [874.24,581.55,8.5,.626],[913.53,587.78,9.13,.626],[1126.32,1052.08,-1.66,.819],
   [1173.02,1050.45,-2.07,.819],[916.67,856.28,-6.66,.681],[955.23,851.54,-7.07,.681]
  ]
 };
 const AMBER=[255,206,122],FLAME='#ffe7a6',INK='#1b1d1e';
 const ease=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
 const clock=m=>Number.isFinite(m)?(m%DAY+DAY)%DAY:0;
 function tone(minutes){
  const m=clock(minutes);
  let i=1;while(inks[i][0]<m)i++;
  const a=inks[i-1],b=inks[i],t=ease((m-a[0])/(b[0]-a[0]));
  return {ink:[1,2,3].map(k=>mix(a[k],b[k],t)),strength:mix(a[4],b[4],t),dark:mix(a[5],b[5],t)}
 }
 function at(minutes){
  const m=clock(minutes),i=Math.floor(m/LENGTH);
  return {part:names[i],progress:m/LENGTH-i,dark:tone(m).dark}
 }
 // Lamps are lit one after another at dusk and put out one by one at dawn.
 function lit(minutes,n){
  const m=clock(minutes),turn=(n*7%12)/12;
  if(m<6)return 1-ease(Math.min(1,Math.max(0,(m+.5-turn*.5)/.9)));
  if(m>11.5)return 1-ease(Math.min(1,Math.max(0,(m-11.5-turn*.5)/.9)));
  return ease(Math.min(1,Math.max(0,(m-6.6-turn*.7)/.8)))
 }
 // One saw-edged cut for each lamp, as an engraver lets light run out.
 function carve(path,l,n){
  const full=l.arc>=Math.PI,rays=Math.max(7,Math.round((l.arc*l.r*1.8+l.wide)/8));
  const ax=Math.cos(l.to)*l.wide/2,ay=Math.sin(l.to)*l.wide/2;
  if(!full)path.moveTo(l.x-ax,l.y-ay);
  for(let i=full?1:0;i<=rays*2;i++){
   const u=i/rays-1,a=l.to+u*l.arc,grain=Math.abs(Math.sin(i*12.9+n*78.2)*43758.5)%1;
   const reach=l.r*(i%2?1-.18*grain:.8-.16*grain)*(full?1:1-.2*u*u);
   const x=l.x+ax*u+Math.sin(a)*reach,y=l.y+ay*u-Math.cos(a)*reach;
   if(full&&i===1)path.moveTo(x,y);else path.lineTo(x,y)
  }
  if(l.wide)path.lineTo(l.x+ax,l.y+ay);
  path.closePath()
 }
 let art=null;
 function cut(){
  const sheet=new Path2D(),all=Object.values(lamps).flat();
  sheet.rect(-9e3,-9e3,22e3,22e3);
  const pools=all.map((l,n)=>{
   const pool=new Path2D(),flame=new Path2D(),frame=new Path2D();
   carve(sheet,l,n);carve(pool,l,n);
   frame.arc(l.x,l.y,3.3,0,Math.PI*2);flame.arc(l.x,l.y,2.2,0,Math.PI*2);
   return {l,n,pool,flame,frame}
  });
  // The four panes between the bars of the drawn window.
  const panes=[[[-5.3,5.4],[-3.8,1.9],[-.7,.7],[-.7,5.4]],[[.7,.7],[3.8,1.9],[5.3,5.4],[.7,5.4]],
   [[-5.4,6.6],[-.7,6.6],[-.7,12.3],[-5.4,12.3]],[[.7,6.6],[5.4,6.6],[5.4,12.3],[.7,12.3]]];
  const rooms=Object.values(windows).flat().map(([x,y,turn,s],n)=>{
   const path=new Path2D(),c=Math.cos(turn*Math.PI/180)*s,d=Math.sin(turn*Math.PI/180)*s;
   for(const pane of panes){
    pane.forEach(([a,b],i)=>path[i?'lineTo':'moveTo'](x+a*c-b*d,y+a*d+b*c));path.closePath()
   }
   return {x,y,n:n+5,path}
  });
  return {sheet,pools,rooms}
 }
 // Paint after the street and its people, before signs and text. view is what
 // game.js draws with: x and y put the map's corner on the canvas, z is the
 // zoom, w and h the canvas size, all in CSS pixels.
 function paint(ctx,{x,y,z,w,h},minutes){
  const {ink,strength}=tone(minutes);
  if(strength<=0)return;
  const wash=a=>'rgba('+ink.map(Math.round)+','+a.toFixed(4)+')';
  const light=s=>'rgb('+AMBER.map(v=>Math.round(mix(255,v,s)))+')';
  const seen=(a,r)=>a.x*z+x>-r*z&&a.x*z+x<w+r*z&&a.y*z+y>-r*z&&a.y*z+y<h+r*z;
  art??=cut();
  let pools=art.pools.filter(p=>seen(p.l,p.l.r+p.l.wide/2));
  if(!pools.some(p=>lit(minutes,p.n)>0))pools=[];
  ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  ctx.fillStyle=wash(strength);
  if(!pools.length)ctx.fillRect(0,0,w,h);
  ctx.translate(x,y);ctx.scale(z,z);
  if(pools.length)ctx.fill(art.sheet,'evenodd');
  // The sheet leaves every lamp open, so one that is out gets its ink here.
  for(const p of pools){
   const s=lit(minutes,p.n);
   if(s<1){ctx.fillStyle=wash(strength*(1-s));ctx.fill(p.pool)}
   if(!s)continue;
   ctx.globalCompositeOperation='multiply';
   ctx.fillStyle=light(s);ctx.fill(p.pool);
   ctx.globalCompositeOperation='source-over'
  }
  for(const list of [pools,art.rooms])for(const p of list){
   const s=lit(minutes,p.n);
   if(!s||!seen(p.l||p,20))continue;
   ctx.globalAlpha=s;
   if(p.frame){ctx.fillStyle=INK;ctx.fill(p.frame)}
   ctx.fillStyle=FLAME;ctx.fill(p.path||p.flame)
  }
  ctx.restore()
 }
 return {at,paint,lamps,windows}
})();
if(typeof module!=='undefined')module.exports=Day;
