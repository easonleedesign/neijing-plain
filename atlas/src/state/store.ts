import { useSyncExternalStore } from 'react'
import type { Region, Side } from '../data/atlas'
export type View = 'front' | 'back' | 'left' | 'right'
export interface State {
  active: { code: string; side: Side } | null
  hover: { code: string; side: Side } | null
  meridian: string | 'all'
  region: Region | 'all'
  query: string
  showPoints: boolean
  showMeridians: boolean
  replay: number
  camCmd: { kind: 'view'; view: View; n: number } | { kind: 'zoom'; f: number; n: number } | null
  drawer: boolean
  guideStep: number
  showLabels: boolean
  tab: 'meridian' | 'region'
  dialog: null | 'about' | 'help'
}
let state: State = { active: null, hover: null, meridian: 'all', region: 'all', query: '', showPoints: true, showMeridians: false, replay: 0, camCmd: null, drawer: false, guideStep: 0, showLabels: true, tab: 'meridian', dialog: null }
const subs = new Set<() => void>()
export const getState = () => state
export function set(p: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof p === 'function' ? p(state) : p) }; subs.forEach(f => f())
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => sel(state))
}
let n = 0
export const cam = { view: (view: View) => set({ camCmd: { kind: 'view', view, n: ++n } }), zoom: (f: number) => set({ camCmd: { kind: 'zoom', f, n: ++n } }) }
export const select = (code: string | null, side?: Side) => set(s => {
  if (!code) return { active: null }
  return { active: { code, side: side ?? s.active?.side ?? 'L' }, replay: s.replay + 1, drawer: false }
})
