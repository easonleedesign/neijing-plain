import { Line } from '@react-three/drei'
import { MERIDIANS, PT } from '../data/atlas'
import { useStore } from '../state/store'
export function Meridians() {
  const show = useStore(s => s.showMeridians), mer = useStore(s => s.meridian), active = useStore(s => s.active)
  const activeMer = active ? PT[active.code].meridian : null
  return <group>{MERIDIANS.map(m => {
    const on = (show && (mer === 'all' || mer === m.id)) || m.id === activeMer || (!show && mer === m.id)
    if (!on) return null
    const strong = m.id === activeMer || mer === m.id
    return m.paths.map(p => <Line key={m.id + p.side} points={p.points} color={m.color} lineWidth={strong ? 2.4 : 1.6} transparent opacity={strong ? .95 : .7} renderOrder={2} depthWrite={false} />)
  })}</group>
}
