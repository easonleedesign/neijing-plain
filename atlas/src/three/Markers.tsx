import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { POINTS, MER, type Acupoint, type Site } from '../data/atlas'
import { set, select, useStore } from '../state/store'
import { alignQuat, glowTex } from './textures'
import { matches } from '../ui/filter'

const sphere = new THREE.SphereGeometry(1, 16, 12)
const disc = new THREE.PlaneGeometry(1, 1)
const ringGeo = new THREE.CircleGeometry(1, 32)

function Marker({ p, s, dim, isHover, isActive, label, delay }: { p: Acupoint; s: Site; dim: boolean; isHover: boolean; isActive: boolean; label: boolean; delay: number }) {
  const color = MER[p.meridian].color
  const q = useMemo(() => alignQuat(s.normal), [s])
  const g = useRef<THREE.Group>(null!)
  const k = useRef(0), born = useRef(performance.now() + delay)
  useFrame((_, dt) => {
    const target = performance.now() < born.current ? 0 : isActive ? 1.3 : isHover ? 1.6 : dim ? .6 : 1
    k.current += (target - k.current) * Math.min(1, dt * 12)
    g.current.scale.setScalar(Math.max(k.current, 1e-4))
  })
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); set({ hover: { code: p.code, side: s.side } }); document.body.style.cursor = 'pointer' }
  const out = () => { set(st => (st.hover?.code === p.code && st.hover.side === s.side ? { hover: null } : {})); document.body.style.cursor = '' }
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta > 6) return; select(p.code, s.side) }
  return (
    <group position={s.position} quaternion={q}>
      <group ref={g}>
        <mesh geometry={ringGeo} scale={.0072} position={[0, 0, .0008]} renderOrder={3}>
          <meshBasicMaterial color="#ffffff" transparent opacity={dim ? .5 : 1} depthWrite={false} />
        </mesh>
        <mesh geometry={sphere} scale={.0046} renderOrder={4}>
          <meshBasicMaterial color={dim ? '#B4BDB8' : color} transparent opacity={dim ? .55 : 1} />
        </mesh>
        {/* 被身體擋住時（手臂內側、腿內側、背面）仍透出淡淡的點 */}
        <mesh geometry={sphere} scale={.0046} renderOrder={9}>
          <meshBasicMaterial color={dim ? '#B4BDB8' : color} transparent opacity={dim ? .15 : .42} depthTest={false} depthWrite={false} />
        </mesh>
        {(isHover || isActive) && <mesh geometry={disc} scale={.04} position={[0, 0, .0006]} renderOrder={2}>
          <meshBasicMaterial map={glowTex()} color={color} transparent opacity={.55} depthWrite={false} />
        </mesh>}
      </group>
      <mesh geometry={sphere} scale={.017} onPointerOver={over} onPointerOut={out} onClick={click}>
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {isHover && !isActive && (
        <Html position={[0, 0, .012]} center={false} zIndexRange={[8, 1]} style={{ pointerEvents: 'none' }}>
          <div className="tip -translate-y-1/2 translate-x-3 rounded-[8px] bg-ink px-2.5 py-1.5 text-[13px] leading-tight text-white shadow-float">
            <span className="font-serif font-semibold">{p.name_zh}</span><span className="ml-1.5 font-mono text-[11.5px] text-white/65">{p.code}</span>
          </div>
        </Html>
      )}
      {label && !isHover && !isActive && (
        <Html position={[0, 0, .008]} center={false} zIndexRange={[6, 1]} style={{ pointerEvents: 'none' }}>
          <span className="tip block -translate-y-1/2 translate-x-2 rounded-[6px] bg-white/95 px-1.5 py-0.5 font-serif text-[12px] font-semibold text-ink ring-1 ring-line">{p.name_zh}</span>
        </Html>
      )}
    </group>
  )
}

export function Markers({ reduced }: { reduced: boolean }) {
  const st = useStore(s => s)
  const list = useMemo(() => POINTS.flatMap(p => p.sites.map(s => ({ p, s }))), [])
  if (!st.showPoints && !st.active) return null
  return <group>{list.map(({ p, s }) => {
    const isActive = st.active?.code === p.code && st.active.side === s.side
    const ok = matches(p, st)
    if (!st.showPoints && !isActive) return null
    if (!ok && !isActive) return null
    const actMer = st.active ? POINTS.find(x => x.code === st.active!.code)!.meridian : null
    const dim = (!!actMer && p.meridian !== actMer && !isActive) || (st.meridian !== 'all' && p.meridian !== st.meridian)
    const focusMer = actMer ?? (st.meridian !== 'all' ? st.meridian : null)
    const label = st.showLabels && !!focusMer && p.meridian === focusMer
    const delay = reduced ? 0 : 300 + (1 - s.position[1] / 1.75) * 700
    return <Marker key={p.code + s.side} p={p} s={s} dim={dim} label={label} delay={delay} isActive={isActive} isHover={st.hover?.code === p.code && st.hover.side === s.side} />
  })}</group>
}
