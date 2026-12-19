import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'

function circle(r: number, seg = 128, dash = 0) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)) }
  const g = new THREE.BufferGeometry().setFromPoints(pts); return dash ? g : g
}
function ticks(r: number, n: number, len: number) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, l = i % 6 === 0 ? len * 2 : len; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), new THREE.Vector3(Math.cos(a) * (r + l), 0, Math.sin(a) * (r + l))) }
  return new THREE.BufferGeometry().setFromPoints(pts)
}
export function Stage({ reduced }: { reduced: boolean }) {
  const spin = useRef<THREE.Group>(null!)
  const geos = useMemo(() => ({ c1: circle(.34), c2: circle(.5), c3: circle(.72, 192), t: ticks(.5, 72, .018) }), [])
  useFrame((_, dt) => { if (!reduced) spin.current.rotation.y += dt * .03 })
  return (
    <group>
      <ContactShadows position={[0, 0.001, 0]} opacity={.28} scale={1.4} blur={2.8} far={1.2} resolution={512} frames={1} color="#2A3D38" />
      <lineLoop geometry={geos.c1}><lineBasicMaterial color="#9FB3AC" transparent opacity={.5} /></lineLoop>
      <lineLoop geometry={geos.c3}><lineBasicMaterial color="#C7D2CD" transparent opacity={.45} /></lineLoop>
      <group ref={spin}>
        <lineLoop geometry={geos.c2}><lineBasicMaterial color="#0E8C80" transparent opacity={.35} /></lineLoop>
        <lineSegments geometry={geos.t}><lineBasicMaterial color="#0E8C80" transparent opacity={.35} /></lineSegments>
      </group>
    </group>
  )
}
