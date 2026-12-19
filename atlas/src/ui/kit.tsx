// 可重用元件：依設計系統的按鈕、分段標籤、搜尋框、標籤、對話框、卡片
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost'; size?: 'md' | 'sm' }
export function Button({ variant = 'secondary', size = 'md', className = '', ...p }: BtnProps) {
  const v = { primary: 'bg-jade text-white hover:bg-jade-hover', secondary: 'bg-white text-ink ring-1 ring-inset ring-line hover:ring-ink/25', ghost: 'text-ink hover:bg-mist' }[variant]
  const s = size === 'md' ? 'h-10 px-4 text-[14px]' : 'h-8 px-3 text-[13px]'
  return <button type="button" {...p} className={`inline-flex items-center justify-center gap-2 rounded-ctl font-medium transition-colors duration-150 disabled:opacity-40 ${s} ${v} ${className}`} />
}
export function IconButton({ label, active, className = '', children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return <button type="button" aria-label={label} title={label} {...p}
    className={`grid h-10 w-10 place-items-center rounded-ctl transition-colors duration-150 ${active ? 'bg-jade-tint text-jade' : 'text-ink hover:bg-mist'} ${className}`}>{children}</button>
}
export function Segmented<T extends string>({ value, options, onChange, label, className = '' }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void; label: string; className?: string }) {
  return <div role="tablist" aria-label={label} className={`flex rounded-ctl bg-mist p-1 ${className}`}>
    {options.map(o => <button key={o.id} type="button" role="tab" aria-selected={value === o.id} onClick={() => onChange(o.id)}
      className={`h-8 flex-1 whitespace-nowrap rounded-[8px] px-3 text-[13px] font-medium transition-all duration-150 ${value === o.id ? 'bg-white text-ink shadow-[0_1px_3px_rgba(18,32,28,.12)]' : 'text-mute hover:text-ink'}`}>{o.label}</button>)}
  </div>
}
export function SearchField({ value, onChange, inputRef, count, className = '' }: { value: string; onChange: (v: string) => void; inputRef?: React.Ref<HTMLInputElement>; count?: number; className?: string }) {
  return <label className={`flex h-10 items-center gap-2 rounded-ctl bg-white px-3 ring-1 ring-inset ring-line transition-shadow focus-within:ring-2 focus-within:ring-jade ${className}`}>
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="shrink-0 text-faint"><circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.6" fill="none" /><path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    <input id="q" ref={inputRef} value={value} onChange={e => onChange(e.target.value)} placeholder="搜尋穴位、代碼或拼音" aria-label="搜尋穴位" className="w-full bg-transparent text-[16px] outline-none placeholder:text-faint md:text-[14px]" />
    {value ? <button type="button" onClick={() => onChange('')} className="shrink-0 text-[13px] text-mute hover:text-ink">清除{count != null && <span className="ml-1 font-mono text-faint">{count}</span>}</button>
      : <kbd className="hidden shrink-0 rounded-[6px] bg-mist px-1.5 font-mono text-[13px] text-faint md:block">/</kbd>}
  </label>
}
export const Chip = ({ on, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) =>
  <button type="button" aria-pressed={on} {...p} className={`h-8 rounded-full px-3 text-[13px] font-medium transition-colors duration-150 ${on ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-inset ring-line hover:ring-ink/25'} ${className}`}>{children}</button>
export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <div className={`rounded-card bg-white ring-1 ring-inset ring-line ${className}`}>{children}</div>
export const CodeBadge = ({ code, color }: { code: string; color: string }) =>
  <span className="inline-flex h-6 items-center gap-1.5 rounded-[7px] bg-white px-2 font-mono text-[13px] font-medium text-ink ring-1 ring-inset ring-line"><span className="h-2 w-2 rounded-full ring-[1.5px] ring-white" style={{ background: color, boxShadow: `0 0 0 1px ${color}` }} />{code}</span>
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const el = ref.current; el?.querySelector<HTMLElement>('button,a,input')?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      if (e.key === 'Tab' && el) { const f = [...el.querySelectorAll<HTMLElement>('button,a,input')]; if (!f.length) return; const i = f.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus() } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus() } }
    }
    addEventListener('keydown', key, true); return () => { removeEventListener('keydown', key, true); prev?.focus() }
  }, [open])
  return <AnimatePresence>{open && <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-ink/25 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .2 }} onClick={onClose}>
    <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} transition={{ duration: .24, ease: [.2, .8, .2, 1] }}
      className="scrollbar-thin max-h-[85vh] w-full max-w-[520px] overflow-y-auto rounded-dlg bg-white p-6 shadow-dlg">
      <div className="mb-3 flex items-center"><h2 className="text-h2 font-semibold">{title}</h2>
        <IconButton label="關閉" onClick={onClose} className="ml-auto -mr-2"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></IconButton></div>
      {children}
    </motion.div></motion.div>}</AnimatePresence>
}
