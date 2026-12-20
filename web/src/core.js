/* ===== 時間與節氣計算（P2，只讀資料不推算） ===== */
const TERMS=[];
[[2026,T2026],[2027,T2027]].forEach(([y,arr])=>arr.forEach((s,i)=>{const[md,hm]=s.split(' ');const[m,d]=md.split('-').map(Number);const[h,mi]=hm.split(':').map(Number);TERMS.push({name:NAMES[i],idx:i,y,m,d,h,mi,ms:Date.UTC(y,m-1,d,h-8,mi)})}));
const DATA_END=Date.UTC(2027,11,31,23-8,59,59);
const pad=n=>String(n).padStart(2,'0');
function tpe(ms){const t=new Date(ms+8*3600e3);return{y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate(),h:t.getUTCHours(),mi:t.getUTCMinutes(),wd:t.getUTCDay()}}
const dayNum=(y,m,d)=>Date.UTC(y,m-1,d)/864e5;
function termAt(ms){
  if(ms<TERMS[0].ms||ms>DATA_END)return null;
  let i=TERMS.length-1;while(TERMS[i].ms>ms)i--;
  const cur=TERMS[i],nxt=TERMS[i+1]||null,t=tpe(ms);
  const day=dayNum(t.y,t.m,t.d)-dayNum(cur.y,cur.m,cur.d)+1;
  const left=nxt?dayNum(nxt.y,nxt.m,nxt.d)-dayNum(t.y,t.m,t.d):null;
  const frac=nxt?(ms-cur.ms)/(nxt.ms-cur.ms):0;
  return{cur,nxt,day,left,frac};
}
const shichenIdx=h=>Math.floor(((h+1)%24)/2);
window.__neijing={termAt,shichenIdx,tpe,TERMS,PASSAGES};

/* ===== 安全分流（P6） ===== */
function safetyCheck(q){return NeijingSafety.check(q).level}
window.__neijing.safetyCheck=safetyCheck;

/* ===== 前端檢索（P5，正式版換成 fetch('/api/ask')） ===== */
const SYN={睡:'睡眠',熬夜:'睡眠',起床:'作息',作息:'作息',冬:'冬',春:'春',夏:'夏',秋:'秋',吃:'飲食',飲食:'飲食',食:'飲食',喝:'飲食',味:'五味',酸:'酸',心情:'情緒',情緒:'情緒',生氣:'情緒',脾氣:'情緒',壓力:'情緒',運動:'運動',流汗:'流汗',出汗:'流汗',散步:'散步',走路:'散步',穿:'穿衣',預防:'預防',保養:'養生',養生:'養生',治未病:'預防',陰陽:'陰陽',五行:'五行',肝:'肝',經絡:'經絡',經脈:'經絡',穴:'經絡',時辰:'時辰',早上:'一日',中午:'一日',傍晚:'一日',一天:'一日',陽氣:'陽氣',酒:'酒',冷:'寒',寒:'寒',熱:'熱',天氣:'天氣',累:'勞累',加班:'勞累',季節:'季節',節氣:'季節',四季:'季節',坐:'久坐',久站:'久坐',上班:'久坐',辦公:'久坐',眼:'用眼',螢幕:'用眼',手機:'用眼',電腦:'用眼',長壽:'長壽',老化:'長壽',變老:'長壽',精神:'情緒',怒:'情緒',喜:'情緒',悲:'情緒',憂:'情緒',害怕:'情緒',放鬆:'放鬆',緊張:'情緒',心:'心',餓:'飲食',三餐:'飲食',冰:'飲食',燙:'飲食',早餐:'飲食',躺:'睡眠',休息:'睡眠',血:'肝',胃:'脾胃',腸胃:'脾胃',消化:'脾胃',吃太飽:'吃太飽',吃太撐:'吃太飽',吃撐:'吃太飽',吃太多:'吃太飽',暴飲暴食:'吃太飽',年紀:'年齡',歲:'年齡',中年:'年齡',肺:'肺',腎:'腎',想太多:'情緒',焦慮:'情緒',煩:'情緒',驚:'情緒'};
function retrieve(q,k=3){
  const tags=new Set();for(const w in SYN)if(q.includes(w))tags.add(SYN[w]);
  const bi=[];const cjk=q.replace(/[^\u4e00-\u9fff]/g,'');for(let i=0;i<cjk.length-1;i++)bi.push(cjk.slice(i,i+2));
  const SEAS=['春','夏','秋','冬'],qs=SEAS.filter(x=>tags.has(x));
  return PASSAGES.map(p=>{let s=0;p.g.forEach(g=>{if(tags.has(g))s+=3});if(qs.length&&p.g.some(g=>SEAS.includes(g))&&!p.g.some(g=>qs.includes(g)))s-=3;bi.forEach(b=>{if((p.t+p.p).includes(b))s+=1});return{p,s}})
    .filter(x=>x.s>=3).sort((a,b)=>b.s-a.s).slice(0,k).map(x=>x.p);
}
window.__neijing.retrieve=retrieve;


