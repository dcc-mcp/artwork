// Static product proof. Read STL triangles twice for the camera and the light visibility field.
// This separate view never supplies frames to the turntable.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const trial=process.argv[2]==='--trial';
if(process.argv.length!==(trial?3:2))throw Error('Usage: node tools/reliefs/plate.mjs [--trial]');
const root=fileURLToPath(new URL('../../studio/',import.meta.url));
const dir=trial?fileURLToPath(new URL('./.work/after/',import.meta.url)):join(root,'merch/print');
const file=trial?join(dir,'proof.png'):join(root,'proofs/medals.png');
const names=JSON.parse(readFileSync(join(dir,'inspection.json'))).map(r=>r.file).filter(n=>/^F(0[4-9]|10)-[a-z]+\.stl$/.test(n));
if(names.length!==7)throw Error('Expected seven STL files');
const w=4320,h=2430,scale=w/268,ct=Math.cos(.29),st=Math.sin(.29);
const top=new Float32Array(w*h),eye=new Float32Array(w*h);
const rgb=Buffer.alloc(3*w*h);

function cast(data,offsetX,offsetY,depth,cos,sin) {
  const p=new Float64Array(9);
  const count=data.readUInt32LE(80);
  if(data.length!==84+50*count) throw Error('Invalid binary STL');
  for(let i=0;i<count;i++){
    for(let j=0;j<9;j+=3){
      const start=96+i*50+j*4;
      const x=data.readFloatLE(start)+offsetX;
      const y=data.readFloatLE(start+4)+offsetY;
      const z=data.readFloatLE(start+8);
      p[j]=w/2+scale*x;
      p[j+1]=h/2-scale*(cos*y+sin*z);
      p[j+2]=z;
    }
    const [x,y,z]=p;
    const ux=p[3]-x,uy=p[4]-y,uz=p[5]-z,vx=p[6]-x,vy=p[7]-y,vz=p[8]-z;
    const det=ux*vy-uy*vx;
    if(det>=-1e-10)continue;
    const x0=Math.ceil(Math.min(x,p[3],p[6])),x1=Math.floor(Math.max(x,p[3],p[6]));
    const y0=Math.ceil(Math.min(y,p[4],p[7])),y1=Math.floor(Math.max(y,p[4],p[7]));
    if(x0<0||x1>=w||y0<0||y1>=h) throw Error('Clipped model');
    for(let b=y0;b<=y1;b++)for(let a=x0;a<=x1;a++){
      const u=((a-x)*vy-(b-y)*vx)/det,v=((b-y)*ux-(a-x)*uy)/det;
      if(u< -1e-8||v< -1e-8||u+v>1.00000001)continue;
      const index=b*w+a;
      depth[index]=Math.max(depth[index],z+u*uz+v*vz);
    }
  }
}
for(const [i,name] of names.entries()){
  const data=readFileSync(join(dir,name));
  const x=i<4?(i-1.5)*64:(i-5)*64,y=i<4?31:-31;
  cast(data,x,y,top,1,0);
  cast(data,x,y,eye,ct,st);
}

const clamp=n=>Math.min(1,Math.max(0,n));
function ray(dx,dy,steps){
  return steps.map(r=>[Math.round(dx*r*scale)-w*Math.round(dy*r*scale),1/r]);
}
// Stratify the hemisphere in azimuth and distance. Fixed phases avoid finite-step shadow rings.
const samples=Array.from({length:64},(_,index)=>{
  const phase=index/64;
  const rays=Array.from({length:10},(_,i)=>{
    const a=(i+phase)*Math.PI/5;
    const jitter=.70+.60*((i*.41421356+index*.61803399)%1);
    return ray(Math.cos(a),Math.sin(a),[.24,.54,1.1,2.2,4.7].map(d=>d*jitter));
  });
  const key=Array.from({length:3},(_,i)=>{
    const a=-2.405+.46*((i+phase)/3-.5);
    const jitter=.88+.24*((index*.41421356+i*.61803399)%1);
    return ray(Math.cos(a),Math.sin(a),[.22,.38,.59,.81,1.1,1.46,1.9,2.5,3.2,4.2,5.5,7.2,9.5,12.5].map(d=>d*jitter));
  });
  return {rays,key};
});
function horizon(i,z,ray){
  let slope=0;
  for(let j=0;j<ray.length;j++){
    const [off,inv]=ray[j];
    const other=top[i+off]||0;
    if(other>z)slope=Math.max(slope,(other-z-.042)*inv);
  }
  return slope;
}
function shade(x,y){
  const i=w*y+x,z=eye[i];
  const v=(h/2-y)/scale;
  const mapRow=Math.round(h/2-scale*(v-st*z)/ct);
  const k=mapRow*w+x;
  const seed=Math.imul(i^(i>>>13),-1640531527)>>>26;
  const {rays,key}=samples[seed];
  const vignette=1-.18*((x/w-.40)**2+(y/h-.25)**2)-.03*y/h;
  let ao=0;
  for(const r of rays){
    const slope=horizon(k,z,r);
    ao+=slope/Math.sqrt(1+slope*slope);
  }
  let visibility=1;
  for(const ray of key){
    const shadow=clamp((horizon(k,z,ray)-.28)/.94);
    visibility-=shadow*shadow*(3-2*shadow)/key.length;
  }
  let r,g,b;
  if(z<.001){
    const a=vignette*(.67+.33*visibility)*(1-.068*ao);
    r=100*a; g=130*a; b=141*a;
  }else{
    // Transform the screen-space depth derivatives back to world normals.
    const du=(eye[i+1]-eye[i-1])*scale*.5;
    const dv=(eye[i-w]-eye[i+w])*scale*.5;
    const nx=-du,ny=-dv*ct,nz=1-dv*st;
    const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
    const primary=clamp((-.604*nx+.548*ny+.58*nz)*inv);
    const fill=clamp((.81*nx-.28*ny+.52*nz)*inv);
    const spec=clamp((-.371*nx+.16*ny+.915*nz)*inv)**27;
    const a=vignette*(.57+.49*visibility*primary+.16*fill+.086*spec*visibility)*(1-.065*ao);
    r=238*a; g=226*a; b=206*a;
  }
  rgb[i*3]=Math.min(255,r+.5);
  rgb[i*3+1]=Math.min(255,g+.5);
  rgb[i*3+2]=Math.min(255,b+.5);
}
for(let y=0;y<h;y++)for(let x=0;x<w;x++)shade(x,y);
await sharp(rgb,{raw:{width:w,height:h,channels:3}}).resize(1440,810).png().toFile(file);
console.log('F04–10 / 7 binary STL files / 1440 x 810 / orthographic');
