import { camRef } from './camRef'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { MODEL } from '../config'

const vert = /* glsl */`
varying vec3 vN; varying vec3 vWN; varying vec3 vP; varying vec3 vW;
void main(){ vN=normalize(normalMatrix*normal); vWN=normalize(mat3(modelMatrix)*normal);
 vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vP=mv.xyz; gl_Position=projectionMatrix*mv; }`
const frag = /* glsl */`
uniform float uTime; uniform float uScan; uniform float uFade; uniform vec3 uRim; uniform vec3 uTop; uniform vec3 uBottom;
varying vec3 vN; varying vec3 vWN; varying vec3 vP; varying vec3 vW;
void main(){
 vec3 N=normalize(vN); vec3 V=normalize(-vP);
 float h=.5+.5*normalize(vWN).y;
 vec3 base=mix(uBottom,uTop,h);
 vec3 L=normalize(vec3(.45,.6,.75));
 float diff=max(dot(N,L),0.);
 float wrap=max((dot(N,L)+.4)/1.4,0.);
 vec3 col=base*(.74+.28*wrap)+vec3(.03)*diff;
 float ao=smoothstep(-.2,.6,dot(N,vec3(0.,1.,.3)));col*=.9+.1*ao;
 col+=vec3(1.)*pow(max(dot(N,normalize(L+V)),0.),36.)*.1;
 float rim=pow(1.-max(dot(N,V),0.),2.6);
 col=mix(col,uRim,rim*.42);
 float y=vW.y*22.; float fw=fwidth(y); float ln=1.-smoothstep(0.,fw*1.2,abs(fract(y)-.5));
 col=mix(col,uRim,ln*.035*(1.-rim));
 float band=exp(-pow((vW.y-uScan)/.018,2.));
 col+=uRim*band*.18;
 float a=mix(.93,.99,rim)*uFade;
 gl_FragColor=vec4(col,a);
}`

export function useBodyGeometry() {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    let dead = false
    ;(async () => {
      if (MODEL.type === 'gltf') {
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
        const gltf = await new GLTFLoader().loadAsync(MODEL.url, e => setProgress(e.total ? e.loaded / e.total : 0))
        let g: THREE.BufferGeometry | null = null
        gltf.scene.traverse(o => { if (!g && (o as THREE.Mesh).isMesh) g = (o as THREE.Mesh).geometry })
        if (!dead && g) setGeo(g)
        return
      }
      const res = await fetch(MODEL.url)
      const total = +(res.headers.get('content-length') || 0) || 560000
      const reader = res.body!.getReader(); let txt = ''; const dec = new TextDecoder(); let got = 0
      for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; txt += dec.decode(value, { stream: true }); setProgress(Math.min(.99, got / total)) }
      const d = JSON.parse(txt) as { nv: number; ni: number; min: number[]; max: number[]; vb: string; ib: string }
      const b64 = (s: string) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u }
      const q = new Uint16Array(d.nv * 4), idx = new Uint32Array(d.ni)
      try { const { MeshoptDecoder } = await import('meshoptimizer'); await MeshoptDecoder.ready
        MeshoptDecoder.decodeVertexBuffer(new Uint8Array(q.buffer), d.nv, 8, b64(d.vb)); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), d.ni, 4, b64(d.ib)) }
      catch { // 若瀏覽器不允許 WebAssembly，改用純 JavaScript 解碼
        const { MeshoptDecoder: Ref } = await import('./meshoptRef.js') as any
        Ref.decodeVertexBuffer(new Uint8Array(q.buffer), d.nv, 8, b64(d.vb)); Ref.decodeIndexBuffer(new Uint8Array(idx.buffer), d.ni, 4, b64(d.ib)) }
      const pos = new Float32Array(d.nv * 3)
      for (let i = 0; i < d.nv; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = d.min[k] + q[i * 4 + k] / 65535 * (d.max[k] - d.min[k])
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      g.setIndex(new THREE.BufferAttribute(idx, 1))
      g.computeVertexNormals(); g.computeBoundingSphere()
      if (!dead) { setGeo(g); setProgress(1) }
    })().catch(e => console.error(e))
    return () => { dead = true }
  }, [])
  return { geo, progress }
}

export function BodyModel({ geo, reduced }: { geo: THREE.BufferGeometry; reduced: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true,
    uniforms: { uTime: { value: 0 }, uScan: { value: -1 }, uFade: { value: 0 }, uRim: { value: new THREE.Color('#8EC9C1') }, uTop: { value: new THREE.Color('#FBFAF7') }, uBottom: { value: new THREE.Color('#D9DEDB') } },
  }), [])
  const t = useRef(0)
  const grp = useRef<THREE.Group>(null!)
  useFrame((_, dt) => {
    t.current += dt
    mat.uniforms.uFade.value = reduced ? 1 : Math.min(1, t.current / .9)
    // 載入時由下往上掃描一次，之後不再出現
    mat.uniforms.uScan.value = reduced || t.current > 2.2 ? -1 : -0.05 + t.current / 2.2 * 1.85
  })
  const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation()
  return <group ref={grp}><mesh ref={(m: THREE.Mesh | null) => { camRef.body = m }} geometry={geo} material={mat} onPointerOver={stop} onPointerMove={stop} onClick={stop} renderOrder={1} /></group>
}
