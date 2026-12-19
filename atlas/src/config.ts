// 人體模型來源（可替換）。預設是本站原創的程序化人體（body.json，由 body.bin 量化而來，建置時由 scripts/gen-body.mjs 產生）。
// 若改用真實解剖模型（GLB），把 type 改成 'gltf' 並填 url；換模型後要重新執行 scripts/resolve.mjs，讓穴位重新投影到新模型表面。
export const MODEL: { type: 'bin' | 'gltf'; url: string } = { type: 'bin', url: './body.json' }
export const HOME = { target: [0, 0.87, 0] as [number, number, number], distance: 4.3 }
