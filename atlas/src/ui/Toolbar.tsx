import { useState } from 'react'
import { cam, select, set, useStore, type View } from '../state/store'
import { IconButton } from './kit'
const VIEWS: [View, string][] = [['front', '正面'], ['back', '背面'], ['left', '左側'], ['right', '右側']]
const panel = 'pointer-events-auto rounded-card bg-white p-1 ring-1 ring-inset ring-line shadow-float'
export function ViewBar() {
  return <div className={`${panel} flex items-center gap-0.5`} role="group" aria-label="快速視角">
    {VIEWS.map(([v, zh]) => <button key={v} type="button" onClick={() => { select(null); cam.view(v) }} className="h-9 whitespace-nowrap rounded-[8px] px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-mist">{zh}</button>)}
  </div>
}
export function ZoomBar() {
  return <div className={`${panel} flex flex-col`} role="group" aria-label="縮放">
    <IconButton label="放大" onClick={() => cam.zoom(.75)}><svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></IconButton>
    <IconButton label="縮小" onClick={() => cam.zoom(1.33)}><svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></IconButton>
    <span className="mx-2 my-0.5 h-px bg-line" />
    <IconButton label="重設視角" onClick={() => { select(null); cam.view('front') }}><svg width="16" height="16" viewBox="0 0 16 16"><path d="M3.5 8a4.5 4.5 0 1 0 1.3-3.2M3.5 2.5v2.8h2.8" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></IconButton>
  </div>
}
export function Layers() {
  const sp = useStore(s => s.showPoints), sm = useStore(s => s.showMeridians), sl = useStore(s => s.showLabels), active = useStore(s => s.active)
  const Row = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) =>
    <button type="button" role="switch" aria-checked={on} onClick={onClick} className="flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[13px] font-medium hover:bg-mist">
      <span className={`relative h-4 w-7 rounded-full transition-colors ${on ? 'bg-jade' : 'bg-line'}`}><span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform duration-150 ${on ? 'translate-x-3.5' : 'translate-x-0.5'}`} /></span>{label}</button>
  // 手機上先收成一顆按鈕，避免蓋住人體
  const narrow = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 767px)').matches
  const [open, setOpen] = useState(!narrow)
  if (!open) return <button type="button" onClick={() => setOpen(true)} aria-expanded={false} className={`${panel} pointer-events-auto flex h-10 items-center gap-1.5 px-3 text-[13px] font-medium`}>
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M8 2l6 3.2-6 3.2-6-3.2L8 2zM2 8.3l6 3.2 6-3.2M2 11.2l6 3.2 6-3.2" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinejoin="round" /></svg>圖層</button>
  return <div className={`${panel} flex flex-col`} role="group" aria-label="圖層">
    {narrow && <button type="button" onClick={() => setOpen(false)} className="h-8 rounded-[8px] px-2.5 text-left text-[13px] text-faint hover:bg-mist">收起圖層</button>}
    <Row on={sp} label="穴位" onClick={() => set({ showPoints: !sp })} />
    <Row on={sm} label="經絡線" onClick={() => set({ showMeridians: !sm })} />
    <Row on={sl} label="名稱標籤" onClick={() => set({ showLabels: !sl })} />
    <span className="mx-2 my-0.5 h-px bg-line" />
    <button type="button" onClick={() => select(null)} disabled={!active} className="h-9 rounded-[8px] px-2.5 text-left text-[13px] font-medium text-mute hover:bg-mist disabled:opacity-40">清除選取</button>
  </div>
}
