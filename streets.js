// A one-pixel grid preserves the city's narrowest footbridges.
class Streets {
  constructor(packed,scale,w=1536,h=1024){
    const n=w*h;
    this.width=w;this.height=h;
    if(packed.length!==n/8)throw Error('Wrong navigation data size');
    this.scale=scale;
    let cells=this.cells=new Uint8Array(n);
    for(let i=0;i<n;i++) cells[i]=(packed[i>>3]>>(i&7))&1 ? 100:0;
    // Two-pass distance field for preferentially following the middle of lanes.
    for(let i=w;i<n-w;i++) if(cells[i]) cells[i]=Math.min(cells[i-w],cells[i-1])+1;
    for(let i=n-w;i>=w;i--) if(cells[i]) cells[i]=Math.min(cells[i],cells[i+w]+1,cells[i+1]+1);
    this.prev=new Int8Array(n);
    this.state=new Int32Array(n);
    this.cost=new Float32Array(n);
    this.priority=new Float32Array(n);
    this.heap=new Int32Array(65536);
  }
  key(x,y){return Math.round(y)*this.width+Math.round(x)}
  at(x,y){return x>0&&x<this.width-1&&y>0&&y<this.height-1 ? this.cells[this.key(x,y)]:0}
  nearest(x,y,r){
    x=Math.round(x);y=Math.round(y);
    if(this.at(x,y))return {x,y};
    let d=r*r+1, result=null;
    for(let j=Math.max(0,y-r);j<=Math.min(this.height-1,y+r);j++)for(let i=Math.max(0,x-r);i<=Math.min(this.width-1,x+r);i++){
      let q=(i-x)**2+(j-y)**2;
      if(q<d&&this.at(i,j)){result={x:i,y:j};d=q}
    }
    return result;
  }
  line(a,b,margin=1){
    // Visit every grid cell touched by the ray, including slivers at corners.
    let x=Math.round(a.x),y=Math.round(a.y);
    const ex=Math.round(b.x),ey=Math.round(b.y),dx=b.x-a.x,dy=b.y-a.y;
    const sx=Math.sign(dx),sy=Math.sign(dy),ux=Math.abs(1/dx),uy=Math.abs(1/dy);
    let tx=sx?(x+sx*.5-a.x)/dx:Infinity,ty=sy?(y+sy*.5-a.y)/dy:Infinity;
    while(x!==ex||y!==ey){
      if(x===ex||y!==ey&&ty<tx-1e-10){y+=sy;ty+=uy}
      else if(y===ey||tx<ty-1e-10){x+=sx;tx+=ux}
      else{
        if(!this.at(x+sx,y)||!this.at(x,y+sy))return false;
        x+=sx;y+=sy;tx+=ux;ty+=uy
      }
      if(this.at(x,y)<margin)return false
    }
    return true;
  }
  // Decrease-key min-heap search. Routes never wrap around the edge of a map.
  route(a,b){
    let {cells,heap,priority:pr,state,cost,prev}=this;
    const W=this.width,start=this.key(a.x,a.y),end=this.key(b.x,b.y);
    if(!cells[start]||!cells[end])return null;
    if(this.line(a,b,Math.min(this.scale,3)))return [b];
    let size=1;
    state.fill(0);heap[1]=start;cost[start]=0;state[start]=1;
    const dirs=[1,-1,W,-W,W+1,W-1,1-W,-W-1];
    while(size){
      const i=heap[1],last=heap[size--];state[i]=-1;
      if(i===end)break;
      if(size){
        let k=1,p;
        while((p=2*k)<=size){
          if(p<size&&pr[heap[p+1]]<pr[heap[p]])p++;
          if(pr[last]<=pr[heap[p]])break;
          state[heap[p]]=k;heap[k]=heap[p];k=p;
        }
        heap[k]=last;state[last]=k;
      }
      for(let t=0;t<8;t++){
        const j=i+dirs[t],v=cells[j];
        if(!v||state[j]<0)continue;
        if(t>=4&&(!cells[i+(t%2?-1:1)]||!cells[i+(t<6?W:-W)]))continue;
        const f=cost[i]+(t<4?1:1.41421)*(1+0.55*Math.max(0,1-v/(this.scale*1.4))**2);
        if(state[j]&&f>=cost[j]-0.0001)continue;
        const dx=Math.abs(j%W-b.x),dy=Math.abs(Math.floor(j/W)-b.y);
        let k=state[j]||++size;
        prev[j]=t;cost[j]=f;pr[j]=f+1.045*(Math.max(dx,dy)+.41421*Math.min(dx,dy));
        while(k>1&&pr[j]<pr[heap[k>>1]]){heap[k]=heap[k>>1];state[heap[k]]=k;k>>=1}
        heap[k]=j;state[j]=k;
      }
    }
    if(state[end]!==-1)return null;
    const pts=[];
    for(let i=end;i!==start;i-=dirs[prev[i]])pts.push({x:i%W,y:Math.floor(i/W)});
    pts.push({x:a.x,y:a.y});pts.reverse();
    const smooth=[];
    for(let i=0;i<pts.length-1;){
      const here=pts[i];let j=Math.min(i+Math.max(28,this.scale*16),pts.length-1);
      for(;j>i+1;j--){
        let buf=Math.min(this.scale, this.at(here.x,here.y),this.at(pts[j].x,pts[j].y));
        if(this.line(here,pts[j],buf))break;
      }
      smooth.push(pts[j]);i=j;
    }
    return smooth.length?smooth:[b];
  }
}
if(typeof module!=='undefined')module.exports=Streets;
