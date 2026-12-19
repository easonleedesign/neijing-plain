
/* ===== 24 節氣主題：配色、天氣、前景題材（本站原創） ===== */
const THEMES=[
 {mood:'寒意漸深，梅枝初綻',sky:['#c9d3d8','#eef0ec'],far:'#9fb0ba',mid:'#6f8796',near:'#3e5563',accent:'#c23b3b',w:'snow',d:.5,motif:'plum',sun:'sun'},
 {mood:'一年最冷，雪中待春',sky:['#aab8c2','#e4e8e8'],far:'#8b9ca8',mid:'#5c7282',near:'#2f4250',accent:'#b3283a',w:'snow',d:1,motif:'plum',sun:'sun'},
 {mood:'東風解凍，柳芽初青',sky:['#dfe8d6','#f6f3e6'],far:'#b6c9b0',mid:'#86a98a',near:'#4f7d5f',accent:'#c4566a',w:'none',motif:'willow',sun:'sun'},
 {mood:'細雨潤物，山色微濕',sky:['#c8d1cc','#eceee8'],far:'#a8b9b2',mid:'#7d998e',near:'#4a6b60',accent:'#b9566a',w:'rain',d:.6,motif:'willow',sun:'none'},
 {mood:'春雷乍響，萬物甦醒',sky:['#b9c4c0','#e8ebe2'],far:'#9fb3a5',mid:'#6f9579',near:'#3d6a4c',accent:'#c8961c',w:'rain',d:.8,motif:'willow',sun:'none',thunder:true},
 {mood:'晝夜平分，桃花正好',sky:['#f1e4e2','#f8f3ea'],far:'#bccdb9',mid:'#8db394',near:'#5a8a68',accent:'#cf5f7a',w:'petal',d:.7,motif:'peach',sun:'sun'},
 {mood:'氣清景明，柳煙如織',sky:['#d7e4df','#f3f4ec'],far:'#b0c8bd',mid:'#7aa88f',near:'#3f7a5e',accent:'#c3566f',w:'rain',d:.35,motif:'willow',sun:'none'},
 {mood:'雨生百穀，春色將盡',sky:['#d4e0d0','#f2f2e6'],far:'#a9c2a6',mid:'#77a27c',near:'#3f7550',accent:'#a94a74',w:'rain',d:.6,motif:'peach',sun:'none'},
 {mood:'綠蔭漸濃，荷葉初展',sky:['#d8ece6','#f4f6ea'],far:'#9ec7b8',mid:'#5fa08a',near:'#2e7560',accent:'#d24f64',w:'none',motif:'lotus',sun:'sun'},
 {mood:'麥粒漸滿，暑氣微生',sky:['#e6ecd3','#f7f4e2'],far:'#b9cba0',mid:'#8fb070',near:'#5c8a45',accent:'#bf7f1f',w:'none',motif:'wheat',sun:'sun'},
 {mood:'田間忙碌，梅雨連綿',sky:['#cfd8cc','#eef0e4'],far:'#a5bca2',mid:'#6f9c76',near:'#3d6e4c',accent:'#b98422',w:'rain',d:.7,motif:'wheat',sun:'none'},
 {mood:'白晝最長，荷花盛開',sky:['#bfe0e6','#f6f1df'],far:'#8fc3bd',mid:'#4fa08f',near:'#1f6f62',accent:'#dd4c35',w:'none',motif:'lotus',sun:'big'},
 {mood:'溫風漸至，竹影搖曳',sky:['#e9e6c8','#f8f5e6'],far:'#b9c9a4',mid:'#7fa771',near:'#3f6f4a',accent:'#d0832a',w:'leaf',d:.25,motif:'bamboo',sun:'sun'},
 {mood:'炎熱至極，蟬鳴不歇',sky:['#f3d9b5','#fbf1df'],far:'#d9b98f',mid:'#8fa86f',near:'#4d7a4a',accent:'#cf4429',w:'none',motif:'lotus',sun:'big'},
 {mood:'涼風初至，暑氣未消',sky:['#e7e3c6','#f7f3e3'],far:'#c2c39a',mid:'#93a66e',near:'#5f7d45',accent:'#bd5a26',w:'leaf',d:.3,motif:'reed',sun:'sun'},
 {mood:'暑氣漸退，稻穗金黃',sky:['#efe0bd','#faf3e2'],far:'#d3c08f',mid:'#b19a5c',near:'#7d6a35',accent:'#b04a2a',w:'none',motif:'wheat',sun:'sun'},
 {mood:'露凝而白，秋意漸濃',sky:['#d5e1e6','#f3f3ee'],far:'#b3c4c8',mid:'#8aa4a6',near:'#5d7c7e',accent:'#a1603f',w:'dew',d:.6,motif:'reed',sun:'sun'},
 {mood:'晝夜再平，桂香滿城',full:true,sky:['#f0dcc0','#f9f1e4'],far:'#d7bd94',mid:'#b58b56',near:'#7a5634',accent:'#bb5a24',w:'leaf',d:.3,motif:'maple',sun:'moon'},
 {mood:'露氣轉寒，楓葉初紅',sky:['#e8d4c6','#f7efe6'],far:'#cfb0a0',mid:'#b06b50',near:'#7a3a2c',accent:'#b3302a',w:'leaf',d:.7,motif:'maple',sun:'sun'},
 {mood:'草木凝霜，層林盡染',sky:['#d9cfd6','#f3eef0'],far:'#bba9b5',mid:'#9a5d5c',near:'#5e3036',accent:'#a22838',w:'leaf',d:.6,motif:'maple',sun:'sun',frost:true},
 {mood:'冬日初來，萬物收藏',sky:['#d5dbdc','#f1f1ec'],far:'#b2bcbd',mid:'#8a9698',near:'#56656a',accent:'#9c372c',w:'none',motif:'pine',sun:'sun',frost:true},
 {mood:'初雪輕落，天地漸靜',sky:['#cfd6da','#f0f1ee'],far:'#aebcc4',mid:'#8296a2',near:'#4e6472',accent:'#a52f38',w:'snow',d:.45,motif:'pine',sun:'sun'},
 {mood:'雪落千山，萬籟俱寂',sky:['#d6dee5','#f3f5f5'],far:'#b5c3cf',mid:'#8597ab',near:'#4a5b70',accent:'#c0392b',w:'snow',d:1,motif:'pine',sun:'none',snowcap:true},
 {mood:'長夜將盡，陽氣初生',sky:['#ebe1d6','#f8f3eb'],far:'#bcc2c8',mid:'#8d98a5',near:'#4e5c6b',accent:'#c23b3b',w:'snow',d:.3,motif:'plum',sun:'sun',snowcap:true}];
[0,1,21].forEach(i=>THEMES[i].snowcap=true);
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const toHex=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mixHex=(a,b,k)=>{const A=hex(a),B=hex(b);return toHex(A.map((v,i)=>v+(B[i]-v)*k))};
let themeIdx=-1;
function themeVars(i){
  const T=THEMES[i];const night=false; // 只有淺色版
  const bg=night?mixHex(T.near,'#05080c',.55):mixHex(T.sky[1],'#ffffff',.35);
  const bg2=night?mixHex(T.near,'#05080c',.35):mixHex(T.sky[1],T.far,.18);
  const ink=night?'#eef1f2':mixHex(T.near,'#0c1210',.62);
  const soft=night?'#b9c2c8':mixHex(T.near,'#6b6f6c',.45);
  const line=night?'rgba(238,241,242,.16)':'rgba(20,28,26,.14)';
  const accent=night?mixHex(T.accent,'#ffffff',.18):T.accent;
  return{'--bg':bg,'--bg2':bg2,'--ink':ink,'--soft':soft,'--line':line,'--accent':accent,'--sky1':T.sky[0],'--sky2':T.sky[1],'--far':T.far,'--mid':T.mid,'--near':T.near,'--glass':night?'rgba(10,16,24,.55)':'rgba(255,255,255,.55)',night};
}
function applyTheme(i,force){
  if(i==null||(i===themeIdx&&!force))return;themeIdx=i;const v=themeVars(i);const r=document.documentElement.style;
  Object.entries(v).forEach(([k,x])=>{if(k.startsWith('--'))r.setProperty(k,x)});
  document.body.classList.toggle('night',v.night);
  const mc=document.querySelector('meta[name=theme-color]');if(mc)mc.content=v['--bg'];
  if(typeof Hero!=='undefined')Hero.setTerm(i);
  if(typeof Body3D!=='undefined'&&Body3D.ready)Body3D.retheme();
  document.querySelectorAll('#terms .tm').forEach(b=>b.setAttribute('aria-current',+b.dataset.i===i?'true':'false'));
}
new MutationObserver(()=>applyTheme(themeIdx,true)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>applyTheme(themeIdx,true));
