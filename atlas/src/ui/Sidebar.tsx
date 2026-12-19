import { useMemo } from 'react'
import { GROUPS, MER, POINTS, REGIONS } from '../data/atlas'
import { set, select, useStore } from '../state/store'
import { matches } from './filter'
import { facingSide } from '../three/camRef'
import { Chip, SearchField, Segmented } from './kit'

export function Sidebar({ withSearch = false }: { withSearch?: boolean }) {
  const st = useStore(s => s)
  const list = useMemo(() => POINTS.filter(p => matches(p, st)), [st.meridian, st.region, st.query])
  const count = (id: string) => POINTS.filter(p => p.meridian === id && matches(p, { ...st, meridian: 'all' })).length
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 px-4 pb-3 pt-4">
        {withSearch && <SearchField value={st.query} onChange={q => set({ query: q })} count={list.length} />}
        <Segmented label="瀏覽方式" value={st.tab} onChange={tab => set(tab === 'meridian' ? { tab, region: 'all' } : { tab, meridian: 'all' })}
          options={[{ id: 'meridian', label: '依經絡' }, { id: 'region', label: '依部位' }]} />
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-6">
        {st.tab === 'meridian' ? <>
          <button type="button" onClick={() => set({ meridian: 'all' })} aria-pressed={st.meridian === 'all'}
            className={`mx-2 mb-1 flex h-9 w-[calc(100%-16px)] items-center rounded-ctl px-2 text-[14px] ${st.meridian === 'all' ? 'bg-jade-tint font-semibold text-jade' : 'hover:bg-mist'}`}>
            全部經絡<span className="ml-auto font-mono text-[13px] text-faint">{POINTS.filter(p => matches(p, { ...st, meridian: 'all' })).length}</span></button>
          {GROUPS.map(g => <div key={g.zh} className="mt-2">
            <p className="px-4 pb-1 text-cap font-medium text-faint">{g.zh}</p>
            {g.ids.map(id => { const m = MER[id], on = st.meridian === id, c = count(id)
              return <button key={id} type="button" onClick={() => set({ meridian: on ? 'all' : id })} aria-pressed={on}
                className={`mx-2 flex h-9 w-[calc(100%-16px)] items-center gap-2.5 rounded-ctl px-2 text-left text-[14px] transition-colors ${on ? 'bg-jade-tint font-semibold text-ink' : 'hover:bg-mist'} ${c ? '' : 'opacity-40'}`}>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: m.color }} />
                <span className="truncate">{m.name_zh}</span>
                <span className="ml-auto shrink-0 font-mono text-[13px] text-faint">{m.id}・{c}</span></button> })}
          </div>)}
        </> : <div className="flex flex-wrap gap-1.5 px-2 pt-1">{REGIONS.map(r => <Chip key={r.id} on={st.region === r.id} onClick={() => set({ region: r.id })}>{r.zh}</Chip>)}</div>}
        <div className="mx-4 mb-2 mt-5 flex items-baseline border-t border-line pt-4"><p className="text-cap font-medium text-faint">穴位</p><span className="ml-auto font-mono text-[13px] text-faint">{list.length}</span></div>
        {list.length === 0 && <p className="px-4 text-[13px] text-mute">找不到符合的穴位，換個關鍵字或清除篩選試試。</p>}
        <ul>{list.map(p => { const on = st.active?.code === p.code
          return <li key={p.code}><button type="button" onClick={() => select(p.code, facingSide(p.code))}
            onMouseEnter={() => set({ hover: { code: p.code, side: facingSide(p.code) } })} onMouseLeave={() => set({ hover: null })}
            className={`mx-2 flex h-10 w-[calc(100%-16px)] items-center gap-2.5 rounded-ctl px-2 text-left transition-colors ${on ? 'bg-ink text-white' : 'hover:bg-mist'}`}>
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: MER[p.meridian].color }} />
            <span className="font-serif text-[15px] font-semibold">{p.name_zh}</span>
            <span className={`truncate text-[13px] ${on ? 'text-white/70' : 'text-faint'}`}>{p.pinyin}</span>
            <span className={`ml-auto shrink-0 font-mono text-[13px] ${on ? 'text-white/80' : 'text-mute'}`}>{p.code}</span></button></li> })}</ul>
      </div>
    </div>
  )
}
