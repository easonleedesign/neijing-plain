import { PT, MER, REGION_ZH, SIDE_ZH } from '../data/atlas'
import { select, set, useStore } from '../state/store'
import { Button, Card, CodeBadge } from './kit'

const QUICK = ['LI4', 'PC6', 'ST36', 'GB20', 'GV20', 'SP6']

export function InfoPanel({ compact = false }: { compact?: boolean }) {
  const active = useStore(s => s.active), step = useStore(s => s.guideStep)
  if (!active) return (
    <div className="p-6">
      <p className="text-cap font-medium text-jade">開始使用</p>
      <h2 className="mt-1 font-serif text-[26px] font-bold leading-tight">點一個穴位，<br />鏡頭會帶你去找它</h2>
      <ol className="mt-5 space-y-3">{['拖曳旋轉，滾輪或雙指縮放，右鍵或雙指拖曳平移。', '點人體上的圓點，或從左側清單挑一個。', '鏡頭拉近後，引導線會從身體標記走到穴位，右側步驟同步亮起。'].map((t, i) =>
        <li key={i} className="flex gap-3 text-body text-ink/80"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mist font-mono text-[13px] text-mute">{i + 1}</span>{t}</li>)}</ol>
      <p className="mb-2 mt-7 text-cap font-medium text-faint">常用穴位</p>
      <div className="grid grid-cols-2 gap-2">{QUICK.map(c => { const p = PT[c]; return (
        <button key={c} type="button" onClick={() => select(c, p.bilateral ? 'L' : 'C')} className="rounded-card bg-white p-3 text-left ring-1 ring-inset ring-line transition-shadow duration-150 hover:shadow-float hover:ring-jade/40">
          <CodeBadge code={c} color={MER[p.meridian].color} />
          <span className="mt-2 block font-serif text-[18px] font-semibold">{p.name_zh}</span>
          <span className="block truncate text-[13px] text-faint">{MER[p.meridian].name_zh}</span>
        </button>) })}</div>
      <button type="button" onClick={() => set({ dialog: 'about' })} className="mt-6 text-[13px] font-medium text-jade hover:underline">關於定位與資料來源</button>
    </div>
  )
  const p = PT[active.code], m = MER[p.meridian]
  const steps = p.steps
  const cur = step >= 2 ? steps.length - 1 : step === 1 ? Math.min(1, steps.length - 1) : 0
  return (
    <div className={compact ? 'px-5 pb-10 pt-2' : 'px-7 py-8'}>
      <div className="flex items-center gap-2">
        <CodeBadge code={p.code} color={m.color} />
        <span className="truncate text-[13px] text-mute">{m.name_zh}</span>
        <button type="button" onClick={() => select(null)} className="ml-auto rounded-ctl px-2 py-1 text-[13px] text-mute hover:bg-mist hover:text-ink">清除</button>
      </div>
      <h2 className="mt-3 font-serif text-name font-bold">{p.name_zh}</h2>
      <p className="mt-1 text-[14px] text-mute">{p.pinyin}<span className="mx-1.5 text-line">|</span>{p.name_en}</p>
      <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-card bg-white text-[13px] ring-1 ring-inset ring-line">
        {[['部位', REGION_ZH[p.region]], ['側別', p.bilateral ? '左右各一' : '正中線'], ['經絡', m.element + (m.yin ? '・陰' : '・陽')]].map(([k, v]) =>
          <div key={k} className="px-3 py-2.5"><dt className="text-faint">{k}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>)}
      </dl>
      <section className="mt-8">
        <h3 className="text-cap font-medium text-faint">標準定位</h3>
        <p className="mt-2 max-w-[34em] text-body">{p.location}</p>
      </section>
      <section className="mt-8">
        <div className="flex items-center"><h3 className="text-cap font-medium text-faint">跟著引導線找</h3>
          <Button variant="ghost" size="sm" className="ml-auto text-jade" onClick={() => set(s => ({ replay: s.replay + 1 }))}>重播</Button></div>
        <ol className="relative mt-3 space-y-1.5">
          {steps.map((t, i) => (
            <li key={i} className={`flex gap-3 rounded-ctl px-3 py-2.5 text-[15px] leading-relaxed transition-colors duration-200 ${i === cur ? 'bg-jade-tint text-ink' : 'text-mute'}`}>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-[13px] transition-colors ${i <= cur ? 'bg-jade text-white' : 'bg-mist text-faint'}`}>{i + 1}</span><span className="pt-0.5">{t}</span></li>))}
        </ol>
        <p className="mt-2 text-cap text-faint">起點：{p.landmark.name}。1 寸約一個大拇指寬；三指併攏約 2 寸，四指約 3 寸。</p>
      </section>
      {p.bilateral && <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="切換左右側">
        {p.sites.map(s => <Button key={s.side} variant={active.side === s.side ? 'primary' : 'secondary'} aria-pressed={active.side === s.side} onClick={() => select(p.code, s.side)}>看{SIDE_ZH[s.side]}</Button>)}
      </div>}
      {p.caution && <Card className="mt-5 !bg-amber-tint !ring-amber/20 p-3 text-[15px] leading-relaxed text-amber"><b>注意</b>　{p.caution}</Card>}
      <div className="mt-5 flex items-start gap-2 text-cap text-mute">
        <span className="shrink-0 rounded-[6px] bg-cinnabar-tint px-1.5 py-0.5 font-medium text-cinnabar">待驗證</span>
        <span>{p.verification}。<button type="button" onClick={() => set({ dialog: 'about' })} className="font-medium text-jade hover:underline">了解更多</button></span>
      </div>
      <p className="mt-3 text-cap text-faint">按壓以微痠不痛為度；症狀嚴重、持續或伴隨發燒、麻木無力時請就醫。</p>
    </div>
  )
}
