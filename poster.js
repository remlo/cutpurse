'use strict';
// What stays of a thief who is gone: a wanted poster, cut in wood.
// Everything is a filled path, so it is as sharp in print as on a phone.
const Poster=(()=>{
 const INK='#181a1b',PAPER='#f2f3f0',W=300,H=432,SW=300,SH=112,WARM='#e2cc95',ratio=W/H,smallRatio=SW/SH;
 let c,rnd,seen=null,coarse=false; // coarse is the small print: fewer and bolder cuts

 // A path is written down as text in hundredths and handed over in one piece. The
 // browser reads that three times faster than twenty thousand separate calls.
 let trace='';
 const q=v=>Math.round(v*100),M=(x,y)=>{trace+='M'+q(x)+' '+q(y)},L=(x,y)=>{trace+='L'+q(x)+' '+q(y)};
 const written=use=>{c.scale(.01,.01);use(new Path2D(trace));c.scale(100,100)};

 // ---- The knife -------------------------------------------------------
 const random=seed=>{let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
 const between=(a,b)=>a+(b-a)*rnd(),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
 // A soft line through a few points.
 function curve(p,n=6){
  const out=[];
  for(let i=0;i<p.length-1;i++){
   const a=p[i-1]||p[i],b=p[i],d=p[i+1],e=p[i+2]||d;
   for(let k=0;k<n;k++){
    const t=k/n,u=t*t,v=u*t;
    out.push([.5*(2*b[0]+(d[0]-a[0])*t+(2*a[0]-5*b[0]+4*d[0]-e[0])*u+(3*b[0]-a[0]-3*d[0]+e[0])*v),
     .5*(2*b[1]+(d[1]-a[1])*t+(2*a[1]-5*b[1]+4*d[1]-e[1])*u+(3*b[1]-a[1]-3*d[1]+e[1])*v)])
   }
  }
  out.push(p[p.length-1]);return out
 }
 const ring=(p,n=6)=>{const l=p.length,q=curve([p[l-1],...p,p[0],p[1]],n);return q.slice(n,q.length-n-1)};
 function area(p){M(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)L(p[i][0],p[i][1]);trace+='Z'}
 // One cut: thin where the knife goes in, thin where it comes out.
 function cut(p,w,head=.25,tail=.5,rough=.14){
  let n=p.length;if(n<2)return;
  // Nothing is cut where the block ends.
  if(seen){const [a,b]=p[0],[x,y]=p[n-1];if(a<seen[0]&&x<seen[0]||a>seen[1]&&x>seen[1]||b<seen[2]&&y<seen[2]||b>seen[3]&&y>seen[3])return}
  if(n===2){p=[p[0],[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2],p[1]];n=3}
  // Long soft lines do not need every point.
  if(n>10){const q=[];for(let i=0;i<n-1;i+=2)q.push(p[i]);q.push(p[n-1]);p=q;n=q.length}
  if(coarse)w=w*1.12+.55;
  const l=[],r=[];
  for(let i=0;i<n;i++){
   const a=p[i?i-1:0],b=p[i<n-1?i+1:i],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,t=i/(n-1);
   const k=Math.min(1,(t+.02)/head)*Math.min(1,(1.02-t)/tail),h=w/2*k*(1+(rnd()-.5)*rough*2)/d;
   l.push([p[i][0]+dy*h,p[i][1]-dx*h]);
   // A tip finer than a hair is one point.
   if(i&&i<n-1||w*k>.3)r.push([p[i][0]-dy*h,p[i][1]+dx*h])
  }
  if(n>5)round([...l,...r.reverse()],l.length);
  else area([...l,...r.reverse()])
 }
 // A soft outline that keeps its two ends sharp: the first point and the one at turn.
 function round(p,turn){
  const n=p.length;M(p[0][0],p[0][1]);
  for(let i=1;i<n;i++){
   const a=p[i],b=p[i+1];
   if(!b||i===turn-1||i===turn||i===turn-2)L(a[0],a[1]);
   else trace+='Q'+q(a[0])+' '+q(a[1])+' '+q((a[0]+b[0])/2)+' '+q((a[1]+b[1])/2)
  }
  trace+='Z'
 }
 const print=(color,f)=>{trace='';f();c.fillStyle=color;written(p=>c.fill(p))};
 const ink=f=>print(INK,f),bare=f=>print(PAPER,f);
 const within=(shape,f)=>{c.save();trace='';area(shape);written(p=>c.clip(p));f();c.restore()};
 // Lines that turn slowly from one guide into another.
 function sweep(a,b,n,f){
  for(let i=0;i<n;i++){const t=(i+between(.2,.8))/n;f(a.map((p,j)=>[mix(p[0],b[j][0],t),mix(p[1],b[j][1],t)]),t,i)}
 }
 const part=(p,a,b)=>p.slice(Math.floor(a*(p.length-1)),Math.max(2,Math.ceil(b*(p.length-1))+1));
 // Cloth, as on Nell's cloak: short cuts that hang from a fold.
 function fold(p,len,lean,gap=2.2,w=1){
  let left=0;if(coarse){gap*=2.1;w*=1.25}
  for(let i=1;i<p.length;i++){
   const [ax,ay]=p[i-1],[bx,by]=p[i],d=Math.hypot(bx-ax,by-ay),a=Math.atan2(by-ay,bx-ax)+lean,t=i/p.length;
   for(;left<d;left+=gap*between(.7,1.3)){
    const k=left/d,x=mix(ax,bx,k),y=mix(ay,by,k),l=len*between(.35,1.15)*(.35+.65*Math.sin(Math.PI*clamp(t*.9+.08)));
    const bend=between(-.12,.22);
    cut([[x,y],[x+Math.cos(a+bend)*l*.5,y+Math.sin(a+bend)*l*.5],[x+Math.cos(a)*l,y+Math.sin(a)*l]],w*between(.6,1.2),.12,.8)
   }
   left-=d
  }
 }
 // A lock of hair. Dark hair is black with white cuts, gray hair the other way round.
 function lock(p,w,gray,cuts=3,sheen=.42){
  if(p.length>14)p=p.filter((_,i)=>i%2===0||i===p.length-1);
  const a=gray?PAPER:INK,b=gray?INK:PAPER,n=p.length,wide=t=>w/2*(.45+.55*Math.sin(Math.PI*Math.min(1,t*1.15+.12)))*(1-t**4)*Math.min(1,(t+.05)/.2);
  const side=(k,extra=0)=>p.map((q,i)=>{const m=p[i?i-1:0],o=p[i<n-1?i+1:i],dx=o[0]-m[0],dy=o[1]-m[1],d=Math.hypot(dx,dy)||1,h=k*(wide(i/(n-1))+extra);return [q[0]+dy/d*h,q[1]-dx/d*h]});
  const body=extra=>round([...side(1,extra),...side(-1,extra).reverse()],n);
  print(b,()=>body(gray?.75:.42));print(a,()=>body(0));
  print(b,()=>{
   for(let i=0;i<cuts;i++){
    const f=(i+between(.25,.75))/cuts*1.7-.85,m=sheen+between(-.16,.16),h=between(.16,.36);
    cut(part(side(f),clamp(m-h),clamp(m+h)),w*between(.05,.12)+.35,.4,.5)
   }
  })
 }

 // ---- The head --------------------------------------------------------
 // A head turned to the left. u runs from the far ear (-1) to the near one (1), y is
 // down from the eyes and p is how far a point stands out from the face.
 let head;
 const P=(u,y,p=0)=>{const z=44*(1-Math.abs(u)**2.6)+p;return [50*u*head.cos*head.wide-z*head.sin,y]};
 const at=(...p)=>p.map(q=>P(...q));
 function shape(t){
  const w=t.wide,j=t.jaw,l=t.chin,g=t.gaunt;
  const far=[[-41*w,-44],[-44*w,-28],[-48*w,-12],[-44.5*w,-1],[-46.5*w,13],[-42*w+g*4,29],[-37*w*j+g*2,45],[-33*j-1,56+l*.6],[-27*j-1,67+l],[-15,71+l]];
  const near=[[1+j*2,68+l*.9],[23*j,57+l*.6],[41*j*w,38+l*.3],[47*w,20]];
  return {far,near,face:ring([...far,...near,[53*w,18],[60*w,8],[63*w,-18],[56*w,-43],[39*w,-61],[14,-69],[-10,-67],[-29,-58]],5)}
 }
 const GX=-60,GY=-80,STEP=2.5,NX=54,NY=68;
 const height=new Float32Array(NX*NY),tone=new Float32Array(NX*NY);
 function bump(f,[x,y],rx,ry,amp){
  const i0=Math.max(0,Math.floor((x-2.4*rx-GX)/STEP)),i1=Math.min(NX-1,Math.ceil((x+2.4*rx-GX)/STEP));
  const j0=Math.max(0,Math.floor((y-2.4*ry-GY)/STEP)),j1=Math.min(NY-1,Math.ceil((y+2.4*ry-GY)/STEP));
  for(let j=j0;j<=j1;j++){const b=((GY+j*STEP-y)/ry)**2;for(let i=i0;i<=i1;i++){const a=((GX+i*STEP-x)/rx)**2;f[j*NX+i]+=amp*Math.exp(-a-b)}}
 }
 // Where the light does not reach. It falls from the upper left.
 function model(t){
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
   const x=(GX+i*STEP-3)/(56*t.wide),y=(GY+j*STEP+2)/84;height[j*NX+i]=50*Math.sqrt(Math.max(.03,1-x*x-y*y))
  }
  const g=t.gaunt,o=t.old;
  bump(height,P(.42,-12),17,6,4+t.heavy*4);bump(height,P(-.4,-12),8,6,4+t.heavy*3);
  bump(height,P(.4,0),13,8,-8);bump(height,P(-.42,0),8,8,-7);
  for(const [y,p,r] of [[2,4,5],[10,7,5.5],[18,9,6.5],[24,11,8]])bump(height,P(0,y,p),r,7,p*.75);
  bump(height,P(.62,17),15,10,5+g*4);bump(height,P(.7,40),14,14,-3-g*8);
  bump(height,P(0,43,4),18,11,5);bump(height,P(0,54),12,4,-4);bump(height,P(0,64+t.chin*.8),12,8,7);
  const at=(i,j)=>height[clamp(j,0,NY-1)*NX+clamp(i,0,NX-1)];
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
   const dx=(at(i+1,j)-at(i-1,j))/(2*STEP),dy=(at(i,j+1)-at(i,j-1))/(2*STEP);
   const d=(.5*dx+.5*dy+.72)/Math.sqrt(1+dx*dx+dy*dy);
   tone[j*NX+i]=.9*(1-d)-.15-(t.beard==='stubble'&&j*STEP+GY>26?.12:0)
  }
  // A brim keeps the light off the forehead.
  if(t.shade)for(let j=0;j<NY;j++){const a=t.shade*smooth(-8,-34,GY+j*STEP);if(a)for(let i=0;i<NX;i++)tone[j*NX+i]+=a}
  // Shadows that belong to a face more than to a shape.
  bump(tone,P(.2,3),5,10,.35);bump(tone,P(-.2,2),4,7,.3);
  bump(tone,P(.42,12),14,4,.12+o*.2);bump(tone,P(-.4,12),7,4,.15+o*.2);
  bump(tone,P(.05,34,4),9,3.5,.4);bump(tone,P(0,53.5,4),11,2.6,.4);
  bump(tone,P(.75,42),12,13,.05+g*.42);bump(tone,[46*t.wide,46],14,16,.35);bump(tone,[12,70],26,6,.4);
  bump(tone,P(-.7,34),5,12,g*.3);bump(tone,[52,-30],16,26,.25)
 }
 function read(f,x,y){
  const a=clamp((x-GX)/STEP,0,NX-1.01),b=clamp((y-GY)/STEP,0,NY-1.01),i=a|0,j=b|0,u=a-i,v=b-j,k=j*NX+i;
  return (f[k]*(1-u)+f[k+1]*u)*(1-v)+(f[k+NX]*(1-u)+f[k+NX+1]*u)*v
 }
 // Which way the knife runs over the skin, in degrees.
 const grain=[[-10,-46,-4,20],[-38,-36,-50,12],[34,-40,28,18],[46,-10,70,14],[8,13,14,13],[-38,14,-25,9],[-10,8,-72,7],[26,20,-42,14],[34,44,-72,17],[6,38,-60,10],[-30,40,65,9],[-18,63,8,11],[8,62,-24,12],[52,20,80,12]];
 // The same for every face, so it is worked out once.
 let flow=null;
 function along(x,y){
  if(!flow){
   flow=[new Float32Array(NX*NY),new Float32Array(NX*NY)];
   for(let k=0;k<NX*NY;k++)for(const [gx,gy,turn,r] of grain){
    const w=1/(1+(((GX+k%NX*STEP-gx)**2+(GY+Math.floor(k/NX)*STEP-gy)**2)/(r*r))**2),a=turn*Math.PI/90;
    flow[0][k]+=w*Math.cos(a);flow[1][k]+=w*Math.sin(a)
   }
  }
  return Math.atan2(read(flow[1],x,y),read(flow[0],x,y))/2
 }
 function skin(t){
  const gap=coarse?3.2:1.62;let row=0;
  for(let y=-78;y<78;y+=gap)for(let x=-56+(row++%3)*1.9;x<70;x+=coarse?8.6:5.6){
   const sx=x+between(-1.6,1.6),sy=y+between(-.45,.45),k=read(tone,sx,sy)+between(-.06,.06);
   if(k<.12&&rnd()>k*3.2)continue;
   const l=mix(2.4,10.5,clamp(k*1.35)),w=mix(.4,1.75,clamp((k-.1)*1.2)**1.1),p=[];
   let px=sx,py=sy,a=along(px,py);px-=Math.cos(a)*l/2;py-=Math.sin(a)*l/2;a=along(px,py);
   for(let i=0;i<4;i++){p.push([px,py]);px+=Math.cos(a)*l/3;py+=Math.sin(a)*l/3;if(i<3)a=along(px,py)}
   cut(p,w,.35,.55)
  }
 }

 function brimShade(t){
  const n=coarse?34:64,y=t.drop-46;
  for(let i=0;i<n;i++){const x=mix(-50,56,(i+rnd())/n),l=between(16,30)*(.6+t.shade*.5)+Math.max(0,x-10)*.22;cut(curve([[x-3,y],[x,y+l*.55],[x+3.5,y+l]],3),mix(2.6,3.4,rnd()),.02,.95)}
 }

 // ---- Features --------------------------------------------------------
 function eye(t,s){
  // s is 1 for the near eye and -1 for the far one.
  const o=t.open,e=t.slant,q=(u,y,p=0)=>P(s*u,y,p);
  const top=curve([q(.2,2.4),q(.3,-2.6*o),q(.43,-5*o-e*.3),q(.56,-3*o-e),q(.67,1-e*1.6)],5);
  const low=curve([q(.2,2.4),q(.33,4.4),q(.47,4.8-e*.3),q(.59,3-e),q(.67,1-e*1.6)],5),white=[...top,...low.slice(1,-1).reverse()];
  bare(()=>area(white));
  within(white,()=>{
   const [x,y]=q(.43+t.look*s,-.6),r=s>0?1:.72,round=(rr,dx=0,dy=0)=>{const l=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2;l.push([x+dx+Math.cos(a)*rr*r,y+dy+Math.sin(a)*rr])}area(l)};
   ink(()=>{round(4.7);cut(curve([top[2],top[6],top[10],top[14],top[18]].map(([x,y])=>[x,y+1.4]),4),2.4,.2,.2)});
   bare(()=>{round(1.15,-1.6*r,-1.7);cut(curve([[x-1*r,y+3.2],[x+1.4*r,y+2.9],[x+3*r,y+1.2]],3),.7)})
  });
  ink(()=>{
   cut(top,s>0?2.9:2.4,.3,.35);
   const end=top[top.length-1];
   cut(curve([top[top.length-5],end,[end[0]+s*3.4*(s>0?1:.5),end[1]+1.4]],4),1.7,.3,.8);
   cut(low,1.25,.5,.25);
   // The fold over the lid.
   cut(curve([q(.2,-3.5*o),q(.3,-7.2*o),q(.45,-9.2*o-e*.3+t.hood*3),q(.6,-7*o-e+t.hood*4),q(.72,-1-e*1.4+t.hood*3)],5),1.2+t.hood*.8,.4,.5);
   for(let i=0;i<Math.round(2+t.old*2.2);i++){
    const d=3.4+i*2.5;
    cut(curve([q(.22+i*.03,3+d*.75),q(.36,5+d),q(.52,4.4+d*.95),q(.64-i*.03,2+d*.6)],4),.95-.12*i,.4,.6)
   }
   if(t.old>.8)for(let i=0;i<4;i++)cut(curve([q(.74,-2+i*2.4),q(.82,-3.6+i*3.2),q(.92,-6+i*4.6)],3),.95,.3,.7)
  })
 }
 function brow(t,s){
  const b=t.brow,q=(u,y)=>P(s*u,y,2),f=t.frown;
  const low=curve([q(.13,-6.5+f*2.5),q(.28,-9.5+f*.6),q(.48,-12.5-t.arch*3),q(.68,-9-t.arch),q(.78,-5)],5);
  const high=curve([q(.12,-10+f*2.5-b*.8),q(.28,-13.5+f*.6-b*1.4),q(.5,-15-t.arch*4-b*1.1),q(.69,-11-t.arch),q(.78,-5.4)],5);
  const hair=()=>{
   for(let i=0;i<(s>0?26:15);i++){
    const k=i/(s>0?26:15),j=Math.min(low.length-1,Math.floor(k*(low.length-1))),[x,y]=low[j],[X,Y]=high[j],d=s*between(2,4.5);
    cut([[x-d*.3,y+.6],[mix(x,X,.6)+d*.3,mix(y,Y,.6)],[X+d,Y-between(-.4,1.6)*b]],1.5,.4,.7)
   }
  };
  if(t.gray){bare(()=>area([...low,...high.slice().reverse()]));ink(()=>{hair();cut(low,.8)})}
  else{ink(()=>{area([...low,...high.slice().reverse()])});ink(hair);bare(()=>{for(let i=0;i<4;i++){const j=5+i*3;if(low[j])cut([low[j],[(low[j][0]+high[j][0])/2+s*1.5,(low[j][1]+high[j][1])/2]],.45)}})}
 }
 function nose(t){
  const n=t.nose,l=n.long,h=n.hook,b=n.wide,up=n.up;
  const tip=24+l-up*2,base=30+l;
  // The far edge, over the bridge and round the tip.
  const edge=curve([P(-.1,-5,1),P(-.06,3,4+h*.6+n.break),P(-.05,Math.min(11,tip-9),8+h*2.4+n.break*1.6),P(-.05,Math.min(17+l*.5,tip-5),12+h*1.4),P(-.05,tip-2,17),P(-.03,tip+2.5,17.5),P(0,base-1,14)],5);
  bare(()=>area([...edge,P(.12,base,8),P(.24*b,base-4,8),P(.16,6,4),P(.1,-5,0)]));
  ink(()=>{
   cut(edge,1.7,.35,.2);
   // Under the tip, over to the near wing.
   cut(curve([P(-.04,tip+1.5,17.5),P(0,base-1,15),P(.06,base+.2,11),P(.1,base+1.2,8)],4),2.2,.3,.4);
   cut(curve([P(.17*b,tip-7,8),P(.26*b,tip-3,8),P(.285*b,base-3,7),P(.23*b,base+.8,7),P(.16*b,base,9)],5),1.9,.45,.35);
   area(curve([P(.05,base-1.2,12),P(.1*b,base-3.4,11),P(.18*b,base-2.8,9),P(.2*b,base-.6,8),P(.13*b,base+.6,9),P(.05,base-1.2,12)],4))
  });
  ink(()=>{
   cut(curve([P(-.09,base-1.5,12),P(-.13,base-.2,9),P(-.16,base+.4,6)],4),2,.4,.5);
   cut(curve([P(.02,base+2.5,8),P(.03,base+6,7),P(.05,base+9.5,7)],4),.9);cut(curve([P(-.06,base+2.5,8),P(-.07,base+6,7),P(-.07,base+9.5,7)],4),.8);
   for(let i=0;i<9;i++){const y=1+i*2.3,k=i/9;cut(curve([P(.05+k*.03,y,5+k*5),P(.12,y+1.5,3+k*4),P(.18+k*.03,y+4.5,1+k*3)],3),between(.6,1.1),.3,.7)}
  })
 }
 function mouth(t){
  const m=t.mouth,y=t.low,w=m.wide,f=m.full,s=m.smile,g=m.gape||0;
  const l=P(-.25*w,y-s*1.5,3),r=P(.29*w,y-s*4,3),mid=P(-.02,y+.6,9);
  const line=curve([l,P(-.13*w,y-.2-f*.2,7),mid,P(.12*w,y+.2-s*.8,8),r],6);
  const over=curve([l,P(-.12*w,y-3.2*f-.6,8),P(-.05,y-3.8*f-.6,10),P(0,y-2.7*f-.5,10),P(.05,y-3.7*f-.6,10),P(.16*w,y-2.6*f-s*1.4,7),r],5);
  const under=curve([l,P(-.17*w,y+2.5*f+g*.7+.5,6),P(-.09*w,y+4.5*f+g+.6,8),P(.02,y+5*f+g+.6,9),P(.13*w,y+4.1*f+g-s*.8+.5,7),P(.22*w,y+2.2*f+g*.6-s*2+.4,5),r],5);
  bare(()=>area([...over,...under.slice(1,-1).reverse()]));
  ink(()=>area([...over,...line.slice(1,-1).reverse()]));
  bare(()=>{for(let i=0;i<7;i++){const k=.2+i*.1,a=over[Math.floor(k*(over.length-1))],b=line[Math.floor(k*(line.length-1))];if(f>.7)cut([[mix(a[0],b[0],.2),mix(a[1],b[1],.2)],[mix(a[0],b[0],.75)+.4,mix(a[1],b[1],.75)]],.5)}});
  if(g){
   const open=curve([l,P(-.12*w,y+g*.7,7),P(0,y+g+.8,9),P(.13*w,y+g*.6-s,7),r],6);
   ink(()=>area([...line,...open.slice(1,-1).reverse()]));
   bare(()=>{for(const [a,b] of [[-.1,-.045],[-.03,.03],[.1,.15]])area([P(a*w,y+.6,8),P(b*w,y+.7,8),P(b*w-.005,y+g*.72,8),P(a*w+.005,y+g*.68,8)])})
  }
  ink(()=>{
   cut(line,1.5,.2,.3);
   cut(curve([r,[r[0]+2,r[1]-s*1.4+.8],[r[0]+3.6,r[1]-s*2+(s>0?-1.2:3.2)]],4),1.6,.2,.8);
   // The lower lip turns away from the light at both ends.
   for(let i=0;i<15;i++){
    const k=(i+.5)/15,a=line[Math.floor(k*(line.length-1))],b=under[Math.floor(k*(under.length-1))],e=.12+Math.abs(k-.36)*1.35;
    cut([[mix(a[0],b[0],.98-e*.55),mix(a[1],b[1],.98-e*.55)],b],.75+e*.5,.7,.3)
   }
   cut(part(under,.06,.94),1.35,.3,.4);
   const [ux,uy]=P(0,y+6.6*f+g+2,8);
   for(let i=0;i<(f<.6?3:5);i++)cut(curve([[ux-8+i*1.2,uy+i*1.1-1],[ux,uy+i*1.25],[ux+9-i*1.4,uy-1.4+i]],4),1.3-i*.17,.4,.6)
  })
 }
 function lines(t){
  const o=t.old,y=t.low;
  ink(()=>{
   // From the nose to the corner of the mouth, and the years on a forehead.
   if(o>.35||t.gaunt>.6){
    cut(curve([P(.3,22+t.nose.long,5),P(.4,29+t.nose.long*.6,3),P(.43,y-3,2),P(.41,y+4,2)],5),1+o*.9,.25,.6);
    cut(curve([P(-.3,24+t.nose.long,4),P(-.4,32,2),P(-.42,y-1,1)],5),.8+o*.6,.25,.6)
   }
   if(o>.7){
    for(let i=0;i<5;i++)cut(curve([P(-.55+i*.04,-22-i*5.4,0),P(-.2,-24.5-i*5.6,2),P(.15,-23.5-i*5.4,2),P(.5-i*.05,-25-i*5.5,0)].map(([x,y])=>[x,y+between(-.8,.8)]),5),between(.9,1.5),.3,.5);
    cut(curve([P(.46,y+1,2),P(.52,y+8,1),P(.5,y+15,0)],4),1.3,.3,.7);
    for(let i=0;i<3;i++)cut(curve([P(.62+i*.07,26+i*2,0),P(.66+i*.07,36+i*2,0),P(.62+i*.07,46+i,0)],4),1,.3,.6)
   }
   if(t.frown>.4){cut(curve([P(.05,-17,2),P(.08,-10,2),P(.05,-4,3)],4),1.6,.4,.5);if(t.frown>.8)cut(curve([P(-.06,-16,2),P(-.05,-10,2),P(-.08,-5,3)],4),1.2,.4,.5)}
  })
 }
 function ear(t){
  const w=t.wide,x=51*w,q=l=>l.map(([a,b])=>[x+a,b]);
  const edge=ring(q([[-4,-5],[-1.5,-12],[4.5,-15.5],[10.5,-12.5],[12.4,-4],[9.6,4.5],[5.8,10],[4,16.5],[-.6,19.5],[-4.4,16],[-5,7]]),5);
  bare(()=>area(edge));
  ink(()=>{
   cut([...edge,edge[0]],1.8,.02,.02);
   // The rolled rim, the fold inside it and the hollow.
   cut(curve(q([[-2,-6],[1,-10.5],[5,-12],[8.6,-9],[9.4,-3.4],[7,3],[4.4,8]]),5),1.7,.25,.4);
   cut(curve(q([[1.2,-7.4],[4.6,-7],[6,-3],[4.6,2],[2,6.4],[2.2,9.4]]),5),1.4,.3,.4);
   area(ring(q([[-2.6,-2],[1.4,-4.6],[3.4,-1.4],[2,3.4],[-1.4,6.8],[-3.2,3.6]]),4));
   for(let i=0;i<6;i++)cut(q([[9.8-i*.75,-5+i*2.5],[11.4-i*.9,-3.6+i*2.5]]),.9);
   for(let i=0;i<4;i++)cut(q([[-.6+i*.3,11.4+i*1.8],[3.6-i*.5,12+i*1.6]]),.8)
  });
  if(t.ring){
   const o=k=>{const l=[];for(let i=0;i<18;i++){const a=i/18*Math.PI*2;l.push([x-1+Math.cos(a)*4.6*k,22.5+Math.sin(a)*6*k])}return l};
   const l=o(1);ink(()=>cut([...l,l[0]],4.4,.01,.01));bare(()=>cut([...l,l[0]],2.2,.01,.01))
  }
 }

 // ---- Beards ----------------------------------------------------------
 // Locks grow from one line to another, the lower row first.
 function grow(a,b,n,w,gray,bend=0,cuts=3){
  const A=curve(a,8),B=curve(b,8);if(coarse){n=Math.ceil(n*.6);w*=1.55;cuts=2}
  for(let i=0;i<n;i++){
   const t=(i+between(.15,.85))/n,k=Math.round(t*(A.length-1)),[x,y]=A[k],[X,Y]=B[k],e=between(-3,3),d=(t-.5)*bend;
   lock(curve([[x,y],[mix(x,X,.35)+d+e*.4,mix(y,Y,.35)],[mix(x,X,.7)+d*1.2-e*.5,mix(y,Y,.7)],[X+e-d*.3,Y+between(-4,4)]],5),w*between(.75,1.25),gray,cuts)
  }
 }
 const jawline=[[47,8],[38,27],[24,40],[8,52],[-10,58],[-26,53],[-37,40]];
 const beards={
  none(){},
  stubble(t){
   const area0=ring([[46,12],[34,30],[16,37],[-4,31],[-26,31],[-38,34],[-34,60],[-24,72],[4,72],[28,58],[44,40]],4);
   within(area0,()=>ink(()=>{
    for(let y=14;y<76;y+=coarse?4.2:3)for(let x=-40;x<50;x+=coarse?4.6:3.2){
     const [mx,my]=P(0,t.low,8);if(Math.abs(x-mx-1)<14&&Math.abs(y-my-1)<6)continue;
     const px=x+between(-1.3,1.3),py=y+between(-1.2,1.2),a=1.9-(px+10)*.012;cut([[px,py],[px+Math.cos(a)*1.4,py+Math.sin(a)*1.4],[px+Math.cos(a)*2.7,py+Math.sin(a)*2.7]],between(.7,1.15),.3,.6)
    }}))
  },
  chops(t){grow([[50,-8],[44,-2],[40,2]],[[47,46],[33,49],[17,44]],10,6.5,t.gray,8);grow([[51,-14],[46,-10],[43,-6]],[[50,28],[42,30],[33,28]],7,5,t.gray,6)},
  moustache(t){
   const [x,y]=P(0,t.low-6,8),g=t.gray;
   grow([[x+3,y-3],[x+5,y-1],[x+7,y+2]],[[x+34,y+3],[x+32,y+11],[x+22,y+14]],6,5.6,g,-10);
   grow([[x-1,y-3],[x-2,y-1],[x-3,y+2]],[[x-21,y+3],[x-20,y+10],[x-13,y+13]],5,4.4,g,8)
  },
  goatee(t){const [x]=P(0,60,8);grow([[x+14,54],[x+4,57],[x-6,57],[x-12,53]],[[x+7,78],[x+2,100],[x-2,99],[x-6,77]],11,6,t.gray,2)},
  full(t){
   const g=t.gray;print(g?PAPER:INK,()=>area(ring([...jawline,[-40,58],[-32,78],[-12,88],[10,84],[34,66],[48,40]],4)));
   grow([[50,6],[42,36],[26,54],[6,64],[-14,66],[-30,58],[-38,44]],[[56,38],[48,66],[30,88],[6,100],[-16,100],[-34,88],[-43,64]],19,9,g,6);
   grow(jawline,[[49,36],[42,56],[28,72],[8,82],[-12,84],[-29,76],[-41,56]],18,8,g,6);
  },
  long(t){
   const g=t.gray;print(g?PAPER:INK,()=>area(ring([...jawline,[-38,70],[-28,105],[-8,125],[14,122],[34,90],[46,46]],4)));
   grow([[46,30],[30,56],[8,68],[-14,70],[-32,58]],[[38,96],[24,122],[4,138],[-14,136],[-34,108]],16,11,g,4,4);
   grow(jawline,[[49,40],[40,70],[24,96],[6,110],[-12,110],[-28,92],[-42,60]],19,9,g,6);
  }
 };

 // ---- Marks -----------------------------------------------------------
 const marks={
  none(){},
  cheek(){scar([P(.82,1),P(.66,13,2),P(.56,25,3),P(.4,40,4)],5)},
  brow(){scar([P(.24,-38),P(.36,-22,2),P(.46,-9,2)],3);scar([P(.5,6),P(.57,20,2),P(.54,38)],3)},
  far(){scar([P(-.22,-37),P(-.33,-20),P(-.4,-6)],3);scar([P(-.42,6),P(-.44,20),P(-.35,36,2)],3)},
  patch(t){
   const w=t.wide,s=t.patch||1,m=s>0?P(.44,-1,3):P(-.42,0,3),r=s>0?17:9.5;
   const strap=[[m[0]-r*.7,m[1]-9],[m[0]-r*2,m[1]-18],[-44*w,-30]],back=[[m[0]+r*.7,m[1]-8],[mix(m[0],56*w,.6),-21],[60*w,-30]];
   for(const [col,k] of [[PAPER,5.4],[INK,3.4]])print(col,()=>{if(s>0||m[0]-r*.7>-44*w)cut(curve(strap,6),k,.02,.02,.06);cut(curve(back,6),k,.02,.02,.06)});
   const o=ring([[m[0]-r,m[1]-8],[m[0]-r*.3,m[1]-12.5],[m[0]+r*.75,m[1]-10.5],[m[0]+r,m[1]-1],[m[0]+r*.55,m[1]+9.5],[m[0]-r*.1,m[1]+13],[m[0]-r*.75,m[1]+7]],5);
   bare(()=>cut([...o,o[0],o[1]],2.4,.01,.01));ink(()=>area(o));
   bare(()=>{for(let i=0;i<5;i++)cut(curve([[m[0]-r*.72+i*1.6,m[1]-5+i*2.4],[m[0]-r*.1,m[1]-8.6+i*2.7],[m[0]+r*(.5-i*.08),m[1]-7+i*2.6]],4),.9,.3,.6)})
  },
  glasses(t){
   const lens=(m,rx,ry)=>{const l=[];for(let i=0;i<22;i++){const a=i/22*Math.PI*2;l.push([m[0]+Math.cos(a)*rx,m[1]+Math.sin(a)*ry])}return l};
   const n=P(.43,1,7),f=P(-.42,1,6),a=lens(n,14,12.5),b=lens(f,8.6,12);
   for(const [col,k] of [[PAPER,3.4],[INK,1.7]])print(col,()=>{
    cut([...a,a[0],a[1]],k,.01,.01,.06);cut([...b,b[0],b[1]],k,.01,.01,.06);
    cut(curve([[n[0]-14,-1],[(n[0]+f[0])/2-3,-5],[f[0]+8,-1]],5),k,.05,.05);cut(curve([[n[0]+14,-2],[34,-5],[50*t.wide,-6]],4),k,.02,.02)
   });
   bare(()=>{cut([[n[0]+7,-8],[n[0]+10.4,-4],[n[0]+11.6,1]],1.5);cut([[f[0]+4,-7.6],[f[0]+6.2,-3.6],[f[0]+6.8,1]],1.1)})
  },
  freckles(t){ink(()=>{for(let i=0;i<46;i++){const u=between(-.72,.85),y=between(9,27)-Math.abs(u)*4;if(Math.abs(u)<.2&&y>18)continue;const [x,Y]=P(u,y,3),r=between(.5,1.15);area([[x-r,Y],[x,Y-r],[x+r*1.2,Y+.2],[x,Y+r]])}})},
  pipe(t){
   const [x,y]=P(-.2,t.low+.4,8);
   const stem=curve([[x+3,y],[x-22,y+7],[x-47,y+15]],6),bowl=ring([[x-46,y+12],[x-44,y-4],[x-56,y-7],[x-60,y+8],[x-55,y+20],[x-48,y+20]],5);
   ink(()=>{cut(stem,6.4,.02,.02,.04);cut([...bowl,bowl[0],bowl[1]],3.4,.01,.01)});bare(()=>{cut(stem,3.6,.02,.02,.04);area(bowl)});
   ink(()=>{for(let i=0;i<6;i++)cut([[x-47-i*.4,y-1+i*3],[x-51,y+i*3],[x-53,y+1+i*3]],.9);area(ring([[x-46,y-4],[x-50,y-6.4],[x-55,y-6],[x-51,y-3.4]],3));cut(part(stem,.3,.95).map(([a,b])=>[a,b+1]),.9)});
   bare(()=>{for(let i=0;i<5;i++)cut(curve([[x-51+i*1.3,y-11],[x-60+i*3,y-26],[x-46+i*2.6,y-44],[x-58+i*3,y-64],[x-48+i*4,y-84]],7),between(.8,1.9),.3,.7)})
  }
 };
 function scar(p,stitches){
  const l=curve(p,6);ink(()=>cut(l,6.2,.25,.35));bare(()=>cut(l,3.7,.25,.35));
  ink(()=>{for(let i=0;i<stitches;i++){const [x,y]=l[Math.round((i+.7)/(stitches+.4)*(l.length-1))];cut([[x-4.4,y-2.2],[x,y],[x+4.4,y+1.8]],1.15,.3,.3)}})
 }
 // A cloth tied over the nose. Only the eyes are left.
 function mask(t){
  const w=t.wide,edge=curve([[-46*w,12],[-39,8],P(0,6,12),P(.12,9,9),[8,16],[30,14],[53*w,2]],5);
  const o=[...edge,[60*w,16],[56,46],[40,68],[16,92],[-8,102],[-30,88],[-41,60],[-46*w,30]],light=t.light;
  print(light?INK:PAPER,()=>cut([...o,o[0],o[1]],3,.01,.01));print(light?PAPER:INK,()=>area(o));
  within(o,()=>print(light?INK:PAPER,()=>{
   if(light){for(let i=0;i<9;i++)cut(curve([[-52,18+i*9],[-26,17+i*9.6],P(0,18+i*9.4,14),[16,26+i*8.6],[40,18+i*7.6],[62,2+i*7]],5),between(2,3.4),.03,.03)}
   fold(curve([[56,4],[30,20],[6,24],P(.05,22,17)],6),9,1.2,2.1,light?1:1.1);fold(curve([[56,10],[34,34],[4,48],[-22,48]],6),10,1.2,2.1,1.1);
   fold(curve([[54,30],[34,54],[8,70],[-20,72]],6),11,1.2,2.2,1.1);fold(curve([[-28,24],[-38,40],[-38,62]],5),6,-.9,2.2,1)
  }));
  if(!light)bare(()=>cut(edge.map(([x,y])=>[x,y+2.4]),1.1,.1,.2))
 }

 // ---- Hair and hats ---------------------------------------------------
 // back is cut before the face and front after it.
 // The white line round a dark shape slips and skips, as a hand does.
 function halo(p,w=2.6,color=PAPER){
  const o=[...p,p[0],p[1]];
  print(color,()=>{let i=0;while(i<o.length-2){const n=Math.floor(between(9,24)),q=o.slice(i,i+n+1);cut(q,w*between(.75,1.2),.12,.12,.38);i+=n-(rnd()<.7?1:0)}})
 }
 const scalp=low=>{return ring([...low,[56,8],[64,-4],[68,-26],[60,-54],[42,-73],[14,-81],[-12,-79],[-34,-67]],5)};
 function strands(a,b,n,w,gray,wild=0,cuts=3){
  const A=curve(a,6),B=curve(b,6);if(coarse){n=Math.ceil(n*.55);w*=1.7;cuts=2}
  sweep(A,B,n,p=>{const x=between(-wild,wild),y=between(-wild,wild)*.5;lock(p.map(([u,v],i)=>{const k=i/p.length;return [u+x*k*k+Math.sin(k*9+wild+x*.12)*wild*.42*k,v+y*k]}),w*between(.7,1.3),gray,cuts,between(.25,.6))})
 }
 // Loose hair starts away from the head, then falls in waves.
 function wave(x,y,a,len,w,gray,swing=.75,fall=.16){
  const p=[],n=20,f=between(0,6.28),k=between(.55,.8),down=Math.PI/2;
  let d=a;
  for(let i=0;i<n;i++){
   p.push([x,y]);const q=d+Math.sin(f+i*k)*swing*(.5+i/n);x+=Math.cos(q)*len/n;y+=Math.sin(q)*len/n;
   d+=Math.atan2(Math.sin(down-d),Math.cos(down-d))*fall
  }
  lock(p,w,gray,coarse?2:3,between(.25,.6))
 }
 // Single hairs that got away.
 const wisps=(n,x0,y0,x1,y1,a0,a1)=>ink(()=>{for(let i=0;i<n;i++){const k=rnd(),p=[],f=between(0,6),l=between(22,44);let x=mix(x0,x1,k),y=mix(y0,y1,k),d=mix(a0,a1,k)+between(-.3,.3);for(let j=0;j<14;j++){p.push([x,y]);const q=d+Math.sin(f+j*.6)*.8;x+=Math.cos(q)*l/14;y+=Math.sin(q)*l/14;d+=(1.6-d)*.08}cut(p,between(.9,1.9),.15,.8)}});
 // The top of a bare head: the mass of hair, then combed lines over it.
 function crown(t,low,curly=false){
  const g=t.gray,o=scalp(low);if(!curly)halo(o,g?3:2.6,g?INK:PAPER);print(g?PAPER:INK,()=>area(o));
  if(!curly)within(o,()=>print(g?INK:PAPER,()=>{sweep(curve([[-46,-34],[-34,-62],[-6,-68],[24,-62],[44,-36],[50,6]],6),curve([[-44,-60],[-20,-84],[14,-88],[50,-74],[70,-36],[70,4]],6),coarse?7:14,l=>{const a=between(0,.6);cut(part(l,a,a+between(.18,.4)),between(.8,1.7),.3,.5)});for(let i=0;i<8;i++)cut(curve([[68-i*1.3,-30+i*1.5],[65-i*1.6,-12+i],[56-i*.8,6-i]],4),between(1,1.8),.2,.5)}))
 }
 const tops={
  long:{
   back(t){const g=t.gray,o=ring([[-28,-66],[-50,-46],[-60,-8],[-62,40],[-72,92],[-50,118],[60,118],[88,96],[80,40],[74,-20],[56,-60],[14,-79]],5);halo(o,2.6,g?INK:PAPER);ink(()=>area(o));
    strands([[-24,-68],[-46,-50],[-56,-14],[-56,30],[-62,74],[-74,108]],[[-20,-60],[-36,-46],[-43,-10],[-42,40],[-36,74],[-46,112]],9,8,g,6);
    strands([[52,-20],[60,20],[62,60],[74,112]],[[46,10],[44,40],[36,74],[30,112]],9,9,g,6)},
   front(t){const g=t.gray;
    print(g?PAPER:INK,()=>area(ring([[-22,-65],[-24,-73],[-12,-79],[4,-80],[8,-68],[-10,-63]],4)));
    strands([[-15,-66],[16,-62],[43,-36],[50,2],[53,46],[60,104]],[[-12,-77],[30,-80],[68,-46],[76,10],[80,56],[92,108]],15,9,g,6);
    strands([[-15,-66],[-29,-60],[-42,-40],[-48,-8],[-50,34],[-54,74]],[[-16,-77],[-38,-68],[-56,-38],[-62,4],[-66,44],[-76,92]],7,6,g,5);
    print(g?PAPER:INK,()=>cut([[-18,-80],[-15.6,-71],[-13.6,-61]],8,.1,.1));print(g?INK:PAPER,()=>cut([[-17,-79],[-15.4,-71],[-14,-62]],1.6,.4,.2))}
  },
  curls:{
   back(t){const g=t.gray,n=coarse?16:30;
    const mass=ring([[-45,-20],[-46,-58],[-14,-88],[30,-88],[66,-64],[82,-20],[84,30],[64,56],[44,30],[36,-20]],5);halo(mass,2.6,g?INK:PAPER);print(g?PAPER:INK,()=>area(mass));
    for(let i=0;i<n;i++){const a=mix(-3.6,.5,(i+between(.1,.9))/n),x=10+Math.cos(a)*50,y=-22+Math.sin(a)*52;wave(x,y,a+between(-.35,.35),between(62,98),between(8,13),g,.85,.15)}
    for(let i=0;i<(coarse?5:11);i++)wave(between(48,72),between(-30,18),between(.3,1.3),between(60,88),between(8,12),g,.8);
    for(let i=0;i<(coarse?4:8);i++)wave(between(-44,-36),between(-48,4),between(2.2,3.2),between(44,72),between(6,10),g,.8)},
   front(t){const g=t.gray,n=coarse?14:26;
    crown(t,[[-45,-34],[-34,-48],[-16,-52],[6,-50],[26,-44],[38,-26],[43,-4],[47,18]],true);
    for(let i=0;i<(coarse?6:13);i++){const x=mix(-24,44,(i+rnd())/(coarse?6:13));wave(x,-88+Math.abs(x-10)*.35+between(0,5),x<-2?between(2.3,3):between(.1,.9),between(34,56),between(8,12),g,.6,.13)}
    for(let i=0;i<n;i++){const k=(i+rnd())/n,near=k>.3,x=near?mix(-10,58,(k-.3)/.7):mix(-14,-40,k/.3),y=-74+Math.abs(x-8)*.34+Math.max(0,x-30)*.5+between(0,12);wave(x,y,near?between(-.2,.8):between(2.4,3.3),near?between(46,84):between(34,60),between(6,11),g,.75,.17)}
    wisps(coarse?2:6,-32,-50,34,-40,2.2,.9)}
  },
  bald:{back(){},front(t){if(t.old<.7)return;grow([[62,-22],[60,-10],[55,-2]],[[74,-2],[72,14],[62,26]],9,6,t.gray,4);bare(()=>{cut(curve([[-20,-58],[-4,-62],[12,-61]],5),1.4)})}},
  crop:{
   back(){},
   front(t){
    const g=t.gray,o=scalp([[-44,-38],[-34,-50],[-14,-53],[8,-50],[26,-48],[38,-34],[45,-20],[47,-4]]);
    halo(o,g?3:7,g?INK:PAPER);print(g?PAPER:INK,()=>area(o));
    const tick=(n,col,w)=>print(col,()=>{for(let i=0;i<n;i++){const a=between(-3,.35),r=between(.72,1.03),x=8+Math.cos(a)*57*r,y=-17+Math.sin(a)*61*r;if(y>-46&&x<40||x<-34&&y>-48)continue;const d=a+between(-.5,.9),l=between(5,10);cut([[x,y],[x+Math.cos(d)*l*.5,y+Math.sin(d)*l*.5],[x+Math.cos(d+.3)*l,y+Math.sin(d+.3)*l]],w,.25,.7)}});
    tick(150,g?PAPER:INK,2.4);tick(g?230:130,g?INK:PAPER,g?1.25:.9);
    const line=curve([[-44,-38],[-34,-50],[-14,-53],[8,-50],[26,-48],[38,-34],[45,-20],[48,0]],7);
    ink(()=>{for(let i=0;i<line.length;i++){const [x,y]=line[i];cut([[x+3,y-5],[x+between(-1,1),y],[x+between(-5,1),y+between(3,7)]],2,.3,.7)}})}
  },
  bun:{
   back(t){const g=t.gray;print(PAPER,()=>area(ring([[60,-40],[66,-66],[86,-72],[100,-54],[96,-32],[76,-26]],5)));print(g?PAPER:INK,()=>area(ring([[60,-40],[67,-64],[86,-70],[98,-54],[94,-34],[76,-28]],5)));
    for(let i=0;i<7;i++){const r=4+i*2;lock(ring([[80-r,-49],[80,-49-r],[80+r,-49],[80,-49+r]],5),4.4,g,2)}
    grow([[74,-32],[66,-22]],[[92,14],[74,18]],5,4,g,6)},
   front(t){const g=t.gray;crown(t,[[-44,-40],[-28,-55],[-4,-58],[20,-52],[38,-34],[47,-6]]);
    strands([[-44,-40],[-26,-62],[8,-72],[44,-62],[72,-46]],[[48,-2],[52,-10],[58,-18],[64,-28],[72,-42]],20,7.5,g,2);
    ink(()=>{for(let i=0;i<6;i++)cut(curve([[mix(-30,40,i/5),-54+Math.abs(i-2)*3],[mix(-38,46,i/5)+between(-6,3),-42+i*2],[mix(-40,45,i/5)+between(-3,3),-28+i*4]],6),1.1,.2,.8)})}
  },
  hood:{
   back(t){const o=ring([[-58,100],[-64,40],[-62,-20],[-50,-66],[-14,-96],[30,-98],[66,-74],[86,-28],[90,40],[104,110]],5);halo(o,3);ink(()=>area(o));
    strands([[-14,-66],[-34,-52],[-46,-16],[-47,20],[-44,60]],[[-18,-72],[-44,-58],[-55,-16],[-56,26],[-54,66]],5,6,t.gray,5)},
   front(t){
    strands([[-10,-64],[20,-54],[40,-28],[46,4],[44,40]],[[-4,-72],[34,-66],[54,-30],[58,14],[56,56]],7,7,t.gray,6);
    const inner=curve([[-46,62],[-54,24],[-54,-18],[-43,-52],[-14,-71],[18,-68],[42,-46],[54,-12],[56,24],[50,58],[34,84]],7);
    const outer=curve([[40,118],[104,112],[90,40],[86,-28],[66,-74],[30,-98],[-14,-96],[-50,-68],[-63,-20],[-65,40],[-58,96]],7);
    ink(()=>area([...inner,...outer]));
    bare(()=>{cut(inner,1.8,.1,.1,.3);
     fold(inner.map(([x,y])=>[x+(x>0?2:-1),y-1.5]),11,-1.05,1.75,1);
     fold(curve([[-54,-44],[-28,-80],[10,-87],[42,-72],[64,-38],[72,6],[74,50],[66,92]],8),13,-.95,1.8,1.05);
     fold(curve([[-30,-86],[6,-95],[40,-88],[66,-62],[80,-22],[84,30],[90,80]],8),9,.95,2,1);
     cut(curve([[16,-70],[46,-80],[62,-70]],6),1.2);cut(curve([[44,-44],[68,-46],[80,-34]],6),1.2);cut(curve([[56,10],[72,16],[86,34]],6),1.2)})}
  },
  tricorne:{
   back(t){tops.tail.back(t)},
   front(t){
    tops.tail.front(t);
    const crown=ring([[-44,-50],[-38,-78],[-14,-94],[18,-95],[44,-80],[56,-46]],5);halo(crown);ink(()=>area(crown));
    bare(()=>{for(let i=0;i<9;i++)cut(curve([[-32+i*6,-74-Math.sin(i/2.6)*8],[-20+i*5.2,-86-Math.sin(i/2.6)*5],[-4+i*4.6,-88]],4),1,.3,.6)});
    const low=curve([[-92,-52],[-66,-43],[-34,-38],[0,-37],[36,-39],[70,-46],[106,-62]],7),high=curve([[-92,-52],[-68,-64],[-44,-74],[-22,-88],[-10,-84],[12,-72],[44,-72],[76,-70],[106,-62]],7),brim=[...low,...high.slice(1,-1).reverse()];
    halo(brim,3);ink(()=>area(brim));
    bare(()=>{
     const lace=high.map(([x,y],i)=>[x,y+4.6*Math.sin(Math.PI*clamp(i/high.length*1.02))+.4]);cut(lace,2.7,.12,.12,.1);
     fold(curve([[-74,-52],[-44,-60],[-16,-72],[8,-62],[40,-60],[84,-60]],8),13,1.15,1.9,.95);
     cut(low.map(([x,y])=>[x,y-2.2]),1.2,.3,.3)});
    if(t.trim){const o=[-14,-66];bare(()=>area(ring([[-24,-66],[-20,-76],[-9,-77],[-4,-68],[-8,-58],[-19,-57]],4)));ink(()=>{for(let i=0;i<9;i++){const a=i/9*6.28;cut([[o[0]+Math.cos(a)*2.6,o[1]+Math.sin(a)*2.6],[o[0]+Math.cos(a)*8,o[1]+Math.sin(a)*8.4]],1.5,.5,.5)}})}}
  },
  tail:{ // hair drawn back under a hat, tied with a ribbon
   back(t){const g=t.gray;strands([[50,-10],[64,8],[70,40],[74,86]],[[60,-30],[76,2],[84,40],[92,84]],6,7,g,5);for(const l of [[[66,14],[50,6],[48,20]],[[70,13],[88,2],[90,17]]]){bare(()=>cut([...ring(l,4),l[0]],3.4,.01,.01));ink(()=>area(ring(l,4)))}
    bare(()=>area(ring([[63,9],[73,8],[74,18],[64,19]],4)));ink(()=>{cut([[66,9],[67,18]],1.2);cut([[70,9],[71,18]],1.2)});for(const l of [[[66,18],[60,30],[62,42]],[[71,18],[80,28],[80,44]]]){bare(()=>cut(l,7,.2,.05));ink(()=>cut(l,4.6,.2,.05))}},
   front(t){const g=t.gray;strands([[-42,-40],[-10,-52],[28,-48],[50,-24],[62,6]],[[-30,-60],[4,-68],[44,-62],[64,-36],[70,0]],9,8,g,2);strands([[38,-40],[44,-20],[45,4]],[[52,-40],[54,-16],[54,2]],5,5,g,3)}
  },
  slouch:{
   back(t){(t.flow?tops.long:tops.tail).back(t)},
   front(t){
    (t.flow?tops.long:tops.tail).front(t);
    const crown=ring([[-41,-44],[-41,-74],[-27,-95],[0,-101],[28,-97],[47,-78],[52,-44],[10,-34]],5);halo(crown,3);ink(()=>area(crown));
    bare(()=>{fold(curve([[-26,-93],[2,-98],[28,-93],[44,-76]],7),23,1.3,1.9,1);fold(curve([[-36,-80],[-38,-66],[-37,-54]],6),12,-.9,2,1);cut(curve([[-10,-94],[-2,-84],[14,-82]],5),1.5);
     cut(curve([[-41,-58],[-14,-53],[18,-54],[51,-60]],6),3.6,.05,.05)});
    // Soft felt: the brim hangs at both ends.
    const top=curve([[-104,-8],[-84,-34],[-46,-52],[4,-56],[52,-53],[88,-37],[114,-4]],7),low=curve([[-104,-8],[-72,-22],[-38,-29],[4,-31],[46,-29],[82,-20],[114,-4]],7),brim=[...low,...top.slice(1,-1).reverse()];
    halo(brim,3);ink(()=>area(brim));
    bare(()=>{fold(part(top,.05,.98).map(([x,y])=>[x,y+3]),15,1.05,1.7,1);cut(low.map(([x,y])=>[x,y-2.2]),1.3,.2,.2)});
    if(t.trim){ // A long feather, laid back.
     const spine=curve([[36,-60],[56,-86],[84,-95],[112,-84],[130,-60]],7),up=curve([[36,-60],[46,-92],[80,-112],[116,-100],[130,-60]],7),down=curve([[36,-60],[60,-72],[84,-76],[108,-66],[130,-60]],7),o=[...up,...down.slice(1,-1).reverse()];
     ink(()=>cut([...o,o[0]],3,.01,.01));bare(()=>area(o));within(o,()=>ink(()=>{cut(spine,1.7,.1,.4);fold(spine,17,-.8,1.9,1);fold(spine,15,.75,1.9,1.2)}))}}
  },
  knit:{
   back(t){(t.flow?tops.long:tops.bald).back(t)},
   front(t){
    if(t.flow)tops.long.front(t);else strands([[36,-34],[45,-14],[46,8]],[[56,-34],[60,-8],[62,14]],7,6,t.gray,4);
    const dome=ring([[-47,-44],[-42,-72],[-20,-92],[10,-99],[44,-92],[72,-74],[92,-44],[90,-22],[74,-16],[60,-34],[10,-52]],5);halo(dome,3);ink(()=>area(dome));
    within(dome,()=>bare(()=>{sweep(curve([[-46,-46],[-40,-76],[-8,-94],[30,-90],[68,-64],[88,-28]],7),curve([[66,-22],[62,-46],[66,-58],[72,-56],[80,-44],[88,-28]],7),13,p=>{fold(p,4.6,.7,1.9,1)})}));
    const low=curve([[-48,-30],[-28,-38],[4,-40],[34,-33],[54,-18],[66,2]],7),high=curve([[-52,-47],[-30,-59],[6,-62],[42,-54],[64,-36],[78,-10]],7),cuff=[...low,...high.slice().reverse()];
    halo(cuff,3);ink(()=>area(cuff));
    bare(()=>{for(let i=0;i<low.length;i+=.62){const j=Math.min(low.length-2,Math.floor(i)),f=i-j,a=[mix(low[j][0],low[j+1][0],f),mix(low[j][1],low[j+1][1],f)],b=[mix(high[j][0],high[j+1][0],f),mix(high[j][1],high[j+1][1],f)];cut([[mix(a[0],b[0],.14),mix(a[1],b[1],.14)],[mix(a[0],b[0],.5)+.8,mix(a[1],b[1],.5)],[mix(a[0],b[0],.88),mix(a[1],b[1],.88)]],1.75-i/low.length*.9,.25,.3)}})}
  },
  kerchief:{
   back(t){const g=t.gray;
    if(t.flow)tops.long.back(t);
    const a=curve([[60,-6],[82,2],[92,26],[88,46]],5),b=curve([[62,-10],[90,-14],[106,-2],[118,-6]],5);for(const p of [a,b]){ink(()=>cut(p,17,.5,.12,.05));bare(()=>cut(p,13.6,.5,.12,.05));ink(()=>{cut(p.map(([x,y])=>[x+1,y+2]),1.3,.2,.4);cut(p.map(([x,y])=>[x-1.4,y-2]),1,.2,.5)})}},
   front(t){
    if(t.flow)strands([[40,-30],[48,0],[50,40],[52,80]],[[62,-20],[70,10],[74,50],[84,90]],8,8,t.gray,6);else strands([[36,-34],[45,-12],[46,10]],[[56,-34],[60,-8],[60,14]],6,5,t.gray,4);
    const o=ring([[-47,-30],[-24,-41],[4,-43],[30,-36],[48,-18],[60,-2],[68,-6],[69,-26],[60,-52],[42,-70],[14,-79],[-12,-77],[-34,-66],[-46,-48]],5);
    ink(()=>cut([...o,o[0],o[1]],4,.01,.01));bare(()=>area(o));
    within(o,()=>ink(()=>{
     if(t.trim)sweep(curve([[-50,-34],[-10,-46],[34,-38],[64,-4]],6),curve([[-34,-74],[10,-86],[56,-66],[74,-20]],6),6,p=>cut(p,4.4,.02,.02,.1));
     else for(let j=0;j<6;j++)for(let i=0;i<11;i++){const x=-46+i*11+(j%2)*5.5,y=-76+j*9+Math.max(0,x-20)*.4-Math.max(0,-20-x)*-.3,r=2.3;area([[x-r,y],[x-r*.2,y-r],[x+r,y-r*.2],[x+r*.4,y+r]])}
     fold(curve([[-10,-78],[30,-74],[60,-48],[69,-14]],7),17,2.2,1.7,1.1);fold(curve([[66,-10],[44,-34],[14,-48],[-20,-50]],7),10,1.9,2.1,.9);
     cut(curve([[64,-8],[44,-30],[10,-46],[-36,-42]],7),1.4,.1,.6)}));
    const k=ring([[56,-10],[64,-18],[74,-12],[74,0],[64,4],[57,0]],4);ink(()=>cut([...k,k[0],k[1]],3.4,.01,.01));bare(()=>area(k));ink(()=>{for(let i=0;i<4;i++)cut([[59+i*2,-12+i],[64+i*2,-7],[68+i,1-i]],1)})}
  },
  bonnet:{
   back(t){if(t.flow)tops.long.back(t);const o=ring([[-58,-34],[-62,-64],[-42,-94],[-4,-106],[40,-102],[76,-78],[88,-42],[78,-6],[62,14],[40,0]],5);ink(()=>cut([...o,o[0],o[1]],4,.01,.01));bare(()=>area(o));
    within(o,()=>ink(()=>{for(const [a,l] of [[[[-54,-44],[-40,-78],[-2,-96],[44,-88],[74,-50],[72,-6]],16],[[[-40,-58],[-10,-80],[34,-76],[62,-44],[62,-4]],12]])fold(curve(a,8),l,.9,2.1,1.1);fold(curve([[80,-70],[88,-40],[78,-4],[60,14]],6),20,1.9,1.7,1.4)}))},
   front(t){
    strands([[-16,-60],[18,-54],[40,-30],[46,0]],[[-14,-70],[28,-68],[56,-36],[58,8]],8,7,t.gray,3);strands([[-18,-60],[-34,-52],[-44,-32]],[[-20,-68],[-42,-60],[-52,-34]],4,5,t.gray,2);
    // The frill, pressed into pleats.
    const a=curve([[-54,-22],[-46,-46],[-20,-63],[14,-62],[40,-44],[52,-16],[56,16]],8),b=curve([[-66,-26],[-58,-60],[-26,-82],[18,-82],[56,-58],[70,-20],[70,20]],8),e=[];
    for(let i=0;i<a.length;i++){const k=i%4<2?.1:-.12;e.push([a[i][0]+(a[i][0]-b[i][0])*k,a[i][1]+(a[i][1]-b[i][1])*k])}
    const o=[...e,...b.slice().reverse()];ink(()=>cut([...o,o[0]],3.2,.01,.01));bare(()=>area(o));
    ink(()=>{for(let i=0;i<a.length;i+=2){const s=i%4?1:.62;cut([[e[i][0],e[i][1]],[mix(a[i][0],b[i][0],.4),mix(a[i][1],b[i][1],.4)],[mix(a[i][0],b[i][0],s),mix(a[i][1],b[i][1],s)]],1.5+i/a.length*1.3,.1,.8)}
     const band=a.map((p,i)=>[mix(p[0],b[i][0],.86),mix(p[1],b[i][1],.86)]);cut(band,t.trim?5:2,.05,.05)})}
  },
  shawl:{
   back(t){const o=ring([[-56,60],[-58,0],[-52,-50],[-22,-84],[20,-86],[58,-66],[80,-24],[84,30],[76,80],[20,110],[-40,100]],5);ink(()=>cut([...o,o[0],o[1]],4,.01,.01));bare(()=>area(o))},
   front(t){
    strands([[-14,-60],[18,-54],[40,-28],[46,4]],[[-10,-72],[30,-68],[54,-30],[56,14]],7,6,t.gray,2);strands([[-16,-60],[-34,-50],[-44,-26]],[[-18,-70],[-42,-60],[-52,-28]],4,5,t.gray,2);
    const inner=curve([[-24,78],[-46,50],[-53,8],[-52,-28],[-42,-54],[-14,-70],[18,-67],[42,-46],[52,-10],[50,28],[32,60],[2,82]],7),outer=curve([[4,108],[56,96],[82,50],[83,-10],[66,-58],[26,-86],[-18,-85],[-50,-58],[-60,-10],[-58,44],[-42,82]],7),o=[...inner,...outer];
    ink(()=>cut([...o,o[0],o[1]],3.4,.005,.005));bare(()=>area(o));
    within(o,()=>ink(()=>{
     cut(inner,2,.02,.02);
     if(t.trim){cut(inner.map(([x,y])=>[x+(x+2)*.13,y+(y-4)*.13]),2.6,.02,.02);cut(inner.map(([x,y])=>[x+(x+2)*.2,y+(y-4)*.2]),1.2,.02,.02)}
     fold(curve([[-14,-72],[18,-69],[44,-48],[55,-10],[53,30],[34,62],[2,84]],8),15,-.8,1.7,1.2);
     fold(curve([[22,-86],[64,-58],[82,-10],[80,50],[56,96]],8),17,1.3,1.6,1.5);
     fold(curve([[-50,-50],[-59,-10],[-57,44],[-34,82]],7),6,-.7,2.4,1);
     cut(curve([[0,84],[34,70],[60,40],[72,-4]],6),1.6,.2,.6);cut(curve([[2,86],[40,82],[70,58]],6),1.6,.2,.6)}));
    // Tied under the chin: two ends and a pulled knot.
    for(const p of [[[-12,86],[-34,92],[-48,112],[-46,134]],[[-4,88],[14,98],[24,116],[20,136]]]){const e=curve(p,6);ink(()=>cut(e,21,.5,.05));bare(()=>cut(e,17,.5,.05));ink(()=>{cut(e.map(([x,y])=>[x-3,y+1]),1.6,.1,.5);cut(e.map(([x,y])=>[x+3,y]),1.3,.1,.6);cut(e,1.1,.1,.7)})}
    const k=ring([[-20,82],[-14,74],[-2,73],[6,80],[3,92],[-8,96],[-18,92]],4);ink(()=>cut([...k,k[0],k[1]],3.8,.01,.01));bare(()=>area(k));
    ink(()=>{for(let i=0;i<6;i++)cut(curve([[-17+i*3.6,78-(i%2)],[-13+i*2.4,84],[-15+i*3.4,91]],4),1.5,.4,.4)})}
  }
 };

 // ---- Neck and clothes ------------------------------------------------
 function neck(){
  const o=[[-10,56],[-7,86],[-24,130],[74,130],[61,84],[57,10],[20,36]];
  ink(()=>cut([...o,o[0]],3,.01,.01));bare(()=>area(o));
  within(o,()=>ink(()=>{
   // The chin throws its shadow here, then the light comes back.
   area(curve([[-20,50],[-6,78],[16,77],[36,62],[50,36],[70,20],[60,0],[0,40],[-20,50]],5));
   for(let i=0;i<44;i++){const x=mix(-10,60,(i+rnd())/44),y=76-Math.max(0,x-6)*.92,l=between(7,20)+(i%3?0:between(6,18));cut(curve([[x+2,y-6],[x-1,y+l*.5],[x-7,y+l]],3),between(1.6,3),.05,.9)}
   cut(curve([[56,30],[40,72],[16,106]],6),3,.2,.4);sweep(curve([[44,64],[38,92],[30,122]],6),curve([[62,30],[64,74],[74,120]],6),9,p=>cut(p,2.4,.1,.4))
  }))
 }
 const body=()=>curve([[-140,130],[-112,104],[-74,88],[-36,82],[-14,96],[10,104],[40,92],[64,70],[92,80],[122,98],[150,130]],6);
 const clothes={
  coat(t){
   const o=body();halo(o,3);ink(()=>area(o));
   bare(()=>{fold(curve([[-40,86],[-78,94],[-112,110]],6),15,-1.2,1.9,1);fold(curve([[64,76],[96,88],[126,108]],6),17,1.15,1.9,1);cut(curve([[-52,90],[-44,106],[-46,126]],5),1.4);cut(curve([[84,84],[76,104],[80,126]],5),1.4)});
   // A collar turned up against the wind.
   const near=ring([[8,104],[34,88],[60,46],[76,40],[86,74],[72,100],[40,124],[6,124]],5),far=ring([[-14,100],[-34,84],[-47,58],[-56,62],[-60,92],[-40,122],[-10,124]],5);
   for(const l of [far,near]){halo(l,3);ink(()=>area(l))}
   bare(()=>{fold(curve([[76,46],[84,74],[70,98],[42,120]],7),14,1.5,1.7,1.05);fold(curve([[60,50],[36,90],[10,108]],7),10,-1.1,1.9,1);fold(curve([[-52,64],[-38,88],[-14,106]],6),9,1.2,1.9,1)})
  },
  shirt(t){
   const o=body();ink(()=>cut(o,4,.01,.01));bare(()=>area(o));
   within(o,()=>ink(()=>{for(const [a,l,d] of [[[[-38,84],[-80,94],[-120,116]],14,-1.1],[[[60,76],[96,88],[130,112]],26,1.3],[[[36,96],[44,112],[40,130]],16,-.4],[[[-30,90],[-36,108],[-34,128]],13,-.5]])fold(curve(a,7),l,d,1.8,1.3);sweep(curve([[70,80],[80,104],[86,130]],5),curve([[126,96],[132,112],[140,130]],5),11,p=>cut(p,1.7,.3,.3))}));
   for(const l of [curve([[-12,104],[-30,90],[-44,72],[-56,84],[-52,112],[-36,126],[-12,104]],2),curve([[-4,106],[26,92],[58,56],[74,66],[70,100],[30,128],[-4,106]],2)]){ink(()=>cut([...l,l[0],l[1]],3.6,.01,.01));bare(()=>area(l));within(l,()=>ink(()=>fold(l.slice(0,Math.floor(l.length*.62)),8,1.2,2,1)))}
   ink(()=>{cut([[-14,108],[-8,118],[-2,130]],2);cut([[-6,122],[2,114],[8,124]],1.6)})
  },
  scarf(t){
   clothes.coat(t);
   const a=curve([[-46,66],[-28,82],[6,88],[40,72],[64,42]],8),b=curve([[-54,84],[-34,108],[8,118],[54,100],[80,62]],8),o=[...a,...b.slice().reverse()],l=t.pale;
   print(l?INK:PAPER,()=>cut([...o,o[0],o[1]],3.6,.005,.005));print(l?PAPER:INK,()=>area(o));
   within(o,()=>print(l?INK:PAPER,()=>{for(let i=0;i<4;i++){const k=.1+i*.24;fold(a.map((p,j)=>[mix(p[0],b[j][0],k),mix(p[1],b[j][1],k)]),l?7:8,1.05,1.8,l?1.15:1.05)}cut(a.map((p,j)=>[mix(p[0],b[j][0],.48),mix(p[1],b[j][1],.5)]),2,.1,.2)}))
  },
  cloak(t){
   const o=curve([[-140,130],[-118,98],[-82,78],[-50,72],[-30,84],[4,92],[42,80],[66,54],[92,62],[124,86],[150,130]],6);halo(o,3);ink(()=>area(o));
   bare(()=>{fold(curve([[-50,76],[-20,94],[20,96],[52,78],[68,58]],8),12,1.1,1.7,1.05);fold(curve([[-84,80],[-46,100],[10,112],[62,96],[92,66]],8),13,1.1,1.7,1.05);fold(curve([[-120,102],[-70,116],[0,130]],7),13,1.1,1.8,1.05);fold(curve([[126,90],[96,104],[56,122]],7),14,-1.9,1.8,1.05);fold(curve([[-54,74],[-88,82],[-122,104]],6),8,-1.1,2,1)})
  },
  none(){}
 };

 // ---- What stands behind ----------------------------------------------
 const flat=(n,y0,y1,w0,w1,slope,thin)=>{if(coarse)n=Math.ceil(n*.6);for(let i=0;i<n;i++){const k=i/n,y=mix(y0,y1,k)+between(-1.5,1.5);for(let x=-150+between(0,40);x<150;){const l=between(14,60);if(rnd()>thin)cut(curve([[x,y+x*slope],[x+l*.5,y+(x+l*.5)*slope+between(-1,1)],[x+l,y+(x+l)*slope]],3),mix(w0,w1,k)*between(.6,1.3),.35,.5);x+=l+between(3,22)}}};
 const skies={
  wind(){bare(()=>flat(44,-120,130,.9,2.1,-.16,.3))},
  moon(){bare(()=>{flat(26,-110,120,.8,1.4,-.14,.55);const o=[];for(let i=0;i<96;i++){const a=i/96*6.283,r=74+between(-.5,.5);o.push([46+Math.cos(a)*r,-34+Math.sin(a)*r])}area(o)});ink(()=>{for(let i=0;i<34;i++){const x=between(-10,104),y=between(-100,34),l=between(8,26);cut([[x,y],[x+l/2,y-l*.09],[x+l,y-l*.24]],between(.7,1.7),.4,.5)}})},
  day(){bare(()=>area([[-150,-150],[150,-150],[150,150],[-150,150]]));ink(()=>flat(40,-118,130,2,1,-.1,.22))},
  rays(){
   bare(()=>area([[-160,-160],[160,-160],[160,160],[-160,160]]));
   ink(()=>{const n=coarse?34:58;for(let i=0;i<n;i++){const a=(i+between(.1,.9))/n*6.283,x=Math.cos(a),y=Math.sin(a),f=between(58,82),l=230;cut([[8+x*f,-14+y*f],[8+x*(f+l)*.5,-14+y*(f+l)*.5],[8+x*l,-14+y*l]],between(4,9),.95,.02)}})
  },
  masts(){
   // Black at the top, open paper where the sky meets the water.
   bare(()=>{const n=coarse?20:32;for(let i=0;i<n;i++){const k=i/n;cut(curve([[-150,mix(-110,48,k**.86)],[-60,mix(-110,48,k**.86)+between(-3,2)],[40,mix(-110,48,k**.86)+between(-3,2)],[150,mix(-110,48,k**.86)-4]],8),.5+k*k*6.6,.02,.02,.22)}});
   ink(()=>{
    for(const [x,y,h] of [[-106,58,132],[-78,56,88],[96,58,140],[74,56,92]]){cut([[x,y],[x+1,y-h/2],[x+.5,y-h]],4.4,.02,.3);for(const k of [.42,.7]){cut([[x-22*k-6,y-h*k+3],[x,y-h*k],[x+22*k+6,y-h*k-2]],2.8,.1,.1)}for(const s of [-1,1]){cut([[x,y-h*.94],[x+s*13,y-h*.4],[x+s*24,y]],1.1,.1,.1);cut([[x,y-h*.7],[x+s*9,y-h*.35],[x+s*15,y]],1,.1,.1)}}
    area([[-150,46],[-126,50],[-64,50],[-50,42],[-56,70],[-150,72]]);area([[150,44],[122,49],[66,50],[56,43],[62,70],[150,72]]);area([[-150,68],[150,66],[150,150],[-150,150]])});
   bare(()=>flat(12,70,130,1.2,2,0,.35))
  },
  rain(){bare(()=>{for(let i=0;i<(coarse?60:150);i++){const x=between(-150,150),y=between(-130,120),l=between(7,20);cut([[x,y],[x-l*.2,y+l*.5],[x-l*.42,y+l]],between(.8,1.7),.4,.5)}})}
 };

 // ---- Who it was ------------------------------------------------------
 // Ten faces. Each changes the shape of the head first and the small things after.
 const beak=(long,hook,wide,up=0,broken=0)=>({long,hook,wide,up,break:broken}),lips=(wide,full,smile,gape=0)=>({wide,full,smile,gape});
 const faces=[
  {id:'weary',turn:.48,wide:1,jaw:1,chin:2,gaunt:.5,old:.8,heavy:.6,open:.85,slant:-1.6,look:.09,hood:.4,brow:1.2,frown:.2,low:45,nose:beak(2,.4,1.1),mouth:lips(1.05,.8,-1)},
  {id:'sharp',young:1,turn:.5,wide:.96,jaw:.84,chin:0,gaunt:.1,old:0,heavy:.1,open:1.2,slant:1.5,look:.1,brow:.6,arch:1,frown:0,low:42,nose:beak(-3,-.7,.9,1),mouth:lips(.95,1.35,.6)},
  {id:'withered',turn:.54,wide:.93,jaw:.95,chin:7,gaunt:1.1,old:1.5,heavy:.5,open:.8,slant:-1,look:.06,hood:.7,brow:1.1,arch:.3,frown:.5,low:47,gray:true,nose:beak(7,2,1.15),mouth:lips(1.1,.3,-1.2)},
  {id:'brute',turn:.42,wide:1.1,jaw:1.18,chin:4,gaunt:.1,old:.6,heavy:1.6,open:.68,slant:.2,look:.05,hood:.9,brow:2.3,frown:1.1,low:46,nose:beak(0,.2,1.5,0,2.6),mouth:lips(1.25,.8,-1.3)},
  {id:'round',young:1,turn:.4,wide:1.12,jaw:1.1,chin:-5,gaunt:0,old:.1,heavy:.2,open:1.35,slant:.3,look:-.06,brow:.9,arch:.7,frown:0,low:40,nose:beak(-6,-.6,1.3,1.4),mouth:lips(.95,1.3,.9)},
  {id:'gaunt',turn:.58,wide:.9,jaw:.86,chin:6,gaunt:1.3,old:.7,heavy:1,open:.95,slant:-.4,look:.1,brow:1.5,frown:.8,low:46,nose:beak(5,1.6,.95),mouth:lips(.95,.5,-.5)},
  {id:'proud',young:1,turn:.46,wide:1.03,jaw:.97,chin:1,gaunt:.25,old:.15,heavy:.4,open:1.05,slant:.8,look:.08,brow:1.2,arch:.5,frown:0,low:43,nose:beak(-1,-.3,1.55),mouth:lips(1.2,1.75,.1)},
  {id:'sly',turn:.52,wide:.98,jaw:.9,chin:3,gaunt:.6,old:.5,heavy:.3,open:.62,slant:2,look:.12,hood:.2,brow:.9,arch:1.3,frown:0,low:44,nose:beak(3,.9,.9),mouth:lips(1.25,.7,2.4)},
  {id:'hearty',turn:.44,wide:1.08,jaw:1.12,chin:-1,gaunt:0,old:.75,heavy:.7,open:.9,slant:-.7,look:-.02,hood:.3,brow:1.7,arch:.4,frown:0,low:42,nose:beak(0,.2,1.65,.8),mouth:lips(1.2,.8,1.4,5)},
  {id:'stern',turn:.56,wide:.97,jaw:1.06,chin:4,gaunt:.45,old:1,heavy:.9,open:.78,slant:.9,look:.07,brow:1.4,arch:-.2,frown:1.1,low:46,nose:beak(4,.7,1),mouth:lips(1,.45,-.9)}
 ];
 // Every list has its own length, so the same two parts seldom meet again. Neighbours
 // never share one, and dark heads and light heads take turns.
 const list=s=>s.split(' ');
 const lists={
  top:list('slouch curls shawl tricorne bald hood kerchief long knit bonnet crop bun'),
  face:[8,9,4,7,0,5,1,2,6,3],
  beard:list('goatee long none stubble moustache none chops full none'),
  mark:list('none glasses none brow freckles mask none patch cheek none far none pipe'),
  sky:list('masts rays rain day moon wind day'),
  wear:list('shirt scarf coat cloak')
 };
 const shades={slouch:.8,tricorne:.7,hood:.5,shawl:.2,bonnet:.15,knit:.4,kerchief:.25,long:.2,curls:.3},drops={slouch:9,tricorne:8,hood:4,shawl:4,bonnet:6,knit:8,kerchief:7,bald:0};
 function thief(number){
  const i=number-1,r=random(number*7919+13),pick=(l,k=i)=>l[((k%l.length)+l.length)%l.length],turn=Math.floor(i/12);
  const f=faces[pick(lists.face)],t={...f,top:pick(lists.top),sky:pick(lists.sky),wear:pick(lists.wear,i+turn),mark:pick(lists.mark),beard:pick(lists.beard)};
  const vary=(k,a)=>t[k]+=(r()-.5)*2*a;
  vary('turn',.04);vary('wide',.03);vary('jaw',.04);vary('chin',1.5);vary('open',.08);vary('slant',.4);vary('low',1);
  t.nose={...f.nose,long:f.nose.long+(r()-.5)*3,wide:f.nose.wide+(r()-.5)*.16};t.mouth={...f.mouth,wide:f.mouth.wide+(r()-.5)*.12};
  t.hood=t.hood||0;t.arch=t.arch||0;t.gray=!!t.gray||t.old>=1||turn%4===(i*3+2)%4;
  // The same hat comes back every twelfth thief, so it is worn another way each time.
  t.trim=turn%2===0;t.flow=(turn+1>>1)%2===0;t.pale=t.light=r()<.5;t.ring=r()<.35;t.patch=r()<.55?1:-1;
  // A bonnet, a shawl and a knot of hair are worn without a beard, and so are the youngest faces.
  if(/bonnet|shawl|bun/.test(t.top)||f.young)t.beard='none';
  if(t.mark==='pipe'&&/full|long/.test(t.beard))t.beard='moustache';
  if(t.mark==='glasses')t.look*=.3;
  t.shade=shades[t.top]||0;t.drop=drops[t.top]??5;t.tilt=(r()-.5)*.16;t.mirror=i%2===1;t.seed=number*7919;
  return t
 }
 function portrait(t){
  rnd=random(t.seed);head={cos:Math.cos(t.turn),sin:Math.sin(t.turn),wide:t.wide};
  const s=shape(t),top=tops[t.top];model(t);
  const worn=f=>{c.save();c.translate(0,t.drop);c.scale(t.wide,1);f(t);c.restore()},tilted=f=>{c.save();c.translate(10,60);c.rotate(t.tilt);c.translate(-10,-60);f();c.restore()};
  ink(()=>area([[-160,-160],[160,-160],[160,160],[-160,160]]));skies[t.sky](t);
  tilted(()=>worn(top.back));neck(t);clothes[t.wear](t);
  tilted(()=>{
   ink(()=>cut([...s.face,s.face[0],s.face[1]],2.6,.005,.005));
   bare(()=>area(s.face));within(s.face,()=>ink(()=>{skin(t);if(/slouch|tricorne|knit/.test(t.top))brimShade(t)}));
   ear(t);within(s.face,()=>{eye(t,-1);eye(t,1);lines(t)});nose(t);
   if(t.mark==='mask')mask(t);
   else{
    within(s.face,()=>mouth(t));
    c.save();c.scale(t.wide*Math.sqrt(t.jaw),1);c.translate(0,26);c.scale(1,1+t.chin/46);c.translate(0,-26);if(t.beard!=='stubble')beards[t.beard](t);c.restore();
    if(t.beard==='stubble')within(s.face,()=>beards.stubble(t));
    if(/full|long|goatee/.test(t.beard))beards.moustache(t)
   }
   brow(t,-1);brow(t,1);
   // A pipe sticks out through the hair, the rest lies under it.
   const mark=marks[t.mark];if(mark&&t.mark!=='pipe')mark(t);
   worn(top.front);if(t.mark==='pipe')mark(t)
  });
  // The block was never quite clean.
  const n=coarse?20:190,fleck=k=>{for(let i=0;i<k;i++){const x=between(-135,135),y=between(-120,120),r=between(.16,.6);area([[x-r*1.6,y],[x,y-r],[x+r,y+r*.3],[x,y+r]])}};
  bare(()=>fleck(n));ink(()=>fleck(n/2))
 }

 // ---- The sheet -------------------------------------------------------
 const font=(size,style='')=>(style?style+' ':'')+size+'px Georgia,"Times New Roman",serif';
 // Words shrink until they fit. Far too long ones lose their end.
 function text(s,x,y,size,max,style='',least=9){
  c.fillStyle=INK;c.font=font(size,style);let w=c.measureText(s).width;
  if(w>max){size=Math.max(least,Math.floor(size*max/w*10)/10);c.font=font(size,style);w=c.measureText(s).width}
  while(w>max&&s.length>1){s=s.replace(/…$/,'').slice(0,-1).trimEnd()+'…';w=c.measureText(s).width}
  c.fillText(s,x-w/2,y);return w
 }
 function heading(s,y,size,x0,x1){
  c.font=font(size,'bold');c.fillStyle=INK;
  const need=c.measureText(s).width,room=x1-x0-3*s.length;if(need>room)c.font=font(Math.floor(size*room/need*10)/10,'bold');
  const w=[...s].map(l=>c.measureText(l).width),sum=w.reduce((a,b)=>a+b,0),gap=(x1-x0-sum)/(s.length-1);let x=x0;
  [...s].forEach((l,i)=>{c.fillText(l,x,y);x+=w[i]+gap})
 }
 // A line cut by hand all the way round, a little uneven.
 function edge(x,y,w,h,wobble){
  const p=[],go=(ax,ay,bx,by)=>{const n=Math.max(3,Math.round(Math.hypot(bx-ax,by-ay)/17));for(let i=0;i<n;i++){const k=i/n;p.push([mix(ax,bx,k)+between(-wobble,wobble),mix(ay,by,k)+between(-wobble,wobble)])}};
  const turns=[];for(const [a,b,e,f] of [[x,y,x+w,y],[x+w,y,x+w,y+h],[x+w,y+h,x,y+h],[x,y+h,x,y]]){turns.push(p.length);go(a,b,e,f)}
  p.sides=turns.map((a,i)=>[...p.slice(a,turns[i+1]),p[turns[i+1]||0]]);return p
 }
 // Four lines that cross a little at the corners, so no corner turns soft.
 const border=(p,w,rough)=>ink(()=>{for(const l of p.sides){
  const [a,b]=[l[0],l.at(-1)],d=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/d*w*.45,y=(b[1]-a[1])/d*w*.45;
  cut([[a[0]-x,a[1]-y],...l.slice(1,-1),[b[0]+x,b[1]+y]],w,.002,.002,rough)
 }});
 function rule(y,x0,x1,flower){
  ink(()=>{const m=(x0+x1)/2,g=flower?9:0;cut([[x0,y],[mix(x0,m,.6),y+.2],[m-g,y-.1]],2.4,.9,.1,.1);cut([[m+g,y+.1],[mix(m,x1,.4),y-.2],[x1,y]],2.4,.1,.9,.1);if(flower)area([[m-5,y],[m,y-3.6],[m+5,y],[m,y+3.6]])});
  if(flower)bare(()=>area([[m2(x0,x1)-2,y],[m2(x0,x1),y-1.4],[m2(x0,x1)+2,y],[m2(x0,x1),y+1.4]]))
 }
 const m2=(a,b)=>(a+b)/2;
 const count=v=>Number.isFinite(v)&&v>=0?Math.floor(v):null;
 const many=(n,one,more)=>n===1?one:more;
 function facts(f={}){
  const name=v=>typeof v==='string'?v.trim():'',number=count(f.number)||0,place=name(f.place),guard=name(f.guard)||'the watch';
  return {number,face:Math.max(1,number),days:count(f.days),arrests:count(f.arrests),haul:count(f.haul),place,guard,
   title:number?'Thief no. '+number:'A thief',where:place?(/^the /.test(place)?'in ':'at ')+place:''}
 }
 function begin(canvas,w,h){
  c=canvas.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);
  const k=Math.min(canvas.width/w,canvas.height/h);
  c.fillStyle=PAPER;c.fillRect(0,0,canvas.width,canvas.height);
  c.translate((canvas.width-w*k)/2,(canvas.height-h*k)/2);c.scale(k,k);c.textAlign='left';c.textBaseline='alphabetic'
 }
 function picture(f,x,y,w,h,scale,dx,dy){
  rnd=random(f.face*31+5);const o=edge(x,y,w,h,.7),t=thief(f.face);
  border(o,1.8,.3);
  within(o,()=>{c.translate(x+w/2,y+h/2);if(t.mirror)c.scale(-1,1);c.scale(scale,scale);c.translate(dx,dy);
   const a=w/2/scale+16,b=h/2/scale+16;seen=[-a-dx,a-dx,-b-dy,b-dy];portrait(t);seen=null})
 }
 // canvas already has its size in pixels. The sheet fills it and keeps its shape.
 function draw(canvas,given={}){
  const f=facts(given);
  if(given.small)return small(canvas,f);
  coarse=false;begin(canvas,W,H);rnd=random(f.face*17+3);
  const o=edge(5,5,W-10,H-10,.55),i=edge(10.4,10.4,W-20.8,H-20.8,.3);
  border(o,2.6,.25);border(i,.9,.2);
  heading('WANTED',55,46,24,276);
  picture(f,18,65,264,236,1.13,-8,9);
  text(f.title,150,326,23,250);
  rule(336,46,254,true);
  const rows=[];
  if(f.days!==null)rows.push([f.days,many(f.days,'day','days')]);
  if(f.arrests!==null)rows.push([f.arrests,many(f.arrests,'arrest','arrests')]);
  if(f.haul!==null)rows.push([f.haul,'biggest purse',true]);
  const wide=258/Math.max(1,rows.length);
  rows.forEach(([n,label,coin],k)=>{
   const x=21+wide*(k+.5),w=text(String(n),x+(coin?7:0),363,23,wide-(coin?26:12));
   if(coin){const y=355.4,l=(q,X=x-w/2-3)=>{const p=[];for(let a=0;a<16;a++)p.push([X+Math.cos(a/16*6.2832)*q,y+Math.sin(a/16*6.2832)*q*1.04]);return p};ink(()=>area(l(6.6)));print(WARM,()=>area(l(5.2)));ink(()=>{const p=l(3.4);cut([...p.slice(6),...p.slice(0,3)],1,.4,.4)})}
   text(label,x,378,13,wide-8);
   if(k)ink(()=>cut([[21+wide*k,347],[21+wide*k+.3,362],[21+wide*k,379]],1.4,.3,.3))
  });
  // Nothing known but the name: the last line moves up into the empty space.
  const low=rows.length?0:-34;if(rows.length)rule(385,46,254,false);
  // One line if the names are short, two if they are not.
  const all=['Taken',f.where,'by '+f.guard].filter(Boolean).join(' ');c.font=font(16,'italic');
  if(c.measureText(all).width<=256||!f.where)text(all,150,406+low,16,256,'italic');
  else{text('Taken '+f.where,150,400.5+low,15,256,'italic');text('by '+f.guard,150,415.5+low,15,256,'italic')}
  c.restore()
 }
 function small(canvas,f){
  coarse=true;begin(canvas,SW,SH);
  picture(f,4,4,104,104,.62,-6,2);
  coarse=false;
  text(f.title,204,50,25,176);rule(61,128,280,true);
  text([f.days===null?'':f.days+' '+many(f.days,'day','days'),f.place].filter(Boolean).join(' · ')||'Taken by '+f.guard,204,84,16,180,'italic');
  c.restore()
 }
 // What a screen reader says in place of the picture.
 function describe(given={}){
  const f=facts(given),list=[];
  if(f.days!==null)list.push(f.days+' '+many(f.days,'day','days'));
  if(f.arrests!==null)list.push(f.arrests+' '+many(f.arrests,'arrest','arrests'));
  if(f.haul!==null)list.push('biggest purse '+f.haul+' '+many(f.haul,'coin','coins'));
  return 'Wanted poster. '+f.title+'. Taken '+(f.where?f.where+' ':'')+'by '+f.guard+'.'+(list.length?' '+list.join(', ')+'.':'')
 }
 return {draw,describe,thief,ratio,smallRatio,INK,PAPER,WARM}
})();
if(typeof module!=='undefined')module.exports=Poster;
