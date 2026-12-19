import * as THREE from 'three'
let glow: THREE.Texture | null = null
export function glowTex() {
  if (glow) return glow
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); glow = new THREE.CanvasTexture(c); return glow
}
const Z = new THREE.Vector3(0, 0, 1)
export const alignQuat = (n: number[]) => new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(...n).normalize())
