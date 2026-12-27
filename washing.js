'use strict';
const Washing=(()=>{
 const anchor={x:299,y:421};
 function draw(c,x,y,z,delivered){
  c.save();
  c.translate(x,y);
  c.scale(z,z);
  c.lineJoin='round';
  const ink='#30261e';
  function path(points,fill,stroke,width){
   c.beginPath();
   c.moveTo(points[0],points[1]);
   for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  const line=[-27,-9,-12,-6,6,-5,26,-8];
  path(line,null,ink,1.8);
  path(line,null,'#d4b985',.65);
  for(const [a,b] of [[-27,-9],[26,-8]]){
   c.fillStyle=ink;c.fillRect(a-1.5,b-2,3,5);
  }
  function sheet(a,b,w,h,color){
   c.save();c.translate(a,b);
   path([-w,0,w,0,w-1,h-4,w+1,h,1,h+1,-w-1,h,-w+1,h-6],color,ink,.95);
   path([-w+1,1,-w+4,1,-w+1,h-1],'rgba(93,61,29,.26)');
   path([-w+1,h-2,0,h-1,w-1,h-2],null,'#a07d55',.55);
   c.fillStyle='#755034';
   for(const dx of [-w+1,w-2])c.fillRect(dx,-1.5,1.3,3);
   c.restore();
  }
  if(delivered){
   sheet(-17,-7,6,12,'#ae6950');
   sheet(17,-7,6,13,'#98aaa1');
  }
  sheet(0,-5.5,8,17,'#fff0c9');
  if(delivered){
   // Long tail, arched neck and pointed bill of Nell's rook.
   path([-6,8,-4,4,-5,5,0,-1,2,-2,4,-1,6,.5,4,.4,3,4,1,5,1,7,3,8,-1,8,0,7,-1,5,-3,6,-4,8],'#191817');
   path([-4,5,0,1,2,.5],'#ebcd94');
   c.fillStyle='#fff0c9';c.fillRect(2,-.7,1,1);
  }
  c.restore();
 }
 return {anchor,draw};
})();
if(typeof module!=='undefined')module.exports=Washing;
