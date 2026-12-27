'use strict';
// The street, heard. Every noise is short, worked out in code and slightly different each time.
// Nothing runs forever: when the clock below stops adding noises, the street falls silent.
const Sound=(()=>{
 const rate=22050,turn=Math.PI*2,ceiling=.068;
 // One go at working out noises ends after this many milliseconds, or this many small steps.
 const budget=.8,slice=40;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 let random=Math.random,session=null;
 const between=(a,b)=>a+(b-a)*random(),pick=list=>list[Math.floor(random()*list.length)];
 const mood={district:'market',part:'midday',crowd:.6,unease:0,chase:0};

 // How often each noise comes, per second, how loud, and at what speed if not the usual, in each district.
 // Water is quick and splashing at Fish Quay, slow and deep at Customs Quay.
 const places={
  market:{wind:[.2,.25],crowd:[.7,1],voice:[.75,.8],call:[.17,1],passer:[.16,.7],work:[.1,.5],bird:[.05,.5]},
  fish:{wind:[.25,.4],water:[.66,.8,1.12],gull:[.24,1],crowd:[.45,.4],voice:[.22,.7],call:[.045,.6],work:[.1,.6],creak:[.07,.7],drip:[.12,.5]},
  customs:{wind:[.25,.6],water:[.6,.95,.8],gull:[.05,.5],crowd:[.4,.16],voice:[.12,.6],work:[.24,1],creak:[.2,1.1],passer:[.1,.7]},
  rookery:{wind:[.2,.4],crowd:[.45,.35],voice:[.38,.75],drip:[.42,1],creak:[.13,.8],passer:[.1,.6],work:[.05,.4],crow:[.02,.4]},
  bank:{wind:[.25,.5],crowd:[.4,.13],voice:[.16,.6],horse:[.13,1],passer:[.24,1],bird:[.26,1]},
  abbey:{wind:[.35,.95],crow:[.12,1],voice:[.03,.4],bird:[.04,.5],drip:[.05,.6],passer:[.04,.6]}
 };
 // What the hour does to them. Anything not named stays as it is.
 const parts={
  morning:{tone:4200,crowd:.6,voice:.8,call:1.2,gull:1.4,bird:1.5,work:1.6,wind:.9},
  midday:{tone:4000,bird:.7},
  evening:{tone:2200,crowd:.8,voice:.7,call:.12,gull:.35,bird:.4,work:.3,passer:.8,horse:.8,crow:1.3},
  night:{tone:1700,crowd:.07,voice:.12,call:0,gull:.05,bird:0,work:.05,passer:.3,horse:.15,crow:.4,wind:1.1,drip:1.3,creak:1.2}
 };

 // --- Building blocks. Each adds to a list of samples. ---
 // They stop at every yield, so the work can be spread out and never holds up a frame.
 const blank=seconds=>new Float32Array(Math.ceil(seconds*rate));
 // One struck tone dying away.
 function* ring(out,at,hz,decay,force){
  const w=turn*hz/rate,r=Math.exp(-1/(decay*rate)),a=2*r*Math.cos(w),b=-r*r;
  const from=Math.floor(at*rate),end=Math.min(out.length,from+Math.ceil(decay*7*rate));
  let y=force*r*Math.sin(w),old=0;
  for(let i=from+1;i<end;i++){out[i]+=y;const next=a*y+b*old;old=y;y=next;if((i&2047)===0)yield}
  yield
 }
 // A filter that rings around one pitch, with a peak gain of one.
 function throat(){
  let a=0,b=0,g=0,y=0,old=0;
  return {
   tune(hz,width){
    const r=Math.exp(-Math.PI*width/rate),w=turn*hz/rate;
    a=2*r*Math.cos(w);b=-r*r;g=(1-r)*Math.sqrt(1-2*r*Math.cos(2*w)+r*r)
   },
   pass(x){const v=g*x+a*y+b*old;old=y;y=v;return v}
  }
 }
 // Rushing air or water. pitch and shape are functions of 0 to 1 across its length.
 function* rush(out,at,seconds,pitch,width,force,shape){
  const n=Math.floor(seconds*rate),from=Math.floor(at*rate),f=throat();
  let loud=0,step=0;
  for(let i=0;i<n&&from+i<out.length;i++){
   if(i%32===0){f.tune(pitch(i/n),width);const next=force*shape(i/n);step=(next-loud)/32}
   loud+=step;out[from+i]+=loud*f.pass(random()*2-1);
   if((i&127)===127)yield
  }
 }
 const vowels=[[700,1200,2500],[480,1750,2500],[450,850,2400],[340,760,2300],[330,2050,2800],[600,1100,2400]];
 // Speech without words: a buzzing throat and a moving mouth.
 function* speak(out,at,pitch,syllables,breath=.05,rasp=0){
  const mouth=[throat(),throat(),throat()],now=[...syllables[0].vowel];
  let i=Math.floor(at*rate),phase=0,buzz=0,rough=1,hz=pitch;
  for(const s of syllables){
   const n=Math.floor(s.length*rate);
   for(let j=0;j<n&&i<out.length;j++,i++){
    if(j%32===0){
     const k=j/n;hz=pitch*(s.from+(s.to-s.from)*k);
     for(let m=0;m<3;m++){now[m]+=(s.vowel[m]-now[m])*.05;mouth[m].tune(now[m],70+50*m)}
    }
    phase+=hz/rate;
    if(phase>=1){phase-=1;rough=1-rasp*random();hz*=1+(random()-.5)*.02}
    buzz+=.36*((1-2*phase)*rough+(random()*2-1)*breath*4-buzz);
    const t=j/rate,left=(n-j)/rate,e=Math.min(1,t/s.attack,left/.07),loud=s.force*e*e*(3-2*e);
    out[i]+=loud*(mouth[0].pass(buzz)+1.1*mouth[1].pass(buzz)+.6*mouth[2].pass(buzz));
    if((i&63)===0)yield
   }
   i+=Math.floor(s.gap*rate)
  }
 }
 // Walls answer. This also smears speech until no word could be made out.
 function* walls(out,count,longest,strength){
  const dry=out.slice();
  for(let k=0;k<count;k++){
   const late=.011+longest*(k+random())/count,d=Math.floor(late*rate),g=strength*(1-.7*k/count)*(random()<.5?-1:1);
   for(let i=d;i<out.length;i++){out[i]+=g*dry[i-d];if((i&4095)===0)yield}
  }
  return out
 }
 function* soften(out,hz){
  const k=1-Math.exp(-turn*hz/rate);let y=0;
  for(let i=0;i<out.length;i++){y+=k*(out[i]-y);out[i]=y;if((i&4095)===0)yield}
  return out
 }
 // Small speakers cannot play the lowest part, so it would only use up room.
 function* thin(out,hz){
  const k=1-Math.exp(-turn*hz/rate);let y=0;
  for(let i=0;i<out.length;i++){y+=k*(out[i]-y);out[i]-=y;if((i&4095)===0)yield}
  return out
 }
 // Same loudness every time. The ends are eased so nothing clicks.
 function* finish(out,steady){
  let peak=0,sum=0;const edge=Math.min(110,out.length>>2);
  for(let i=0;i<edge;i++){out[i]*=i/edge;out[out.length-1-i]*=i/edge}
  for(let i=0;i<out.length;i++){const v=out[i];sum+=v*v;if(v>peak)peak=v;else if(-v>peak)peak=-v;if((i&4095)===0)yield}
  if(!peak)return out;
  const g=steady?.2/Math.sqrt(sum/out.length):1/peak;
  // Round off the few highest peaks of a steady noise.
  for(let i=0;i<out.length;i++){const v=out[i]*g;out[i]=steady?v/Math.sqrt(1+v*v*2.8):v;if((i&4095)===0)yield}
  return out
 }
 const swell=k=>Math.sin(Math.PI*k)**2;
 function* footfall(out,at,force){
  const stone=between(.85,1.2);
  for(const [late,f] of [[0,1],[between(.055,.085),.45]]){
   yield* ring(out,at+late,170*stone,.022,force*f*.8);yield* ring(out,at+late,390*stone,.012,force*f*.5);
   yield* rush(out,at+late,.05,()=>1350*stone,900,force*f*2.2,k=>(1-k)**4*Math.min(1,k*30))
  }
 }
 function* steps(count,gap,uneven,shape){
  const out=blank(count*gap*1.12+.3);let at=.02;
  for(let i=0;i<count;i++){yield* footfall(out,at,shape((i+.5)/count)*between(.7,1));at+=gap*between(1-uneven,1+uneven)}
  return yield* finish(yield* walls(out,3,.07,.25))
 }
 function* thump(out,at,force){
  const size=between(.8,1.25);
  for(const [hz,d,f] of [[115,.07,1],[205,.055,.9],[330,.04,.7],[540,.03,.5],[910,.018,.3]])yield* ring(out,at,hz*size*between(.97,1.03),d,force*f);
  yield* rush(out,at,.06,()=>800*size,900,force*1.6,k=>(1-k)**3*Math.min(1,k*25))
 }
 function* creaking(out,at,seconds,force){
  const wood=[[between(420,560),.012],[between(850,1100),.008],[between(1500,1900),.005]],low=between(22,34),high=between(48,80);
  for(let t=0;t<seconds;){
   const k=t/seconds,f=force*swell(k)*between(.4,1);
   for(const [hz,d] of wood)yield* ring(out,at+t,hz*(1+.12*k),d,f);
   t+=between(.75,1.3)/(low+(high-low)*Math.sin(Math.PI*k))
  }
 }
 // A gull's cry: a cracked, bending pitch.
 function* cry(out,at,seconds,low,high,force){
  const n=Math.floor(seconds*rate),from=Math.floor(at*rate),grit=between(62,95);let p=0,shake=0;
  for(let i=0;i<n&&from+i<out.length;i++){
   const k=i/n;shake+=(random()*2-1-shake)*.02;
   p+=turn*(low+(high-low)*Math.sin(Math.PI*k**.55)+shake*260)/rate;
   const rough=.72+.28*Math.sin(turn*grit*i/rate+shake*9);
   out[from+i]+=force*rough*Math.sin(Math.PI*k)**.7*(.7*Math.sin(p)+.8*Math.sin(2*p+.4)+.5*Math.sin(3*p)+.25*Math.sin(4*p)+(random()-.5)*.22);
   if((i&63)===0)yield
  }
 }
 function syllable(length,from,to,force=1,vowel=pick(vowels),gap=0,attack=.035){return {length,from,to,force,vowel,gap,attack}}
 function* shouting(out,at,pitch){
  const twice=random()<.5;
  yield* speak(out,at,pitch,[
   ...(twice?[syllable(.13,.95,1.15,.8,vowels[1],.03,.015)]:[]),
   syllable(between(.26,.4),1.3,.85,1,pick([vowels[0],vowels[5]]),0,.015)],.12,.3)
 }

 // --- The noises themselves. ---
 const make={
  *wind(){
   const out=blank(between(6,8.5)),a=between(190,300),b=between(1.3,2.1),s=out.length/rate,wave=between(1,2.6),off=random()*9;
   const gust=k=>swell(k)*(.65+.35*Math.sin(turn*wave*k+off));
   yield* rush(out,0,s,k=>a*(1+(b-1)*gust(k)),170,1,gust);
   yield* rush(out,0,s,k=>a*2.3*(1+.35*gust(k)),110,.5,k=>gust(k)**2);
   return yield* finish(out,true)
  },
  *water(){
   const out=blank(between(2.4,4)),s=out.length/rate,low=between(260,380),lift=between(1.8,2.8),crest=between(.25,.42);
   const lumps=Array.from({length:Math.ceil(s*9)+2},()=>between(.25,1));
   const lap=k=>{
    const e=k<crest?(k/crest)**1.6:(1-(k-crest)/(1-crest))**1.8,x=k*(lumps.length-2),i=Math.floor(x);
    return e*(lumps[i]+(lumps[i+1]-lumps[i])*(x-i))
   };
   yield* rush(out,0,s,k=>low*(1+(lift-1)*lap(k)),380,1,lap);
   yield* rush(out,0,s,k=>low*5*(1+.4*lap(k)),1700,.9,k=>lap(k)**2.6);
   // Small gulps against the stones.
   for(let i=Math.floor(between(3,9));i--;){
    const at=s*between(crest*.8,.85),hz=between(320,760);
    for(let j=0;j<3;j++)yield* ring(out,at+j*.012,hz*(1+j*.13),.014,.045*lap(at/s))
   }
   return yield* finish(out,true)
  },
  *voice(){
   const woman=random()<.5,pitch=woman?between(165,225):between(92,135),count=Math.floor(between(3,9)),list=[];
   let length=.2,fall=1.14,drop=between(.02,.045);
   for(let i=0;i<count;i++){
    const last=i===count-1,s=syllable(between(.1,.2)*(last?1.5:1),fall*between(.95,1.09),fall*between(.9,1.03),between(.55,1),
     pick(vowels).map(v=>v*(woman?1.13:1)),random()<.18?between(.08,.2):between(0,.025));
    list.push(s);length+=s.length+s.gap;fall-=drop
   }
   const out=blank(length);yield* speak(out,.01,pitch,list);
   return yield* finish(yield* thin(yield* soften(yield* walls(out,6,.11,.38),3000),350),true)
  },
  // Many voices far away, mixed from the ones already spoken.
  *crowd(voices){
   const out=blank(between(4,5.5)),n=out.length;
   for(let v=0;v<9;v++){
    const from=pick(voices),speed=between(.82,1.2),g=between(.35,1),start=Math.floor(between(-.3,.9)*n);
    for(let i=Math.max(0,start);i<n;i++){
     const x=(i-start)*speed,j=Math.floor(x);if(j+1>=from.length)break;
     out[i]+=g*(from[j]+(from[j+1]-from[j])*(x-j));if((i&1023)===0)yield
    }
   }
   for(let i=0;i<n;i++){out[i]*=Math.min(1,3*Math.sin(Math.PI*i/n)**1.5);if((i&511)===0)yield}
   return yield* finish(yield* thin(yield* soften(yield* walls(out,4,.16,.45),2600),300),true)
  },
  // Somebody selling: long open vowels, no words.
  *call(){
   const pitch=random()<.6?between(215,290):between(140,185),out=blank(2.3),list=[syllable(between(.14,.24),.86,.95,.7,vowels[2],.02,.05)];
   list.push(syllable(between(.4,.7),1.02,1.22,1,vowels[0],.03,.06));
   if(random()<.65)list.push(syllable(between(.3,.55),1.12,.8,.8,pick([vowels[2],vowels[5]]),0,.05));
   yield* speak(out,.01,pitch,list,.07,.1);
   return yield* finish(yield* thin(yield* soften(yield* walls(out,6,.24,.35),3200),200))
  },
  *gull(){
   const out=blank(2.8),low=between(690,860),count=Math.floor(between(2,6));let at=.02,force=1;
   for(let i=0;i<count&&at<2.1;i++){
    const s=i?between(.17,.27):between(.32,.5);
    yield* cry(out,at,s,low*between(.95,1.05),low*between(1.45,1.7),force);at+=s+between(.05,.13);force*=between(.75,.95)
   }
   return yield* finish(yield* walls(out,4,.3,.22))
  },
  *crow(){
   const out=blank(1.9),pitch=between(255,330);let at=.02;
   for(let i=Math.floor(between(2,4));i--;){
    const s=between(.2,.32);yield* speak(out,at,pitch,[syllable(s,1.08,.86,between(.7,1),[1050,1650,2700],0,.03)],.35,.75);at+=s+between(.12,.26)
   }
   return yield* finish(yield* walls(out,5,.35,.3))
  },
  *bird(){
   const out=blank(1.5);let at=.02;
   for(let i=Math.floor(between(3,9));i--&&at<1.2;){
    const n=Math.floor(between(.03,.07)*rate),from=Math.floor(at*rate),a=between(2700,3900),b=a*between(.75,1.35),f=between(.4,1);let p=0;
    for(let j=0;j<n;j++){const k=j/n;p+=turn*(a+(b-a)*k+200*Math.sin(k*19))/rate;out[from+j]+=f*Math.sin(Math.PI*k)*Math.sin(p)}
    yield;
    at+=between(.06,.19)
   }
   return yield* finish(yield* walls(out,4,.2,.3))
  },
  *passer(){return yield* steps(Math.floor(between(5,9)),between(.47,.6),.07,k=>.15+.85*swell(k))},
  *boots(){return yield* steps(Math.floor(between(6,10)),between(.23,.29),.12,k=>.35+.65*swell(k))},
  *horse(){
   const count=Math.floor(between(9,16)),beat=between(.2,.26),out=blank(count*beat*1.1+.4),hoof=[1,.86,1.1,.92];let at=.03;
   for(let i=0;i<count;i++){
    const f=(.2+.8*swell((i+.5)/count))*between(.65,1),h=hoof[i%4]*between(.96,1.04);
    yield* ring(out,at,690*h,.014,f);yield* ring(out,at,1240*h,.008,f*.6);yield* ring(out,at,260*h,.02,f*.6);
    yield* rush(out,at,.03,()=>1900*h,1300,f*1.2,k=>(1-k)**3*Math.min(1,k*20));at+=beat*between(.86,1.16)
   }
   // Iron rims on stone.
   yield* rush(out,0,out.length/rate,()=>310,260,.35,k=>swell(k)*between(.3,1));
   return yield* finish(yield* walls(out,3,.08,.25))
  },
  *work(){
   const out=blank(1.7);let at=.02;
   for(let i=Math.floor(between(1,5));i--&&at<1.3;){yield* thump(out,at,between(.4,1));at+=between(.13,.42)}
   return yield* finish(yield* walls(out,5,.2,.3))
  },
  *creak(){const out=blank(1.8);yield* creaking(out,.03,between(.6,1.4),1);return yield* finish(yield* walls(out,3,.12,.25))},
  *drip(){
   const out=blank(1.5);let at=.02;
   for(let i=Math.floor(between(1,4));i--;){
    const hz=between(620,1050),f=between(.4,1);
    for(let j=0;j<5;j++)yield* ring(out,at+j*.007,hz*(1+j*.11),.011,f*(.5+j*.1));
    at+=between(.15,.42)
   }
   return yield* finish(yield* walls(out,6,.28,.3))
  },
  *outcry(){const out=blank(1.3);yield* shouting(out,.02,pick([between(150,190),between(240,310)]));return yield* finish(yield* thin(yield* soften(yield* walls(out,6,.32,.4),2600),200))},

  // Moments the game asks for.
  *bell(){
   const out=blank(6.5),hz=between(326,334);
   for(const [at,f] of [[.01,1],[between(1.75,1.95),.75]])for(const [n,d,g] of [[.5,1.3,.5],[1,.95,.8],[1.004,.9,.4],[1.19,.75,.7],[1.5,.4,.3],[2,.5,.75],[2.007,.45,.3],[2.52,.25,.3],[3.01,.18,.3],[4.17,.1,.25]])
    yield* ring(out,at,hz*n,d,f*g);
   return yield* finish(yield* walls(out,4,.3,.18))
  },
  *step(){const out=blank(.24);yield* footfall(out,.005,1);return yield* finish(out)},
  *crate(){const out=blank(.9);yield* thump(out,.01,1);yield* thump(out,between(.09,.16),.4);if(random()<.6)yield* thump(out,between(.22,.3),.2);return yield* finish(yield* walls(out,4,.12,.25))},
  *coin(){
   const out=blank(.55);let at=.005;
   for(let i=Math.floor(between(3,6));i--;){
    const h=between(.88,1.14),f=between(.4,1);
    for(const [hz,d,g] of [[2350,.035,.7],[3720,.028,1],[5230,.02,.7],[7100,.012,.4]])yield* ring(out,at,hz*h*between(.98,1.02),d,f*g);
    yield* ring(out,at,640*h,.008,f*.5);at+=between(.025,.09)
   }
   return yield* finish(out)
  },
  *gasp(){
   const out=blank(.75);
   for(let i=0;i<4;i++){
    const at=i?between(.02,.16):.01,s=between(.24,.38),h=between(.85,1.2),shape=k=>k**1.5*Math.min(1,(1-k)*7);
    yield* rush(out,at,s,k=>(620+420*k)*h,260,1,shape);yield* rush(out,at,s,k=>(1350+650*k)*h,380,.7,shape)
   }
   return yield* finish(yield* walls(out,4,.12,.3))
  },
  *shout(){const out=blank(1);yield* shouting(out,.01,between(175,230));return yield* finish(yield* walls(out,5,.22,.3))},
  *door(){
   const out=blank(1.3),s=between(.35,.55);
   yield* creaking(out,.02,s,.5);yield* thump(out,s+.1,1);yield* ring(out,s+.12,1450,.012,.4);yield* ring(out,s+.17,1130,.012,.3);
   return yield* finish(yield* walls(out,4,.1,.25))
  }
 };

 // Which way a noise goes, its loudness, and how many versions are kept.
 // steady noises overlap into a bed; the others come and go unevenly.
 const noises={
  wind:{bus:'place',gain:.045,keep:4,steady:1,wide:.4},
  water:{bus:'place',gain:.075,keep:6,steady:1,wide:.8},
  crowd:{bus:'people',gain:.075,keep:5,steady:1,wide:.5},
  voice:{bus:'people',gain:.06,keep:12,wide:.8},
  call:{bus:'people',gain:.042,keep:5,wide:.8},
  gull:{bus:'place',gain:.03,keep:6,wide:.9},
  crow:{bus:'place',gain:.034,keep:4,wide:.9},
  bird:{bus:'place',gain:.012,keep:5,wide:.9},
  passer:{bus:'people',gain:.038,keep:5,wide:.9},
  horse:{bus:'people',gain:.042,keep:4,wide:.7},
  work:{bus:'people',gain:.042,keep:5,wide:.8},
  creak:{bus:'place',gain:.026,keep:5,wide:.8},
  drip:{bus:'place',gain:.026,keep:5,wide:.8},
  boots:{bus:'people',gain:.05,keep:4,wide:.6},
  outcry:{bus:'people',gain:.048,keep:5,wide:.9}
 };
 const events={bell:.044,step:.017,crate:.045,coin:.036,gasp:.04,shout:.055,door:.042,gull:.032};
 const versions={bell:1,step:6};

 function wanted(kind){
  if(kind==='boots')return [mood.chase*.42,1,1];
  if(kind==='outcry')return [mood.chase*.4,1,1];
  let [often,loud,speed=1]=places[mood.district][kind]||[0,0];
  const hour=parts[mood.part][kind]??1;
  if(noises[kind].steady)loud*=Math.sqrt(hour);
  else often*=hour;
  if(noises[kind].bus==='people'){
   if(kind==='crowd')loud*=hour<.1&&mood.crowd<.5?hour*4:Math.sqrt(.05+1.5*mood.crowd);
   else often*=(.1+1.4*mood.crowd);
   // People stop talking and working before they turn to look.
   often*=(1-.85*mood.unease)*(1-.6*mood.chase)
  }else if(kind!=='wind'&&kind!=='water')often*=1-.5*Math.max(mood.unease,mood.chase);
  return [often,loud,speed]
 }
 function buses(){
  const quiet=(1-mood.unease)**1.7;
  return {
   people:Math.max(.03+.97*quiet,.9*mood.chase),
   place:1-.25*mood.unease*(1-mood.chase)-.35*mood.chase,
   tone:Math.max(parts[mood.part].tone*(1-.7*mood.unease),3200*mood.chase)
  }
 }

 // --- Playing. ---
 const away=()=>typeof document!=='undefined'&&document.hidden;
 const awake=s=>s.manual||s.audio.state==='running'&&!away();
 const room=kind=>noises[kind]?.keep??versions[kind]??4;
 const samples=(s,kind)=>kind==='crowd'?s.pools.voice.map(b=>b.getChannelData(0)):undefined;
 const crowded=(s,kind)=>kind==='crowd'&&(s.pools.voice?.length||0)<6;
 function store(s,kind,made){
  const b=sheet(s,made),pool=s.pools[kind]??=[];
  if(pool.length<room(kind))pool.push(b);else pool[Math.floor(random()*pool.length)]=b;
  return b
 }
 // What to work out next: moments first, then one of everything, nearest and quickest first, then more versions.
 function needed(s){
  const near=Object.keys(places[mood.district]).reverse(),all=Object.keys(events).reverse();
  for(const [kinds,most] of [[all,1],[near,1],[Object.keys(noises),1],[near,99],[all,99]])for(const kind of kinds)
   if((s.pools[kind]?.length||0)<Math.min(most,room(kind)))return crowded(s,kind)?'voice':kind;
  return s.again[0]
 }
 // Works out noises a little at a time between frames, until nothing is needed.
 function work(){
  const s=session;if(!s||!awake(s))return;
  const from=performance.now();
  for(let i=0;i<slice;i++){
   if(!s.job){
    const kind=needed(s);
    if(!kind){clearInterval(s.pump);s.pump=0;return}
    s.job={kind,run:make[kind](samples(s,kind))}
   }
   const step=s.job.run.next();
   if(step.done){
    store(s,s.job.kind,step.value);
    if(s.again[0]===s.job.kind)s.again.shift();
    s.job=null;return
   }
   if(performance.now()-from>=budget)return
  }
 }
 function wake(s){if(!s.pump&&!s.manual&&(s.job||needed(s)))s.pump=setInterval(work,16)}
 function whole(run){for(;;){const step=run.next();if(step.done)return step.value}}
 function buffer(s,kind,spare){
  const pool=s.pools[kind]??=[],full=pool.length>=room(kind);
  // A new version now and then, so a long evening never repeats itself.
  if(!s.manual){
   if(full&&spare&&s.again.length<4&&random()<.1)s.again.push(kind);
   return pool.length?pool[Math.floor(random()*pool.length)]:null
  }
  // Rendering ahead has no frames to keep, so there it is worked out on the spot.
  if(pool.length&&(!spare||full&&random()>.1))return pool[Math.floor(random()*pool.length)];
  if(!spare)return null;
  s.built=true;
  if(crowded(s,kind)){store(s,'voice',whole(make.voice()));return null}
  return store(s,kind,whole(make[kind](samples(s,kind))))
 }
 function sheet(s,samples){
  const b=s.audio.createBuffer(1,samples.length,rate);b.getChannelData(0).set(samples);return b
 }
 function play(s,b,bus,loud,at,speed,pan){
  const a=s.audio,source=a.createBufferSource(),gain=a.createGain(),nodes=[source,gain];
  source.buffer=b;source.playbackRate.value=speed;gain.gain.value=loud;source.connect(gain);
  let end=gain;
  if(a.createStereoPanner){end=a.createStereoPanner();end.pan.value=clamp(pan,-1,1);gain.connect(end);nodes.push(end)}
  end.connect(s[bus]);
  const grain={source,nodes};s.grains.add(grain);
  source.onended=()=>{for(const n of nodes)n.disconnect();s.grains.delete(grain);if(s.over&&!s.grains.size)clear(s)};
  source.start(at)
 }
 function ease(s,param,name,value,now,time){
  if(Math.abs((s.goal[name]??-9)-value)<=Math.abs(value)*.02)return;
  s.goal[name]=value;param.cancelScheduledValues(now);param.setTargetAtTime(value,now,time)
 }
 function tick(){
  const s=session;if(!s||!awake(s))return;
  wake(s);
  const now=s.audio.currentTime,passed=clamp(now-s.last,0,.5),b=buses();s.last=now;s.built=false;
  ease(s,s.master.gain,'master',1,now,.4);
  ease(s,s.people.gain,'people',b.people,now,mood.chase?.12:.35);
  ease(s,s.place.gain,'place',b.place,now,.5);
  ease(s,s.tone.frequency,'tone',b.tone,now,.4);
  if(s.district!==mood.district){s.district=mood.district;for(const kind in noises)s.due[kind]=noises[kind].steady?0:random()*.6}
  for(const kind in noises){
   const [often,loud,speed]=wanted(kind),n=noises[kind];
   if(!often)continue;
   s.due[kind]-=often*passed;
   if(s.due[kind]>0)continue;
   s.due[kind]=0;
   if(s.grains.size>=20)continue;
   const made=buffer(s,kind,!s.built);
   if(!made)continue;
   const hurry=n.bus==='people'?1+.12*mood.chase:speed;
   play(s,made,n.bus,n.gain*loud*between(.6,1),now+.02+random()*.18,between(.92,1.09)*hurry,between(-1,1)*n.wide);
   s.due[kind]=n.steady?between(.7,1.3):Math.min(4,.3-.7*Math.log(1-random()))
  }
 }
 function clear(s){
  for(const g of s.grains)for(const n of g.nodes)n.disconnect();
  s.grains.clear();
  for(const n of s.fixed)n.disconnect();
  s.pools={};s.job=null
 }
 function hush(s,seconds){
  const g=s.master.gain,now=s.audio.currentTime,v=g.value;
  g.cancelScheduledValues(now);g.setValueAtTime(v,now);g.linearRampToValueAtTime(0,now+seconds);delete s.goal.master
 }
 function seen(){if(session&&away())hush(session,.1);else tick()}
 // Safe to call on every tap. random and manual are for checks: manual leaves tick() to the caller.
 function start(audio,options={}){
  if(!audio||session?.audio===audio)return;
  stop();random=options.random||Math.random;
  const s={audio,manual:!!options.manual,grains:new Set(),pools:{},again:[],job:null,pump:0,due:{},goal:{},last:audio.currentTime,district:null};
  s.master=audio.createGain();s.people=audio.createGain();s.place=audio.createGain();s.moment=audio.createGain();
  s.tone=audio.createBiquadFilter();s.limit=audio.createWaveShaper();
  s.fixed=[s.people,s.tone,s.place,s.moment,s.master,s.limit];
  s.master.gain.value=0;s.tone.type='lowpass';s.tone.Q.value=.5;
  const b=buses();s.people.gain.value=b.people;s.place.gain.value=b.place;s.tone.frequency.value=b.tone;
  // However much happens at once, this cannot get louder than the ceiling.
  s.limit.curve=Float32Array.from({length:4097},(_,i)=>ceiling*Math.tanh((i/2048-1)/ceiling));
  s.people.connect(s.tone);s.tone.connect(s.master);s.place.connect(s.master);s.moment.connect(s.master);
  s.master.connect(s.limit);s.limit.connect(audio.destination);
  session=s;
  if(!s.manual){
   s.timer=setInterval(tick,150);
   if(typeof document!=='undefined')document.addEventListener('visibilitychange',seen);
   tick()
  }
 }
 function stop(){
  const s=session;if(!s)return;
  session=null;s.over=true;clearInterval(s.timer);clearInterval(s.pump);
  if(typeof document!=='undefined')document.removeEventListener('visibilitychange',seen);
  if(!s.manual&&s.audio.state!=='running'||!s.grains.size){clear(s);return}
  hush(s,.1);const end=s.audio.currentTime+.12;
  for(const g of s.grains)g.source.stop(end);
  if(!s.manual)setTimeout(()=>clear(s),190)
 }
 // crowd, unease and chase run from 0 to 1. Leave out what has not changed.
 function place(next={}){
  if(places[next.district])mood.district=next.district;
  if(parts[next.part])mood.part=next.part;
  for(const k of ['crowd','unease','chase'])if(next[k]!=null&&Number.isFinite(+next[k]))mood[k]=clamp(+next[k])
 }
 // Answers false when nothing was played: no press yet, or not worked out yet just after starting.
 // level 0 to 1 and pan -1 to 1 are optional, for things far off or to one side.
 function event(name,{level=1,pan=0}={}){
  const s=session;if(!s||!Object.hasOwn(events,name)||!awake(s)||s.grains.size>=28)return false;
  if(s.goal.master==null)ease(s,s.master.gain,'master',1,s.audio.currentTime,.05);
  const made=buffer(s,name,true);if(!made)return false;
  play(s,made,'moment',events[name]*clamp(level),s.audio.currentTime+.005,name==='bell'?1:between(.94,1.07),pan);
  return true
 }
 const status=()=>({on:!!session,noises:session?.grains.size??0,nodes:session?session.fixed.length+session.grains.size*3:0});
 return {start,stop,place,event,tick,status,districts:Object.keys(places),parts:Object.keys(parts),events:Object.keys(events)};
})();
if(typeof module!=='undefined')module.exports=Sound;
