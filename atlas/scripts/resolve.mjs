// 把示意錨點投影到人體模型表面，並產生經絡走向線與定位引導線（建置時執行）
import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import fs from 'fs';
const src=JSON.parse(fs.readFileSync('src/data/atlas.source.json','utf8'));
const buf=fs.readFileSync('scripts/body.simplified.bin');const ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length);
const [nv,nf]=new Uint32Array(ab,0,2);
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(ab,8,nv*3),3));g.setIndex(new T.BufferAttribute(new Uint32Array(ab,8+nv*12,nf*3),1));g.computeVertexNormals();
const bvh=new MeshBVH(g);const N=g.attributes.normal,I=g.index;
const V=a=>new T.Vector3(...a),r4=v=>[+v.x.toFixed(4),+v.y.toFixed(4),+v.z.toFixed(4)];
function faceNormal(fi,pt){const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();const P=g.attributes.position;const ia=I.getX(fi*3),ib=I.getX(fi*3+1),ic=I.getX(fi*3+2);a.fromBufferAttribute(P,ia);b.fromBufferAttribute(P,ib);c.fromBufferAttribute(P,ic);
  const bc=new T.Vector3();T.Triangle.getBarycoord(pt,a,b,c,bc);const n=new T.Vector3();for(const [i,w] of [[ia,bc.x],[ib,bc.y],[ic,bc.z]])n.add(new T.Vector3().fromBufferAttribute(N,i).multiplyScalar(w));return n.normalize()}
function closest(p){const t={};bvh.closestPointToPoint(p,t);return {p:t.point.clone(),n:faceNormal(t.faceIndex,t.point)}}
const warn=[];
function project(a,dir,label){const P=V(a),D=V(dir).normalize();const ray=new T.Ray(P.clone().add(D.clone().multiplyScalar(.15)),D.clone().negate());
  const hits=bvh.raycast(ray,T.DoubleSide).filter(h=>h.distance<.3);let best=null;for(const h of hits){const d=h.point.distanceTo(P);if(!best||d<best.d)best={d,h}}
  let r;if(best){r={p:best.h.point.clone(),n:faceNormal(best.h.faceIndex,best.h.point)};if(r.n.dot(D)<0)r.n.negate()}else r=closest(P);
  const d=r.p.distanceTo(P);if(d>.045)warn.push(`${label} moved ${d.toFixed(3)}`);return r}
const mir=a=>[-a[0],a[1],a[2]];
const sides=pt=>pt.bilateral?[['L',x=>x],['R',mir]]:[['C',x=>x]];
const OFF=.0025;
const out={meta:src.meta,meridians:[],acupoints:[]};const pos={};
for(const pt of src.acupoints){const o={...pt};delete o.anchor;delete o.normal;o.sites=[];
  for(const [s,f] of sides(pt)){const r=project(f(pt.anchor),f(pt.normal),pt.code+s);const lm=project(f(pt.landmark.anchor),f(pt.landmark.normal),pt.code+s+' landmark');
    const guide=[];const A=lm.p,B=r.p;for(let i=0;i<=28;i++){const q=closest(A.clone().lerp(B,i/28));guide.push(r4(q.p.add(q.n.multiplyScalar(OFF*1.6))))}
    o.sites.push({side:s,position:r4(r.p),normal:r4(r.n),landmark:r4(lm.p),guide});pos[pt.code+s]=r}
  o.landmark={name:pt.landmark.name};out.acupoints.push(o)}
for(const m of src.meridians){const o={id:m.id,name_zh:m.name_zh,name_en:m.name_en,color:m.color,element:m.element,yin:m.yin,points:src.acupoints.filter(p=>p.meridian===m.id).map(p=>p.code),paths:[]};
  const bil=src.acupoints.find(p=>p.meridian===m.id).bilateral;
  for(const [s,f] of (bil?[['L',x=>x],['R',mir]]:[['C',x=>x]])){
    if(m.route.length<2)continue;
    const ctrl=m.route.map(r=>typeof r==='string'?pos[r+s].p.clone():closest(V(f(r))).p);
    const curve=new T.CatmullRomCurve3(ctrl,false,'centripetal');const L=curve.getLength();const n=Math.max(24,Math.round(L/.012));
    const pts=curve.getSpacedPoints(n).map(q=>{const c=closest(q);return r4(c.p.add(c.n.multiplyScalar(OFF)))});o.paths.push({side:s,points:pts})}
  out.meridians.push(o)}
fs.writeFileSync('src/data/atlas.resolved.json',JSON.stringify(out));
console.log('points',out.acupoints.length,'sites',out.acupoints.reduce((a,p)=>a+p.sites.length,0),'bytes',JSON.stringify(out).length);console.log(warn.join('\n'));
