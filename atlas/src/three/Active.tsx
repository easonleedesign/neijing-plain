import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import { PT, MER } from '../data/atlas'
import { set, useStore } from '../state/store'
import { alignQuat, glowTex } from './textures'

const ring = new THREE.RingGeometry(.82, 1, 64)
const disc = new THREE.PlaneGeometry(1, 1)

export function Active({ reduced }: { reduced: boolean }) {
  const active = useStore(s => s.active), replay = useStore(s => s.replay)
  const p = active ? PT[active.code] : null
  const site = p?.sites.find(s => s.side === active!.side) ?? p?.sites[0]
  const curve = useMemo(() => site ? new THREE.CatmullRomCurve3(site.guide.map(v => new THREE.Vector3(...v))) : null, [site])
  const rings = useRef<THREE.Mesh[]>([])
  const dot = useRef<THREE.Group>(null!)
  const lineRef = useRef<any>(null)
  const t0 = useRef(0)
  const lastStep = useRef(-1)
  useEffect(() => { t0.current = performance.now() + 1100; lastStep.current = -1; set({ guideStep: 0 }) }, [active?.code, active?.side, replay])
  useFrame(() => {
    if (!site || !curve) return
    const now = performance.now()
    rings.current.forEach((r, i) => {
      if (!r) return
      const ph = reduced ? .35 + i * .3 : ((now / 1600) + i / 2) % 1
      r.scale.setScalar(.007 + ph * .019); (r.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * .85
    })
    const dur = 2600, pause = 1400
    let u = reduced ? 1 : Math.max(0, ((now - t0.current) % (dur + pause)) / dur)
    if (now < t0.current) u = 0
    u = Math.min(1, u)
    const e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2
    if (dot.current) { dot.current.position.copy(curve.getPointAt(e)); dot.current.visible = now >= t0.current || reduced }
    if (lineRef.current?.material) lineRef.current.material.dashOffset = reduced ? 0 : -now / 4000
    const step = now < t0.current && !reduced ? 0 : e < .15 ? 0 : e < .99 ? 1 : 2
    if (step !== lastStep.current) { lastStep.current = step; set({ guideStep: step }) }
  })
  if (!p || !site) return null
  const color = MER[p.meridian].color
  const q = alignQuat(site.normal), lq = alignQuat(site.normal)
  return (
    <group>
      <group position={site.position} quaternion={q}>
        {[0, 1].map(i => <mesh key={i} ref={el => { if (el) rings.current[i] = el }} geometry={ring} position={[0, 0, .0012]} renderOrder={4}>
          <meshBasicMaterial color="#D2553F" transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>)}
        
        <Html position={[0, 0, .01]} zIndexRange={[8, 1]} style={{ pointerEvents: 'none' }}>
          <div className="tip flex -translate-y-1/2 items-center">
            <span className="block h-px w-8 bg-ink/40" />
            <div className="rounded-ctl bg-white px-3 py-2 shadow-float ring-1 ring-inset ring-line">
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: color }} /><span className="font-serif text-[16px] font-bold text-ink">{p.name_zh}</span><span className="font-mono text-[11.5px] text-mute">{p.code}</span></div>
              <div className="text-[12px] text-faint">{p.pinyin} · {p.name_en}</div>
            </div>
          </div>
        </Html>
      </group>
      {site.guide.length > 1 && site.landmark.join() !== site.position.join() && (
        <group>
          <Line ref={lineRef} points={site.guide} color="#0E8C80" lineWidth={2} dashed dashSize={.012} gapSize={.008} transparent opacity={.75} depthWrite={false} renderOrder={4} />
          <group position={site.landmark} quaternion={lq}>
            <mesh geometry={ring} scale={.009} position={[0, 0, .001]} renderOrder={4}><meshBasicMaterial color="#0E8C80" transparent opacity={.9} depthWrite={false} side={THREE.DoubleSide} /></mesh>
            <Html position={[0, 0, .01]} zIndexRange={[8, 1]} style={{ pointerEvents: 'none' }}>
              <div className="tip -translate-x-full -translate-y-1/2 pr-3"><span className="rounded-[7px] bg-jade px-2 py-1 text-[12px] font-medium text-white shadow-float">起點・{p.landmark.name}</span></div>
            </Html>
          </group>
          <group ref={dot}>
            <mesh renderOrder={6}><sphereGeometry args={[.0042, 16, 12]} /><meshBasicMaterial color="#0E8C80" /></mesh>
            <mesh renderOrder={5}><sphereGeometry args={[.0068, 16, 12]} /><meshBasicMaterial color="#ffffff" depthWrite={false} /></mesh>
          </group>
        </group>
      )}
    </group>
  )
}
