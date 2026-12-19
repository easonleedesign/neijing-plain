import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { getState, set, useStore } from './state/store'
const hot = (window as any).claude?.hot
function start(d: any) {
  if (d && typeof d === 'object') set({ meridian: d.meridian ?? 'all', region: d.region ?? 'all', query: d.query ?? '', showPoints: d.showPoints ?? true, showMeridians: d.showMeridians ?? false })
  hot?.snapshot?.(() => { const s = getState(); return { meridian: s.meridian, region: s.region, query: s.query, showPoints: s.showPoints, showMeridians: s.showMeridians } })
  createRoot(document.getElementById('root')!).render(<App />)
}
hot?.ready ? hot.ready(start) : start(hot?.data ?? {})
export const _u = useStore
