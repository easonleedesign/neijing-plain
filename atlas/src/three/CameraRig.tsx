import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { PT } from '../data/atlas'
import { getState, useStore, type View } from '../state/store'
import { HOME } from '../config'
import { camRef, clearDir } from './camRef'

const DIST: Record<string, number> = { head: .62, neck: .78, trunk: 1.05, upper: .72, lower: .9 }
const ease = (t: number) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
type Tween = { t: number; dur: number; fromT: THREE.Vector3; toT: THREE.Vector3; fromDir: THREE.Vector3; toDir: THREE.Vector3; fromLen: number; toLen: number }

export function homePose(view: View) {
  const d = HOME.distance, t = new THREE.Vector3(...HOME.target)
  const dir = { front: [0, .08, 1], back: [0, .08, -1], left: [1, .08, 0], right: [-1, .08, 0] }[view]
  return { target: t, pos: t.clone().add(new THREE.Vector3(...dir).normalize().multiplyScalar(d)) }
}

export function CameraRig({ reduced }: { reduced: boolean }) {
  const { camera, size } = useThree()
  const ctl = useRef<any>(null)
  const tw = useRef<Tween | null>(null)
  const active = useStore(s => s.active), replay = useStore(s => s.replay), cmd = useStore(s => s.camCmd)
  camRef.camera = camera

  function go(toTarget: THREE.Vector3, toPos: THREE.Vector3, dur = 1.25) {
    const c = ctl.current; if (!c) return
    const fromT = c.target.clone(), off = camera.position.clone().sub(fromT), toOff = toPos.clone().sub(toTarget)
    tw.current = { t: 0, dur: reduced ? .001 : dur, fromT, toT: toTarget.clone(), fromDir: off.clone().normalize(), toDir: toOff.clone().normalize(), fromLen: off.length(), toLen: toOff.length() }
  }
  useEffect(() => {
    if (!active) return
    const p = PT[active.code], s = p.sites.find(x => x.side === active.side) ?? p.sites[0]
    const P = new THREE.Vector3(...s.position), N = new THREE.Vector3(...s.normal).normalize()
    // 鏡頭沿體表法線往外，略微抬高；目標點在穴位本身，讓穴位留在畫面中央
    const up = new THREE.Vector3(0, 1, 0), side = Math.abs(N.y) > .85 ? new THREE.Vector3(0, 0, 1) : up
    const dir = N.clone().add(side.clone().multiplyScalar(.18)).normalize()
    const aspect = size.width / Math.max(1, size.height)
    const L = (DIST[p.region] ?? .5) * (aspect < 1 ? Math.pow(1 / aspect, .6) : 1)
    const lm = new THREE.Vector3(...s.landmark), tgt = P.clone().lerp(lm, .3)
    const d = clearDir(P, dir, L)
    go(tgt, tgt.clone().add(d.multiplyScalar(L)))
  }, [active?.code, active?.side, replay])
  useEffect(() => {
    if (!cmd || !ctl.current) return
    if (cmd.kind === 'view') { const h = homePose(cmd.view); go(h.target, h.pos, 1.1) }
    else { const c = ctl.current, off = camera.position.clone().sub(c.target); const len = THREE.MathUtils.clamp(off.length() * cmd.f, .25, 6); go(c.target.clone(), c.target.clone().add(off.setLength(len)), .45) }
  }, [cmd?.n])
  useEffect(() => { const h = homePose('front'); camera.position.copy(h.pos); ctl.current?.target.copy(h.target); ctl.current?.update() }, [])
  useFrame((_, dt) => {
    const w = tw.current, c = ctl.current; if (!w || !c) return
    w.t = Math.min(1, w.t + dt / w.dur); const k = ease(w.t)
    c.target.lerpVectors(w.fromT, w.toT, k)
    // 以球座標插值（繞垂直軸走最短方位角），避免鏡頭穿過人體或翻過頭頂
    const a = new THREE.Spherical().setFromVector3(w.fromDir), b = new THREE.Spherical().setFromVector3(w.toDir)
    let dth = b.theta - a.theta; if (dth > Math.PI) dth -= Math.PI * 2; if (dth < -Math.PI) dth += Math.PI * 2
    const sp = new THREE.Spherical(THREE.MathUtils.lerp(w.fromLen, w.toLen, k), THREE.MathUtils.lerp(a.phi, b.phi, k), a.theta + dth * k)
    camera.position.copy(c.target).add(new THREE.Vector3().setFromSpherical(sp))
    c.update()
    if (w.t >= 1) tw.current = null
  })
  return <OrbitControls ref={ctl} makeDefault enableDamping dampingFactor={.09} minDistance={.22} maxDistance={6} rotateSpeed={.7} zoomSpeed={.8} panSpeed={.8}
    onStart={() => { tw.current = null }} screenSpacePanning />
}
export const _unused = getState
