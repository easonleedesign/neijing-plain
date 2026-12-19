import type { Acupoint } from '../data/atlas'
import { MER } from '../data/atlas'
import type { State } from '../state/store'
export function matches(p: Acupoint, s: Pick<State, 'meridian' | 'region' | 'query'>) {
  if (s.meridian !== 'all' && p.meridian !== s.meridian) return false
  if (s.region !== 'all' && p.region !== s.region) return false
  const q = s.query.trim().toLowerCase().replace(/\s+/g, '')
  if (!q) return true
  const py = p.pinyin.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  return [p.name_zh, p.code.toLowerCase(), py, p.name_en.toLowerCase().replace(/\s+/g, ''), MER[p.meridian].name_zh, p.landmark.name].some(t => t.includes(q))
}
