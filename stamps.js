'use strict';
// Small marks for the street, cut like the stalls and roofs: a body of ink, wedge
// cuts of bare paper in it and a paper gap round the edge. Pure drawing. x and y are
// the centre in CSS pixels, s is 1 for the size of a mark at zoom 1.8, angles are
// screen radians with 0 to the right, and facing is 0 to the north as in heist.js.
const Stamps=(()=>{
 const INK='#181a1b',PAPER='#f2f3f0',WARM='#e2cc95',TAU=Math.PI*2;
 const clamp=(v,a=0,b=1)=>v>a?v<b?v:b:a,mix=(a,b,t)=>a+(b-a)*t;
 // The same number always gives the same slip of the knife, so nothing shimmers.
 const slip=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return (v-Math.floor(v))*2-1};

 // Shapes are lists of closed loops of points. Curves become short straight cuts.
 function cut(d){
  const out=[],n=d.match(/[MLQZ]|-?\d*\.?\d+/g);let loop,op,i=0,p;
  while(i<n.length){
   if(/[MLQZ]/.test(n[i]))op=n[i++];
   if(op==='Z')continue;
   if(op==='Q'){
    const [a,b,x,y]=n.slice(i,i+=4).map(Number),far=Math.hypot(x-p[0],y-p[1]),k=far>9?6:far>4?4:3,[u,v]=p;
    for(let j=1;j<=k;j++){const t=j/k,q=1-t;loop.push([q*q*u+2*q*t*a+t*t*x,q*q*v+2*q*t*b+t*t*y])}
    p=[x,y]
   }else{
    p=[+n[i++],+n[i++]];
    if(op==='M'){loop=[];out.push(loop);op='L'}
    loop.push(p)
   }
  }
  return out
 }
 // One stroke of the gouge, from width a to width b.
 function wedge(x,y,u,v,a,b=0){
  const l=Math.hypot(u-x,v-y)||1,p=(y-v)/l/2,q=(u-x)/l/2,m=mix(a,b,.45)*1.12;
  const X=mix(x,u,.45),Y=mix(y,v,.45);
  return [[[x+p*a,y+q*a],[X+p*m,Y+q*m],[u+p*b,v+q*b],[u-p*b,v-q*b],[X-p*m,Y-q*m],[x-p*a,y-q*a]]]
 }
 // A curved stroke round x,y. wide(t) is its width along the way.
 function bow(x,y,r,from,to,wide,step=4){
  const n=Math.max(3,Math.ceil(Math.abs(to-from)*r/step)),a=[],b=[];
  for(let i=0;i<=n;i++){
   const t=i/n,q=mix(from,to,t),w=wide(t)/2,c=Math.cos(q),s=Math.sin(q);
   a.push([x+c*(r+w),y+s*(r+w)]);b.push([x+c*(r-w),y+s*(r-w)])
  }
  return [a.concat(b.reverse())]
 }
 const disc=(x,y,r,n=Math.max(8,Math.round(r*2.4)))=>[Array.from({length:n},(_,i)=>[x+Math.cos(i*TAU/n)*r,y+Math.sin(i*TAU/n)*r])];
 // Parallel cuts inside one loop, leaning like the shadows in the streets.
 function hatch(loop,step=2.4,width=1,lean=-Math.PI/4){
  const c=Math.cos(lean),s=Math.sin(lean),out=[],P=loop.map(([x,y])=>[x*c+y*s,y*c-x*s]);
  const ys=P.map(p=>p[1]),low=Math.min(...ys),high=Math.max(...ys);
  for(let y=low+step/2;y<high;y+=step){
   const xs=[];
   P.forEach(([a,b],i)=>{const [u,v]=P[(i+1)%P.length];if(b>y!==v>y)xs.push(a+(y-b)*(u-a)/(v-b))});
   xs.sort((a,b)=>a-b);
   for(let i=0;i+1<xs.length;i+=2)if(xs[i+1]-xs[i]>.8){
    const w=width*(1+slip(y*3.1+i)*.18);
    out.push(...wedge(xs[i]*c-y*s,xs[i]*s+y*c,xs[i+1]*c-y*s,xs[i+1]*s+y*c,w,w*.7))
   }
  }
  return out
 }
 const move=(list,x,y,s=1,a=0)=>{const c=Math.cos(a)*s,d=Math.sin(a)*s;return list.map(l=>l.map(([u,v])=>[x+u*c-v*d,y+u*d+v*c]))};
 const flip=list=>list.map(l=>l.map(([x,y])=>[-x,y]));
 // All loops run the same way round, so cuts may cross without opening holes.
 function press(lists,rough=.16){
  const path=new Path2D();let k=0;
  for(const loop of lists){
   let area=0;
   loop.forEach(([x,y],i)=>{const [u,v]=loop[(i+1)%loop.length];area+=x*v-u*y});
   const l=area<0?loop.slice().reverse():loop;
   l.forEach(([x,y],i)=>{k++;path[i?'lineTo':'moveTo'](x+slip(k)*rough,y+slip(k+.37)*rough)});
   path.closePath()
  }
  return path
 }
 // body gets the paper gap round it, and a cut line round that if asked. Then follow [color, ...loops] cuts.
 let stamps=0;
 function stamp({body,gap=1.8,line=0,shade,cuts=[],rough}){
  const layers=[],all=[...body,...shade||[]].flat(),X=all.map(p=>p[0]),Y=all.map(p=>p[1]),g=gap+line+.5;
  layers.id=++stamps;layers.box=[Math.min(...X)-g,Math.min(...Y)-g,Math.max(...X)+g,Math.max(...Y)+g];
  if(shade)layers.push([INK,press(shade)]);
  const p=press(body,rough);if(line)layers.push([INK,p,(gap+line)*2]);
  layers.push([PAPER,p,gap*2],[INK,p]);
  for(const [color,...loops] of cuts)if(loops.length)layers.push([color,press(loops,.1)]);
  return layers
 }
 const shapes=new Map();
 function get(key,make){
  let a=shapes.get(key);
  if(!a){
   if(shapes.size>420)shapes.delete(shapes.keys().next().value);
   shapes.set(key,a=make())
  }
  return a
 }
 function paint(c,layers){
  c.lineJoin='round';
  for(const [color,path,line] of layers){
   if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke(path)}
   c.fillStyle=color;c.fill(path)
  }
 }
 // Prints of the shapes at the exact size on screen. One is pulled the second time a
 // size comes up, so a zoom in progress draws from the shapes and leaves none behind.
 const prints=new Map();
 function pull(layers,size){
  const key=layers.id+'/'+size.toFixed(3);let a=prints.get(key);
  if(a===undefined){
   if(prints.size>150)prints.delete(prints.keys().next().value);
   prints.set(key,null);return null
  }
  if(!a){
   const [l,t,r,b]=layers.box.map(v=>v*size),e=document.createElement('canvas');
   a={e,x:Math.ceil(-l)+1,y:Math.ceil(-t)+1};
   e.width=a.x+Math.ceil(r)+1;e.height=a.y+Math.ceil(b)+1;
   // The street is a canvas in memory. A print beside it needs no trip to the graphics card.
   const p=e.getContext('2d',{willReadFrequently:true});
   p.setTransform(size,0,0,size,a.x,a.y);paint(p,layers);
   prints.set(key,a)
  }
  return a
 }
 function print(c,layers,x,y,s=1,turn=0,show=1){
  if(!(show>0))return;
  const m=!turn&&typeof document!=='undefined'&&c.getTransform?.(),a=m&&m.a>0&&m.a===m.d&&!m.b&&!m.c&&pull(layers,s*m.a);
  c.save();if(show<1)c.globalAlpha*=show;
  if(a){
   // Whole pixels keep the cuts sharp.
   c.setTransform(1,0,0,1,0,0);c.drawImage(a.e,Math.round(m.e+x*m.a)-a.x,Math.round(m.f+y*m.a)-a.y)
  }else{
   c.translate(x,y);if(turn)c.rotate(turn);if(s!==1)c.scale(s,s);paint(c,layers)
  }
  c.restore()
 }

 // An eye. w is half its width and open is 0..1.
 function eye(x,y,w,open,look=0){
  const h=w*mix(.2,.98,open),r=Math.min(w*.42,h*.62+.5);
  const lens=(w,a,b)=>cut('M'+-w+' .3Q'+-w*.45+' '+-a+' .2 '+-a+'Q'+w*.5+' '+-a+' '+w+' -.2Q'+w*.5+' '+b+' 0 '+b+'Q'+-w*.5+' '+b+' '+-w+' .3Z');
  return {
   body:move(lens(w+1.7,(h+2.2)*.74,(h+2.2)*.62),x,y),
   cuts:[[PAPER,...move(lens(w-.6,h*.6,h*.48),x,y)],[INK,...disc(x+look,y-.1,r,10)],[PAPER,...disc(x+look-r*.35,y-r*.4,Math.max(.55,r*.3),6)]]
  }
 }
 // Lashes fill from the middle outward, one cut at a time.
 const lashes=(n,x,y,rx,ry,long,wide,all=7)=>Array.from({length:n},(_,k)=>{
  const i=(k%2?-1:1)*Math.ceil(k/2),a=-Math.PI/2+i*2.5/(all-1);
  return wedge(x+Math.cos(a)*rx,y+Math.sin(a)*ry,x+Math.cos(a)*(rx+long),y+Math.sin(a)*(ry+long),wide,.5)[0]
 });
 const bang=s=>move(cut('M-2.1 -7.4L2.3 -7.8L1.05 2.1L-.95 2.2Z M-1.9 5.6L0 3.7L2 5.4L.2 7.5Z'),0,0,s);

 // --- round the thief and the target ---------------------------------------
 // Rounded size and the scale that brings it back, so zooming stays smooth.
 const fit=r=>Math.max(6,Math.round(r));
 function thief(c,x,y,r,facing=0){
  const q=fit(r);
  print(c,get('thief/'+q,()=>{
   const N=-Math.PI/2,side=k=>bow(0,0,q,N+k*2.45,N+k*.42,t=>.5+1.9*t,3);
   return stamp({gap:1.3,rough:.12,body:[...side(1),...side(-1),...cut('M0 '+(-q-5)+'L3.9 '+(-q+1.6)+'L0 '+(-q-.2)+'L-3.9 '+(-q+1.6)+'Z')]})
  }),x,y,r/q,facing)
 }
 function target(c,x,y,r){
  const q=fit(r);
  print(c,get('target/'+q,()=>stamp({gap:1.5,body:[0,1,2,3].flatMap(i=>{
   const a=TAU*(i+.5)/4;return bow(0,0,q+1.5,a-.5,a+.5,t=>.5+4.1*Math.sin(t*Math.PI)**.8,2.5)
  })})),x,y,r/q)
 }
 // A rope laid round the thief from the knot. It meets below as suspicion fills.
 const LAY=56;
 function ring(c,x,y,r,p=0,{hot=false,show=1,time=0,still=false}={}){
  if(!(show>0))return;
  const k=Math.round(clamp(p)*LAY),R=r+10-3*k/LAY,q=fit(R);
  if(hot){
   const beat=still?0:Math.round(Math.sin(time*7)*2)*.012;
   print(c,get('hot/'+q,()=>{
    const body=[],n=Math.round(q*.9);
    for(let i=0;i<n;i++){
     const a=TAU*(i+.5)/n-Math.PI/2,l=i%2?5:9,u=Math.cos(a),v=Math.sin(a);
     body.push(...wedge(u*(q+5+l),v*(q+5+l),u*(q+4.4),v*(q+4.4),3.3,.6))
    }
    return stamp({gap:1.1,body})
   }),x,y,R/q*(1+beat),0,show)
  }
  print(c,get('rope/'+q+'/'+k,()=>{
   const N=-Math.PI/2,right=Math.ceil(k/2)/LAY*TAU,left=Math.floor(k/2)/LAY*TAU,body=[],strands=[];
   for(let i=1;i<LAY;i+=2)if(i>=k/2&&LAY-i>k/2){
    const a=N+(i+.5)*TAU/LAY;
    body.push(...disc(Math.cos(a)*q,Math.sin(a)*q,.95,5))
   }
   if(k){
    body.push(...bow(0,0,q,N-left-.02,N+right+.02,()=>5.2,2.5));
    const n=Math.round(TAU*q/4.1);
    for(let i=0;i<n;i++){
     const d=(i+.5)/n*TAU,a=N+d;
     if(d>right-.03&&TAU-d>left-.03)continue;
     const u=a-.95/q,v=a+.95/q;
     strands.push(...wedge(Math.cos(u)*(q+1.75),Math.sin(u)*(q+1.75),Math.cos(v)*(q-1.75),Math.sin(v)*(q-1.75),2.1,1.5))
    }
   }
   // The knot, with its two loose ends.
   body.push(...move(cut('M-4.6 -2.8L-.4 -4.6L4.4 -3L4.8 2.8L.4 4.8L-4.5 3.2Z M.6 -3.4L5.2 -9.2L8 -7.4L3.8 -1.4Z M-.6 -3.4L-5.2 -8.8L-7.6 -6.8L-3.6 -1.4Z'),0,-q));
   strands.push(...wedge(-3,-q+.9,2.6,-q-2.3,1.7,1.2),...wedge(-1.6,-q+3,3.3,-q+.3,1.4,.9));
   return stamp({gap:1.3,body,cuts:[[PAPER,...strands]]})
  }),x,y,R/q,0,show)
 }
 // The kerb of a well, laid stone by stone. Calm work, so it is mostly paper.
 function wait(c,x,y,r,p=0){
  const q=fit(r),k=Math.round(clamp(p)*64);
  print(c,get('wait/'+q+'/'+k,()=>{
   const n=16,stones=[],N=-Math.PI/2;
   for(let i=0;i<n;i++){
    const part=clamp(k/4-i),a=N+(i+.09)*TAU/n;
    if(part>0)stones.push(...bow(0,0,q,a,a+TAU/n*.82*part,()=>3.9+slip(i)*.3,3))
   }
   // Two halves, because one closed band would fold over itself.
   return stamp({gap:1.2,body:[...bow(0,0,q,0,Math.PI+.02,()=>6.4,3),...bow(0,0,q,Math.PI,TAU+.02,()=>6.4,3)],cuts:[[PAPER,...stones]]})
  }),x,y,r/q)
 }

 // --- direction -------------------------------------------------------------
 // Ink, paper and ink again: nothing in the paving is edged twice, so the eye finds it.
 // show fades it in and out. From .6 up it is printed in full.
 function arrow(c,x,y,angle,s=1,{strong=false,show=1}={}){
  strong=!!strong;
  print(c,get('arrow'+strong,()=>stamp({gap:2.3,line:1.2,
   body:[...cut('M0 -11.4L8 7.4L0 3.4L-8 7.4Z'),...strong?[...wedge(-4,12.6,-1.7,7.6,3,1.6),...wedge(4,12.6,1.7,7.6,3,1.6)]:[]],
   cuts:[[PAPER,...wedge(1.6,-5.4,4.9,4.2,.6,1.7)]]
  })),x,y,s*(strong?1.2:1),angle+Math.PI/2,show/.6)
 }
 // An eye on a broad wedge that points out of the picture at the guard. The wedge
 // turns, the eye stays level. Bars close up behind it as the guard comes near.
 function edge(c,x,y,angle,s=1,p=0){
  const k=Math.round(clamp(p)*3),size=s*mix(.94,1.08,clamp(p));
  print(c,get('edge'+k,()=>stamp({gap:1.9,
   body:[...cut('M0 -18.5L8.6 -5.4L15.6 8.6L.4 9.6L-15.4 8.8L-8.4 -5.6Z'),
    ...Array.from({length:k},(_,i)=>wedge(-14.6+i*2.6,13.6+i*4.4,14.4-i*2.6,13.4+i*4.4,2.6,2.3)).flat()],
   cuts:[[PAPER,...wedge(1.2,-14.6,5.4,-7.6,.5,1.3)]]
  })),x,y,size,angle+Math.PI/2);
  print(c,get('edge eye',()=>{const e=eye(0,0,7.2,.78);return stamp({gap:.1,body:e.body,cuts:e.cuts})}),x,y,size)
 }

 // --- doors -----------------------------------------------------------------
 const spy=(y,w=7.2)=>{const e=eye(0,y,w,.9);return {body:[...e.body,...lashes(5,0,y,w*.72,w*.62,3.6,1.8,5)],cuts:e.cuts}};
 const boards=(w,h,y)=>[[INK,...wedge(-w,y-h,w,y+h,4.6,4.4),...wedge(-w,y+h,w,y-h,4.4,4.6)],[PAPER,...wedge(-w+.6,y-h+.4,w-.6,y+h-.4,2.6,2.4),...wedge(-w+.6,y+h-.4,w-.6,y-h+.4,2.4,2.6)]];
 function chest(c,x,y,s=1,{watched=false}={}){
  watched=!!watched;
  print(c,get('chest'+watched,()=>{
   const body=cut('M-14 -1.4L-13.6 -6.4Q-12.8 -11.6 -7.6 -12L7.8 -11.8Q12.8 -11.4 13.6 -6.2L14 -1.2L13 -.6L12.8 9.4L11 9.7L10.8 11.8L6.6 11.8L6.2 9.9L-6.2 10L-6.6 11.9L-10.8 11.7L-11 9.6L-12.9 9.4L-13 -.8Z');
   const e=watched?spy(-15):{body:[],cuts:[]};
   const iron=cut('M8.9 -11L8.6 -2.4L7.7 -2.4L7.9 -11.1Z M5.6 -11.2L5.4 -2.4L4.5 -2.4L4.7 -11.2Z M8.7 .8L8.6 9L7.7 9L7.8 .8Z M5.4 .8L5.4 9L4.5 9L4.5 .8Z');
   return stamp({body:[...body,...e.body],
    shade:hatch([[13,-8],[18.5,-2],[18.5,15.5],[-7,15.5],[-11,11],[13,11]],2.3,1.1),
    cuts:[[PAPER,...wedge(-13,-1,13,-1.1,1.1,1),...iron,...flip(iron),
     ...wedge(-3.6,-10,3.4,-9.8,1.1,.4),...wedge(-3.4,-7.4,2,-7.2,.5,1.1),...wedge(-12.4,-6.4,-9.8,-9.6,.7,1.1),...wedge(10,-9.4,12.4,-6,.9,.4),
     ...wedge(-11.8,3.2,-9.6,3,.5,.9),...wedge(-11.8,6.6,-9.8,6.6,.9,.5),...wedge(9.6,3.2,11.8,3,.9,.5),...wedge(9.8,6.4,11.8,6.6,.5,.9),...wedge(-3.6,8.4,3.6,8.2,.5,1)],
     [watched?PAPER:WARM,...cut('M-3.2 -3.8L3.3 -3.7L3.1 2.6L.1 5.4L-3.1 2.7Z')],
     [INK,...disc(0,-1.1,1.25,7),...wedge(0,-.6,0,3,1,1.6)],...e.cuts]})
  }),x,y,s)
 }
 function door(c,x,y,s=1,{watched=false}={}){
  watched=!!watched;
  print(c,get('door'+watched,()=>{
   const body=cut('M-11.4 12.8L-11.3 9.2L-10 8.8L-10 -3Q-9.6 -10.4 0 -15.4Q9.7 -10.4 10 -3L10 8.8L11.4 9.2L11.4 12.8Z');
   // Jambs, the wedge stones of the arch, its keystone and the step.
   const jamb=cut('M-9 8.6L-9 4.8L-6.5 4.9L-6.5 8.5Z M-9 3.8L-9 .4L-6.5 .4L-6.5 3.9Z M-9 -.6L-8.9 -3.6L-6.4 -2.9L-6.5 -.5Z M-8.7 -4.6L-7.2 -8L-5 -6.1L-6.1 -3.8Z M-6.5 -8.8L-3.6 -11.7L-2 -9L-4.3 -7Z');
   const stones=[...jamb,...flip(jamb),...cut('M-2.7 -12.2L0 -13.9L2.8 -12.2L1.3 -8.6L0 -8L-1.2 -8.6Z M-10.4 10.2L10.4 10.1L10.4 11.9L-10.4 11.9Z')];
   const e=watched?spy(-18.5):{body:[],cuts:[]};
   return stamp({body:[...body,...e.body],
    shade:hatch([[9,-9],[15.5,-2.5],[16.5,16.5],[-5,16.5],[-9,12.5],[11,12.5]],2.3,1.1),
    cuts:[[PAPER,...stones,...watched?[]:cut('M-4.9 8.6L-4.9 -2.6Q-4.2 -4.9 -1.6 -6.4L1.9 -3.6L1.9 8.6Z')],
     ...watched?boards(5.2,5.4,2.8):[[INK,...wedge(-2.7,-4.4,-2.7,8.4,.7,.9),...wedge(-.4,-4.6,-.5,8.4,.9,.6),...wedge(-4.9,-.8,-.9,-.6,1.3,.5),...wedge(-4.9,5.6,-.9,5.4,1.3,.5),...disc(.9,2.6,.8,6)]],
     ...e.cuts]})
  }),x,y,s)
 }

 // --- above a head ------------------------------------------------------------
 const burst=(n,a,b,turn=0)=>[Array.from({length:n*2},(_,i)=>{const r=(i%2?b:a)*(1+slip(i+n)*.07),q=turn+i*Math.PI/n-Math.PI/2;return [Math.cos(q)*r,Math.sin(q)*r]})];
 const notices={
  // People are open paper. Each lash is one more look over the shoulder.
  glance(p){
   const e=eye(0,0,8,mix(.35,.85,p),1.6);
   return stamp({body:[...e.body,...lashes(1+Math.round(p*4),0,0,6,5.4,4.2,1.7,5)],cuts:e.cuts})
  },
  // A purse with a hand shut over it.
  clutch:()=>stamp({
   body:cut('M-4 -12L.2 -10.2L3.2 -12.6L7.8 -11L5 -5.8Q12 -1 11.8 5.2Q11 11 1.8 11.2L-6 10.4L-15 10.8L-15.4 -1.6L-7.6 -2.6Q-5 -5 -1.4 -6Z'),
   cuts:[[PAPER,...cut('M-1.6 -10L.4 -8.3L3.2 -10.4L5.8 -9.6L4.2 -7L-.2 -7Z M-13.6 -.2L-7 -1.2L-4.4 .2L-4.6 8.6L-7 9L-13.6 9.2Z'),
    ...[[.9,3],[3.6,4.6],[6.3,4],[8.8,1.6]].flatMap(([y,x])=>[...wedge(-5.4,y+.2,x,y,2.1,2),...disc(x,y,1.05,7)]),...wedge(7.6,-2,10,4.4,.6,1.3)],
    [INK,...wedge(-11.6,.2,-11.4,9,.9,.7)]]}),
  shout:()=>stamp({body:burst(9,13.4,8.4,.2),cuts:[[PAPER,...burst(9,11,6.9,.2)],[INK,...bang(.92)]]}),
  // The watch is solid ink.
  search:()=>stamp({
   body:[...cut('M-3 -9.2L3 -9.2L6.4 -4.8L5.6 -3.6L5.6 6.6L7 8.4L6.8 10.6L-6.8 10.6L-7 8.4L-5.6 6.6L-5.6 -3.6L-6.4 -4.8Z'),...bow(0,-10.4,3.4,-Math.PI,0,()=>1.7,2),
    ...[-.55,0,.55].flatMap(a=>[1,-1].flatMap(n=>wedge(n*8.4*Math.cos(a),1.6+8.4*Math.sin(a),n*13*Math.cos(a),1.6+13*Math.sin(a),1.1,2.4)))],
   cuts:[[WARM,...cut('M-3.9 -3L-.7 -3L-.7 6.4L-3.9 6.4Z M.7 -3L3.9 -3L3.9 6.4L.7 6.4Z')],[PAPER,...wedge(-4,-5.6,3.6,-5.6,1,.5),...wedge(-5,8.8,5,8.7,.9,.5)]]}),
  chase:()=>stamp({gap:2,body:burst(8,14.8,9.4),cuts:[[PAPER,...bang(1.02)]]}),
  remember(p){
   const e=eye(0,1,8.6,.62);
   return stamp({body:[...e.body,...lashes(Math.round(p*7),0,0,8,7,4.6,2,7),...cut('M-10.6 -1L-6 -6.6L0 -8L6 -6.6L10.6 -1L6 6.4L0 7.8L-6 6.4Z')],cuts:e.cuts})
  },
  // Guards on their rounds. One has been told to look, the other shuts an eye.
  foe(){
   const e=eye(0,1.4,7.8,.74);
   return stamp({gap:1.6,body:[...e.body,...cut('M-10.6 -5.2L-9.4 -8L9 -4.8L10.8 -.8L4 -2.4L-4 -3.4Z')],cuts:e.cuts})
  },
  ally:()=>stamp({gap:1.6,body:[...bow(0,-7,10.4,.4,Math.PI-.4,t=>.8+2.8*Math.sin(t*Math.PI),2.5),...[-.8,-.28,.28,.8].flatMap(a=>wedge(Math.sin(a)*10.8,-7+Math.cos(a)*10.8,Math.sin(a)*15.8,-7+Math.cos(a)*15.8,2.1,.9))]}),
  witness(){
   const e=eye(0,1,10,1);
   return stamp({gap:2,body:[...e.body,...lashes(7,0,1,8.6,7.6,6,2.6,7),...move(lashes(5,0,0,8.4,6.8,4.6,2.2,5),0,1,1,Math.PI)],cuts:e.cuts})
  }
 };
 function notice(c,x,y,s,kind,p=1){
  if(!Object.hasOwn(notices,kind))return;
  const k=kind==='glance'||kind==='remember'?Math.round(clamp(p)*8)/8:1;
  print(c,get('notice/'+kind+k,()=>notices[kind](k)),x,y,s)
 }

 // --- jobs --------------------------------------------------------------------
 const signs={
  raven:()=>stamp({
   body:cut('M12.6 -5.4L7.8 -7.8Q5.8 -11 2 -10.2Q-1.8 -9.4 -3 -5Q-4.4 -1 -7.4 2.8L-13.6 10L-10 9.8L-9 11.6L-4.6 7.6Q-1.4 8.2 .6 7.4L.8 10L-1.8 11.4L6.2 11.4L3 9.6L3 6.6Q7.2 3.4 7.4 -2L7.2 -3.8Z'),
   cuts:[[PAPER,...disc(4.4,-7,1.05,6),...wedge(-1.8,-4.4,-8,5.4,.5,1.5),...wedge(.6,-3.6,-4.8,5.4,.5,1.5),...wedge(2.8,-2.4,-1.2,5.6,.4,1.3),...wedge(7.6,-6,10.8,-5.4,.9,.3),...wedge(-10.8,8.8,-7.8,5.4,.9,.3)]]}),
  book:()=>stamp({
   body:cut('M0 -6Q-6 -10 -12.8 -7.6L-13.2 7.6Q-6 5.6 0 9.6Q6 5.6 13.2 7.6L12.8 -7.6Q6 -10 0 -6Z'),
   cuts:[[PAPER,...cut('M-.9 -4.4Q-6 -7.8 -11.2 -6.2L-11.5 5.4Q-6 4 -.9 6.8Z M.9 -4.4Q6 -7.8 11.2 -6.2L11.5 5.4Q6 4 .9 6.8Z')],
    [INK,...[-3.4,-.6,2.2].flatMap(y=>[...wedge(-9.6,y-.7,-3,y+.7,1.2,.7),...wedge(3,y+.7,y===2.2?6.6:9.6,y-.6,.7,1.2)])]]}),
  key:()=>stamp({
   body:move([...disc(-7.2,0,5.8,12),...cut('M-2.4 -1.7L12.6 -1.5L12.8 6.4L9.4 6.6L9.2 3.6L7.8 3.7L7.6 5.6L4.6 5.6L4.6 1.6L-2.4 1.7Z M-2.6 -3L-.4 -3L-.4 3L-2.6 3Z')],0,0,1.05,-.62),
   cuts:[[PAPER,...move([...disc(-7.2,0,2.9,9),...wedge(1,-.6,11.6,-.6,.5,.9)],0,0,1.05,-.62)]]}),
  seal:()=>stamp({
   body:[Array.from({length:19},(_,i)=>{const r=10.6+slip(i*3)*.9,a=i*TAU/19;return [Math.cos(a)*r,Math.sin(a)*r-2]}),...cut('M-7 5L-1 7L-4.4 15L-6.4 12.2L-9.8 13Z M7 5L1 7L4.4 15L6.4 12.2L9.8 13Z')],
   cuts:[[PAPER,...bow(0,-2,8.2,.1,Math.PI-.1,()=>.8,2.4),...bow(0,-2,8.2,Math.PI+.1,TAU-.1,()=>.8,2.4),...cut('M-5.8 -5.6L-2.6 -3L0 -8L2.6 -3L5.8 -5.6L4.2 1L-4.2 1Z M-4 2.4L4 2.3L3.4 3.8L-3.4 3.8Z'),...wedge(-6.6,11,-4.6,7.4,.9,.5),...wedge(6.6,11,4.6,7.4,.9,.5)]]}),
  room:()=>stamp({
   body:cut('M-10.4 13L-10.4 9.6L-8.8 9.2L-8.8 -1.6L-12 -1L-10.2 -7L0 -15.2L10.4 -7L12.2 -1L8.8 -1.6L8.8 9.2L10.4 9.6L10.4 13Z'),
   shade:hatch([[10,-5],[15,0],[15,16.6],[-5,16.6],[-8,13],[10,13]],2.3,1.1),
   cuts:[[PAPER,...cut('M-10.2 -2.9L-9.2 -6.4L-.6 -13.2L-.6 -9.8Z'),...wedge(1,-12,9.4,-5,.5,1.3),...wedge(1.2,-9.4,9.8,-3.2,1.2,.5),...cut('M-9.2 10.7L9.2 10.6L9.2 12L-9.2 12Z')],
    [WARM,...cut('M-6.6 -.4L-.9 -4.6L-.9 1.6L-6.6 1.6Z M.9 -4.6L6.6 -.4L6.6 1.6L.9 1.6Z M-6.6 3.2L-.9 3.2L-.9 8.4L-6.6 8.4Z M.9 3.2L6.6 3.2L6.6 8.4L.9 8.4Z')],
    [INK,...cut('M3.8 3.9L5.2 5.8L5 8.6L2.6 8.6L2.4 5.8Z')]]}),
  stack(){
   const crate=(x,y,w,h,k)=>{const n=k%2?1:-1;return [[INK,...cut('M'+(x-w)+' '+(y-h)+'L'+(x+w)+' '+(y-h)+'L'+(x+w)+' '+(y+h)+'L'+(x-w)+' '+(y+h)+'Z')],
    [PAPER,...[-1,0,1].flatMap(i=>wedge(x-w+1.5,y+i*h*.6,x+w-1.5,y+i*h*.6+slip(k+i)*.3,h*.42,h*.38))],
    [INK,...wedge(x-n*(w-1.6),y-h+1.4,x+n*(w-1.6),y+h-1.4,2.6,2.4)],[PAPER,...wedge(x-n*(w-2.4),y-h+2.2,x+n*(w-2.4),y+h-2.2,.9,.7)]]};
   return stamp({body:cut('M-6.8 -11.6L6.4 -12L6.8 -.8L13.4 -.8L13.6 11.6L-13.6 11.6L-13.4 -.6L-6.6 -.6Z'),
    shade:hatch([[6,-7],[10,-3],[12,1],[18,4],[18,15.4],[-8,15.4],[-12,11],[6,11]],2.3,1.1),
    cuts:[...crate(0,-6.2,6,5,1),...crate(-6.9,5.4,6.1,5.4,2),...crate(6.9,5.4,6.1,5.4,3)]})
  },
  // Seen from the bottom step, with a dark way in at the top.
  stairs:()=>stamp({
   body:cut('M-13.4 12L-13 7.6L-11 7.4L-10.8 3.4L-9 3.2L-8.8 -.6L-7 -.8L-6.8 -8Q-5.6 -13.4 0 -14.4Q5.6 -13.4 6.8 -8L7 -.8L8.8 -.6L9 3.2L10.8 3.4L11 7.4L13 7.6L13.4 12Z'),
   shade:hatch([[7,-9],[13,-3],[17,8],[17,16],[-8,16],[-12,12],[13,12]],2.3,1.1),
   cuts:[[PAPER,...wedge(-11.8,9.8,11.8,9.7,2.6,2.5),...wedge(-9.6,5.5,9.6,5.4,2.3,2.4),...wedge(-7.6,1.5,7.6,1.4,2.1,2),
    ...bow(0,-7.4,5.5,-Math.PI-.05,.05,()=>1.2,2),...wedge(-5.5,-7.4,-5.4,-1.6,1.2,1.1),...wedge(5.5,-7.4,5.4,-1.6,1.1,1.2),...wedge(-3.4,-2,3.4,-2.1,1.2,1.1)]]}),
  // Two hats close together, one in ink and one in paper.
  meeting(){
   const one=cut('M-13.4 11.6Q-13.4 3.4 -8.8 1.8L-9 .2Q-10.6 -1 -10.4 -3.4L-13.2 -3.6L-13 -5.2L-9.8 -6L-9.4 -10.6L-3.6 -10.4L-3 -5.8L.4 -4.8L.2 -3.4L-2.6 -3L-1.8 -1.6L-3 -1.2L-3.4 .6L-5 1.2L-4.8 2.4Q-.4 4 -.4 11.6Z');
   return stamp({body:[...one,...flip(one)],cuts:[[PAPER,...cut('M.9 10.4Q1 5 5.4 3.4L6 .4L4.4 -.2L4 -1.8L4.4 -3.2L9.4 -3.4Q9.6 -.4 7.8 .8L8 2.8Q12 4.4 12.2 10.4Z M4.4 -6.4L4.8 -9.3L8.4 -9.4L8.8 -6.4Z'),...wedge(-11.4,10.4,-9.4,5,1.1,.5),...wedge(-8.4,-7,-4.4,-7,1.1,.8),...wedge(-6.6,10.6,-6.8,5.6,.9,.4)]]})
  },
  // A way that is nailed shut.
  barred:()=>stamp({body:[...wedge(-10,-8.6,10,8.6,6.4,6),...wedge(-10,8.4,10,-8.4,6,6.4)],
   cuts:[[PAPER,...wedge(-9,-7.7,9,7.7,3.8,3.5)],[INK,...wedge(-10,8.4,10,-8.4,6,6.4)],[PAPER,...wedge(-9,7.5,9,-7.5,3.5,3.8)],
    [INK,...disc(-6.8,-5.8,.9,6),...disc(6.8,5.8,.9,6),...disc(-6.8,5.7,.9,6),...disc(6.8,-5.7,.9,6),...wedge(-4,4,3.6,-2.4,.4,.8)]]}),
  hourglass:()=>stamp({body:cut('M-9 -12L9 -12L9 -8.4L7 -8.2Q6.8 -3 2.2 0Q6.8 3 7 8.2L9 8.4L9 12L-9 12L-9 8.4L-7 8.2Q-6.8 3 -2.2 0Q-6.8 -3 -7 -8.2L-9 -8.4Z'),
   cuts:[[PAPER,...cut('M-5.2 -8Q-4.8 -3.8 -.8 -.6L.8 -.6Q4.8 -3.8 5.2 -8Z M-5.2 8Q-4.8 3.8 -.8 .6L.8 .6Q4.8 3.8 5.2 8Z'),...wedge(-7.4,-10.3,7.4,-10.2,1.2,1),...wedge(-7.4,10.2,7.4,10.3,1,1.2)],
    [INK,...cut('M-3.4 -4.4L3.4 -4.4L.6 -1L.4 3.4L3.8 8L-3.8 8L-.4 3.4L-.6 -1Z')]]}),
  knot:()=>stamp({
   body:[...disc(-7,-3.4,6.2,13),...disc(7,-3.4,6.2,13),...wedge(-2,0,-8,11.4,4.4,5),...wedge(2,0,8,11.4,4.4,5),...cut('M-3.6 -7L3.6 -7.2L4 1.6L-3.8 1.8Z')],
   cuts:[[PAPER,...disc(-7.4,-3.4,2.7,8),...disc(7.4,-3.4,2.7,8),...wedge(-1.9,-5.2,2.2,-5.4,1.2,1),...wedge(-2.1,-2.6,2.2,-2.7,1.2,1),...wedge(-2.1,0,2.2,-.1,1.2,1),
    ...wedge(-3.6,4.4,-7,10.4,.8,1.4),...wedge(3.6,4.4,7,10.4,.8,1.4),...bow(-7.2,-3.4,4.6,-2.8,-1,t=>1.1*Math.sin(t*Math.PI)+.2,2),...bow(7.2,-3.4,4.6,-2.1,-.3,t=>1.1*Math.sin(t*Math.PI)+.2,2)]]}),
  purse:()=>stamp({body:cut('M-5.4 -11L-1.4 -9.4L1.4 -11.4L5.6 -10L3 -5.2Q9.6 -.6 9.4 4.6Q8.8 10 .2 10.2Q-9 10 -9.4 4.4Q-9.4 -.8 -3 -5.4Z'),
   cuts:[[PAPER,...wedge(-3.4,-5,3.4,-5.1,1.2,1),...wedge(-3,-2.8,-7,4.6,.6,1.6),...wedge(-6,6.8,-1,8.4,1.2,.4),...wedge(4,-1.4,6.8,4,.4,.9)],[WARM,...cut('M.4 -1.2L3.6 2.8L.4 6.8L-2.8 2.8Z')]]})
 };
 function sign(c,x,y,s,kind){
  if(Object.hasOwn(signs,kind))print(c,get('sign/'+kind,signs[kind]),x,y,s)
 }

 // --- coins, words and paper ----------------------------------------------------
 const widths=new Map();
 function measure(c,font,text){
  const key=font+text;let n=widths.get(key);
  if(n===undefined){
   if(widths.size>300)widths.clear();
   c.save();c.font=font;n=c.measureText(text).width;c.restore();
   widths.set(key,n)
  }
  return n
 }
 // Ink letters with the paper left standing round them.
 function letter(c,text,x,y,size,show){
  const font='bold '+size+'px Georgia,serif',n=measure(c,font,text);
  if(show>0){
   const X=x-n/2,Y=y+size*.34;
   c.save();if(show<1)c.globalAlpha*=show;
   c.font=font;c.textAlign='left';c.textBaseline='alphabetic';c.lineJoin='round';
   c.strokeStyle=PAPER;c.lineWidth=size*.34;c.strokeText(text,X,Y);
   c.fillStyle=INK;c.fillText(text,X,Y);c.restore()
  }
  return n
 }
 function words(c,text,x,y,{size=15,show=1}={}){return letter(c,String(text),x,y,size,show)+size*.34}
 function coins(c,x,y,n,{sign='',size=15,show=1}={}){
  const text=sign+n,much=Math.abs(n),k=much>=50?3:much>=10?2:1,s=size/15;
  const w=measure(c,'bold '+size+'px Georgia,serif',text),heap=(13+(k-1)*4.2)*s,gap=4*s,all=heap+gap+w,left=x-all/2;
  print(c,get('coin'+k,()=>{
   const at=Array.from({length:k},(_,i)=>[(i-(k-1)/2)*4.2,k===1?0:i%2?1.2:-1.2]);
   return stamp({gap:1.6,body:at.flatMap(([a,b])=>disc(a,b,6.9,15)),cuts:at.flatMap(([a,b])=>[[INK,...disc(a,b,6.9,15)],[WARM,...disc(a,b,5.6,14)],
    [INK,...bow(a,b,4.1,.5,3.6,t=>1.1*Math.sin(t*Math.PI)+.3,2),...move(cut('M0 -2.6L1.8 0L0 2.6L-1.8 0Z'),a,b)]])})
  }),left+heap/2,y,s,0,show);
  letter(c,text,left+heap+gap+w/2,y,size,show);
  return all
 }
 // A label with knife cuts for sides and an optional short point toward pin.
 function plate(c,x,y,w,h,{pin=null,ink=false}={}){
  w=Math.round(w);h=Math.round(h);
  const a=w/2,b=h/2;let px=0,py=0,on=false;
  if(pin){px=Math.round(pin.x-x);py=Math.round(pin.y-y);on=Math.abs(px)>a+2||Math.abs(py)>b+2}
  // Where the point leaves the edge and where it ends.
  const down=Math.abs(py)-b>=Math.abs(px)-a,k=(down?py:px)<0?-1:1,reach=Math.min(9,down?Math.abs(py)-b:Math.abs(px)-a);
  const u=down?Math.round(clamp(px,9-a,a-9)):Math.round(clamp(py,7-b,b-7)),lean=clamp((down?px:py)-u,-5,5);
  print(c,get(['plate',w,h,!!ink,on&&[down,k,u,lean,reach]].join('/'),()=>{
   const sheet=g=>{
    const A=a+g,B=b+g,out=[[[-A,-B+.7],[-A*.3,-B-.3],[A*.42,-B+.5],[A-.6,-B],[A,B-.5],[A*.36,B+.4],[-A*.45,B-.3],[-A+.9,B]]];
    if(on){
     const v=5+g*.6,base=(down?B:A)-2,end=(down?b:a)+reach+g*2.2;
     out.push(down?[[u-v,k*base],[u+lean,k*end],[u+v,k*base]]:[[k*base,u-v],[k*end,u+lean],[k*base,u+v]])
    }
    return out
   };
   return ink?stamp({gap:1.6,rough:.2,body:sheet(0)}):stamp({gap:1.4,rough:.2,body:[...sheet(0),...move(sheet(-.4),1.5,1.7)],cuts:[[PAPER,...sheet(-1.5)]]})
  }),x,y)
 }
 return {INK,PAPER,WARM,thief,ring,wait,target,arrow,edge,chest,door,notice,sign,coins,words,plate,kinds:{notice:Object.keys(notices),sign:Object.keys(signs)}}
})();
if(typeof module!=='undefined')module.exports=Stamps;
