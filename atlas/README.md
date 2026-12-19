# Interactive 3D Acupuncture Atlas（3D 人體穴位圖）

React + TypeScript + Three.js + React Three Fiber + Drei + Tailwind CSS + Framer Motion，Vite 建置。

## 結構
- `scripts/body-sdf.mjs`、`scripts/gen-body.mjs`：原創程序化人體（平滑距離場 → Surface Nets → Taubin 平滑），輸出 `public/body.bin`。
- `scripts/make-data.py`：穴位與經絡的結構化原始資料 → `src/data/atlas.source.json`（61 穴、14 經絡；每穴含中文名、拼音、英文名、代碼、經絡、區域、示意錨點、找穴起點、定位說明、步驟、注意事項、驗證狀態）。
- `scripts/resolve.mjs`：把錨點投影到模型表面、產生經絡走向線與找穴引導線 → `src/data/atlas.resolved.json`。
- `src/config.ts`：模型來源（可換成 GLB 真實解剖模型；換模型後重跑 resolve）。
- `src/three/*`：BodyModel、Markers、Meridians、Active（脈衝圓環、引導線）、CameraRig（OrbitControls + 球座標鏡頭動畫）、Stage。
- `src/ui/*`：Sidebar（搜尋、14 經絡、區域篩選）、InfoPanel、Toolbar。

## 指令
npm i；node scripts/gen-body.mjs .007；python3 scripts/make-data.py；node scripts/resolve.mjs；npx vite build

## 限制
人體是示意模型，不是醫學解剖模型；穴位 3D 座標為示意，定位文字待專業校對。
