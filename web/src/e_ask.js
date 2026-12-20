/* 問答 */
const SUGG=['冬天要早睡嗎？','肝和春天有什麼關係？','什麼是治未病？','一天之中陽氣怎麼變化？'];
$('sugg').innerHTML=SUGG.map(s=>`<button class="chip" type="button">${s}</button>`).join('');
$('sugg').addEventListener('click',e=>{const b=e.target.closest('button');if(b){$('q').value=b.textContent;ask()}});
let sample=null;
// 原文出處連結：黃帝內經原文在線（huangdineijing.org，CC BY 4.0）。只放連結，網站上的原文已先人工比對
const H='https://www.huangdineijing.org/docs/';
const SRC={'素問・上古天真論':'su_wen/shang-gu-tian-zhen-lun/','素問・四氣調神大論':'su_wen/si-qi-tiao-shen-da-lun/','素問・生氣通天論':'su_wen/sheng-qi-tong-tian-lun/','素問・金匱真言論':'su_wen/jin-kui-zhen-yan-lun/','素問・陰陽應象大論':'su_wen/yin-yang-ying-xiang-da-lun/','素問・靈蘭秘典論':'su_wen/ling-lan-mi-dian-lun/','素問・五藏生成':'su_wen/wu-cang-sheng-cheng/','素問・宣明五氣':'su_wen/xuan-ming-wu-qi/','素問・舉痛論':'su_wen/ju-tong-lun/','靈樞・經脈':'ling_shu/ling-shu-di-shi/','靈樞・本神':'ling_shu/ben-shen-di-ba/','靈樞・口問':'ling_shu/kou-wen-di-er-shi-ba/','靈樞・師傳':'ling_shu/shi-chuan-di-er-shi-jiu/','靈樞・五味':'ling_shu/wu-wei-di-wu-shi-liu/','靈樞・天年':'ling_shu/tian-nian-di-wu-shi-si/'};
const srcLink=c=>SRC[c]?`<a class="ctx" href="${H+SRC[c]}" target="_blank" rel="noopener">看《${esc(c)}》全篇（簡體）</a>`:'';
const passageCard=p=>`<div class="ans"><p class="quote" data-qid="${p.id}">${esc(p.t)}</p><p class="cite" style="margin-bottom:4px">《${esc(p.c)}》・${srcLink(p.c)}</p><p class="plain"><span class="tag">白話</span>${esc(p.p)}</p></div>`;
function fbRow(key){let v=null;try{v=localStorage.getItem('fb:'+key)}catch(e){}
  return`<div class="fb" data-key="${esc(key)}"><span class="fb-q">${v?'<span class="fb-msg">謝謝，已記下你的回饋。</span>':'這個回答有幫助嗎？'}</span><button type="button" data-v="up" aria-pressed="${v==='up'}" aria-label="有幫助">讚</button><button type="button" data-v="down" aria-pressed="${v==='down'}" aria-label="沒幫助">倒讚</button></div>`}
$('answer').addEventListener('click',e=>{
  const b=e.target.closest('.fb button');if(b){const box=b.parentElement;try{localStorage.setItem('fb:'+box.dataset.key,b.dataset.v)}catch(err){}box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));box.querySelector('.fb-q').innerHTML='<span class="fb-msg">謝謝，已記下你的回饋。</span>';FX.say('謝謝，已記下你的回饋');return}
  if(e.target.closest('#aiBtn'))aiExplain();
});
let lastQ='',lastHits=[];
// 問答後端網址：在 docs/config.js 的 window.NEIJING_API（或 a_head.html 的 <meta name="neijing-api">）填後端網址才會啟用；留空就不呼叫任何後端
const API=String(window.NEIJING_API||(document.querySelector('meta[name="neijing-api"]')||{}).content||'').replace(/\/$/,'');
const aiOn=()=>!!(API||sample);
// 後端在免費方案閒置會休眠：進到問答頁或點輸入框時先輕敲一下叫醒，按「請 AI 整理」時通常就醒了
let warmAt=0,warming=null;
function warm(){if(!API||Date.now()-warmAt<8*60e3||warming)return;
  warming=fetch(API+'/api/health',{cache:'no-store'}).then(r=>{if(r.ok)warmAt=Date.now()}).catch(()=>{}).finally(()=>{warming=null})}
$('q').addEventListener('focus',warm);
function ask(){
  const q=$('q').value.trim();if(!q){FX.need($('askForm'),null,'先輸入想問的問題，或點下面的建議問題。');FX.toast('先輸入想問的問題');return}
  FX.clearNeed($('askForm'));lastQ=q;const out=$('answer');const shown=msg=>FX.reveal(out,{msg});
  const s=safetyCheck(q);
  if(s==='crisis'){out.innerHTML=`<div class="ans"><h3>你現在的感受很重要</h3><p>如果你有傷害自己的念頭，請馬上撥衛福部安心專線 <b>1925</b>（24 小時），或撥 <b>119</b>。也可以找身邊信任的人陪你。</p></div>`;shown('如果你有傷害自己的念頭，請撥 1925 或 119');return}
  if(s==='medical'){out.innerHTML=`<div class="ans"><h3>這個問題建議直接問醫師</h3><p>你的問題提到症狀、疾病、用藥或特殊族群。這類情況需要醫師看過才能判斷，本站不提供診斷、藥方或劑量。請諮詢醫師或合格中醫師；緊急狀況請撥 119。</p></div>`;shown('這個問題建議直接問醫師');return}
  const hits=retrieve(q);lastHits=hits;
  const aiBlock=label=>aiOn()?`<button class="btn solid" type="button" id="aiBtn">${label}</button><p class="demo">${API?'AI':'Claude'} 只會根據${API?'從《素問》《靈樞》全文找到的':'上面幾段'}原文回答，結果僅供參考。</p><div id="aiOut" aria-live="polite"></div>`:'';
  if(!hits.length){out.innerHTML=`<div class="ans"><h3>精選原文裡沒有直接談到</h3><p>附白話說明的 117 段精選原文裡找不到相關段落。${API?'可以請 AI 從《素問》《靈樞》全文找找看，或':'可以'}換個說法再問，也可以試試上面的建議問題。</p></div>${API?aiBlock('請 AI 從全文找'):''}${fbRow(q)}`;shown('精選原文裡沒有直接談到');return}
  out.innerHTML=`<h3>找到 ${hits.length} 段相關原文</h3>${hits.map(passageCard).join('')}${aiBlock(API?'請 AI 白話整理':'請 Claude 白話整理')}${fbRow(q)}`;
  verifyQuotes();shown(`找到 ${hits.length} 段相關原文`);
}
async function aiExplain(){
  const box=$('aiOut'),btn=$('aiBtn');if(!box||!aiOn())return;
  // 等待：按鈕轉圈、結果位置先出現說明與秒數；主機還沒醒時，幾秒後補一句為什麼要等
  const cold=API&&Date.now()-warmAt>8*60e3;
  FX.busy(btn,true,'整理中…');
  const stop=FX.wait(box,API?'AI 正在從《素問》《靈樞》找原文並整理':'Claude 正在整理',{after:cold?3:15,later:cold?'AI 主機閒置一陣子會休眠，叫醒大約要一分鐘，之後就快了。請先不要關掉頁面。':'還在整理，請再等一下。'});
  FX.peek(box);
  const ctx=lastHits.map(p=>`[${p.id}]《${p.c}》：${p.t}（白話：${p.p}）`).join('\n');
  const prompt=`你是「黃帝內經說人話」的解說員。只能根據下面編號的《黃帝內經》原文回答使用者的問題，用繁體中文、台灣用語、白話、120 字以內。
規則：不做診斷、不開處方、不提藥名或劑量、不宣稱療效；內容一律說成「傳統觀點」。原文與問題無關時，answer 寫「內經沒有直接談到這個問題」，cite 留空陣列。
只輸出 JSON：{"answer":"...","cite":["p1"]}，cite 只能填下面出現的編號。
原文：
${ctx}
問題：${lastQ}`;
  try{
    let ans,cites,quotes=[];
    if(API){ // 後端：安全分流、檢索、生成與引文逐字比對都在伺服器做，金鑰只在伺服器
      const ac=new AbortController(),to=setTimeout(()=>ac.abort(),100e3);
      let res;try{res=await fetch(API+'/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:lastQ}),signal:ac.signal})}
      catch(e){throw{code:e&&e.name==='AbortError'?'timeout':'network'}}finally{clearTimeout(to)}
      warmAt=Date.now();
      if(res.status===429)throw{code:'rate_limited'};
      const r=await res.json();if(r.status!=='ok'){stop();box.innerHTML=`<div class="ans">${esc(r.message||r.answer||'內經沒有直接談到這個問題。')}</div>`;FX.reveal(box,{mode:'peek',focus:false,msg:r.message||'內經沒有直接談到這個問題'});return}
      ans=String(r.answer||'').slice(0,400);cites=[];
      // 引文要能在本站資料逐字找到：先比對 117 段精選，找不到再比對全文（必要時才下載全文）
      const inCur=x=>PASSAGES.some(p=>p.t.includes(x.text)&&p.c===x.chapter);
      const inFull=x=>Full.flat.some(f=>f.c.chapter===x.chapter&&f.p.t.includes(x.text));
      quotes=r.quotes||[];
      if(quotes.some(x=>!inCur(x))){try{await Full.load()}catch(e){}}
      quotes=quotes.filter(x=>inCur(x)||inFull(x));
    }else{
      const r=await sample.json(prompt,{modelTier:'default'});
      ans=String(r&&r.answer||'').slice(0,400);
      cites=(Array.isArray(r&&r.cite)?r.cite:[]).filter(id=>lastHits.some(p=>p.id===id));
    }
    stop();
    if(!ans||/藥|劑量|處方/.test(ans)){box.innerHTML='<div class="ans">這題的整理結果未通過安全檢查，請直接參考上方原文。</div>';FX.flash(box);return}
    const el=document.createElement('div');el.className='ans ai';
    const h=document.createElement('h3');h.textContent=API?'AI 的白話整理':'Claude 的白話整理';const p=document.createElement('p');p.textContent=ans;
    el.append(h,p);
    if(cites.length||quotes.length){const c=document.createElement('p');c.className='cite';c.textContent='依據：'+(quotes.length?quotes.map(x=>`「${x.text}」《${x.chapter}》`):cites.map(id=>{const x=PASSAGES.find(q=>q.id===id);return`「${x.t}」《${x.c}》`})).join('、');el.append(c)}
    const t=document.createElement('p');t.className='demo';t.innerHTML='<span class="tag">傳統觀點</span>AI 整理，僅供參考，不能取代醫師建議。';el.append(t);
    box.replaceChildren(el);
    FX.reveal(box,{msg:(API?'AI':'Claude')+' 的白話整理好了'});btn.innerHTML='';btn.dataset.fxLabel='重新整理一次';
  }catch(err){
    stop();
    const m=err&&err.code==='rate_limited'?'目前使用次數太多，請稍後再試。':err&&err.code==='not_granted'?'沒有取得使用 AI 的同意，仍可參考上方原文。':err&&err.code==='timeout'?'等了一分半還沒有回應，AI 主機可能還在醒來。可以再按一次上面的按鈕試試。':err&&err.code==='network'?'連不上 AI 主機，請確認網路後再按一次上面的按鈕。':'這次整理沒有成功，請再按一次上面的按鈕試試。';
    box.innerHTML=`<div class="alert">${m}</div>`;FX.reveal(box,{mode:'peek',focus:false,msg:m});
  }finally{FX.busy(btn,false)}
}
$('askForm').addEventListener('submit',e=>{e.preventDefault();ask()});

/* 路由 */
const VIEWS=['today','meridian','coach','ask','wuxing','about'];
let curView='today';
function route(){const v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'today';curView=v;if(v==='ask')warm();document.body.dataset.view=v;if(typeof Scene!=='undefined')Scene.setView(v);if(typeof Body3D!=='undefined')Body3D.show(helper3D());if(v!=='coach'&&typeof leaveCoach==='function')leaveCoach();
  VIEWS.forEach(x=>$('v-'+x).classList.toggle('on',x===v));
  document.querySelectorAll('nav a').forEach(a=>{if(a.getAttribute('href')==='#'+v){a.setAttribute('aria-current','page');const n=a.parentElement;if(n&&n.scrollWidth>n.clientWidth)n.scrollTo({left:Math.max(0,a.offsetLeft-n.offsetLeft-(n.clientWidth-a.offsetWidth)/2),behavior:'smooth'})}else a.removeAttribute('aria-current')});
}
addEventListener('hashchange',()=>{route();scrollTo(0,0);FX.say(`已切換到「${$('v-'+curView).getAttribute('aria-label')}」`)});
route();renderToday();renderState();renderArea();drawMer();initScene();
setInterval(()=>{if(!offsetDays)renderToday();drawMer()},60e3);
addEventListener('claude:export',e=>e.detail.setRows('#mTable',MER.map(m=>({經脈:m[0],手足:m[1],陰陽:m[2],五行:m[3],當令時辰:m[4]}))));
window.claude?.use?.('sample').then(s=>{if(s){sample=s;if(lastHits.length&&$('answer').innerHTML&&!$('aiBtn'))ask()}}).catch(()=>{});

/* ===== 引文比對（P6）：頁面上每段原文都要和資料逐字相同，對不上就隱藏並在主控台警告 ===== */
function verifyQuotes(root=document){const byId=Object.fromEntries(PASSAGES.map(p=>[p.id,p.t]));const bad=[];let ok=0;
  root.querySelectorAll('[data-qid]').forEach(el=>{const want=byId[el.dataset.qid];const got=el.textContent.trim();
    if(want&&got===want){ok++;return}
    if(el.id==='todayQuote')return; // 多段組合的容器，逐段檢查裡面的 span
    bad.push({id:el.dataset.qid,got});el.hidden=true;console.warn('[verifyQuotes] 引文與資料不符，已隱藏：',el.dataset.qid,got)});
  root.querySelectorAll('.quote:not([data-qid]):not([data-src]):not(#todayQuote)').forEach(el=>{if(el.textContent.trim()){bad.push({id:null,got:el.textContent.trim()});console.warn('[verifyQuotes] 引文沒有對應資料編號：',el.textContent.trim())}});
  return{ok,bad}}
window.__neijing.verifyQuotes=verifyQuotes;
new MutationObserver(()=>{clearTimeout(verifyQuotes.t);verifyQuotes.t=setTimeout(()=>verifyQuotes(),300)}).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
setTimeout(()=>verifyQuotes(),800);
