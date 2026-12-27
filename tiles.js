'use strict';
// Level bounds follow the source plate. A decoded tile has a
// 768-square core plus four sample pixels on every side for interpolation.
class MapTiles {
 constructor(redraw) {
  this.redraw=redraw;
  this.cache=new Map();
  this.pending=new Set();
  this.retry=new Map();
  this.wanted=new Map();
  this.limit=matchMedia('(pointer:coarse)').matches?24:35;
  this.parallel=navigator.connection?.saveData?2:5;
  this.area='wharf';this.width=2560;this.height=1536;
  this.scale=0;
  this.ref='';
  this.layer=1;
  this.misses=0;
  const wake=()=>{if(!document.hidden)this.wake()};
  window.addEventListener('online',wake);window.addEventListener('focus',wake);
  document.addEventListener('visibilitychange',wake);
 }
 // Each plate that fails to load waits a little longer before the next try,
 // up to 15 seconds. The first one through after an outage frees the rest.
 resting(id){return performance.now()<(this.retry.get(id)?.until||0)}
 miss(id){
  const tries=(this.retry.get(id)?.tries||0)+1,delay=Math.min(15000,500*2**tries);
  this.retry.set(id,{tries,until:performance.now()+delay});this.misses++;
  setTimeout(()=>this.pump(),delay+20);
  this.pump()
 }
 hit(id){
  const back=this.misses>2;
  this.misses=0;this.retry.delete(id);
  if(back)this.wake();else this.pump()
 }
 wake(){
  for(const r of this.retry.values())r.until=0;
  this.pump()
 }
 queue(x,y,p,w,h,level,dx,dy) {
  // Reprioritize from the centre as the camera advances. Unstarted work
  // behind the camera is discarded when it leaves the overscan region.
  if(level===1){this.wanted.clear();this.ref='';return}
  const span=p*768/level;
  const id=[level,Math.floor((-x)/span*10),Math.floor(-y/span*10),Math.ceil((w-x)/span*10),Math.ceil((h-y)/span*10),dx,dy].join('.');
  if(id===this.ref)return;
  this.ref=id;
  const near=navigator.connection?.saveData?0:.10,look=.36;
  const l=Math.max(0,Math.floor(-x/span-near-(dx<0?look:0)));
  const t=Math.max(0,Math.floor(-y/span-near-(dy<0?look:0)));
  const r=Math.min(this.width*level/768-1,Math.floor((w-x)/span+near+(dx>0?look:0)));
  const b=Math.min(this.height*level/768-1,Math.floor((h-y)/span+near+(dy>0?look:0)));
  let list=[];
  for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
   const a=x+i*span,c=y+j*span;
   const outside=a>w||c>h||a+span<0||c+span<0;
   let priority=Math.hypot(a+span/2-w/2,c+span/2-h/2)+(outside?100000:0);
   list.push({key:this.area+'/'+level+'/'+i+'-'+j,priority});
  }
  list.sort((a,b)=>a.priority-b.priority);
  this.wanted=new Map(list.slice(0,this.limit).map((e,i)=>[e.key,i]));
  this.pump();
 }
 pump() {
  for(let key of this.wanted.keys()){
   if(this.pending.size>=this.parallel)break;
   if(this.cache.has(key)||this.pending.has(key)||this.resting(key))continue;
   this.pending.add(key);
   const img=new Image();
   img.decoding='async';
   img.fetchPriority=this.wanted.get(key)<4?'high':'low';
   img.onload=async()=>{
    try{if(img.decode)await img.decode()}catch{}
    if(!img.naturalWidth){img.onerror();return}
    this.pending.delete(key);
    if(this.wanted.has(key)){
     this.cache.set(key,img);
     while(this.cache.size>this.limit){
      let evict;
      for(const k of this.cache.keys())if(!this.wanted.has(k)){evict=k;break}
      if(!evict)break;
      this.cache.delete(evict);
     }
     this.redraw()
    }
    this.hit(key)
   };
   img.onerror=()=>{
    this.pending.delete(key);this.miss(key)
   };
   img.src='tiles/'+key+'.webp';
  }
 }
 paint(ctx,base,x,y,z,ratio,atlas,vector) {

  this.width=base.width;this.height=base.height;
  const W=ctx.canvas.width,H=ctx.canvas.height,p=z*ratio;
  const ox=x*ratio,oy=y*ratio;
  const level=atlas?1:this.choose(p,W,H);
  this.layer=level;
  this.queue(ox,oy,p,W,H,level,vector[0],vector[1]);
  ctx.save();
  ctx.resetTransform();
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality=atlas?'high':'low';
  // Always retain a complete map under the working set. It also covers
  // missing requests, pinch transitions, and movement on a slow link.
  const ax=Math.max(0,-ox/p),ay=Math.max(0,-oy/p);
  const width=Math.min(this.width,(W-ox)/p)-ax,height=Math.min(this.height,(H-oy)/p)-ay;
  if(width>0&&height>0)ctx.drawImage(base,ax,ay,width,height,ox+ax*p,oy+ay*p,width*p,height*p);
  if(level!==1){
   for(const q of [3,6,12,24])if(level>q)this.render(ctx,q,ox,oy,p,W,H);
   this.render(ctx,level,ox,oy,p,W,H)
  }
  ctx.restore();
 }
 render(ctx,level,ox,oy,p,W,H) {
  const unit=p/level,span=768*unit;
  const x0=Math.max(0,Math.floor(-ox/span)),x1=Math.min(this.width*level/768,Math.ceil((W-ox)/span));
  const y0=Math.max(0,Math.floor(-oy/span)),y1=Math.min(this.height*level/768,Math.ceil((H-oy)/span));
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   const key=this.area+'/'+level+'/'+i+'-'+j,img=this.cache.get(key);
   if(!img)continue;
   const x=ox+i*span,y=oy+j*span;
   // Round shared tile boundaries in physical pixels, then offset the
   // source by exactly the rounding error. All tiles move as one surface.
   const l=Math.max(0,Math.round(x)),t=Math.max(0,Math.round(y));
   const r=Math.min(W,Math.round(ox+(i+1)*span)),b=Math.min(H,Math.round(oy+(j+1)*span));
   if(r<=l||b<=t)continue;
   ctx.drawImage(img,4+(l-x)/unit,4+(t-y)/unit,(r-l)/unit,(b-t)/unit,l,t,r-l,b-t);
  }
 }
}

