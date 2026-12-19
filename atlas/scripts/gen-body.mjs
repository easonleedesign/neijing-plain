import iso from 'isosurface';import {sdf} from './body-sdf.mjs';import fs from 'fs';
const B=[[-.4,-.03,-.2],[.4,1.76,.26]],step=+process.argv[2]||.007;
const dims=B[0].map((v,i)=>Math.ceil((B[1][i]-v)/step));
console.time('field');
const m=iso.surfaceNets(dims,(x,y,z)=>sdf([x,y,z]),B);
console.timeEnd('field');
let P=m.positions,F=[];for(const c of m.cells){if(c.length===4){F.push([c[0],c[1],c[2]],[c[0],c[2],c[3]])}else F.push(c)}
// Taubin 平滑
const nb=P.map(()=>new Set());for(const f of F)for(let i=0;i<3;i++){nb[f[i]].add(f[(i+1)%3]);nb[f[i]].add(f[(i+2)%3])}
function pass(l){const Q=P.map((p,i)=>{const n=[...nb[i]];if(!n.length)return p;const a=[0,0,0];for(const j of n)for(let k=0;k<3;k++)a[k]+=P[j][k];return p.map((v,k)=>v+l*(a[k]/n.length-v))});P=Q}
for(let i=0;i<+(process.argv[3]||3);i++){pass(.5);pass(-.53)}
const pos=new Float32Array(P.flat()),idx=new Uint32Array(F.flat());
const out=Buffer.concat([Buffer.from(new Uint32Array([P.length,F.length]).buffer),Buffer.from(pos.buffer),Buffer.from(idx.buffer)]);
fs.writeFileSync('scripts/body.bin.cache',out);console.log('verts',P.length,'tris',F.length,'bytes',out.length);
