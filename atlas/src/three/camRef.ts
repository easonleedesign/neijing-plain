import * as THREE from 'three'
import { PT, type Side } from '../data/atlas'
export const camRef: { camera: THREE.Camera | null; body: THREE.Mesh | null } = { camera: null, body: null }
// 雙側穴位：挑面向鏡頭的那一側
export function facingSide(code: string): Side {
  const p = PT[code]; if (!p || !p.bilateral || !camRef.camera) return p?.sites[0].side ?? 'C'
  const c = camRef.camera.position; let best = p.sites[0], bd = -Infinity
  for (const s of p.sites) { const n = new THREE.Vector3(...s.normal), d = c.clone().sub(new THREE.Vector3(...s.position)).normalize().dot(n); if (d > bd) { bd = d; best = s } }
  return best.side
}

// 找一個看得到穴位的鏡頭方向：先沿體表法線，被身體擋住就繞垂直軸轉、或改從前方與外側看
const rc = new THREE.Raycaster()
export function clearDir(P: THREE.Vector3, d0: THREE.Vector3, len: number): THREE.Vector3 {
  const body = camRef.body; if (!body) return d0
  const mat = body.material as THREE.Material, old = mat.side; mat.side = THREE.DoubleSide
  const Y = new THREE.Vector3(0, 1, 0), out = new THREE.Vector3(Math.sign(P.x) || 1, 0, 0), F = new THREE.Vector3(0, 0, 1)
  const cands = [d0.clone()]
  for (const a of [30, -30, 60, -60, 90, -90, 120, -120, 150, -150]) cands.push(d0.clone().applyAxisAngle(Y, a * Math.PI / 180))
  cands.push(F.clone().add(out.clone().multiplyScalar(.6)).normalize(), F.clone(), out.clone(), F.clone().negate().add(out).normalize())
  let best = d0
  for (const c of cands) { const d = c.clone().normalize(); rc.set(P.clone().addScaledVector(d, .006), d); rc.near = 0; rc.far = len + .1
    if (rc.intersectObject(body, false).length === 0) { best = d; break } }
  mat.side = old; return best
}
