// 簡化（保留五官等高曲率細節）＋ meshopt 壓縮，存成 JSON（base64）
import fs from 'fs';import {MeshoptSimplifier as S,MeshoptEncoder as E} from 'meshoptimizer';
await S.ready;await E.ready;
const b=fs.readFileSync('scripts/body.bin.cache');const ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
const [nv,nf]=new Uint32Array(ab,0,2);const P=new Float32Array(ab,8,nv*3),I=new Uint32Array(ab,8+nv*12,nf*3);
const target=+(process.argv[2]||150000);
const [idx,err]=S.simplify(I,P,3,target,0.0006,[]);
// 重新編號頂點
const remap=new Int32Array(nv).fill(-1);let n=0;const out=[];for(const i of idx){if(remap[i]<0)remap[i]=n++;out.push(remap[i])}
const pos=new Float32Array(n*3);for(let i=0;i<nv;i++)if(remap[i]>=0)pos.set(P.subarray(i*3,i*3+3),remap[i]*3);
const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];for(let i=0;i<pos.length;i++){const k=i%3;min[k]=Math.min(min[k],pos[i]);max[k]=Math.max(max[k],pos[i])}
const q=new Uint16Array(n*4);for(let i=0;i<n;i++)for(let k=0;k<3;k++)q[i*4+k]=Math.round((pos[i*3+k]-min[k])/(max[k]-min[k])*65535);
const ib=Uint32Array.from(out);
const vb=E.encodeVertexBuffer(new Uint8Array(q.buffer),n,8),ibe=E.encodeIndexBuffer(new Uint8Array(ib.buffer),ib.length,4);
fs.writeFileSync('public/body.json',JSON.stringify({format:'meshopt',nv:n,ni:ib.length,min,max,vb:Buffer.from(vb).toString('base64'),ib:Buffer.from(ibe).toString('base64')}));
// 也存一份未壓縮的（給 resolve 用）
const raw=Buffer.concat([Buffer.from(new Uint32Array([n,ib.length/3]).buffer),Buffer.from(Float32Array.from({length:n*3},(_,i)=>min[i%3]+q[Math.floor(i/3)*4+i%3]/65535*(max[i%3]-min[i%3])).buffer),Buffer.from(ib.buffer)]);
fs.writeFileSync('scripts/body.simplified.bin',raw);
console.log('verts',nv,'->',n,'tris',ib.length/3,'err',err,'json',fs.statSync('public/body.json').size);
