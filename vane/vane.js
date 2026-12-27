'use strict';
// Vane House, the rules. One visit is one call to house(). Nothing here draws.
const Vane=(()=>{
 const tau=Math.PI*2,point=(x,y)=>({x,y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const width=1600,height=2000,gate=point(800,1875),reach=64,throwing=390;
 const jobs={
  stamp:{name:'Brass pay stamp',at:[1270,249],aim:'Steal the stamp',way:'Study to the northeast',packet:'Tomas’s pay packet',third:[[1450,402],[1124,402],[1124,170],[1446,170]]},
  ledger:{name:'Payroll ledger',at:[350,249],aim:'Steal the ledger',way:'Archive to the northwest',packet:'Vane’s hush money',third:[[476,400],[194,400],[194,170],[472,170]]}
 };
 // The ally decides the way in. Each favor also lights a lamp somewhere else.
 const allies={senn:{lamp:[320,1050]},rusk:{lamp:[1255,945]}};
 const belts=[{coin:4,water:2},{coin:2,water:4}];

 function house({job,ally=null}){
  const task=jobs[job],walls=[],guards=[],carpets=[[743,310,114,674],[175,253,1240,110],[175,818,1240,104]];
  if(!task)throw Error('Unknown job '+job);
  const block=(x,y,w,h,kind='wall')=>walls.push({x,y,w,h,kind});
  block(0,0,1600,65);block(0,0,65,2000);block(1535,0,65,2000);
  block(0,1915,710,85);block(890,1915,710,85);block(710,1940,180,60,'gate');
  for(const [x,w] of [[65,220],[405,305],[890,305],[1315,220]])block(x,985,w,50);
  // Senn opens the east hatch.
  if(ally!=='senn')block(1195,985,120,50,'grate');
  for(const x of [530,1035])for(const [y,h] of [[65,183],[370,290],[790,195]])block(x,y,35,h);
  for(const [x,w] of [[65,190],[375,340],[885,345],[1350,185]])block(x,490,w,36);
  for(const b of [
   [105,90,380,46,'books'],[1105,90,378,46,'books'],[105,185,44,228,'books'],
   [280,167,138,66,'desk'],[1200,167,138,66,'desk'],[740,180,120,120,'seal'],
   [740,700,120,120,'seal'],[185,688,207,78,'table'],[1190,685,196,83,'table'],
   [95,850,90,85,'cargo'],[1410,852,88,84,'cargo'],
   [728,1398,144,144,'well'],[152,1195,295,72,'hedge'],[1153,1195,295,72,'hedge'],
   [152,1640,295,72,'hedge'],[1153,1640,295,72,'hedge'],[231,1360,76,190,'hedge'],[1293,1360,76,190,'hedge'],
   [520,1260,60,60,'tree'],[1020,1260,60,60,'tree'],[520,1595,60,60,'tree'],[1020,1595,60,60,'tree'],
   [115,1800,153,70,'cart'],[1330,1790,120,82,'cargo']])block(...b);
  for(const x of [624,916])for(const y of [165,393,602,875])block(x,y,56,56,'pillar');
  const lights=[[695,1820],[905,1820],[802,1302],[465,1420],[1145,1480],[702,1062],[899,1062],[287,610],[1110,813],[805,595],[811,377],[482,332],[1100,237],[1338,256],[1474,612]];
  if(job==='ledger')lights.push([243,226]);
  if(allies[ally])lights.push(allies[ally].lamp);
  lights.forEach(([x,y],i)=>lights[i]={x,y,on:true});

  const s={job,ally,task,walls,carpets,lights,guards,belt:{...belts[0]},player:{...gate,a:-Math.PI/2,stride:0},
   steer:null,silent:false,tool:null,mark:null,clue:false,noise:null,zone:'',time:0,alarms:0,note:'',noteUntil:0,blame:'',why:'',over:null};
  const player=s.player;

  // Sight and the way around furniture.
  function clear(a,b,r=0){
   for(const m of walls){
    const lo=m.x-r,hi=m.x+m.w+r,top=m.y-r,bot=m.y+m.h+r;
    if(a.x<lo&&b.x<lo||a.x>hi&&b.x>hi||a.y<top&&b.y<top||a.y>bot&&b.y>bot)continue;
    const dx=b.x-a.x||1e-9,dy=b.y-a.y||1e-9,t1=(lo-a.x)/dx,t2=(hi-a.x)/dx,t3=(top-a.y)/dy,t4=(bot-a.y)/dy;
    if(Math.max(0,Math.min(t1,t2),Math.min(t3,t4))<=Math.min(1,Math.max(t1,t2),Math.max(t3,t4)))return false
   }
   return true
  }
  const valid=a=>a.x>78&&a.x<1522&&a.y>78&&a.y<1927&&clear(a,a,13);
  const nodes=[];
  for(const m of walls)for(const x of [m.x-17,m.x+m.w+17])for(const y of [m.y-17,m.y+m.h+17]){
   const p={x,y,edges:[]};if(!valid(p))continue;
   for(const n of nodes)if(clear(n,p,13)){const d=dist(n,p);n.edges.push([p,d]);p.edges.push([n,d])}
   nodes.push(p)
  }
  function route(a,b){
   if(!valid(b))return [];
   if(clear(a,b,13))return [b];
   let best=Infinity,last=null;
   for(const n of nodes){n.done=false;n.prev=null;n.d=clear(a,n,13)?dist(a,n):Infinity}
   for(;;){
    let u=null,d=best;
    for(const n of nodes)if(!n.done&&n.d<d){u=n;d=n.d}
    if(!u)break;
    u.done=true;
    if(d+dist(u,b)<best&&clear(u,b,13)){best=d+dist(u,b);last=u}
    for(const [n,len] of u.edges)if(!n.done&&n.d>d+len){n.d=d+len;n.prev=u}
   }
   if(!last)return [];
   const res=[b];for(let u=last;u;u=u.prev)res.unshift(point(u.x,u.y));
   return res
  }

  // Only guards and guests walk by themselves.
  function follow(g,speed,dt){
   const t=g.path[0];if(!t)return false;
   const d=dist(g,t),k=Math.min(1,speed*dt/(d||1));
   if(d>.05)g.a=angle(g,t);
   g.x+=(t.x-g.x)*k;g.y+=(t.y-g.y)*k;
   if(d<=speed*dt)g.path.shift();
   return d>.05
  }
  function person(type,coords){
   const patrol=coords.map(v=>point(...v));
   guards.push({...patrol[0],type,patrol,n:1,a:angle(patrol[0],patrol[1]),path:[],wait:0,heat:0,search:0,civil:type!=='watch',stride:0,cool:0})
  }
  // The courtyard guard starts walking away, so nobody is caught while still at
  // the gate. Rusk calls him from the near corner, which clears the gate instead.
  const yard=[[510,1755],[1110,1755],[1110,1135],[510,1135]];
  person('watch',ally==='rusk'?yard:[[1110,1440],[1110,1135],[510,1135],[510,1755],[1110,1755]]);
  person('watch',[[709,947],[1000,950],[1002,300],[700,300]]);
  person('watch',task.third);
  person('worker',[[360,1560],[360,1340],[628,1340],[628,1560]]);
  person('tailor',[[215,856],[478,856],[475,601],[215,601]]);
  person('gentry',[[1440,601],[1150,600],[1150,850],[1375,850]]);
  // Rusk calls the first patrol away to the west.
  if(ally==='rusk'){guards[0].path=route(guards[0],point(120,1530));guards[0].search=12}

  const goal=s.goal={...point(...task.at),name:task.name,main:true};
  const loot=s.loot=[goal,{x:1280,y:1768,name:'Silver buckle',value:15},{x:470,y:1490,name:'Pearl pin',value:20},{x:1280,y:785,name:'Gilt cup',value:35},{x:798,y:155,name:'Jet brooch',value:50},{x:173,y:161,name:task.packet,value:80,secret:true},{x:286,y:785,name:'A folded note',note:true}];
  const haul=()=>loot.reduce((n,l)=>n+(l.taken&&l.value||0),0),knockouts=()=>guards.filter(g=>g.down).length;

  function say(text,seconds=2.4){s.note=text;s.noteUntil=s.time+seconds}
  function room(p){return p.y>1010?'Courtyard':p.x<550?p.y<500?'Archive':'Servants’ hall':p.x>1050?p.y<500?'Study':'Dining room':p.y<500?'Gallery':'Grand hall'}
  const inside=p=>'in the '+(room(p)==='Servants’ hall'?'servants’ hall':room(p).toLowerCase());
  function brightness(p){let b=.08;for(const l of lights)if(l.on&&dist(l,p)<234&&clear(l,p))b=Math.max(b,1-dist(l,p)/235);return b}
  function sees(g,p){const d=dist(g,p);return !g.down&&d<(g.civil?215:300)&&(d<34||Math.cos(angle(g,p)-g.a)>.63)&&clear(g,p)}
  function send(g,p,seconds,chase=false){
   if(!chase&&g.chase&&g.search>0)return;
   g.path=route(g,point(p.x,p.y));g.search=seconds;g.wait=0;g.chase=chase
  }
  function sound(p,r,duration){
   s.noise={...point(p.x,p.y),start:s.time,r};let heard=false;
   for(const g of guards)if(!g.civil&&!g.down&&dist(g,p)<r&&(!g.search||duration>2)&&!(g.search&&g.chase)){
    send(g,p,duration);heard=true;if(duration>2){g.bark='What was that?';g.until=s.time+1.4}
   }
   return heard
  }
  function alarm(p,text,blame){
   s.alarms++;s.blame=blame;say(text,3);
   for(const g of guards)if(!g.civil&&!g.down)send(g,p,7,true)
  }
  function end(outcome,why=''){s.over=outcome;s.why=why}

  function tick(dt){
   if(s.over)return;
   s.time+=dt;
   // The thief goes exactly where the hand says, and nowhere without it.
   const go=s.steer,run=!!go?.run,speed=run?251:s.silent?75:146;let moving=false;
   if(go&&(go.x||go.y)){
    const a=player.a=Math.atan2(go.y,go.x),p=point(player.x+Math.cos(a)*speed*dt,player.y+Math.sin(a)*speed*dt);
    if(valid(point(p.x,player.y))){moving||=Math.abs(p.x-player.x)>.01;player.x=p.x}
    if(valid(point(player.x,p.y))){moving||=Math.abs(p.y-player.y)>.01;player.y=p.y}
   }
   if(moving)player.stride+=dt*speed*.084;
   const light=brightness(player),soft=carpets.some(([x,y,w,h])=>player.x>x&&player.x<x+w&&player.y>y&&player.y<y+h);
   if(moving&&s.time>(player.step||0)){
    const radius=(run?222:s.silent?0:76)*(soft?.22:player.y>1035?1.2:1);
    if(radius)sound(player,radius,1.65);
    player.step=s.time+(run?.29:.48)
   }
   for(const g of guards){
    if(g.down)continue;
    const d=dist(g,player),eyes=sees(g,player);
    g.cool-=dt;
    g.heat=clamp(g.heat+dt*(eyes?(8+light*96)*(moving?run?1.9:s.silent?.52:1:.4)+(d<94?48:0):-39),0,100);
    if(eyes&&g.heat>=99&&g.cool<=0){
     if(!g.reported){
      const how=inside(player)+(run?', running':light>.59?', in the light':'')+'.';
      alarm(player,g.civil?'“Thief!” A guest calls the guards.':'A guard spotted you. Break sight!',(g.civil?'A guest saw you ':'A guard saw you ')+how);
      g.bark=g.civil?'Guards! Thief!':'Stop right there!';g.until=s.time+1.5
     }
     g.reported=true;g.cool=1
    }
    if(g.heat===0)g.reported=false;
    if(eyes&&g.reported&&s.time>(g.repath||0)){
     for(const a of guards)if(!a.civil&&!a.down&&dist(a,g)<440)send(a,player,5,true);
     g.repath=s.time+.24
    }
    for(const b of guards)if(b.down&&!b.discovered&&dist(g,b)<185&&sees(g,b)){b.discovered=true;alarm(b,'A fallen guard was found.','They found the guard you knocked out.')}
    if(!g.civil&&d<33&&clear(g,player)&&(g.chase||eyes||d<23))return end('caught',g.chase&&s.blame||'You came too close to a guard '+inside(player)+'.');
    const pace=g.search?g.chase?202:107:g.civil?43:58;
    if(g.search>0){g.search-=dt;if(g.search<=0){g.chase=false;g.path=[]}else if(!g.path.length)g.a+=dt*1.7}
    if(g.wait>0)g.wait-=dt;
    else if(!g.path.length&&g.search<=0){g.path=route(g,g.patrol[g.n]);g.n=(g.n+1)%g.patrol.length}
    if(g.path.length&&follow(g,pace,dt)){g.stride+=dt*pace*.084;if(!g.path.length&&!g.search)g.wait=1.4}
   }
   if(goal.taken&&dist(player,gate)<69)return end('escaped');
   s.zone=room(player);
   if(s.mark&&(s.mark.taken||reachable(s.mark)))s.mark=null;
   if(s.noteUntil<s.time)s.note=''
  }

  // What is close enough to touch.
  function reachable(t){return !t.taken&&dist(player,t)<reach&&clear(player,t)}
  function rear(g){return !g.civil&&!g.down&&!g.chase&&g.heat<85&&Math.cos(angle(g,player)-g.a)<-.36&&reachable(g)}
  const known=t=>!t.taken&&(!t.secret||s.clue||reachable(t));
  function choice(){
   if(s.tool)return [s.tool==='water'?'Douse lamp':'Throw coin',null];
   const t=loot.filter(reachable).sort((a,b)=>dist(a,player)-dist(b,player))[0];
   if(t)return [t.note?'Read note':t.secret?'Search floorboards':'Take '+t.name.toLowerCase(),t];
   const g=guards.find(rear);
   return g?['Knock out guard',g]:['Whistle',null]
  }
  function take(t){
   if(!reachable(t))return;
   t.taken=true;
   if(t.note){s.clue=true;say('“Check the loose boards by the archive shelves.”',5)}
   else say(t.main?t.name+' secured. Escape through the south gate.':t.name+' · +'+t.value+' coins',3)
  }
  function act(){
   if(s.over)return;
   if(s.tool)return toss(aimed());
   const [,obj]=choice();
   if(!obj)say(sound(player,465,5)?'A guard heard your whistle.':'No answer from the guards.');
   else if(obj.type){obj.down=true;obj.heat=0;obj.chase=false;say('Guard down. A body can give you away.')}
   else take(obj)
  }
  function aim(tool){if(!s.over&&s.belt[tool]){s.tool=s.tool===tool?null:tool;s.noteUntil=0}}
  function sneak(){s.silent=!s.silent;say(s.silent?'Soft steps. Running still makes noise.':'Normal pace')}
  const inThrow=t=>valid(t)&&clear(player,t)&&dist(player,t)<=throwing;
  // Without a pointer, water goes to the lamp you face and a coin flies straight ahead.
  function aimed(){
   if(s.tool==='water'){
    const cost=l=>dist(l,player)*(1.6-Math.cos(angle(player,l)-player.a));
    return lights.filter(l=>l.on&&inThrow(l)).sort((a,b)=>cost(a)-cost(b))[0]||null
   }
   if(s.tool==='coin')for(let d=280;d>=40;d-=20){
    const p=point(player.x+Math.cos(player.a)*d,player.y+Math.sin(player.a)*d);
    if(inThrow(p))return p
   }
   return null
  }
  function toss(t){
   if(!t||!inThrow(t)){say(s.tool==='water'?'No burning lamp in reach.':'Out of reach. Find a clear throw.');return}
   if(s.tool==='water'){t.on=false;say('The flame dies.')}
   else say(sound(t,480,6)?'A guard turns toward the coin.':'The coin lands out of earshot.');
   s.belt[s.tool]--;s.tool=null
  }
  // A tap touches what is in reach. Anything farther away only turns the arrow.
  function tap(p){
   if(s.over)return;
   if(s.tool)return toss(s.tool==='water'?lights.filter(l=>l.on&&dist(l,p)<46).sort((a,b)=>dist(a,p)-dist(b,p))[0]:p);
   const item=loot.find(t=>known(t)&&dist(t,p)<33);
   if(item&&reachable(item))return take(item);
   if(guards.some(g=>rear(g)&&dist(g,p)<32))return act();
   if(item){s.mark=item;return}
   say('Drag to move')
  }
  const target=()=>s.mark||(goal.taken?gate:goal);
  // The first bend of the way there. Null once it is close enough to see.
  function bearing(){
   const t=target();
   if(dist(player,t)<110&&clear(player,t))return null;
   const next=route(player,t).find(p=>dist(p,player)>6);
   return next?angle(player,next):null
  }

  // How far light and sight carry in one direction.
  function ray(p,a,max,near){
   const u=Math.cos(a)||.00001,v=Math.sin(a)||.00001;let d=max;
   for(const m of near){
    const x=(m.x-p.x)/u,y=(m.y-p.y)/v,X=x+m.w/u,Y=y+m.h/v;
    const from=Math.max(Math.min(x,X),Math.min(y,Y)),to=Math.min(Math.max(x,X),Math.max(y,Y));
    if(from>=0&&from<=to)d=Math.min(d,from)
   }
   return point(p.x+d*u,p.y+d*v)
  }
  function fan(p,a,arc,d,n){
   const near=walls.filter(m=>m.x<=p.x+d&&m.x+m.w>=p.x-d&&m.y<=p.y+d&&m.y+m.h>=p.y-d);
   return Array.from({length:n+1},(_,i)=>ray(p,a-arc/2+i*arc/n,d,near))
  }
  // Only an escape brings anything out of the house.
  function result(){
   const out=s.over==='escaped';
   return {outcome:s.over||'left',objective:out&&!!goal.taken,loot:out?haul():0,alarms:s.alarms,knockouts:knockouts(),why:s.why}
  }
  return Object.assign(s,{clear,valid,route,brightness,sees,reachable,rear,known,choice,act,aim,aimed,sneak,tap,target,bearing,tick,fan,haul,knockouts,result,say})
 }
 return {house,jobs,allies,belts,gate,width,height,tau,dist,clamp,angle,throwing}
})();
if(typeof module!=='undefined')module.exports=Vane;
