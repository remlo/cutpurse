'use strict';
// What a guard can see, cut into the paving. The gaze is a comb of strokes that
// hangs on its outer edge, the way an old chart shades a coast on the water's
// side. The middle stays open. Suspicion lets the strokes grow in toward the
// guard, close up and cross. Only ink and paper, always side by side, so one
// of the two shows on any ground. The true edge is the seam between them.
const Sight=(()=>{
 const INK='#181a1b',PAPER='#f2f3f0',RAYS=42;
 // Strokes stand on fixed compass headings, so a turning gaze uncovers and
 // covers them but never drags them along. Every other one is finer.
 const HEADINGS=2048,STEP=Math.PI*2/HEADINGS;
 // The guard's own body and pike stay clear, in map units.
 const BODY=17;
 const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
 const grain=Float32Array.from({length:HEADINGS},(_,i)=>{
  let n=Math.imul(i+1,374761393);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296
 });
 const speck=i=>grain[i&HEADINGS-1];
 // A smooth uneven line, 0 to 1.
 const wobble=t=>{const i=Math.floor(t),u=t-i;return mix(speck(i),speck(i+1),u*u*(3-2*u))};
 const known=new WeakMap();
 // The same 43 rays and the same steps as the wedge game.js used to fill.
 function trace(streets,a,angle,range){
  const reach=new Float64Array(RAYS+1),points=[{x:a.x,y:a.y}];
  for(let i=0;i<=RAYS;i++){
   const u=a.facing-angle+2*angle*i/RAYS,vx=Math.sin(u),vy=-Math.cos(u);
   let d=0;
   while(d<range){
    const room=streets.at(a.x+vx*d,a.y+vy*d);
    if(!room)break;
    d+=clamp(room*.55,1,10)
   }
   d=reach[i]=Math.min(d,range);points.push({x:a.x+vx*d,y:a.y+vy*d})
  }
  return {x:a.x,y:a.y,facing:a.facing,angle,range,reach,points}
 }
 function shape(streets,a,angle,range){
  let s=known.get(a);
  if(!s||s.x!==a.x||s.y!==a.y||s.facing!==a.facing||s.angle!==angle||s.range!==range)known.set(a,s=trace(streets,a,angle,range));
  return s
 }
 // How far the outline is at turn, in radians from the left side of the view.
 function rim(s,turn){
  const w=2*s.angle/RAYS,i=clamp(Math.floor(turn/w),0,RAYS-1),a=turn-i*w,p=s.reach[i],q=s.reach[i+1];
  const n=p*Math.sin(a)+q*Math.sin(w-a);
  return n>1e-9?p*q*Math.sin(w)/n:0
 }
 // Strokes waiting to be printed, eight numbers each.
 const cuts=[];
 let people=[];
 // One pull of the burin from a to b, widest at m. head and tail are how blunt
 // its two ends are, 0 for a point. It is lifted wherever a person stands.
 function cut(ax,ay,bx,by,w,m,head,tail,first=0){
  const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy);
  if(l<.6||w<.05)return;
  for(let i=first;i<people.length;i++){
   const p=people[i],t=((p.x-ax)*dx+(p.y-ay)*dy)/l,off=p.r**2-(ax+dx*t/l-p.x)**2-(ay+dy*t/l-p.y)**2;
   if(off<=0)continue;
   const half=Math.sqrt(off),from=t-half,to=t+half;
   if(to<=0||from>=l)continue;
   const blunt=1-clamp(half/4),at=t=>t<m*l?mix(head,1,t/(m*l)):mix(1,tail,(t/l-m)/(1-m||1));
   if(from>0)cut(ax,ay,ax+dx*from/l,ay+dy*from/l,w*Math.max(.3,at(from)),.8,head,blunt,i+1);
   if(to<l)cut(ax+dx*to/l,ay+dy*to/l,bx,by,w,Math.max(.3,(m*l-to)/(l-to)),blunt*at(to),tail,i+1);
   return
  }
  cuts.push(ax,ay,bx,by,w/2,m,head,tail)
 }
 // A fill for each stroke: the canvas is slow with one large tangled path.
 function print(c,color,side,scale,end){
  c.fillStyle=color;
  for(let i=0;i<end;i+=8){
   let ax=cuts[i],ay=cuts[i+1],bx=cuts[i+2],by=cuts[i+3];
   const w=cuts[i+4]*scale,m=cuts[i+5],l=Math.hypot(bx-ax,by-ay),nx=(ay-by)/l,ny=(bx-ax)/l,o=side*(cuts[i+4]+w);
   ax+=nx*o;ay+=ny*o;bx+=nx*o;by+=ny*o;
   const mx=ax+(bx-ax)*m,my=ay+(by-ay)*m,h=w*cuts[i+6],t=w*cuts[i+7];
   c.beginPath();c.moveTo(ax+nx*h,ay+ny*h);c.lineTo(mx+nx*w,my+ny*w);c.lineTo(bx+nx*t,by+ny*t);
   if(t)c.lineTo(bx-nx*t,by-ny*t);
   c.lineTo(mx-nx*w,my-ny*w);if(h)c.lineTo(ax-nx*h,ay-ny*h);
   c.closePath();c.fill()
  }
 }
 // x and y are the guard on screen and z the zoom, in CSS pixels. clear is only
 // needed when this is printed after the people: the circles {x,y,r} to leave
 // uncut. Nothing here moves by itself, so there is nothing to hold still.
 function draw(c,a,s,{x,y,z,show=1,alarm=0,sees=false,dark=0,clear=null}){
  show=clamp(show);if(!show||!s)return;
  // Seen is one step past the worst suspicion.
  const A=sees?1:clamp(alarm)*.85,left=s.facing-s.angle,wide=2*s.angle,R=s.range;
  const px=Math.max(z,1.5),far=Math.max(1,R/130),pitch=Math.max(mix(6.8,5.6,A)*far,3.6/z);
  const weight=mix(.66,sees?1.85:1.15,A)*px*show*Math.sqrt(far);
  cuts.length=0;people=clear?clear.filter(p=>Math.hypot(p.x-x,p.y-y)<R*z+p.r+4):[];
  let every=1;while(every*2*STEP*R<pitch*.8)every*=2;
  for(let k=Math.ceil(left/STEP/every)*every;k*STEP<left+wide;k+=every){
   const turn=k*STEP-left,E=rim(s,turn);if(E<BODY+4)continue;
   // Finer strokes drop out where the outline is close and they would clot.
   const space=Math.min((k&-k)||HEADINGS,HEADINGS)*STEP*E/pitch;
   const g=clamp((space-.72)/.4)*clamp(Math.min(turn,wide-turn)*E/5);if(g<=0)continue;
   const long=clamp((space-1.4)/.5),h=speck(k);
   let L=mix(mix(9,R*.5,A),mix(17,R*.86,A*A),long)*(.78+.44*h)*Math.sqrt(show*g);
   L=Math.min(L,E-BODY-3-(1-long)*E*.16-h*6);if(L<2)continue;
   const ux=Math.sin(k*STEP)*z,uy=-Math.cos(k*STEP)*z,d=E-L,w=weight*g*mix(.82,1,long);
   // Most long pulls are lifted once on the way.
   const lift=h>.3?clamp((L-34)/12):0;
   if(lift){
    const t=.25+.3*h,b=d+L*t,e=b+2.4*lift;
    cut(x+ux*d,y+uy*d,x+ux*b,y+uy*b,w*mix(t/.9,.62,lift),mix(1,.7,lift),0,1-lift);
    cut(x+ux*e,y+uy*e,x+ux*E,y+uy*E,w,.85,(1-lift)*t/.9,.9)
   }else cut(x+ux*d,y+uy*d,x+ux*E,y+uy*E,w,.9,0,.9)
  }
  const comb=cuts.length;
  // Crossing strokes in a band along the outline, all at one slant. They give
  // way where the outline jumps past a corner.
  const cross=clamp((A-.45)/.4)*show,depth=(15+13*A)*cross;
  every=1;while(every*2*STEP*R<6.4)every*=2;
  if(cross)for(let k=Math.ceil(left/STEP/every)*every;k*STEP<left+wide;k+=every){
   const from=k*STEP-left,E=rim(s,from);if(E<BODY+depth*1.6)continue;
   const to=from+depth*.95/E;if(to>=wide)continue;
   const F=rim(s,to),space=Math.min((k&-k)||HEADINGS,HEADINGS)*STEP*E;
   let g=clamp((space-4)/1.2)*clamp((depth*.6-Math.abs(F-E))/4)*clamp((wide-to)*E/4)*clamp((E-BODY-depth*1.6)/6);
   const p=k*STEP,q=left+to,e=Math.min(E,F)-depth;
   for(let t=.2;g>0&&t<.9;t+=.2)g*=clamp(1+(rim(s,mix(from,to,t))-mix(E,e,t))/1.5);
   cut(x+Math.sin(q)*e*z,y-Math.cos(q)*e*z,x+Math.sin(p)*E*z,y-Math.cos(p)*E*z,weight*.62*cross*g,.7,0,.8)
  }
  c.save();
  print(c,PAPER,1,mix(.95,1.35,dark),comb);print(c,INK,0,mix(1,.8,dark),cuts.length);
  edge(c,s,x,y,z,mix(1,sees?2.8:2,A)*px,mix(1.36,2.16,A)*px*mix(1,1.15,dark),show);
  c.restore()
 }
 // The outline: paper outside, ink inside, and the seam exactly on the limit.
 function edge(c,s,x,y,z,ink,paper,show){
  const X=[],Y=[],N=[],wide=2*s.angle;
  const put=(turn,d,n)=>{const h=s.facing-s.angle+turn;X.push(x+Math.sin(h)*d*z);Y.push(y-Math.cos(h)*d*z);N.push(n)};
  const a=s.reach[0],b=s.reach[RAYS];
  for(let d=BODY;d<a;d+=6)put(0,d,clamp((d-BODY)/30,.1)*(.55+.55*wobble(d/11)));
  for(let i=0;i<=RAYS;i++){
   const h=s.facing-s.angle+wide*i/RAYS,open=s.reach[i]>=s.range;
   // Along a wall the unevenness belongs to the wall, elsewhere to the gaze.
   const n=open?wobble(h*9+900):wobble((s.points[i+1].x+s.points[i+1].y)*.09);
   put(wide*i/RAYS,s.reach[i],open?.95+.55*n:.6+.4*n)
  }
  for(let d=BODY+Math.floor(Math.max(0,b-BODY-.01)/6)*6;d>=BODY;d-=6)if(d<b)put(wide,d,clamp((d-BODY)/30,.1)*(.55+.55*wobble(d/11+40)));
  const n=X.length;if(n<3)return;
  const nx=[],ny=[];
  for(let i=0;i<n;i++){
   const p=Math.max(0,i-1),q=Math.min(n-1,i+1),dx=X[q]-X[p],dy=Y[q]-Y[p],l=Math.hypot(dx,dy)||1;
   nx.push(dy/l);ny.push(-dx/l)
  }
  // While it fades the line breaks up first where it is thin.
  const fade=N.map((v,i)=>{
   v*=clamp(show*1.9-.9*wobble(i*.37+200));
   for(const p of people)v*=clamp((Math.hypot(X[i]-p.x,Y[i]-p.y)-p.r*.8)/(p.r*.5));
   return v
  });
  const band=(w,color)=>{
   c.fillStyle=color;
   c.beginPath();c.moveTo(X[0],Y[0]);
   for(let i=1;i<n;i++)c.lineTo(X[i],Y[i]);
   for(let i=n-1;i>=0;i--)c.lineTo(X[i]+nx[i]*w*fade[i],Y[i]+ny[i]*w*fade[i]);
   c.closePath();c.fill()
  };
  band(paper,PAPER);band(-ink,INK)
 }
 return {shape,draw,rim}
})();
if(typeof module!=='undefined')module.exports=Sight;
