import { atlas } from '../data/atlas'
import { set, useStore } from '../state/store'
import { Dialog } from './kit'
export function AboutDialog() {
  const d = useStore(s => s.dialog)
  const close = () => set({ dialog: null })
  return <>
    <Dialog open={d === 'about'} onClose={close} title="關於定位與資料來源">
      <div className="space-y-3 text-body text-ink/85">
        <p>{atlas.meta.disclaimer}</p>
        <p>人體是本站自製的示意模型，比例參考成人平均值，不是醫學解剖模型。穴位先依標準定位描述放在示意位置，再貼到模型表面；定位文字與座標都還要請專業人員校對。</p>
        <p>「寸」是以自己身體為準的比例單位：大拇指寬約 1 寸，食指到無名指三指併攏約 2 寸，四指併攏約 3 寸。</p>
        <p>資料以 JSON 結構化保存，換成真實 3D 模型後，穴位可以重新貼到新模型表面。</p>
      </div>
    </Dialog>
    <Dialog open={d === 'help'} onClose={close} title="操作說明">
      <dl className="grid grid-cols-[7em_1fr] gap-x-4 gap-y-2.5 text-body">
        {[['拖曳', '旋轉人體'], ['滾輪 / 雙指', '縮放'], ['右鍵拖曳 / 雙指拖曳', '平移'], ['點圓點', '選穴位並示範找法'], ['/', '跳到搜尋'], ['Esc', '清除選取']].map(([k, v]) =>
          <><dt key={k} className="font-mono text-[13px] text-mute">{k}</dt><dd key={k + 'v'}>{v}</dd></>)}
      </dl>
    </Dialog>
  </>
}
