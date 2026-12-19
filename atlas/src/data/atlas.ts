import raw from './atlas.resolved.json'
export type Vec3 = [number, number, number]
export type Region = 'head' | 'neck' | 'trunk' | 'upper' | 'lower'
export type Side = 'L' | 'R' | 'C'
export interface Site { side: Side; position: Vec3; normal: Vec3; landmark: Vec3; guide: Vec3[] }
export interface Acupoint {
  code: string; meridian: string; name_zh: string; pinyin: string; name_en: string; region: Region
  bilateral: boolean; landmark: { name: string }; location: string; steps: string[]; caution: string; verification: string; sites: Site[]
}
export interface Meridian { id: string; name_zh: string; name_en: string; color: string; element: string; yin: number; points: string[]; paths: { side: Side; points: Vec3[] }[] }
export const atlas = raw as unknown as { meta: { disclaimer: string; cun: number }; meridians: Meridian[]; acupoints: Acupoint[] }
export const MERIDIANS = atlas.meridians
export const POINTS = atlas.acupoints
export const MER = Object.fromEntries(MERIDIANS.map(m => [m.id, m])) as Record<string, Meridian>
export const PT = Object.fromEntries(POINTS.map(p => [p.code, p])) as Record<string, Acupoint>
export const REGIONS: { id: Region | 'all'; zh: string; en: string }[] = [
  { id: 'all', zh: '全部', en: 'All' }, { id: 'head', zh: '頭部', en: 'Head' }, { id: 'neck', zh: '頸部', en: 'Neck' },
  { id: 'trunk', zh: '軀幹', en: 'Trunk' }, { id: 'upper', zh: '上肢', en: 'Upper limb' }, { id: 'lower', zh: '下肢', en: 'Lower limb' }]
export const REGION_ZH: Record<Region, string> = { head: '頭部', neck: '頸部', trunk: '軀幹', upper: '上肢', lower: '下肢' }
export const SIDE_ZH: Record<Side, string> = { L: '左側', R: '右側', C: '正中' }

// 依五行分組，陰經在前、陽經在後
export const GROUPS: { el: string; zh: string; ids: string[] }[] = [
  { el: '木', zh: '木・肝膽', ids: ['LR', 'GB'] }, { el: '火', zh: '火・心小腸', ids: ['HT', 'SI'] }, { el: '火', zh: '火・心包三焦', ids: ['PC', 'TE'] },
  { el: '土', zh: '土・脾胃', ids: ['SP', 'ST'] }, { el: '金', zh: '金・肺大腸', ids: ['LU', 'LI'] }, { el: '水', zh: '水・腎膀胱', ids: ['KI', 'BL'] },
  { el: '奇經', zh: '奇經・任督', ids: ['CV', 'GV'] }, { el: '奇穴', zh: '經外奇穴', ids: ['EX'] }]
