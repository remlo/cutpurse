'use strict';
// Reuse the paths on the art sheet at every zoom. Parts are grouped by the
// pivot they turn around. Forward is negative Y in the local figure space.
async function loadWalker(){
 const res=await fetch('people.svg');
 if(!res.ok)throw Error('Could not load figures');
 const doc=new DOMParser().parseFromString(await res.text(),'image/svg+xml');
 const cuts=new Map();
 function commands(nodes){
  return Array.from(nodes,ref=>{
   const name=ref.getAttribute('xlink:href').slice(1);
   if(!cuts.has(name))cuts.set(name,Array.from(doc.getElementById(name).children,p=>({
    path:new Path2D(p.getAttribute('d')),fill:p.getAttribute('fill'),stroke:p.getAttribute('stroke'),width:+p.getAttribute('stroke-width')
   })));
   const m=new DOMMatrix();
   for(let match of ref.getAttribute('transform').matchAll(/(scale|translate|rotate)\(([^)]+)\)/g)){
    const [a,b]=match[2].split(/\s+/).map(Number);
    if(match[1]==='scale')m.scaleSelf(a,b??a);
    else if(match[1]==='rotate')m.rotateSelf(a);
    else m.translateSelf(a,b||0)
   }
   return {marks:cuts.get(name),m}
  })
 }
 const designs=Array.from(doc.querySelectorAll('[data-pose]'),pose=>Array.from(pose.children,g=>{
  const joint=['arm','foot','leg','rock'].find(j=>g.hasAttribute('data-'+j));
  return {joint,side:joint?+g.getAttribute('data-'+joint):0,draw:commands(joint?g.children:[g])}
 }));
 if(designs.length!==10)throw Error('Incomplete figure sheet');
 function paint(c,pose,stride,lift){
  const guard=pose===9;
  c.lineJoin=c.lineCap='round';
  for(const {joint,side,draw} of designs[pose]){
   c.save();
   const advance=stride*side;
   if(joint==='arm'){
    // The pike stays in the right hand, braced against the shoulder.
    const reach=advance*(guard&&side===1?4:13);
    c.translate(side*(27+Math.abs(reach)*.09),reach-1);
    c.rotate(advance*.08);c.scale(-side,1)
   }else if(joint==='foot'||joint==='leg'){
    const raised=lift*side;
    c.translate(side*(9+1.3*raised),joint==='leg'?-advance*11:4-advance*22);
    c.rotate(side*.055+advance*.04);c.scale(-side,joint==='leg'?1:.95+raised*.07)
   }else if(joint==='rock')c.rotate(stride*.087);
   else c.translate(0,Math.abs(stride)*.85);
   for(const {marks,m} of draw){
    c.save();c.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    for(const mark of marks){
     if(mark.fill!=='none'){c.fillStyle=mark.fill;c.fill(mark.path)}
     if(mark.stroke){c.lineWidth=mark.width;c.strokeStyle=mark.stroke;c.stroke(mark.path)}
    }
    c.restore()
   }
   c.restore()
  }
 }
 // Reuse small poses between pedestrians. A close view goes directly to
 // the path renderer to retain the finest engraved cuts.
 const cache=new Map();
 return function drawWalker(c,pose,phase,moving,display){
  const tick=moving?Math.round(phase*24)%24:24;
  const t=tick*Math.PI/12,s=tick===24?0:Math.sin(t),r=tick===24?0:Math.cos(t);
  if(display>131){paint(c,pose,s,r);return}
  // Match line weight at small sizes. Pre-filter the fine hatch marks so
  // they don't alternate between white and black as a pedestrian turns.
  const level=display<36?.625:display<67?1:2;
  const key=level+':'+(pose*25+tick);
  let part=cache.get(key);
  if(!part){
   part=document.createElement('canvas');part.width=192;part.height=288;
   const pc=part.getContext('2d');
   pc.setTransform(2,0,0,2,96,176);
   paint(pc,pose,s,r);
   if(level!==2){
    const icon=document.createElement('canvas');
    icon.width=96*level;icon.height=144*level;
    const small=icon.getContext('2d');small.imageSmoothingQuality='high';
    small.drawImage(part,0,0,icon.width,icon.height);
    part=icon
   }
   if(cache.size>=158)cache.delete(cache.keys().next().value);
   cache.set(key,part)
  }
  c.drawImage(part,-48,-88,96,144)
 }
}
// Draw a new crop of the master SVG at the physical screen density.
// Store only the visible neighbourhood.
class VectorPlate extends MapTiles {
 constructor(redraw){
  super(redraw);
  this.limit=matchMedia('(pointer:coarse)').matches?48:80;
  this.busy=false;
  this.sections=new Map();
 }
 // Each of the 60 SVGs is an independent 256-unit window on the master,
 // including a three-unit overlap. Successive zooms reuse the same paths.
 section(key){
  const [,res,index]=key.split('/'),[i,j]=index.split('-').map(Number);
  const x=Math.floor(i*3/res),y=Math.floor(j*3/res),id=x+'-'+y;
  if(this.sections.has(id)){
   const current=this.sections.get(id);
   this.sections.delete(id);this.sections.set(id,current);
   return current;
  }
  if(this.pending.size>=this.parallel||this.resting(id))return null;
  const img=new Image(),item={x:x*256-3,y:y*256-3,img,ready:false};
  this.pending.add(id);this.sections.set(id,item);
  img.onload=()=>{
   item.ready=true;this.pending.delete(id);
   if(this.sections.size>Math.max(12,Math.min(32,this.wanted.size)))for(const [k,v] of this.sections){
    if(v.ready&&k!==id){this.sections.delete(k);break}
   }
   this.hit(id)
  };
  img.onerror=()=>{
   this.pending.delete(id);this.sections.delete(id);this.miss(id)
  };
  img.src='tiles/wharf/'+id+'.svg';
  return item;
 }
 // Take the first level with a source pixel for every screen pixel, so plates
 // are only ever reduced. A view too wide for the cache takes the level below.
 choose(density,width,height) {
  let level=1;
  for(const q of [3,6,12,24,36]){
   if(density<=level)break;
   const span=768*density/q,across=(n,all)=>Math.min(Math.ceil(n/span)+1,all*q/768);
   if(across(width,this.width)*across(height,this.height)>this.limit)break;
   level=q
  }
  return level;
 }
 pump(){
  if(this.layer===3)return super.pump();
  if(this.busy||this.layer===1)return;
  let key,plate;
  for(let k of this.wanted.keys()){
   if(this.cache.has(k))continue;
   const part=this.section(k);
   if(!key&&part?.ready){key=k;plate=part}
  }
  if(!key)return;
  this.busy=true;
  requestAnimationFrame(()=>{
   this.busy=false;
   if(this.wanted.has(key)&&!this.cache.has(key)){
    const [,res,index]=key.split('/'),[i,j]=index.split('-').map(Number);
    let slot;
    if(this.cache.size>=this.limit){
     for(const k of this.cache.keys()){
      if(!this.wanted.has(k)){
       const old=this.cache.get(k);this.cache.delete(k);
       if(old instanceof HTMLCanvasElement)slot=old;
       break
      }
     }
    }
    if(!slot){slot=document.createElement('canvas');slot.width=slot.height=776}
    const c=slot.getContext('2d',{alpha:false,willReadFrequently:true});
    c.setTransform(+res,0,0,+res,4-i*768,4-j*768);
    c.drawImage(plate.img,plate.x,plate.y);
    c.getImageData(0,0,1,1);
    this.cache.set(key,slot);
    this.redraw();
   }
   this.pump();
  })
 }
}
