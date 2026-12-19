import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AnimatePresence, motion } from 'framer-motion'
import { BodyModel, useBodyGeometry } from './three/BodyModel'
import { Markers } from './three/Markers'
import { Meridians } from './three/Meridians'
import { Active } from './three/Active'
import { Stage } from './three/Stage'
import { CameraRig } from './three/CameraRig'
import { Floating } from './three/Floating'
import { Sidebar } from './ui/Sidebar'
import { InfoPanel } from './ui/InfoPanel'
import { Layers, ViewBar, ZoomBar } from './ui/Toolbar'
import { AboutDialog } from './ui/AboutDialog'
import { SearchField, IconButton, CodeBadge } from './ui/kit'
import { PT, MER, POINTS } from './data/atlas'
import { getState, select, set, useStore } from './state/store'
import { matches } from './ui/filter'

function useMedia(q: string) {
  const [m, setM] = useState(() => matchMedia(q).matches)
  useEffect(() => { const mq = matchMedia(q), f = () => setM(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f) }, [q])
  return m
}
const Logo = () => <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden><rect width="28" height="28" rx="8" fill="#12201C" /><circle cx="14" cy="8.5" r="2.6" fill="#fff" /><path d="M14 12.5v9M9.5 15.5l4.5-1.6 4.5 1.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" /><circle cx="18.5" cy="19.5" r="2" fill="#0E8C80" /></svg>

// 手機收合時的找穴卡：名稱＋跟著 3D 導引同步的目前步驟
function StepPeek({ onMore }: { onMore: () => void }) {
  const active = useStore(s => s.active)!, step = useStore(s => s.guideStep)
  const p = PT[active.code], m = MER[p.meridian], steps = p.steps
  const cur = step >= 2 ? steps.length - 1 : step === 1 ? Math.min(1, steps.length - 1) : 0
  return <div className="px-5">
    <div className="flex items-center gap-2"><CodeBadge code={p.code} color={m.color} /><span className="truncate text-[13px] text-mute">{m.name_zh}</span>
      <button type="button" onClick={onMore} className="ml-auto rounded-ctl px-2 py-1 text-[13px] font-medium text-jade hover:bg-jade-tint">完整說明</button></div>
    <div className="mt-1 flex items-baseline gap-2"><span className="font-serif text-[24px] font-bold leading-tight">{p.name_zh}</span><span className="truncate text-[13px] text-faint">{p.pinyin}</span></div>
    <div className="mt-2 rounded-card bg-jade-tint px-3.5 py-2.5" aria-live="polite">
      <div className="flex items-center gap-2"><span className="text-cap font-semibold text-jade">第 {cur + 1} 步，共 {steps.length} 步</span>
        <span className="ml-auto flex gap-1">{steps.map((_, i) => <span key={i} className={`h-1.5 w-4 rounded-full ${i <= cur ? 'bg-jade' : 'bg-jade/20'}`} />)}</span></div>
      <p className="mt-1 text-[15px] font-semibold leading-snug text-ink">{steps[cur]}</p>
    </div>
    <button type="button" onClick={() => set(s => ({ replay: s.replay + 1 }))} className="mt-1.5 text-[13px] font-medium text-mute hover:text-ink">重播示範</button>
  </div>
}

export default function App() {
  const wide = useMedia('(min-width: 1200px)'), mid = useMedia('(min-width: 768px)')
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const { geo, progress } = useBodyGeometry()
  const active = useStore(s => s.active), drawer = useStore(s => s.drawer), query = useStore(s => s.query)
  const meridian = useStore(s => s.meridian), region = useStore(s => s.region)
  const [sheetOpen, setSheet] = useState(false)
  const qRef = useRef<HTMLInputElement>(null)
  useEffect(() => { if (active) setSheet(false) }, [active?.code])
  useEffect(() => {
    const go = () => { const c = decodeURIComponent(location.hash.slice(1)).toUpperCase(); if (PT[c]) select(c, PT[c].bilateral ? 'L' : 'C') }
    addEventListener('hashchange', go); if (geo) go(); return () => removeEventListener('hashchange', go)
  }, [!!geo])
  const touched = useRef(false)
  useEffect(() => {
    if (!active && !touched.current) return
    touched.current = true
    const want = active ? '#' + active.code : ''
    if (location.hash !== want) history.replaceState(null, '', want || location.pathname + location.search)
  }, [active?.code])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.tagName === 'INPUT'
      if (e.key === '/' && !typing) { e.preventDefault(); if (!wide) set({ drawer: true }); setTimeout(() => (qRef.current ?? document.getElementById('q') as HTMLInputElement)?.focus(), 50) }
      if (e.key === 'Escape' && !getState().dialog) { if (typing) (e.target as HTMLElement).blur(); else select(null) }
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [wide])
  useEffect(() => {
    const f = (e: any) => e.detail?.setRows?.('#pts', POINTS.map(p => ({ 代碼: p.code, 穴位: p.name_zh, 拼音: p.pinyin, 英文: p.name_en, 經絡: MER[p.meridian].name_zh, 定位: p.location })))
    addEventListener('claude:export', f); return () => removeEventListener('claude:export', f)
  }, [])
  const count = POINTS.filter(p => matches(p, { meridian, region, query })).length
  // 手機：底部資訊收合時也顯示目前這一步；展開時只佔下半，3D 畫面縮到上半，兩者同時看得到
  const sheetH = sheetOpen ? '56vh' : active ? 214 : 92
  const sheetCss = typeof sheetH === 'number' ? sheetH + 'px' : sheetH
  return (
    <div id="pts" className="flex h-full w-full flex-col bg-porcelain">
      {mid && <header className="z-20 flex h-14 shrink-0 items-center gap-4 border-b border-line bg-white px-4">
        <div className="flex w-[264px] items-center gap-2.5"><Logo /><div className="leading-tight"><p className="text-[15px] font-semibold">3D 人體穴位圖</p><p className="text-[13px] text-faint">Acupuncture Atlas</p></div></div>
        {wide ? <SearchField inputRef={qRef} value={query} onChange={q => set({ query: q })} count={count} className="w-full max-w-[440px]" /> : <div className="flex-1" />}
        <div className="ml-auto flex items-center gap-1">
          {!wide && <IconButton label="經絡與穴位清單" onClick={() => set({ drawer: true })}><svg width="18" height="18" viewBox="0 0 18 18"><path d="M3 5h12M3 9h12M3 13h8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></IconButton>}
          <button type="button" onClick={() => set({ dialog: 'help' })} className="h-9 rounded-ctl px-3 text-[13px] font-medium text-mute hover:bg-mist hover:text-ink">操作說明</button>
          <button type="button" onClick={() => set({ dialog: 'about' })} className="h-9 rounded-ctl px-3 text-[13px] font-medium text-mute hover:bg-mist hover:text-ink">關於定位</button>
        </div>
      </header>}
      <div className="flex min-h-0 flex-1">
        {wide && <aside className="h-full w-[280px] shrink-0 border-r border-line bg-white"><Sidebar /></aside>}
        <main className="relative h-full flex-1 overflow-hidden" style={!mid ? { height: `calc(100% - ${sheetCss} + 14px)`, flex: 'none', width: '100%', transition: reduced ? undefined : 'height .3s cubic-bezier(.2,.8,.2,1)' } : undefined}>
          <Canvas dpr={[1, 2]} camera={{ fov: 30, near: .02, far: 40, position: [0, 1.2, 4] }} gl={{ antialias: true, alpha: true }} onPointerMissed={() => set({ hover: null })}>
            <Suspense fallback={null}>
              <Stage reduced={reduced} />
              {geo && <Floating reduced={reduced}>
                <BodyModel geo={geo} reduced={reduced} />
                <Meridians />
                <Markers reduced={reduced} />
                <Active reduced={reduced} />
              </Floating>}
              <CameraRig reduced={reduced} />
            </Suspense>
          </Canvas>
          {!geo && <div className="absolute inset-0 grid place-items-center"><div className="w-56 text-center"><p className="text-[13px] text-mute">載入人體模型 <span className="font-mono">{Math.round(progress * 100)}%</span></p><div className="mt-2 h-[3px] overflow-hidden rounded bg-line"><div className="h-full bg-jade transition-all" style={{ width: progress * 100 + '%' }} /></div></div></div>}
          {!mid && <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 p-3">
            <IconButton label="經絡與穴位清單" onClick={() => set({ drawer: true })} className="!h-11 !w-11 shrink-0 bg-white shadow-float ring-1 ring-inset ring-line"><svg width="18" height="18" viewBox="0 0 18 18"><path d="M3 5h12M3 9h12M3 13h8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></IconButton>
            <SearchField value={query} onChange={q => { set({ query: q }); if (q) set({ drawer: true }) }} className="h-11 flex-1 shadow-float" />
          </div>}
          <div className="pointer-events-none absolute inset-0 z-10">
            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-cap text-mute ring-1 ring-inset ring-line max-md:hidden">位置為示意・未經醫學驗證</span>
            <div className="absolute right-4 top-4 max-md:top-[68px] max-md:right-3"><Layers /></div>
            {!(sheetOpen && !mid) && <div className="absolute bottom-5 left-1/2 -translate-x-1/2 max-md:bottom-6"><ViewBar /></div>}
            <div className="absolute bottom-5 right-4 max-md:hidden"><ZoomBar /></div>
          </div>
        </main>
        {mid && <aside className="scrollbar-thin h-full w-[344px] shrink-0 overflow-y-auto border-l border-line bg-porcelain max-xl:w-[320px]">
          <AnimatePresence mode="wait"><motion.div key={active ? active.code + active.side : 'none'} initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .24, ease: [.2, .8, .2, 1] }}><InfoPanel /></motion.div></AnimatePresence>
        </aside>}
      </div>
      <AnimatePresence>{!wide && drawer && <>
        <motion.div className="fixed inset-0 z-40 bg-ink/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => set({ drawer: false })} />
        <motion.aside className="fixed inset-y-0 left-0 z-50 flex w-[min(340px,88vw)] flex-col bg-white shadow-dlg" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: reduced ? 0 : .28, ease: [.2, .8, .2, 1] }}>
          <div className="flex h-14 items-center gap-2.5 border-b border-line px-4"><Logo /><p className="text-[15px] font-semibold">經絡與穴位</p>
            <IconButton label="關閉清單" onClick={() => set({ drawer: false })} className="ml-auto"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></IconButton></div>
          <div className="min-h-0 flex-1"><Sidebar withSearch /></div>
        </motion.aside></>}
      </AnimatePresence>
      {!mid && <motion.section className="fixed inset-x-0 bottom-0 z-30 rounded-t-dlg bg-white shadow-[0_-8px_30px_rgba(18,32,28,.12)]"
        animate={{ height: sheetH }} transition={{ duration: reduced ? 0 : .3, ease: [.2, .8, .2, 1] }}
        onAnimationComplete={() => document.documentElement.style.setProperty('--sheet', (sheetOpen ? 92 : active ? 132 : 92) + 'px')}>
        <button type="button" onClick={() => setSheet(o => !o)} className="flex h-5 w-full items-center justify-center" aria-expanded={sheetOpen} aria-label={sheetOpen ? '收合說明' : '展開說明'}><span className="h-1 w-9 rounded-full bg-line" /></button>
        <div className={`h-[calc(100%-20px)] ${sheetOpen ? 'scrollbar-thin overflow-y-auto' : 'overflow-hidden'}`}>
          {!sheetOpen && !active ? <div className="px-5 pt-1"><p className="text-[15px] font-semibold">點身上的圓點，看怎麼找穴位</p><p className="text-cap text-faint">單指旋轉・雙指縮放與平移・位置為示意</p></div>
            : !sheetOpen && active ? <StepPeek onMore={() => setSheet(true)} />
            : <InfoPanel compact />}
        </div>
      </motion.section>}
      <AboutDialog />
    </div>
  )
}
