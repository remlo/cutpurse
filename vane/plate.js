'use strict';
// Vane House, the drawing. The plan is recorded once as marks, then printed on
// small sheets at the density of the screen. Lines stay sharp at every zoom.
(Vane=>{
 const {tau,dist}=Vane,ink='#191b1c',ivory='#eee9db',gold='#f1cf80';
 const world={x:-600,y:-600,w:2800,h:3200},sheetSize=512,rough=.5;
 // Steps of about a quarter, so a sheet is only ever reduced a little.
 const levels=Array.from({length:17},(_,i)=>rough*2**(i/3));
 const level=density=>levels.find(l=>l>=density-1e-6)||levels.at(-1);
 const furniture=['quay-oak','well','barrel','rope-coil','crate','handcart'],figures=['cutpurse','watch','worker','tailor','gentry'];

 // Everything below draws on c. That is a real canvas or the recorder.
 let c=null,seed=1;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function rect(x,y,w,h,f,b,t=1){if(f){c.fillStyle=f;c.fillRect(x,y,w,h)}if(b){c.lineWidth=t;c.strokeStyle=b;c.strokeRect(x,y,w,h)}}
 function disc(x,y,r,f,b,t=1){c.beginPath();c.arc(x,y,r,0,tau);if(f){c.fillStyle=f;c.fill()}if(b){c.lineWidth=t;c.strokeStyle=b;c.stroke()}}
 function line(x,y,u,v,b=ink,t=1){c.strokeStyle=b;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function local(x,y,a,fn){c.save();c.translate(x,y);c.rotate(a);fn();c.restore()}
 function text(str,x,y,color=ivory,size=15){c.font='bold '+size+'px Georgia,serif';c.textAlign='center';c.fillStyle=color;c.fillText(str,x,y)}
 function image(id,x,y,w,a=0){local(x,y,a,()=>c.drawImage(id,-w/2,-w/2,w,w))}
 function hatch(x,y,w,h,step=6,color='#151718aa'){for(let j=0;j<w+h;j+=step)line(x+Math.max(j-h,0),y+Math.min(j,h),x+Math.min(w,j),y+Math.max(0,j-w),color,1.7)}

 // Stands in for a canvas and keeps each mark with the area it covers.
 function recorder(){
  const marks=[],saved=[];
  let m=[1,0,0,1,0,0],steps=[],box=null;
  const edge=(b,x,y,r)=>{
   const X=m[0]*x+m[2]*y+m[4],Y=m[1]*x+m[3]*y+m[5];
   b[0]=Math.min(b[0],X-r);b[1]=Math.min(b[1],Y-r);b[2]=Math.max(b[2],X+r);b[3]=Math.max(b[3],Y+r)
  },empty=()=>[Infinity,Infinity,-Infinity,-Infinity];
  const area=(x,y,w,h,r=0)=>{const b=empty();for(const u of [x,x+w])for(const v of [y,y+h])edge(b,u,v,r);return b};
  const pad=(b,r)=>[b[0]-r,b[1]-r,b[2]+r,b[3]+r];
  const r={marks,fillStyle:'',strokeStyle:'',lineWidth:1,font:'',textAlign:'',
   save(){saved.push(m)},restore(){m=saved.pop()},
   translate(x,y){m=[m[0],m[1],m[2],m[3],m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]},
   rotate(a){const p=Math.cos(a),q=Math.sin(a);m=[m[0]*p+m[2]*q,m[1]*p+m[3]*q,m[2]*p-m[0]*q,m[3]*p-m[1]*q,m[4],m[5]]},
   beginPath(){steps=[];box=empty()},
   moveTo(x,y){steps.push(['moveTo',x,y]);edge(box,x,y,0)},lineTo(x,y){steps.push(['lineTo',x,y]);edge(box,x,y,0)},
   arc(x,y,q,from,to){steps.push(['arc',x,y,q,from,to]);edge(box,x,y,q)},
   bezierCurveTo(...p){steps.push(['bezierCurveTo',...p]);for(let i=0;i<6;i+=2)edge(box,p[i],p[i+1],0)},
   fill(){marks.push({m,kind:'fill',color:r.fillStyle,steps,box})},
   stroke(){marks.push({m,kind:'stroke',color:r.strokeStyle,width:r.lineWidth,steps,box:pad(box,r.lineWidth)})},
   fillRect(x,y,w,h){marks.push({m,kind:'fillRect',color:r.fillStyle,at:[x,y,w,h],box:area(x,y,w,h)})},
   strokeRect(x,y,w,h){marks.push({m,kind:'strokeRect',color:r.strokeStyle,width:r.lineWidth,at:[x,y,w,h],box:area(x,y,w,h,r.lineWidth)})},
   fillText(str,x,y){marks.push({m,kind:'text',color:r.fillStyle,font:r.font,str,at:[x,y],box:area(x-160,y-30,320,45)})},
   drawImage(id,x,y,w,h){marks.push({m,kind:'image',id,at:[x,y,w,h],box:area(x,y,w,h)})}
  };
  return r
 }
 // Print the marks that touch one area. k is canvas pixels for one step in the house.
 function print(ctx,marks,left,top,right,bottom,k,art){
  let last=null;
  for(const a of marks){
   const b=a.box;if(b[0]>right||b[2]<left||b[1]>bottom||b[3]<top)continue;
   if(a.m!==last){const m=last=a.m;ctx.setTransform(k*m[0],k*m[1],k*m[2],k*m[3],k*(m[4]-left),k*(m[5]-top))}
   if(a.kind==='image'){ctx.drawImage(art[a.id],...a.at);continue}
   const stroke=a.kind==='stroke'||a.kind==='strokeRect';
   if(stroke){ctx.strokeStyle=a.color;ctx.lineWidth=a.width}else ctx.fillStyle=a.color;
   if(a.steps){ctx.beginPath();for(const [f,...p] of a.steps)ctx[f](...p);ctx[a.kind]()}
   else if(a.kind==='text'){ctx.font=a.font;ctx.textAlign='center';ctx.fillText(a.str,...a.at)}
   else ctx[a.kind](...a.at)
  }
 }

 function rug(x,y,w,h){
  rect(x,y,w,h,'#66403b',ink,3);rect(x+6,y+6,w-12,h-12,null,'#dbc298',3);
  rect(x+13,y+13,w-26,h-26,null,'#c49572',1.5);
  const vert=h>w;
  for(let i=44;i<Math.max(w,h)-29;i+=59)local(vert?x+w/2:x+i,vert?y+i:y+h/2,.785,()=>{
   rect(-18,-18,36,36,'#463334','#d0ac83',2);rect(-10,-10,20,20,'#bf9672',ink);disc(0,0,5,ink)
  });
  for(let i=0;i<(vert?w:h);i+=5)if(vert)line(x+i,y,x+i,y-6,ink,2);else line(x,y+i,x-6,y+i,ink,2)
 }
 function crest(x,y,r){
  disc(x,y,r,'#b3b2ab',ink,4);disc(x,y,r-6,null,ink,2);
  for(let i=0;i<32;i++)local(x,y,i*tau/32,()=>{line(0,r-5,0,r*.76,ink,2);if(i%2)disc(5,r*.86,2,ink)});
  disc(x,y,r*.76,ink,ink,2);disc(x,y,r*.69,null,ivory,2);
  for(let i=0;i<8;i++)local(x,y,i*tau/8,()=>{c.beginPath();c.moveTo(-7,9);c.lineTo(0,r*(i%2?.44:.69));c.lineTo(7,9);c.fillStyle=ivory;c.fill()});
  disc(x,y,r*.17,'#ac8b55',ivory,2)
 }
 function garden(x,y,w,h){
  rect(x-4,y-4,w+8,h+8,'#74746b',ink,3);rect(x,y,w,h,'#293132',ivory,1);
  for(let i=0;i<w*h/70;i++){
   const u=x+8+rand()*(w-16),v=y+8+rand()*(h-16);
   disc(u,v,3+rand()*6,['#3d4440','#697167','#858b7d','#212927'][i%4],ink,1);
   line(u-3,v,u+3,v-4,'#bec3af');
   if(i%15===0)disc(u,v,3,ivory,ink)
  }
 }
 function furnish({x,y,w,h,kind}){
  const u=x+w/2,v=y+h/2;
  hatch(x+6,y+10,w+6,h+9,5);
  if(kind==='wall'||kind==='grate'){
   rect(x,y,w,h,'#242629',ink,3);rect(x+4,y+4,w-8,h-8,null,'#acaa9f',2);
   hatch(x+8,y+8,w-16,h-16,7,'#767774');
   for(let i=0;i<Math.max(w,h)-22;i+=55)if(w>h)line(x+i,y+4,x+i,y+h-4,ink,3);else line(x+4,y+i,x+w-4,y+i,ink,3);
   if(kind==='grate')for(let i=5;i<w;i+=10)line(x+i,y,x+i,y+h,'#b7ad96',3)
  }
  else if(kind==='pillar'||kind==='seal'){rect(x,y,w,h,ivory,ink,3);rect(x+5,y+5,w-10,h-10,null,ink,2);crest(u,v,w*.41)}
  else if(kind==='tree'){disc(u+17,v+14,62,'#13182088');image('quay-oak',u,v,163)}
  else if(kind==='well'){crest(u,v,111);image('well',u,v,166)}
  else if(kind==='cart')image('handcart',u,v,182);
  else if(kind==='cargo'){image('crate',x+26,y+28,68);image('barrel',x+w-18,y+21,59);image('rope-coil',u,y+h-19,66)}
  else if(kind==='hedge')garden(x,y,w,h);
  else if(kind==='books')local(u,v,w<h?Math.PI/2:0,()=>{
   const l=Math.max(w,h);
   rect(-l/2,-22,l,44,'#332d26',ink,3);
   for(let i=-l/2+4;i<l/2-8;i+=8){const t=22+rand()*14;rect(i,18-t,7,t,['#e8ddc3','#997b61','#3d4442','#a4a197'][Math.floor(rand()*4)],ink,1.5);line(i,10,i+6,10,ink,2)}
   line(-l/2,19,l/2,19,'#e4ceb1',2)
  });
  else if(kind==='table'||kind==='desk'){
   rect(x,y,w,h,'#846b51',ink,4);rect(x+5,y+5,w-10,h-10,null,ivory,2);
   for(let i=10;i<h;i+=8)line(x+7,y+i,x+w-7,y+i,'#33241d99');
   if(kind==='table'){
    rect(u-27,y,54,h,'#773d34',ink,2);
    for(const dx of [-65,65])for(const dy of [-18,18]){disc(u+dx,v+dy,15,ivory,ink,2);disc(u+dx,v+dy,10,null,ink);line(u+dx-21,v+dy-10,u+dx-21,v+dy+11,ink,3)}
    disc(u,v,18,'#383131',gold,2);for(let i=0;i<9;i++)disc(u-10+rand()*20,v-10+rand()*20,5,i%2?ivory:'#996252',ink)
   }else{
    local(u-31,v,-.22,()=>{rect(-17,-21,34,42,ivory,ink);for(let i=-12;i<14;i+=4)line(-12,i,10-rand()*8,i,ink);disc(8,12,5,'#842e28')});
    disc(u+43,v+8,9,ink,ivory,2);line(u+43,v+7,u+55,v-17,ivory,4)
   }
  }
 }
 function waterfront(){
  seed=207;
  rect(world.x,world.y,world.w,world.h,'#292f35');
  for(let i=0;i<8800;i++){
   const x=rand()*2800-600,y=rand()*3200-600;
   line(x,y,x+rand()*49,y+rand()*6,rand()<.5?'#b5c6cc52':'#070e1699',rand()*2+1)
  }
  for(let k=0;k<2;k++)for(let i=0;i<9;i++){
   const x=k?1600:-406,y=i*288-425;
   rect(x,y,406,278,'#242326',ink,6);
   for(let j=0;j<400;j+=21)for(let t=0;t<260;t+=34)rect(x+j,y+t,21,34,null,'#636365',1);
   for(const a of [0,406])for(const b of [0,278])line(x+a,y+b,x+100+a/2,y+139,ink,8);
   line(x+96,y+139,x+310,y+139,'#777470',6);
   for(const a of [63,321]){rect(x+a,y+66,39,38,'#6d6a68',ink,4);rect(x+a+6,y+72,27,26,ink)}
  }
  for(let i=0;i<18;i++){
   const x=i*94-40;
   rect(x,-437,94,437,'#28282b',ink,4);hatch(x,-437,94,437,7,'#747573');
   rect(x+17,-135,60,78,'#545154',ink,4);rect(x+26,-121,42,56,'#c3ab7b',ink,3);
   for(let j=0;j<3;j++)line(x+28,-108+j*17,x+66,-108+j*17,ink,4);
   line(x+47,-121,x+47,-65,ink,3)
  }
  for(const [x,y,w,h] of [[-300,2000,2200,100],[718,2100,164,390],[195,2100,120,290],[1275,2100,120,290]]){
   for(let i=0;i<h;i+=19)for(let j=0;j<w;j+=169){
    const l=Math.min(168,w-j);
    rect(x+j,y+i,l,19,rand()<.5?'#9e988a':'#898579',ink,2);
    for(let k=0;k<12;k++){const u=rand()*.68*l,v=rand()*14;line(x+j+u,y+i+v,x+j+u+l*.3,y+i+v+2,'#474239')}
    for(const k of [6,l-6])disc(x+j+k,y+i+9,2,ink)
   }
   for(let i=0;i<w;i+=158)for(let j=0;j<h;j+=110){disc(x+i,y+j,12,ink,ivory,2);disc(x+i,y+j,6,'#ada99d')}
  }
  for(const [x,y,a] of [[626,2276,.08],[958,2332,-.08],[386,2242,-.12],[1198,2230,.03]])local(x,y,a,()=>{
   c.beginPath();c.moveTo(0,-142);c.bezierCurveTo(-76,-71,-61,84,-35,126);c.lineTo(35,126);c.bezierCurveTo(61,84,76,-71,0,-142);c.fillStyle='#393a38';c.fill();c.strokeStyle=ink;c.lineWidth=12;c.stroke();c.lineWidth=3;c.strokeStyle=ivory;c.stroke();
   for(let j=-88;j<=105;j+=34){const w=Math.min(46,36+j*.12);rect(-w,j,w*2,11,'#ada99d',ink,3)}
   image('rope-coil',0,-36,69);image('barrel',0,67,57)
  });
  for(const x of [573,678,1020,1070])image(x===573?'handcart':'crate',x,2046,x===573?157:73);
  rect(world.x,world.y,world.w,world.h,'#060d1988')
 }
 function estate(house){
  seed=72;
  rect(0,0,1600,2000,'#8c8c87');
  for(let y=0;y<1000;y+=21)for(let x=-(y%2)*54;x<1600;x+=126){
   rect(x,y,125,20,['#c1bbb0','#bcb7ab','#aaa59a','#bbb2a2'][Math.floor(rand()*4)],'#544c46');
   for(let i=0;i<7;i++){const k=x+rand()*85,j=y+rand()*19;line(k,j,k+rand()*39,j+rand()*2,'#241e1944')}
   disc(x+5,y+10,1.3,ink)
  }
  for(let y=1000;y<2000;y+=25)for(let x=-(y%2)*22;x<1600;x+=47)local(x,y,(rand()-.5)*.05,()=>{
   const h=22+rand()*3;rect(0,0,46,h,['#c9c8c0','#b3b4b0','#d1cfc5','#bfbfb8'][Math.floor(rand()*4)],'#545557',1);
   line(1,1,44,1,ivory,2);line(2,3,2,17,ink,1.4);hatch(2,h-4,15,4,4);
   for(let k=0;k<7;k++)disc(2+rand()*39,3+rand()*16,rand()*1.4,'#23232499')
  });
  for(const l of house.carpets)rug(...l);
  for(const [x,y] of [[800,1470],[800,1006],[345,1006],[1255,1006]]){
   if(y===1470){
    for(const r of [156,162,184,190])disc(x,y,r,null,ink,3);
    for(let i=0;i<48;i++)local(x,y,i*tau/48,()=>line(0,162,0,184,ink,2))
   }else for(let i=0;i<5;i++)rect(x-76,y-22+i*16,152,16,'#c8c8bd',ink,2)
  }
  for(const r of house.walls)if(r.kind==='wall'){rect(r.x+13,r.y+18,r.w+16,r.h+22,'#1a1d2666');hatch(r.x+10,r.y+13,r.w+10,r.h+18,5)}
  for(const r of house.walls)furnish(r);
  for(const x of [186,523,1073,1410]){rect(x-49,993,98,33,'#e5d7b7',ink,4);for(let i=-44;i<=44;i+=11)line(x+i,993,x+i,1026,ink,3);line(x-47,1009,x+47,1009,ink,2)}
  for(const x of [700,900]){rect(x-29,1900,58,65,ink,ivory,3);crest(x,1931,23)}
  for(const x of [78,1522])for(const y of [1115,1340,1560,1770])image('quay-oak',x,y,178);
  for(let i=0;i<220;i++){
   const a=rand()*tau,x=(i%2?270:1330)+Math.cos(a)*rand()*265,y=1460+Math.sin(a)*rand()*402;
   local(x,y,a,()=>{line(-4,-2,4,2,'#242526aa',3);line(0,0,3,-2,'#565045')})
  }
  for(const [x,y,w,name] of [[800,1920,142,'SOUTH GATE'],[800,1007,136,'VANE HOUSE'],[347,1007,100,'SERVICE'],[1255,1007,100,house.ally==='senn'?'OPEN':'LOCKED']]){rect(x-w/2,y-13,w,26,ink,'#d7c9ab',2);text(name,x,y+5,ivory,14)}
  for(const [x,y,t] of [[320,53,'ARCHIVE'],[800,53,'GALLERY'],[1290,53,'STUDY']])text(t,x,y,ivory,18)
 }
 function record(house){
  const r=c=recorder();waterfront();estate(house);c=null;return r.marks
 }

 // The printed house: a rough print of everything, and sharp sheets for what is in view.
 function plate(house,art,canvas=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e}){
  const marks=record(house),sheets=new Map(),stamps=new Map(),shapes=new Map(),dark=canvas(sheetSize+2,sheetSize+2);
  const glow=l=>{if(!shapes.has(l))shapes.set(l,house.fan(l,0,tau,235,150));return shapes.get(l)};
  let wanted=[],settled=null,burning=-1,limit=48;
  // Night over the estate, with a hole and a warm tint where each lamp reaches.
  function night(ctx,left,top,right,bottom,k){
   ctx.setTransform(k,0,0,k,-k*left,-k*top);
   ctx.globalCompositeOperation='source-over';ctx.clearRect(left,top,right-left,bottom-top);
   const x=Math.max(0,left),y=Math.max(0,top),w=Math.min(1600,right)-x,h=Math.min(2000,bottom)-y;
   if(w<=0||h<=0)return false;
   ctx.fillStyle='rgba(8,15,27,.48)';ctx.fillRect(x,y,w,h);
   for(const l of house.lights)if(l.on&&l.x+235>left&&l.x-235<right&&l.y+235>top&&l.y-235<bottom)for(const cut of [true,false]){
    const g=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,235);
    if(cut){g.addColorStop(0,'#000');g.addColorStop(.45,'#000a');g.addColorStop(1,'#0000')}
    else{g.addColorStop(0,'#ffca6066');g.addColorStop(1,'#ffcc6400')}
    ctx.globalCompositeOperation=cut?'destination-out':'source-over';
    ctx.beginPath();ctx.moveTo(l.x,l.y);for(const p of glow(l))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fillStyle=g;ctx.fill()
   }
   ctx.globalCompositeOperation='source-over';return true
  }
  function sheet(e,left,top,k){
   const right=left+e.width/k,bottom=top+e.height/k,ctx=e.getContext('2d');
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,e.width,e.height);
   print(ctx,marks,left,top,right,bottom,k,art);
   if(night(dark.getContext('2d'),left,top,right,bottom,k)){ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(dark,0,0)}
  }
  const day=canvas(world.w*rough,world.h*rough),dusk=canvas(world.w*rough,world.h*rough);
  print(day.getContext('2d'),marks,world.x,world.y,world.x+world.w,world.y+world.h,rough,art);
  // Dousing a lamp reprints only the sheets it lit. They stay up until then.
  function relight(){
   const on=house.lights.filter(l=>l.on).length;if(on===burning)return;
   burning=on;night(dusk.getContext('2d'),world.x,world.y,world.x+world.w,world.y+world.h,rough);
   for(const s of sheets.values())if(house.lights.some(l=>l.on!==s.lit.includes(l)&&l.x+235>s.x&&l.x-235<s.x+s.size&&l.y+235>s.y&&l.y-235<s.y+s.size))s.stale=true
  }
  // Put the visible part of the house on ctx, which already maps house steps to pixels.
  function draw(ctx,left,top,right,bottom,density){
   relight();
   const now=level(density),size=sheetSize/now;
   for(const e of [day,dusk])ctx.drawImage(e,world.x,world.y,world.w,world.h);
   left=Math.max(left,world.x);top=Math.max(top,world.y);right=Math.min(right,world.x+world.w);bottom=Math.min(bottom,world.y+world.h);
   const view=[];
   for(let y=world.y+Math.floor((top-world.y)/size)*size;y<bottom;y+=size)for(let x=world.x+Math.floor((left-world.x)/size)*size;x<right;x+=size)
    view.push({id:now+'/'+Math.round((x-world.x)/size)+'/'+Math.round((y-world.y)/size),x,y,size,level:now});
   const put=s=>ctx.drawImage(s.e,s.x-1/s.level,s.y-1/s.level,(sheetSize+2)/s.level,(sheetSize+2)/s.level);
   wanted=view.filter(t=>!sheets.has(t.id)||sheets.get(t.id).stale);
   // While a new zoom prints, the last finished one shows through.
   if(!wanted.length)settled=now;
   else if(settled!==now)for(const s of sheets.values())if(s.level===settled&&s.x<right&&s.x+s.size>left&&s.y<bottom&&s.y+s.size>top)put(s);
   for(const t of view){
    const s=sheets.get(t.id);if(!s)continue;
    sheets.delete(t.id);sheets.set(t.id,s);put(s)
   }
   const far=t=>Math.hypot(t.x+size/2-(left+right)/2,t.y+size/2-(top+bottom)/2);
   wanted.sort((a,b)=>far(a)-far(b));limit=Math.max(48,view.length+12)
  }
  // Print a few missing sheets. Returns true when something new can be shown.
  function pump(ms=5,clock=()=>performance.now()){
   const start=clock();let any=false;
   while(wanted.length&&(!any||clock()-start<ms)){
    const t=wanted.shift(),old=sheets.get(t.id);let e=old?.e;
    while(!e&&sheets.size>=limit){const [id,s]=sheets.entries().next().value;sheets.delete(id);if(sheets.size<limit)e=s.e}
    e??=canvas(sheetSize+2,sheetSize+2);
    sheet(e,t.x-1/t.level,t.y-1/t.level,t.level);
    sheets.set(t.id,{...t,e,lit:house.lights.filter(l=>l.on)});any=true
   }
   return any
  }
  // Figures are stamped once for each size, never enlarged.
  function figure(ctx,id,x,y,w,a,density){
   const px=Math.ceil(w*level(density)),key=id+px;
   let e=stamps.get(key);
   if(!e){
    if(stamps.size>40)stamps.clear();
    e=canvas(px,px);e.getContext('2d').drawImage(art.figures,figures.indexOf(id)*360,0,360,360,0,0,px,px);stamps.set(key,e)
   }
   ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.drawImage(e,-w/2,-w/2,w,w);ctx.restore()
  }
  return {draw,pump,figure,marks,sheets,pending:()=>wanted.length}
 }
 Vane.plate=plate;Vane.level=level;Vane.pieces=[...furniture,'figures'];
 if(typeof module!=='undefined')module.exports=Vane
})(typeof module!=='undefined'?require('./vane.js'):Vane);
