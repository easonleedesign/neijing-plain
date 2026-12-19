import { useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
// 待機：人體與穴位一起、6 秒一次的輕微浮動（約 3mm）
export function Floating({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  const g = useRef<THREE.Group>(null!), t = useRef(0)
  useFrame((_, dt) => { t.current += dt; g.current.position.y = reduced ? 0 : Math.sin(t.current * Math.PI / 3) * .003 })
  return <group ref={g}>{children}</group>
}
