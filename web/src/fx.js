/* ===== 互動反饋：全站共用的「按了有反應、結果看得到」規則 =====
   1. 按下：所有按鈕、選項按下時縮一點、變深（CSS），手機上也看得到。
   2. 等待：要等的按鈕顯示轉圈與「…中」，不能重複按；結果位置先出現等待說明，超過幾秒再說明原因。
   3. 結果：結果出現時淡淡亮一下；結果在畫面外就捲過去（停在頁首下方），並把焦點移到結果標題。
   4. 小確認（複製、回饋、開關）：按鈕文字短暫改成「已…」，或在畫面下方跳一則短訊息。
   5. 漏填：標出還沒選的那一題、捲過去並說明要選什麼，不只在按鈕下方顯示錯誤。
   6. 螢幕閱讀器：用一個共用的播報區念出簡短結果，不念整段內容。 */
const FX=(()=>{
  const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const headerBottom=()=>{const h=document.querySelector('header');return h?Math.max(0,h.getBoundingClientRect().bottom):0};
  const live=document.createElement('div');live.className='sr-only';live.setAttribute('role','status');live.setAttribute('aria-live','polite');document.body.append(live);
  let liveT=null;
  function say(t){if(!t)return;live.textContent='';clearTimeout(liveT);liveT=setTimeout(()=>{live.textContent=t},80)}
  // 結果亮一下：重複按時也會重新亮
  function flash(el){if(!el)return;el.classList.remove('fx-flash');void el.offsetWidth;el.classList.add('fx-flash');clearTimeout(el._fxT);el._fxT=setTimeout(()=>el.classList.remove('fx-flash'),1500)}
  function scrollBy2(dy){if(Math.abs(dy)<4)return;scrollBy({top:dy,behavior:reduce()?'auto':'smooth'})}
  // 把結果的開頭帶到頁首下方；已經在畫面上半部就不動，避免畫面一直跳
  function toTop(el){if(!el)return false;const r=el.getBoundingClientRect(),top=headerBottom()+12;
    if(r.top>=top-4&&r.top<=innerHeight*.6)return false;scrollBy2(r.top-top);return true}
  // 只要露出足夠的一截（結果高度或畫面四成，取小的），用在點選項即時更新的地方，盡量不讓選項跑出畫面
  function peek(el){if(!el)return false;const r=el.getBoundingClientRect(),top=headerBottom()+12,need=Math.min(r.height,innerHeight*.4);
    if(r.bottom<top){scrollBy2(r.top-top);return true}
    const shown=innerHeight-r.top;if(shown>=need)return false;scrollBy2(Math.min(need-shown+16,r.top-top));return true}
  function focusHead(el){if(!el)return;const h=el.querySelector('h3,h2')||el;if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true})}catch(e){}}
  // mode：'top'＝按了送出類按鈕，結果捲到頁首下方並移焦點；'peek'＝即時更新，只露出一截
  function reveal(el,{mode='top',msg,focus=mode==='top',flashEl}={}){if(!el)return;
    requestAnimationFrame(()=>{flash(flashEl||el);mode==='peek'?peek(el):mode==='top'?toTop(el):0;if(focus)focusHead(el)});
    if(msg)say(msg)}
  // 按鈕的等待狀態
  function busy(btn,on,label){if(!btn)return;
    if(on){if(!btn.dataset.fxLabel)btn.dataset.fxLabel=btn.innerHTML;btn.disabled=true;btn.setAttribute('aria-busy','true');btn.innerHTML=`<span class="fx-spin" aria-hidden="true"></span>${label||'處理中…'}`}
    else{btn.disabled=false;btn.removeAttribute('aria-busy');if(btn.dataset.fxLabel!=null){btn.innerHTML=btn.dataset.fxLabel;delete btn.dataset.fxLabel}}}
  // 按鈕文字短暫改成完成狀態，例如「已複製」
  function done(btn,label,ms=1800){if(!btn)return;if(!btn.dataset.fxDone)btn.dataset.fxDone=btn.innerHTML;clearTimeout(btn._fxD);
    btn.innerHTML=`<span class="fx-ok" aria-hidden="true"></span>${label}`;btn.classList.add('fx-done');
    btn._fxD=setTimeout(()=>{btn.innerHTML=btn.dataset.fxDone;delete btn.dataset.fxDone;btn.classList.remove('fx-done')},ms)}
  // 畫面下方的短訊息
  let toastEl=null,toastT=null;
  function toast(t,ms=2400){if(!toastEl){toastEl=document.createElement('div');toastEl.className='fx-toast';toastEl.setAttribute('aria-hidden','true');document.body.append(toastEl)}
    toastEl.textContent=t;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),ms);say(t)}
  // 漏填：標出那一題、捲過去、說明
  function need(group,note,msg){if(!group)return;group.classList.add('fx-need');if(note){note.classList.add('fx-need-note');note.textContent=msg}
    const r=group.getBoundingClientRect(),top=headerBottom()+12;if(r.top<top||r.top>innerHeight*.7)scrollBy2(r.top-top-8);
    flash(group);const f=group.querySelector('button,input,textarea');if(f)try{f.focus({preventScroll:true})}catch(e){}say(msg)}
  function clearNeed(group,note,text){if(group)group.classList.remove('fx-need');if(note){note.classList.remove('fx-need-note');if(text!=null)note.textContent=text}}
  // 等待區塊：轉圈＋說明＋秒數；超過 after 秒再補一句原因
  function wait(box,text,{after=6,later=''}={}){if(!box)return()=>{};const t0=Date.now();
    box.innerHTML=`<div class="fx-wait" role="status"><span class="fx-spin" aria-hidden="true"></span><div><p class="fx-wait-t">${text}<span class="fx-sec"></span></p><p class="fx-wait-l" hidden>${later}</p></div></div>`;
    const sec=box.querySelector('.fx-sec'),l=box.querySelector('.fx-wait-l');
    const iv=setInterval(()=>{const s=Math.round((Date.now()-t0)/1000);if(s>=2)sec.textContent=`（${s} 秒）`;if(later&&s>=after&&l.hidden)l.hidden=false},1000);
    return()=>clearInterval(iv)}
  return{say,flash,toTop,peek,reveal,busy,done,toast,need,clearNeed,wait,reduce};
})();
