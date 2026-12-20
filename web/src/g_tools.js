
/* ===== 第四版：四個生活化功能 ===== */
const PREG_AVOID=['合谷','三陰交','肩井','中脘'];
const ACTIONS={春:['起床後到窗邊伸展三分鐘','午休時出去走十分鐘','睡前把明天的事寫下來，放下心事'],夏:['午餐後小睡十五分鐘','出門帶水壺，少量多次喝','傍晚散步，避開正午'],秋:['早上先喝一杯溫開水','晚上十一點前上床','睡前做五分鐘深呼吸'],冬:['出門前圍上圍巾護住脖子','睡前用溫水泡腳十分鐘','早餐吃熱的，少喝冰飲']};
const WEATHER={冷:'今天偏冷：頸部、腰腹、腳踝保暖，運動前先暖身。',涼:'早晚偏涼，帶件薄外套。',舒適:'天氣舒服，適合到戶外走走。',悶熱:'天氣悶熱：多補水，避開正午曬太陽。',下雨:'下雨濕氣重：衣物保持乾爽，少吃冰冷甜膩。'};
const BAD=/藥|劑量|處方|治療|療效|治好|根治|診斷|緩解|消除|改善症狀|改善病|預防疾病/;
let sampleFn=null;
const parseJSON=t=>{const m=String(t||'').match(/\{[\s\S]*\}/);if(!m)return null;try{return JSON.parse(m[0])}catch(e){return null}};
async function runAgent(prompt,tools,traceEl){
  const lines=[];const show=()=>{traceEl.replaceChildren(...lines.map(s=>{const li=document.createElement('li');li.textContent=s;return li}))};
  lines.push('Agent 開始：讀取任務');show();
  const wrapped=tools.map(t=>({name:t.name,description:t.description,inputSchema:t.inputSchema,execute:async inp=>{lines.push(`呼叫工具 ${t.name}(${JSON.stringify(inp||{})})`);show();return t.execute(inp||{})}}));
  const r=await sampleFn(prompt,{tools:wrapped,modelTier:'default',cache:false});
  lines.push('Agent 完成：整理成回覆');show();return r.text;
}
const TOOL_TODAY={name:'get_today',description:'取得今天（台灣時間）的節氣、第幾天、下一個節氣與季節。資料來自中央氣象署日曆資料表。',inputSchema:{type:'object',properties:{}},execute:()=>{const i=termAt(Date.now());const t=tpe(Date.now());if(!i)return{error:'資料尚未匯入'};return{date:`${t.y}-${pad(t.m)}-${pad(t.d)}`,term:i.cur.name,day:i.day,season:SEASON[i.cur.idx],next:i.nxt?`${i.nxt.name} ${i.nxt.m}/${i.nxt.d}`:null}}};
const TOOL_SC={name:'get_shichen',description:'取得此刻的時辰、對應經脈與作息提醒。',inputSchema:{type:'object',properties:{}},execute:()=>{const s=SHICHEN[shichenIdx(tpe(Date.now()).h)];return{shichen:s[0]+'時',hours:s[1],meridian:s[2],tip:s[3]}}};
const TOOL_FOOD={name:'get_seasonal_foods',description:'取得今天節氣的台灣當令食材與飲食方向（只有食物，沒有藥材）。',inputSchema:{type:'object',properties:{}},execute:()=>{const i=termAt(Date.now());if(!i)return{error:'資料尚未匯入'};return{foods:FOODS[i.cur.idx][0],tip:FOODS[i.cur.idx][1]}}};
const TOOL_NJ={name:'search_neijing',description:'在《黃帝內經》原文資料庫找相關段落，回傳編號、原文、篇名與白話。',inputSchema:{type:'object',properties:{query:{type:'string'}},required:['query']},execute:({query})=>retrieve(String(query||''),3).map(p=>({id:p.id,text:p.t,chapter:p.c,plain:p.p}))};

/* --- 早安節氣卡 --- */
let mcWeather='冷',mcAI=null;
$('wxChips').innerHTML=Object.keys(WEATHER).map(k=>`<button class="chip" type="button" data-w="${k}" aria-pressed="${k===mcWeather}">${k}</button>`).join('');
function cardData(){
  const now=Date.now(),t=tpe(now),i=termAt(now);if(!i)return null;
  const sea=SEASON[i.cur.idx],dayN=dayNum(t.y,t.m,t.d);const q=PASSAGES.find(p=>p.id===SEASON_Q[sea][1])||PASSAGES[0];
  const s=SHICHEN[shichenIdx(t.h)];
  return{date:`${t.m} 月 ${t.d} 日・週${WD[t.wd]}`,term:i.cur.name,day:i.day,greet:`${i.cur.name}第 ${i.day} 天，${SEASON_DO[sea].mind}`,action:ACTIONS[sea][dayN%3],weather:WEATHER[mcWeather],foods:FOODS[i.cur.idx][0],food:FOODS[i.cur.idx][1],quote:q,sc:`${s[0]}時・${s[2]}：${s[3]}`};
}
function renderCard(){
  const d=cardData();if(!d){$('mcard').innerHTML='<p>這一天的節氣資料尚未匯入。</p>';return}
  const a=mcAI||{};const q=a.quote||d.quote;
  $('mcard').innerHTML=`<div class="mc-top"><span>${esc(d.date)}</span><span class="seal sm">${esc(d.term)}</span></div>
   <div class="mc-term">${esc(d.term)}</div><p class="mc-greet">${esc(a.greeting||d.greet)}</p>
   <dl class="mc-list"><dt>今日一動</dt><dd>${esc(a.action||d.action)}</dd><dt>天氣</dt><dd>${esc(a.weather_tip||d.weather)}</dd>
   <dt>當令</dt><dd><span class="foods">${d.foods.map(f=>`<span class="food">${esc(f)}</span>`).join('')}</span>${esc(a.food_tip||d.food)}</dd><dt>此刻</dt><dd>${esc(d.sc)}</dd></dl>
   <p class="quote" style="font-size:17px" data-qid="${q.id}">${esc(q.t)}</p><p class="cite" style="margin:0">《${esc(q.c)}》${a.greeting?'・Claude 依工具資料整理':''}・傳統養生觀點</p>`;
  verifyQuotes();
}
$('wxChips').addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;mcWeather=b.dataset.w;mcAI=null;$('wxChips').querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b));renderCard();FX.reveal($('mcard'),{mode:'peek',focus:false,msg:`卡片已改成「${mcWeather}」`})});
$('mcCopy').addEventListener('click',async()=>{const d=cardData();if(!d)return;const a=mcAI||{};const q=a.quote||d.quote;
  const txt=`【黃帝內經說人話・早安節氣卡】${d.date}\n${a.greeting||d.greet}\n今日一動：${a.action||d.action}\n天氣：${a.weather_tip||d.weather}\n當令：${d.foods.join('、')}。${a.food_tip||d.food}\n此刻：${d.sc}\n「${q.t}」《${q.c}》\n（傳統養生觀點，僅供參考）`;
  try{await navigator.clipboard.writeText(txt);FX.done($('mcCopy'),'已複製');$('mcNote').textContent='已複製，可以貼到 LINE 或筆記。';FX.say('已複製卡片文字')}catch(e){$('mcNote').textContent='這個瀏覽器不允許複製，請手動選取卡片文字。';FX.flash($('mcNote'))}});
/* --- 分頁與 3D 人體的位置 ---
   「不舒服找穴位」分頁：小幫手問答與經絡 3D 人體在同一頁，共用同一個 3D；「辦公室按摩」是獨立分頁 */
let toolsReady=false;
function helper3D(){let v;try{v=curView}catch(e){return false}return v==='meridian'?'meridian':v==='coach'?'coach':false}
function sync3D(){if(typeof Body3D==='undefined'||!Body3D.ready)return;Body3D.show(helper3D())}
// 離開按摩分頁時停止計時與語音
function leaveCoach(){if(!toolsReady)return;rtStop();hush()}

/* --- 不舒服小幫手 --- */
const STATE_PTS={cold:['足三里','腎俞','湧泉'],hot:['合谷','太衝'],stuck:['太衝','內關','肩井'],tired:['足三里','百會'],irritable:['太衝','神門'],sleep:['神門','內關','湧泉'],damp:['足三里','三陰交'],dry:[]};
const FLAGS=[['f_chest','胸痛、胸悶或呼吸困難','urgent'],['f_neuro','突然手腳麻木無力、說話不清或臉歪','urgent'],['f_severe','劇烈疼痛，或越來越痛','doctor'],['f_sudden','突然發生，或受傷、跌倒後開始','doctor'],['f_fever','發燒','doctor'],['f_weight','體重莫名下降、食慾變很差','doctor'],['f_preg','正在懷孕','preg']];
const DURS=['今天剛開始','兩三天','超過一週','反覆超過一個月'];
let hpSel=new Set(),hpDur=null;
$('hpWhat').innerHTML=`<p class="grp">身體部位</p>${AREAS.map(a=>`<button class="chip" type="button" data-k="a:${a.id}" aria-pressed="false">${esc(a.label)}</button>`).join('')}<p class="grp">身體狀態</p>${STATES.map(s=>`<button class="chip" type="button" data-k="s:${s.id}" aria-pressed="false">${esc(s.label)}</button>`).join('')}`;
$('hpDur').innerHTML=DURS.map((d,i)=>`<button class="chip" type="button" data-d="${i}" aria-pressed="false">${d}</button>`).join('');
$('hpFlags').innerHTML=FLAGS.map(([id,t])=>`<label class="chk"><input type="checkbox" id="${id}"> ${t}</label>`).join('');
$('hpWhat').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;hpSel.has(k)?hpSel.delete(k):hpSel.add(k);b.setAttribute('aria-pressed',hpSel.has(k));
  FX.clearNeed($('hpWhat'),$('hpPicked'));const n=$('hpPicked');if(n)n.textContent=hpSel.size?`已選 ${hpSel.size} 項：${[...hpSel].map(x=>{const[kd,id]=x.split(':');return(kd==='a'?AREAS.find(a=>a.id===id):STATES.find(s=>s.id===id)).label}).join('、')}`:'部位和狀態都可以複選。'});
$('hpDur').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;hpDur=+b.dataset.d;$('hpDur').querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b));FX.clearNeed($('hpDur'),$('hpDurNote'));$('hpDurNote').hidden=true});
let hpLast=null;
function hpEvaluate(){
  const flags=FLAGS.filter(([id])=>$(id).checked);
  const urgent=flags.some(f=>f[2]==='urgent'),doctorF=flags.filter(f=>f[2]==='doctor'),preg=flags.some(f=>f[2]==='preg');
  const areas=[...hpSel].filter(k=>k[0]==='a').map(k=>AREAS.find(a=>a.id===k.slice(2))).filter(Boolean);
  const states=[...hpSel].filter(k=>k[0]==='s').map(k=>STATES.find(x=>x.id===k.slice(2))).filter(Boolean);
  // 穴位：部位與狀態推薦的聯集，被越多項推薦的排越前面，最多 6 個
  const score=new Map(),why=new Map();
  areas.forEach(a=>a.pts.forEach((p,i)=>{score.set(p,(score.get(p)||0)+10-i);why.set(p,[...(why.get(p)||[]),a.label])}));
  states.forEach(x=>(STATE_PTS[x.id]||[]).forEach((p,i)=>{score.set(p,(score.get(p)||0)+10-i);why.set(p,[...(why.get(p)||[]),x.label])}));
  let pts=[...score.keys()].sort((a,b)=>score.get(b)-score.get(a));if(preg)pts=pts.filter(p=>!PREG_AVOID.includes(p));pts=pts.slice(0,6);
  const level=urgent?'urgent':doctorF.length?'doctor':hpDur>=2?'watch':'ok';
  const items=[...areas.map(a=>({label:a.label,why:a.why})),...states.map(x=>({label:x.label,why:x.why}))];
  return{level,items,label:items.map(i=>i.label).join('、'),why:items.map(i=>i.label+'：'+i.why).join(' '),tips:[...new Set(states.flatMap(x=>x.tips))],doctor:states.map(x=>x.doctor).filter(Boolean).join(' '),pts:level==='doctor'?[]:pts,ptWhy:why,preg,flags:flags.map(f=>f[1]),dur:DURS[hpDur]};
}
function hpRender(){
  // 漏填：標出還沒選的那一題並捲過去，不只在按鈕下方說
  if(!hpSel.size){$('hpOut').innerHTML='';FX.need($('hpWhat'),$('hpPicked'),'還沒選哪裡不舒服：先點一個部位或狀態。');return}
  if(hpDur==null){$('hpOut').innerHTML='';$('hpDurNote').hidden=false;FX.need($('hpDur'),$('hpDurNote'),'還沒選多久了：點一個最接近的。');return}
  const r=hpEvaluate();hpLast=r;let h='';
  if(r.level==='urgent'){h=`<div class="alert big"><h3>請立即就醫或撥 119</h3><p>你勾選的「${esc(r.flags.join('、'))}」可能是需要馬上處理的情況，不適合自己按摩或等待。</p></div>`;$('hpOut').innerHTML=h;$('hpAI').hidden=true;hp3dShow([]);FX.reveal($('hpOut'),{msg:'請立即就醫或撥 119'});return}
  if(r.level==='doctor')h+=`<div class="alert big"><h3>建議先看醫師</h3><p>你勾選了「${esc(r.flags.join('、'))}」。這種情況需要醫師看過，先不要自己按壓穴位；就醫前多休息、別勉強活動。</p></div>`;
  if(r.level==='watch')h+=`<div class="alert"><b>已經${esc(r.dur)}，建議找醫師看看。</b>等待看診時，可以先試試下面的方法，不舒服加重就停。</div>`;
  h+=`<h3 style="margin-top:18px">${esc(r.label)}</h3>`;
  if(r.tips.length)h+=`<div class="row"><b>生活上</b><ul>${r.tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`;
  h+=`<details class="more"><summary>為什麼會這樣（中醫觀點）</summary><div>${r.items.map(i=>`<p><b>${esc(i.label)}</b>　${esc(i.why)}</p>`).join('')}</div></details>`;
  // 手機上 3D 人體在上方看不到：在結果裡說一聲並給一個按鈕帶過去
  if(r.pts.length)h+=`<div class="fx-jump"><p>建議的 ${r.pts.length} 個穴位已用圓點標在 3D 人體上，點下面任一個穴位的「在 3D 人體上找」看示範。</p><button class="btn" type="button" data-b3see>看 3D 人體</button></div>`;
  if(r.pts.length)h+=`<div class="points">${r.pts.map(n=>{const p=PT[n];return`<article class="card point"><h3>${n}</h3><div class="code">${p.code}・${esc(p.m)}</div><p class="demo">對應：${esc((r.ptWhy.get(n)||[]).join('、'))}</p><p><b>位置</b>　${esc(p.loc)}</p><p><b>按法</b>　${esc(p.how)}每次 1 到 3 分鐘，微痠不痛。</p><p><b>注意</b>　${esc(p.note)}</p><button class="btn" type="button" data-find3="${n}">在 3D 人體上找</button></article>`}).join('')}</div>`;
  else if(r.level!=='doctor')h+=`<p class="demo">這個狀態以生活調整為主，不特別推薦穴位。</p>`;
  if(r.preg)h+='<p class="alert">懷孕期間已排除合谷、三陰交、肩井、中脘；任何按摩前請先問產科醫師。</p>';
  if(r.doctor)h+=`<p class="alert"><b>這些情況請就醫：</b>${esc(r.doctor)}</p>`;
  $('hpOut').innerHTML=h;$('hpAI').hidden=!sampleFn;$('hpAIOut').textContent='';$('hpTrace').replaceChildren();
  hp3dShow(r.pts);
  FX.reveal($('hpOut'),{msg:r.pts.length?`建議 ${r.pts.length} 個穴位：${r.pts.join('、')}`:r.level==='doctor'?'建議先看醫師':'已整理好生活建議'});FX.flash($('hpPtsBox'));
}
// 把建議穴位標到同一頁的 3D 人體上
function hp3dShow(pts){const ok=!!(pts&&pts.length);$('hpPtsBox').hidden=!ok;$('hpPts').innerHTML=ok?pts.map(n=>`<button class="chip" type="button" data-find3="${n}">${n}</button>`).join(''):'';
  if(typeof Body3D==='undefined'||!Body3D.ready)return;Body3D.emphasize(ok?pts:null,'meridian');Body3D.overview()}
// 點穴位：3D 人體帶過去並亮一下；按鈕本身也短暫顯示「示範中」
document.getElementById('v-meridian').addEventListener('click',e=>{
  if(e.target.closest('[data-b3see]')){FX.toTop($('meridianBody'));FX.flash($('meridianBody'));return}
  const b=e.target.closest('[data-find3]');if(!b||typeof Body3D==='undefined'||!Body3D.ready)return;Body3D.select(b.dataset.find3);
  $('meridianBody').querySelectorAll('[data-find3]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.find3===b.dataset.find3));
  if(b.classList.contains('btn'))FX.done(b,`3D 示範中`,1600);
  const moved=FX.toTop($('meridianBody'));setTimeout(()=>FX.flash($('meridianBody')),moved&&!FX.reduce()?350:0);FX.say(`3D 人體正在示範${b.dataset.find3}怎麼找`)});
$('hpGo').addEventListener('click',hpRender);
$('hpAI').addEventListener('click',async()=>{
  if(!sampleFn||!hpLast)return;const b=$('hpAI');FX.busy(b,true,'整理中…');const stop=FX.wait($('hpAIOut'),'Claude 正在整理');FX.peek($('hpAIOut'));
  const r=hpLast;
  const tools=[{name:'get_triage_result',description:'取得紅旗症狀分流結果（程式規則判定，不可更改）。',inputSchema:{type:'object',properties:{}},execute:()=>({level:r.level,flags:r.flags,duration:r.dur})},
   {name:'get_advice',description:'取得這個不舒服的中醫觀點常見原因與生活建議。',inputSchema:{type:'object',properties:{}},execute:()=>({topics:r.items,tips:r.tips,see_doctor_if:r.doctor})},
   {name:'get_acupoints',description:'取得可以按摩的穴位（已依懷孕排除禁按穴位）。',inputSchema:{type:'object',properties:{}},execute:()=>r.pts.map(n=>({name:n,location:PT[n].loc,how:PT[n].how,note:PT[n].note}))}];
  const prompt=`你是「黃帝內經說人話」的不舒服小幫手。請依序呼叫 get_triage_result、get_advice、get_acupoints，只根據工具回傳的內容，用繁體中文、溫和白話寫 120 字以內的建議給使用者。
規則：不診斷、不說病名、不提藥物或劑量；level 若是 watch 或 doctor，第一句就建議看醫師；說明是傳統養生觀點。只輸出這段文字。`;
  try{const t=await runAgent(prompt,tools,$('hpTrace'));const s=String(t||'').trim().slice(0,400);
    stop();$('hpAIOut').textContent=(!s||/藥|劑量|處方/.test(s))?'這次的整理沒通過安全檢查，請參考上面的建議。':s;FX.reveal($('hpAIOut'),{mode:'peek',focus:false,msg:'整理好了'});
  }catch(err){stop();$('hpAIOut').textContent=err&&err.code==='rate_limited'?'目前使用次數太多，請稍後再試。':'這次沒有成功，請參考上面的建議。';FX.flash($('hpAIOut'))}finally{FX.busy(b,false)}});

/* --- 辦公室按摩教練 --- */
const ROUTINES={
 neck:{label:'肩頸放鬆',steps:[['準備','坐直、肩膀放鬆，慢慢吸氣吐氣三次。',20,null],['按風池','雙手拇指放在後頸兩側凹陷，往上輕壓，慢慢點頭。',40,'風池'],['捏肩井','右手輕捏左肩最高處，再換邊。',40,'肩井'],['滾壓後谿','輕握拳，小指那側在桌緣來回輕滾。',30,'後谿'],['轉肩','雙肩往後畫圈十次，再往前十次。',40,null]]},
 eyes:{label:'眼睛休息',steps:[['閉眼','閉上眼睛，深呼吸三次。',20,null],['按攢竹','雙手拇指輕壓眉頭內側凹陷。',30,'攢竹'],['揉太陽','中指指腹在眉尾後方輕輕畫圈。',30,'太陽'],['按風池','雙手拇指往上輕壓後頸凹陷。',30,'風池'],['望遠','看窗外六公尺以外的地方，慢慢眨眼。',40,null]]},
 wrist:{label:'手腕手臂',steps:[['甩手','雙手自然下垂，輕輕甩動。',20,null],['按外關','拇指按手背腕橫紋上三指寬處，左右各一半時間。',40,'外關'],['按內關','拇指按手掌側腕橫紋上三指寬處，左右各一半時間。',40,'內關'],['按合谷','拇指按虎口靠食指的骨頭中點，左右各一半時間。',30,'合谷'],['伸展手腕','手掌朝前，另一手輕拉手指往後，左右各 15 秒。',40,null]]}};
let rtSel='neck',rtSteps=[],rtI=0,rtLeft=0,rtTimer=null,actx=null;
$('rtChips').innerHTML=Object.entries(ROUTINES).map(([k,r])=>`<button class="chip" type="button" data-r="${k}" aria-pressed="${k===rtSel}">${r.label}</button>`).join('');
function rtBuild(){const preg=$('rtPreg').checked;rtSteps=ROUTINES[rtSel].steps.map((s,i)=>Object.assign(s.slice(),{k:rtSel+i})).filter(s=>!(preg&&s[3]&&PREG_AVOID.includes(s[3])));rtI=0;rtLeft=rtSteps[0][2];rtStop();hush();rtDraw();rt3d()}
// 語音引導：用瀏覽器內建的語音合成，不需要網路服務
const canSpeak='speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined';let zhVoice=null;
function pickVoice(){if(!canSpeak)return;const vs=speechSynthesis.getVoices();zhVoice=vs.find(v=>/zh[-_]TW/i.test(v.lang))||vs.find(v=>/zh[-_](HK|Hant)/i.test(v.lang))||vs.find(v=>/^zh/i.test(v.lang))||null}
if(canSpeak){pickVoice();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',pickVoice)}
// iPhone 的 Safari 與 App 內網頁：第一句必須在按下按鈕的同一瞬間說出口，之後計時器念的才會出聲；
// 另外剛 cancel() 就馬上 speak() 會被吞掉，所以要停一下再念
let curU=null,voiceOK=null;
const vnote=t=>{$('rtVoiceNote').textContent=t};
function speak(t){if(!canSpeak)return;try{const ss=speechSynthesis;
  if(!t){if(ss.speaking||ss.pending)ss.cancel();return}
  if(!$('rtVoice').checked)return;if(!zhVoice)pickVoice();
  const u=new SpeechSynthesisUtterance(t);u.lang=zhVoice?zhVoice.lang:'zh-TW';if(zhVoice)u.voice=zhVoice;u.rate=.95;u.volume=1;
  u.onstart=()=>{if(!voiceOK){voiceOK=true;vnote(zhVoice?`語音：${zhVoice.name}`:'')}};
  u.onerror=e=>{if(e&&/interrupted|canceled/.test(e.error||''))return;vnote('語音沒有成功播放。請確認手機沒有開靜音、音量有開，或改用 Safari 開啟這個網頁。')};
  curU=u;const busy=ss.speaking||ss.pending;if(busy)ss.cancel();if(ss.paused)ss.resume();
  if(busy)setTimeout(()=>ss.speak(u),150);else ss.speak(u);
  if(voiceOK==null)setTimeout(()=>{if(voiceOK==null)vnote('沒有聽到聲音嗎？請確認手機沒有開靜音、音量有開；若還是沒有，這個 App 內的網頁可能不支援語音，可改用 Safari 開啟。')},3000)
}catch(e){vnote('這個瀏覽器的語音功能無法使用，請看文字和 3D 示範。')}}
$('rtVoice').addEventListener('change',e=>{if(!e.target.checked)hush()});
// 主要做法：播放事先錄好的語音檔（不靠瀏覽器的語音合成，iPhone App 內也能播）；錄音檔失敗才改用語音合成
const VOICE={test:'語音測試，聽得到嗎？',cont:'繼續。',swap:'換右手，按同一個位置。',five:'再五秒。',done:'完成了。喝一口水，再繼續工作。',left:'先按左手。'};
const au=new Audio();au.preload='auto';au.setAttribute('playsinline','');let auQ=[],auOK=false;
const voiceText=k=>VOICE[k]||(()=>{const r=Object.keys(ROUTINES).find(x=>k.startsWith(x)),st=r&&ROUTINES[r].steps[+k.slice(r.length)];return st?`${st[0]}。${st[1]}`:''})();
function playQ(){const k=auQ.shift();if(!k)return;au.src=`voice/${k}.mp3`;let p;try{p=au.play()}catch(e){p=Promise.reject(e)}
  if(p&&p.catch)p.catch(e=>{vnote(`語音檢測：錄音檔被擋住（${e&&e.name||'未知原因'}），改用瀏覽器語音。可以再按一次「試聽語音」。`);const rest=[k,...auQ];auQ=[];speak(rest.map(voiceText).join(''))})}
au.addEventListener('ended',playQ);
au.addEventListener('playing',()=>{if(!auOK){auOK=true;vnote('語音檢測：錄音檔有在播放。若還是聽不到，請把音量調大，或確認沒有接著藍牙耳機。')}});
au.addEventListener('error',()=>{const k=(au.src.match(/voice\/(\w+)\.mp3/)||[])[1];vnote('語音檢測：錄音檔載入失敗，改用瀏覽器語音。');auQ=[];if(k)speak(voiceText(k))});
function say(keys){if(!$('rtVoice').checked)return;try{au.pause()}catch(e){}if(canSpeak&&(speechSynthesis.speaking||speechSynthesis.pending))speechSynthesis.cancel();auQ=[].concat(keys);playQ()}
function hush(){auQ=[];try{au.pause()}catch(e){}speak('')}
$('rtVoiceTest').addEventListener('click',()=>{const b=$('rtVoiceTest');if(!$('rtVoice').checked){$('rtVoice').checked=true;FX.toast('已打開語音引導')}
  FX.busy(b,true,'播放中…');b.disabled=false;const end=()=>{FX.busy(b,false);au.removeEventListener('ended',end);au.removeEventListener('error',end)};au.addEventListener('ended',end);au.addEventListener('error',end);setTimeout(end,6000);say('test')});
vnote('語音檢測：還沒播放。可以先按「試聽語音」。');
const sides=s=>/左右各|換邊/.test(s[1]);
// 讓 3D 人體跟著目前這一步：有穴位就拉近並示範按壓，沒有就看全身
function rt3d(){if(typeof Body3D==='undefined'||!Body3D.ready||Body3D.host!=='coach')return;const s=rtSteps[rtI];if(!s||!s[3]){Body3D.overview();$('rtPress').className='rtpress';return}
  const half=sides(s)&&rtLeft<=s[2]/2;Body3D.select(s[3],{coach:true,side:half?'R':'L'});Body3D.pause(!rtTimer)}
function rtSay(){const s=rtSteps[rtI];if(!s)return;say([s.k].concat(s[3]&&sides(s)?['left']:[]))}
function beep(){try{if(!actx)return;const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=660;g.gain.value=.06;o.connect(g).connect(actx.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+.5);o.stop(actx.currentTime+.5)}catch(e){}}
function rtDraw(){
  const s=rtSteps[rtI],total=rtSteps.reduce((a,x)=>a+x[2],0),done=rtSteps.slice(0,rtI).reduce((a,x)=>a+x[2],0)+(s[2]-rtLeft);
  const p=s[3]?PT[s[3]]:null;const C=2*Math.PI*54;
  $('rtStep').innerHTML=`<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="60" cy="60" r="54" fill="none" stroke="var(--seal)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${f1(C)}" stroke-dashoffset="${f1(C*(rtLeft/s[2]))}" transform="rotate(-90 60 60)"/></svg><b>${rtLeft}</b><span>秒</span></div>
   <div><p class="kicker">第 ${rtI+1} 步，共 ${rtSteps.length} 步</p><h3>${esc(s[0])}</h3><p style="font-size:18px">${esc(s[1])}</p>${p?`<p class="demo">${esc(p.loc)}　${esc(p.note)}</p>`:''}</div>`;
  $('rtBar').style.width=f1(done/total*100)+'%';
  // 手機上 3D 在上、文字在下：把這一步的說明也浮在 3D 畫面上
  if(typeof Body3D!=='undefined'&&Body3D.ready&&Body3D.host==='coach')Body3D.caption(`<div class="b3cap-top"><b>${esc(s[0])}</b><span>第 ${rtI+1} 步，共 ${rtSteps.length} 步・剩 ${rtLeft} 秒</span></div><p>${esc(s[1])}</p>`);
  $('rtGo').textContent=rtTimer?'暫停':rtI===0&&rtLeft===s[2]?'開始':'繼續';
}
function rtStop(){clearInterval(rtTimer);rtTimer=null;if(typeof Body3D!=='undefined'&&Body3D.ready)Body3D.pause(true)}
function rtNext(){if(rtI<rtSteps.length-1){rtI++;rtLeft=rtSteps[rtI][2];beep();rtDraw();rt3d();if(rtTimer)rtSay()}else{rtStop();say('done');if(typeof Body3D!=='undefined'&&Body3D.ready)Body3D.caption('');if(typeof Body3D!=='undefined'&&Body3D.ready&&Body3D.host==='coach')Body3D.overview();$('rtPress').className='rtpress';$('rtStep').innerHTML='<div><h3>完成了</h3><p style="font-size:18px">很好，喝口水再繼續工作。按壓後若更痛或發麻，請停止並找醫師。</p></div>';$('rtBar').style.width='100%';$('rtGo').textContent='再做一次';rtI=-1}}
$('rtGo').addEventListener('click',()=>{try{actx=actx||new (window.AudioContext||window.webkitAudioContext)()}catch(e){}
  if(rtI===-1){rtBuild()}
  if(rtTimer){rtStop();hush();rtDraw();return}
  const fresh=rtLeft===rtSteps[rtI][2];if(!fresh)say('cont');
  rtTimer=setInterval(()=>{rtLeft--;const s=rtSteps[rtI];
    if(s&&s[3]&&sides(s)&&rtLeft===Math.floor(s[2]/2)){say('swap');rt3d()}
    else if(rtLeft===5&&s&&s[2]>=20)say('five');
    if(rtLeft<=0)rtNext();else rtDraw()},1000);
  rtDraw();rt3d();if(fresh)rtSay();
  if(fresh){const c=document.querySelector('#tool-coach .coach'),r=c.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)FX.toTop(c)}});
$('rtSkip').addEventListener('click',()=>{if(rtI>=0){rtNext();FX.flash($('rtStep'));FX.say(rtI>=0?`第 ${rtI+1} 步：${rtSteps[rtI][0]}`:'完成了')}});
if(typeof Body3D!=='undefined')Body3D.onPress=ph=>{const el=$('rtPress');if(!ph||!rtTimer){el.className='rtpress';return}el.textContent=ph==='按住'?'按住，微痠不痛':'放鬆';el.className='rtpress on'+(ph==='按住'?' hold':'')};
$('rtReset').addEventListener('click',()=>{rtBuild();FX.flash($('rtStep'));FX.toast('已回到第一步')});
$('rtChips').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;rtSel=b.dataset.r;$('rtChips').querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b));rtBuild();FX.reveal(document.querySelector('#tool-coach .coach'),{mode:'peek',focus:false,msg:`已換成${ROUTINES[rtSel].label}，共 ${rtSteps.length} 步`})});
$('rtPreg').addEventListener('change',e=>{rtBuild();FX.flash(document.querySelector('#tool-coach .coach'));FX.toast(e.target.checked?`已跳過孕期避免的穴位，共 ${rtSteps.length} 步`:`已恢復完整步驟，共 ${rtSteps.length} 步`)});
let remindT=null;
function setRemind(on){clearTimeout(remindT);remindT=null;if(on)remindT=setTimeout(()=>{$('remindBar').hidden=false;beep();setRemind($('rtRemind').checked)},60*60e3);try{localStorage.setItem('remind',on?'1':'')}catch(e){}}
$('rtRemind').addEventListener('change',e=>{setRemind(e.target.checked);FX.toast(e.target.checked?'已開啟：每 60 分鐘提醒一次':'已關閉提醒')});
$('remindGo').addEventListener('click',()=>{$('remindBar').hidden=true;location.hash='#coach';rtBuild()});
$('remindX').addEventListener('click',()=>{$('remindBar').hidden=true});
try{if(localStorage.getItem('remind')){$('rtRemind').checked=true;setRemind(true)}}catch(e){}
rtBuild();

/* --- 養生說法查核 --- */
const HYPE=['治好','根治','治癒','包治','百病','神奇','秘方','偏方','不用吃藥','停藥','不用看醫生','醫生不會告訴你','排毒','抗癌','保證','一定要','立刻見效'];
$('claim').addEventListener('input',()=>{FX.clearNeed($('claim'),$('ckNote'));$('ckNote').hidden=true});
$('ckGo').addEventListener('click',async()=>{
  const txt=$('claim').value.trim();const out=$('ckOut');if(!txt){out.innerHTML='';$('ckNote').hidden=false;FX.need($('claim'),$('ckNote'),'先把要查的養生文貼進上面的框。');return}
  const hype=HYPE.filter(w=>txt.includes(w));const hits=retrieve(txt,3);let h='';
  if(hype.length)h+=`<div class="alert"><b>要小心的用語：</b>${hype.map(esc).join('、')}。這類字眼常見於誇大宣傳；涉及停藥或疾病，請一定先問醫師或藥師。</div>`;
  h+=hits.length?`<h3 style="margin-top:16px">可能相關的內經原文</h3>${hits.map(passageCard).join('')}`:'<div class="ans"><h3>內經原文中沒有找到直接相關的段落</h3><p>附白話說明的 117 段精選原文裡沒有找到；可以到「內經問答」請 AI 從《素問》《靈樞》全文找找看。</p></div>';
  h+=sampleFn&&hits.length?'<div id="ckAIOut" aria-live="polite"><p class="demo">請 Claude 比對中…</p></div>':'';
  h+='<p class="demo">這裡只比對《黃帝內經》原文有沒有這樣說，不判斷療效。</p>';
  out.innerHTML=h;verifyQuotes();
  FX.reveal(out,{msg:(hype.length?`有 ${hype.length} 個要小心的用語，`:'')+(hits.length?`找到 ${hits.length} 段可能相關的原文`:'沒有找到直接相關的原文')});
  if(!sampleFn||!hits.length)return;
  const ctx=hits.map(p=>`[${p.id}]《${p.c}》：${p.t}（白話：${p.p}）`).join('\n');
  const prompt=`你是「黃帝內經說人話」的養生說法查核員。比對使用者貼上的說法，與下面編號的《黃帝內經》原文。
只判斷「原文有沒有這樣說」，不判斷療效，不說病名，不提藥物或劑量。用繁體中文白話。
只輸出 JSON：{"verdict":"原文有相近說法｜原文沒有直接談到｜與原文說法不同 三選一","summary":"100 字內說明比對結果","cite":["編號"]}
原文：
${ctx}
使用者貼上的說法：
${txt.slice(0,1500)}`;
  try{const r=await sampleFn.json(prompt,{modelTier:'default'});const V=['原文有相近說法','原文沒有直接談到','與原文說法不同'];
    const v=V.includes(r&&r.verdict)?r.verdict:null,sum=String(r&&r.summary||'').slice(0,300);const cites=(Array.isArray(r&&r.cite)?r.cite:[]).filter(id=>hits.some(p=>p.id===id));
    const box=$('ckAIOut');if(!box)return;
    if(!v||!sum||/藥|劑量|處方/.test(sum)){box.innerHTML='<div class="ans">這次的比對結果沒通過檢查，請直接參考上方原文。</div>';return}
    const el=document.createElement('div');el.className='ans ai';const h3=document.createElement('h3');h3.textContent='比對結果：'+v;const p=document.createElement('p');p.textContent=sum;el.append(h3,p);
    if(cites.length){const c=document.createElement('p');c.className='cite';c.textContent='依據：'+cites.map(id=>{const x=PASSAGES.find(q=>q.id===id);return`「${x.t}」《${x.c}》`}).join('、');el.append(c)}
    box.replaceChildren(el);
  }catch(err){const box=$('ckAIOut');if(box)box.innerHTML='<div class="ans">這次比對沒有成功，請參考上方原文。</div>'}
});
window.claude?.use?.('sample').then(s=>{if(s){sampleFn=s;if(hpLast)$('hpAI').hidden=false}}).catch(()=>{});
renderCard();setInterval(()=>{if(!mcAI)renderCard()},60e3);
toolsReady=true;
