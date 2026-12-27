'use strict';
// What people do with their hands. Bodies and clothes come from people.svg,
// arms, props and turned faces from poses.svg. Forward is negative Y.
const Poses=(()=>{
 const TAU=Math.PI*2;
 const activities=['stand','walk','carry','haggle','count','sit','lean','wave','sleep'];
 const warnings=['glance','clutch','shout'];
 // Figures on people.svg that belong to each trade. The first is the default.
 const looks={worker:[1,2,3],merchant:[4,5,6],noble:[7,8],guard:[9]};
 const trades=Object.keys(looks);
 let cuts=null,people=[];
 const sprites=new Map();

 // --- Reading the sheets. Both are written by hand or script in one simple form.
 const attr=(s,k)=>s.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))?.[1];
 // Corners of a cut, so its small copy is no larger than it needs to be.
 function box(marks){
  let l=1e9,t=1e9,r=-1e9,b=-1e9;
  for(const {d,width} of marks)for(const [,run] of d.matchAll(/[MLQ]([^a-zA-Z]*)/g)){
   const n=run.match(/-?(?:\d+\.?\d*|\.\d+)/g).map(Number),w=(width||0)/2+.6;
   for(let i=0;i<n.length;i+=2){
    l=Math.min(l,n[i]-w);r=Math.max(r,n[i]+w);t=Math.min(t,n[i+1]-w);b=Math.max(b,n[i+1]+w)
   }
  }
  return [l,t,r-l,b-t]
 }
 function readCuts(text){
  for(const [,id,body] of text.matchAll(/<g id="([\w-]+)">((?:<path[^>]*>)+)<\/g>/g)){
   const marks=Array.from(body.matchAll(/<path([^>]*?)\/>/g),([,a])=>({
    d:attr(a,'d'),path:new Path2D(attr(a,'d')),fill:attr(a,'fill'),stroke:attr(a,'stroke'),width:+attr(a,'stroke-width')||0
   }));
   cuts.set(id,{id,marks,box:box(marks)})
  }
 }
 function matrix(text){
  let m=[1,0,0,1,0,0];
  for(const [,kind,args] of text.matchAll(/(scale|translate|rotate)\(([^)]+)\)/g)){
   const [a,b]=args.trim().split(/[\s,]+/).map(Number),t=a*Math.PI/180;
   const [p,q,r,s,x,y]=kind==='scale'?[a,0,0,b??a,0,0]:kind==='rotate'?[Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t),0,0]:[1,0,0,1,a,b||0];
   m=[m[0]*p+m[2]*q,m[1]*p+m[3]*q,m[0]*r+m[2]*s,m[1]*r+m[3]*s,m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]
  }
  return m
 }
 // Cuts that never move apart are joined, and painted or copied as one.
 function join(text){
  const all=Array.from(text.matchAll(/<use xlink:href="#([\w-]+)" transform="([^"]*)"\/>/g),([use,id,t])=>({use,cut:cuts.get(id),m:matrix(t)}));
  const id=all.map(u=>u.use).join('');
  if(!cuts.has(id)){
   let l=1e9,t=1e9,r=-1e9,b=-1e9;
   for(const {cut,m} of all){
    const [x,y,w,h]=cut.box;
    for(const [u,v] of [[x,y],[x+w,y],[x,y+h],[x+w,y+h]]){
     const px=m[0]*u+m[2]*v+m[4],py=m[1]*u+m[3]*v+m[5];
     l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py)
    }
   }
   cuts.set(id,{id,parts:all,box:[l,t,r-l,b-t]})
  }
  return cuts.get(id)
 }
 function read(peopleSheet,posesSheet){
  cuts=new Map();people=[];sprites.clear();
  readCuts(peopleSheet);readCuts(posesSheet);
  for(const part of peopleSheet.split('data-pose="').slice(1)){
   // Legs first, then the back, the arms, the shoulders and the head.
   const back=part.lastIndexOf('</g><use',part.indexOf('data-arm')),body=part.slice(back,part.indexOf('<g data-arm'));
   const arm=part.match(/<g data-arm="1"[^>]*>(.*?)<\/g>/)[1],rest=part.slice(part.indexOf('<g data-rock'));
   const end=rest.indexOf('</g>'),sleeve=arm.match(/#(linen|wool|black|fine)"/)[1];
   people[parseInt(part)]={
    body:join(body),arm:join(arm.replace(/<use xlink:href="#pike"[^>]*>/,'')),pike:arm.includes('#pike'),
    fore:cuts.get(sleeve),upper:cuts.get('upper-'+sleeve),glove:arm.includes('#glove')?'-glove':'',
    shoulders:join(rest.slice(0,end)),head:join(rest.slice(end,rest.indexOf('</g>',end+4)))
   }
  }
  if(people.length!==10)throw Error('Incomplete figure sheet')
 }
 let wait;
 function load(){
  return wait??=Promise.all(['people.svg','poses.svg'].map(async file=>{
   const res=await fetch(file);
   if(!res.ok)throw Error('Could not load '+file);
   return res.text()
  })).then(sheets=>read(...sheets)).catch(err=>{wait=null;throw err})
 }

 // --- Painting one cut. Small figures use a filtered copy that is only ever
 // reduced. From 1.8 screen pixels a unit the paths themselves are drawn.
 let c,density;
 const levelFor=d=>d<=.5?.625:d<=.92?1:d<=1.8?2:0;
 function marks(to,cut){
  if(cut.parts){
   for(const {cut:part,m} of cut.parts){to.save();to.transform(...m);marks(to,part);to.restore()}
   return
  }
  for(const m of cut.marks){
   if(m.fill!=='none'){to.fillStyle=m.fill;to.fill(m.path)}
   if(m.stroke){to.lineWidth=m.width;to.strokeStyle=m.stroke;to.stroke(m.path)}
  }
 }
 function sprite(cut,level){
  const key=level+cut.id;
  let s=sprites.get(key);
  if(s)return s;
  const [x,y,w,h]=cut.box,sheet=k=>{
   const el=document.createElement('canvas');
   el.width=Math.ceil(w*k);el.height=Math.ceil(h*k);return el
  };
  s=sheet(2);
  const p=s.getContext('2d');
  p.setTransform(s.width/w,0,0,s.height/h,-x*s.width/w,-y*s.height/h);
  p.lineJoin=p.lineCap='round';marks(p,cut);
  if(level<2){
   const icon=sheet(level),q=icon.getContext('2d');
   q.imageSmoothingQuality='high';q.drawImage(s,0,0,icon.width,icon.height);s=icon
  }
  sprites.set(key,s);return s
 }
 // grown: how much larger than on the sheet the cut is drawn.
 function stamp(cut,grown=1){
  const level=levelFor(density*grown);
  if(level)c.drawImage(sprite(cut,level),...cut.box);
  else marks(c,cut)
 }
 function put(cut,x,y,turn=0,sx=1,sy=1){
  c.save();c.translate(x,y);
  if(turn)c.rotate(turn);
  if(sx!==1||sy!==1)c.scale(sx,sy);
  stamp(cut,Math.max(1,Math.abs(sx),Math.abs(sy)));c.restore()
 }
 function props(list){
  if(list)for(const [name,...at] of list)put(cuts.get(name),...at)
 }

 // --- Arms. A hand goes to a point and the elbow finds its own place.
 const UP=19,FORE=23,SHOULDER=22;
 function reach(side,torso,[hx,hy,,bend=1]){
  const [tx,ty,tr]=torso,cos=Math.cos(tr),sin=Math.sin(tr);
  const x=tx+cos*side*SHOULDER,y=ty+sin*side*SHOULDER;
  let dx=hx-x,dy=hy-y,d=Math.hypot(dx,dy)||1;
  const far=Math.min(UP+FORE-.4,Math.max(FORE-UP+2,d));
  dx/=d;dy/=d;
  const a=Math.acos((UP*UP+far*far-FORE*FORE)/(2*UP*far))*side*bend;
  const ex=x+UP*(dx*Math.cos(a)-dy*Math.sin(a)),ey=y+UP*(dx*Math.sin(a)+dy*Math.cos(a));
  const wx=x+dx*far,wy=y+dy*far;
  return {side,x,y,ex,ey,up:Math.atan2(ex-x,y-ey),fore:Math.atan2(wx-ex,ey-wy)}
 }
 function sleeve(who,a){
  put(who.upper,a.x,a.y,a.up,-a.side,1);
  c.save();c.translate(a.ex,a.ey);c.rotate(a.fore);c.scale(-a.side,1);c.translate(0,-14);stamp(who.fore);c.restore()
 }
 function hand(who,a,name){
  c.save();c.translate(a.ex,a.ey);c.rotate(a.fore);c.scale(-a.side,1);c.translate(0,-14.5);
  stamp(cuts.get(name+who.glove));c.restore()
 }

 // --- Poses. Each takes the turn of its loop and says where things are.
 // at: whole figure  torso: chest and shoulders  head: with an optional face
 // left/right: hand x, y, shape, elbow side  under/lap/over: props by height
 // feet: x, y, turn, or a stride  pike: where a guard leaves the pike
 // sling: how a guard's pike lies across the back when it is not in hand
 const swing=(s,r)=>({stride:s,lift:r,swing:true,torso:[0,0,s*.087],head:[0,Math.abs(s)*.85,0]});
 const wave=(p,n=1,at=0)=>Math.sin((p*n+at)*TAU);
 // Rest, move, rest, move back. Hands that work do not drift like clockwork.
 const ease=t=>t*t*(3-2*t);
 const shift=p=>p<.5?ease(Math.min(1,Math.max(0,(p-.12)/.26))):1-ease(Math.min(1,Math.max(0,(p-.62)/.26)));
 const poses={
  stand:p=>({...swing(0,0),torso:[0,0,wave(p)*.025],head:[0,0,wave(p)*.16]}),
  walk:p=>swing(wave(p),wave(p,1,.25)),
  // A crate in both arms, held high, with the weight thrown back.
  carry:p=>{
   const s=wave(p),y=-35+Math.abs(s)*1.2;
   return {stride:s*.75,lift:wave(p,1,.25),torso:[0,3,s*.05],head:[0,5,s*.03],
    left:[-29,y+4,'grip'],right:[29,y+4,'grip'],lap:[['crate',0,y,s*.035]]}
  },
  // Goods in one hand, the other open and arguing.
  haggle:p=>{
   const a=wave(p),b=wave(p,2);
   return {feet:[[-13,6,-.3],[12,-6,.2]],torso:[0,-2,-.12+a*.1],head:[-1,-6,.12+b*.1],
    left:[-24+a*2,-37-a*4,'grip'],right:[39+b*4,-23-b*7,'palm',.8],
    over:[['fish',-21+a*2,-47-a*4,-.95+a*.12,1.12,1.12]]}
  },
  // Coins go one by one from the purse to the pile, and the hand comes back empty.
  count:p=>{
   const t=shift(p),held=p<.5?Math.sin(t*Math.PI)*4:0,x=-17+39*(p<.5?t:1),y=-43+6*(p<.5?t:1);
   return {feet:[[-10,3,-.1],[10,3,.1]],torso:[0,2,0],head:[0,-4,(t-.5)*.3],
    left:[-29,-31,'grip'],right:[4+t*28,-27-held,'point',1.2],
    lap:[['board',0,-41,0,1.22,1.2],['coin',9,-51],['coin',22,-51],['coin',22,-37],['coin',x,y-held],['purse',-17,-43,-.35,.95,.95]]}
  },
  // Knees forward on a bench, hands on them.
  sit:p=>{
   const b=wave(p);
   return {under:[['bench',0,14]],knees:[[-12,-6,-.16],[12,-6,.16]],feet:[[-17,-27,-.14],[17,-27+b*1.5,.18+b*.05]],
    torso:[0,8,b*.02],head:[0,8+b*.6,b*.14],
    left:[-19,-21,'grip'],right:[19,-21,'grip'],pike:[52,4,.04]}
  },
  // An elbow on a barrel, one boot across the other.
  lean:p=>{
   const b=wave(p);
   return {at:[-5,4,0],under:[['barrel',43,-3]],feet:[[-6,-24,.5],[-21,-19,.12]],
    torso:[2,0,.3+b*.02],head:[7,-1,-.35+b*.17],
    left:[-19,15,'grip',1.1],right:[47,-14,'grip',-.6],pike:[-52,8,-.09]}
  },
  // One long arm up and an open hand going from side to side.
  wave:p=>{
   const b=wave(p,2);
   return {feet:[[-10,4,-.12],[11,-2,.12]],torso:[-2,0,-.22+b*.03],head:[-3,-1,.16+b*.05],
    left:[-32,17,'grip'],right:[42+b*11,-36-b*7,'palm',.5]}
  },
  // Flat on the back under a blanket with the hat over the face.
  sleep:p=>{
   const b=wave(p);
   return {under:[['sack',0,43,0,1.05,1]],feet:[[-11,-44,-.32],[11,-44,.32]],lying:true,torso:[0,24,0],head:[0,37,.1],
    cover:[['blanket',0,1,Math.PI,1.05+b*.02,.96+b*.012]],
    left:[-4,4+b,'grip'],right:[6,8+b,'grip'],pike:[52,6,.03]}
  },
  // Still walking, but the face is over the shoulder.
  glance:p=>{
   const b=wave(p);
   return {stride:.75,lift:.2,torso:[0,0,.55+b*.04],head:[6,9,2.62+b*.2],face:'face',
    left:[-12,-35,'grip'],right:[42,-6,'grip',1.4],sling:.2}
  },
  // Bent over the purse with both hands on it.
  clutch:p=>{
   const b=wave(p,2);
   return {feet:[[-7,8,.2],[8,8,-.2]],torso:[0,3,.1],head:[-1,-3,.3+b*.08],
    lap:[['purse',5,-36+b*.8,.2,1.5,1.5]],left:[-7,-32+b*.8,'clasp',1.3],right:[18,-30+b*.8,'clasp',1.3]}
  },
  // Head thrown up, one hand at the mouth, the other pointing.
  shout:p=>{
   const b=wave(p,2),out=k=>.75+Math.sin((p*2+k)%1*Math.PI)*.45;
   return {feet:[[-15,8,-.3],[14,-9,.2]],torso:[0,-1,-.3],head:[-2,-5,-.05+b*.05],face:'shouting',
    left:[-22,-30,'palm',1.3],right:[41,-31+b*2,'point',.3],
    over:[-.42,0,.42].map((a,i)=>['cry',-2+Math.sin(a)*40,-7-Math.cos(a)*40,a,1.35,out(i*.3)])}
  }
 };

 function feet(pose){
  for(const i of [0,1]){
   const side=i*2-1;
   if(pose.feet){
    const [x,y,turn]=pose.feet[i];
    if(!pose.knees&&!pose.lying)put(cuts.get('leg'),(x+side*9)/2,y/2,turn,-side,1);
    put(cuts.get('shoe'),x,y,turn,-side,1);continue
   }
   // The same step as an ordinary pedestrian.
   const step=pose.stride*side,raised=pose.lift*side,x=side*(9+1.3*raised),turn=side*.055+step*.04;
   put(cuts.get('leg'),x,-step*11,turn,-side,1);
   put(cuts.get('shoe'),x,4-step*22,turn,-side,.95+raised*.07)
  }
  if(pose.knees)pose.knees.forEach(([x,y,turn],i)=>put(cuts.get('thigh'),x,y,turn,1-2*i,1))
 }
 function pike(at){put(cuts.get('pike'),...at)}
 function figure(who,pose){
  const [tx,ty,tr]=pose.torso,arms=!pose.swing&&[reach(-1,pose.torso,pose.left),reach(1,pose.torso,pose.right)];
  if(pose.at){c.translate(pose.at[0],pose.at[1]);c.rotate(pose.at[2])}
  props(pose.under);
  if(who.pike&&pose.pike)pike(pose.pike);
  feet(pose);
  const upright=()=>{c.save();c.translate(tx,ty);c.rotate(tr)};
  if(pose.swing){c.save();c.translate(0,pose.head[1]);stamp(who.body);c.restore()}
  else{upright();stamp(who.body);c.restore()}
  props(pose.cover);
  if(pose.swing)for(const side of [-1,1]){
   const step=pose.stride*side,far=step*(who.pike&&side===1?4:13);
   c.save();c.translate(side*(27+Math.abs(far)*.09),far-1);c.rotate(step*.08);c.scale(-side,1);
   if(who.pike&&side===1)pike([-3,-11,5*Math.PI/180]);
   stamp(who.arm);c.restore()
  }else{
   for(const a of arms)sleeve(who,a);
   props(pose.lap);
   hand(who,arms[0],pose.left[2]);hand(who,arms[1],pose.right[2])
  }
  upright();stamp(who.shoulders);
  // Busy hands leave the pike slung across the back.
  if(who.pike&&!pose.swing&&!pose.pike){const a=pose.sling||-.95;pike([0,20,a])};
  c.restore();
  c.save();c.translate(pose.head[0],pose.head[1]);c.rotate(pose.head[2]);
  if(pose.face)stamp(cuts.get(pose.face));
  stamp(who.head);c.restore();
  props(pose.over)
 }

 // Paints at the origin of ctx. size is the width of the shoulders in the same
 // units as figureSize() in game.js, where 73 is the size on the sheet.
 // design picks one figure from people.svg, so a person keeps their clothes.
 function draw(ctx,{trade,activity,phase=0,facing=0,size=73,design}={}){
  if(!cuts)return false;
  const who=people[design]||people[(looks[trade]||looks.worker)[0]];
  const pose=(Object.hasOwn(poses,activity)?poses[activity]:poses.stand)(Number.isFinite(phase)?phase-Math.floor(phase):0);
  const scale=size/73;
  c=ctx;c.save();c.rotate(facing);c.scale(scale,scale);
  c.lineJoin=c.lineCap='round';
  const t=c.getTransform();
  density=Math.hypot(t.a,t.b);
  figure(who,pose);
  c.restore();return true
 }
 return {trades,activities,warnings,looks,load,read,draw,get ready(){return !!cuts}}
})();
if(typeof module!=='undefined')module.exports=Poses;
