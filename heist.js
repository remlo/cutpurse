'use strict';
// World distances and timers are independent of pixels, camera zoom and frame rate.
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const heading=(a,b)=>Math.atan2(b.x-a.x,a.y-b.y);
const bearing=(a,b)=>Math.cos(heading(a,b)-a.facing);
const jobs=['Hideout','Worker','Merchant','Noble','Guard'];
const reach=33, alarm=60, quietZone=165, pardonCost=40;
const tripLogic=()=>typeof module!=='undefined'&&module.exports?require('./collector.js'):Collector;
const escortLogic=()=>typeof module!=='undefined'&&module.exports?require('./escorts.js'):Escorts;
class Heist {
 constructor(nav,data,signal=()=>{}){
  this.nav=nav;this.signal=signal;this.directional=false;this.memory=null;this.recalled=false;
  // Someone else may move a person this step: (a,dt,p) returns true when it did.
  this.mover=null;
  // Nell's first job keeps the watch off one mark and forgives one miss.
  this.quiet=null;this.pardon=false;this.pardoned=false;this.blame=null;
  this.time=0;this.alert=0;this.since=10;this.grace=0;
  this.pocket=0;this.stash=0;this.chain=0;this.lifts=0;this.bestChain=0;this.perfects=0;
  this.set=0;this.sets=0;this.attempts=0;this.misses=0;this.chases=0;this.escapes=0;
  this.wanted=false;this.seen=false;this.hidden=null;this.lift=null;this.over=false;this.captor=null;this.wait=0;
  this.hideouts=data.refuges.map(([x,y,name])=>({x,y,name,tier:0}));
  this.guards=[];this.folk=[];
  for(const [ranks,raw] of data.streets){
   const line=raw.map(([x,y,stop])=>({x,y,stop}));
   for(let i=0;i<ranks.length;i++){
    const dir=i?-1:1,idx=i?line.length-1:0,tier=+ranks[i];
    const guard=tier===4,id=this.folk.length+this.guards.length;
    const a={...line[idx],id,line,dir,next:idx+dir,tier,name:jobs[tier],
     speed:guard?33+id%6:20+(id*13)%11,wait:guard?0:1+(id*7%10)*.35,
     moving:false,steps:0,empty:0,start:id===0,mode:'patrol',path:[],trail:[],look:0,noticed:0,visible:false};
    a.facing=heading(a,line[a.next]);a.coins=this.value(a);
    (guard?this.guards:this.folk).push(a)
   }
  }
 }
 value(a){
  if(a.tier===4)return 0;
  const r=(a.id*37+Math.floor(this.time)*17+4)%13;
  return [0,4+r%4,10+r%7,24+r][a.tier]
 }
 walk(a,p,budget){
  const d=distance(a,p),s=Math.min(d,budget);
  if(s>.0001){
   a.facing=heading(a,p);a.moving=true;a.steps=(a.steps+s/41)%1;
   a.x+=(p.x-a.x)*s/d;a.y+=(p.y-a.y)*s/d
  }
  if(d<=budget){a.x=p.x;a.y=p.y;return true}
  return false
 }
 patrol(a,dt){
  a.moving=false;
  if(a.wait>0){a.wait-=dt;return}
  let p=a.line[a.next];
  if(this.quiet&&a.tier===4&&distance(a,this.quiet)<quietZone&&distance(p,this.quiet)<distance(a,this.quiet)){
   a.dir*=-1;a.next+=a.dir;a.wait=.35;return
  }
  if(this.walk(a,p,a.speed*dt)){
   if(p.stop)a.wait=a.tier===4?.35:1.3+(a.id+a.next)%4*.65;
   if(a.next===0||a.next===a.line.length-1)a.dir*=-1;
   a.next+=a.dir
  }
 }
 range(g){return g.mode==='chase'?202:g.mode==='search'?138:g.mode==='patrol'&&!this.wanted?122+(g.bias||0)+(g.wary>this.time?24:0):122}
 view(g){return g.mode==='chase'?1.34:g.mode==='search'?1:.65}
 canSee(g,p){
  const d=distance(g,p);
  return d<this.range(g)&&(d<22||bearing(g,p)>Math.cos(this.view(g)))&&this.nav.line(g,p)
 }
 risk(p,target){
  if(this.guards.some(g=>this.canSee(g,p)||this.canSee(g,target)))return 'Guard watching';
  if(!target.start&&bearing(target,p)>.27)return 'Facing you';
  if(this.witness(p,target))return 'Witness nearby';
  return 'Unseen'
 }
 witness(p,target){
  return this.folk.find(a=>a!==target&&distance(a,p)<(a.wary>this.time?90:65)&&bearing(a,p)>.63&&this.nav.line(a,p))
 }
 near(p,t){return distance(p,t)<reach&&this.nav.line(p,t)}
 closest(p,items,limit,visible=true){
  let best=null;
  for(const a of items){
   const d=distance(a,p);
   if(!a.empty&&d<limit&&(!visible||this.nav.line(p,a))){best=a;limit=d}
  }
  return best
 }
 choice(p){
  if(this.hidden)return this.hidden;
  if(this.lift)return this.lift.target;
  const hide=this.closest(p,this.hideouts,reach);
  if(this.wanted)return hide;
  const mark=this.closest(p,this.folk,reach);
  return hide&&(!mark||distance(p,hide)<distance(p,mark))?hide:mark
 }
 canBank(h){return !!h&&h.banks!==false}
 hide(p,h){
  if(!this.near(p,h)||this.over||this.lift)return;
  if(this.guards.some(g=>this.canSee(g,p)||this.canSee(g,h))){
   this.signal('warning','In sight · Break away first');return false
  }
  this.hidden=h;this.wait=0;
  this.signal('hide',this.pocket?(this.canBank(h)?'Keep still to stash coins':'Cover only · Coins still at risk'):'Hidden');return true
 }
 leave(){
  if(!this.hidden)return;
  this.hidden=null;this.wait=0
 }
 approachSide(p,a){
  if(!this.directional||!this.attempts||a.start||!a.tier||a.tier===4)return '';
  const dot=bearing(a,p);
  return dot>.27?'Front':dot<-.27?'Behind':'Side'
 }
 begin(p,a){
  if(this.over||this.lift||a.empty||this.hidden||!this.near(p,a)||(this.wanted&&a.tier))return;
  if(!a.tier)return this.hide(p,a);
  const side=this.approachSide(p,a),scale=side==='Front'?.8:side==='Behind'?1.2:1;
  this.attempts++;
  const gentle=this.attempts===1||this.pardoned&&a.start;
  this.lift={target:a,side,t:0,needle:0,sweep:[0,1.85,1.55,1.34][a.tier],
   center:gentle?.54:.4+((a.id*17+this.attempts*23)%23)*.01,
   size:gentle?.265:[0,.23,.177,.134][a.tier]*scale};
  a.moving=false;this.signal('ready','');return true
 }
 cancel(){
  if(!this.lift)return;
  this.lift.target.start=false;this.lift=null
 }
 // Keep the patrol's return path as breadcrumbs, without ever routing through walls.
 divert(g,mode){
  if(g.mode==='patrol'&&!g.escort){g.trail=[{x:g.x,y:g.y}];g.wait=0}
  g.escort=false;g.mode=mode;g.path=[];g.look=0
 }
 remember(g){
  let marks=g.trail;
  if(!marks.length||distance(marks.at(-1),g)<.001)return;
  if(marks.length>1&&distance(marks.at(-2),g)<85&&this.nav.line(marks.at(-2),g))marks.pop();
  marks.push({x:g.x,y:g.y})
 }
 track(g,p){
  if(g.mode!=='chase')this.divert(g,'chase');
  g.path=[{x:p.x,y:p.y}]
 }
 hunt(g,p){
  if(g.mode==='chase')return;
  const path=this.nav.line(g,p)?[{...p}]:this.nav.route(g,p);
  if(!path||path.reduce((n,a,i)=>n+distance(a,i?path[i-1]:g),0)>295)return;
  this.divert(g,'search');g.path=path
 }
 raise(amount){
  this.alert=Math.min(100,this.alert+amount);this.since=0;
  if(this.alert>=alarm&&!this.wanted){
   this.wanted=true;this.quiet=null;this.pardon=false;this.grace=1.8;this.chases++;this.chain=0;
   this.signal('alarm',this.recalled?'Recognized · Lose the watch':'Wanted · Lose the watch')
  }
 }
 // Take what is in the purse and count it.
 award(a,{perfect=false,caught=false}={}){
  let bonus=0;
  this.lifts++;a.empty=45+a.id%15;
  this.chain=caught?0:this.chain+1;
  this.bestChain=Math.max(this.chain,this.bestChain);
  if(perfect)this.perfects++;
  const prize=Math.round(a.coins*(1+(perfect?.5:0)+Math.min(5,Math.max(0,this.chain-1))*.1));
  if(a.collector){
   tripLogic().rob(this,a);escortLogic().sync(this);
   if(!this.recordsKey)this.paydayLoss='An early lift paid coins only. The key stays at High Bank.'
  }else this.set|=1<<(a.tier-1);
  if(this.set===7){this.set=0;this.sets++;bonus=30}
  this.pocket+=prize+bonus;
  this.signal(perfect?'perfect':'coin',(perfect?'Perfect · ':'')+'+'+prize+(bonus?'   Set +30':''),a);
  return {prize,bonus}
 }
 // Someone noticed. The mark turns, the alert rises and guards who saw it or are near come.
 expose(a,p,{why,risk,watch=[],witness=null,guard=''}){
  this.blame={why,mark:a.name,guard};
  a.noticed=2;a.wait=.3;a.facing=heading(a,p);
  if(witness)witness.noticed=1.8;
  this.recalled=false;
  this.raise(risk);
  if(!this.wanted)this.signal('warning',(why==='witness'?'Witness · +':'Target noticed · +')+risk);
  for(const g of this.guards){
   if(this.memory&&this.canSee(g,p))this.memory.remember(g);
   if(watch.includes(g)&&this.nav.line(g,p))this.track(g,p);
   else if(distance(g,p)<(this.wanted?215:120))this.hunt(g,p)
  }
 }
 finish(p,timeout=false){
  const l=this.lift;
  if(!l||this.over)return;
  const opening=l.target.start;
  const a=l.target,error=Math.abs(l.needle-l.center),win=!timeout&&error<=l.size,perfect=win&&error<=l.size*.32;
  const watch=this.guards.filter(g=>this.canSee(g,p)||this.canSee(g,a));
  const face=!a.start&&bearing(a,p)>.27;
  const witness=this.witness(p,a);
  const caught=watch.length||!win||!perfect&&(face||witness);
  this.cancel();
  let prize=0,bonus=0;
  if(win){
   ({prize,bonus}=this.award(a,{perfect,caught}))
  }else{
   this.chain=0;this.misses++;a.empty=9;this.signal('miss',timeout?'Too slow':'Missed',a)
  }
  // A guard who sees the hand in the pocket never forgives it.
  if(caught&&!win&&this.pardon&&opening&&!watch.length){
   this.pardon=false;this.pardoned=true;
   a.start=true;a.empty=3;a.noticed=2;a.facing=heading(a,p);
   this.raise(Math.min(pardonCost,Math.max(0,alarm-1-this.alert)));
   this.signal('warning','Merchant felt that · Try once more');
   return {win,perfect,prize,bonus,caught:true,pardoned:true}
  }
  if(caught){
   this.expose(a,p,{why:watch.length?'watch':!win?timeout?'slow':'miss':face?'face':'witness',
    risk:watch.length?85:!win?65:(face?34:0)+(witness?24:0),watch,witness,guard:watch[0]?.officer||''})
  }
  return {win,perfect,prize,bonus,caught:!!caught}
 }
 guard(g,p,dt){
  g.moving=false;
  const sees=g.visible=!this.hidden&&this.canSee(g,p);
  if(this.memory&&this.memory.tick(g,dt,sees,!this.wanted,distance(g,p))){
   // Recognition uses the existing chase and grace period. A fresh theft
   // is required for this pursuit to create another memory.
   this.recalled=true;
   this.blame={why:'recognized',guard:g.officer||''};
   this.raise(alarm)
  }
  if(sees){
   this.seen=true;
   if(this.wanted){
    if(this.memory&&!this.recalled)this.memory.remember(g);
    this.track(g,p);
    this.alert=Math.min(100,this.alert+20*dt);this.since=0;
    if(this.grace<=0&&distance(g,p)<14){this.over=true;this.captor=g;return}
   }
  }
  if(g.escort&&escortLogic().walk(this,g,dt))return;
  if(g.mode==='patrol'){this.patrol(g,dt);return}
  if(g.mode==='chase'&&!sees)g.mode='search';
  if(g.mode==='return'){
   if(!g.trail.length){g.mode='patrol';return}
   if(this.walk(g,g.trail.at(-1),dt*55))g.trail.pop();
   return
  }
  if(g.path.length){
   const v=g.mode==='chase'?(this.grace>.84?60:117):79;
   if(this.walk(g,g.path[0],v*dt)){
    g.path.shift();
    if(!g.path.length&&g.mode==='search'){
     g.trail.push({x:g.x,y:g.y});g.look=2.8
    }
   }
   this.remember(g);

  }else{
   if(g.look>0){g.look-=dt;g.facing+=dt*2.2}
   else g.mode='return'
  }
 }
 tick(dt,p){
  if(this.over)return;
  const l=this.lift;
  if(l){
   l.t+=dt/l.sweep;l.needle=1-Math.abs(1-Math.min(l.t,2));
   // Freeze the street for the timing challenge. Exposure still builds
   // if a guard is looking directly at the player or the purse.
   if(this.guards.some(g=>this.canSee(g,p)||this.canSee(g,l.target))){
    if(!this.wanted)this.blame={why:'watch',mark:l.target.name,guard:''};
    this.raise(13*dt)
   }
   if(l.t>=2)this.finish(p,true);
   return
  }
  this.time+=dt;this.since+=dt;this.grace-=dt;this.seen=false;
  for(const a of this.folk){
   if(a.tripActor){a.noticed=Math.max(0,a.noticed-dt);this.mover?.(a,dt,p);continue}
   if(a.empty>0){a.empty=Math.max(0,a.empty-dt);if(!a.empty)a.coins=this.value(a)}
   a.noticed=Math.max(0,a.noticed-dt);
   if(a.start&&distance(p,a)>105)a.start=false;
   if(this.mover?.(a,dt,p))continue;
   if(!a.start)this.patrol(a,dt)
  }
  if(this.trip&&!this.trip.done){
   tripLogic().tick(this,dt);
   escortLogic().sync(this)
  }
  for(const g of this.guards)this.guard(g,p,dt);
  if(this.over)return;
  if(this.alert>0&&(this.hidden||this.since>1.2&&!this.seen)){
   this.alert=Math.max(0,this.alert-dt*(this.hidden?47:this.wanted?10:8));
   if(this.wanted&&this.alert<=22){
    this.wanted=false;this.escapes++;this.signal('escape',this.memory&&this.guards.some(g=>g.memory)?'Escaped · Some will remember you':'Escaped the watch')
   }
  }
  if(this.hidden){
   this.wait+=dt;
   if(this.wait>=(this.hidden.delay??1.35)&&!this.alert&&this.pocket&&this.canBank(this.hidden)){
    this.stash+=this.pocket;this.signal('stash',this.pocket+' coins secured');this.pocket=0
   }
  }
 }
}
if(typeof module!=='undefined')module.exports=Heist;
