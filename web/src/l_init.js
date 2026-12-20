/* ===== v5：節氣主題、時間軸、主視覺初始化 ===== */
const Scene={setView(v){if(typeof Hero!=='undefined')Hero.setView(v)}};
let curTermIdx=-1;
function onTerm(i,info){
  if(i!==curTermIdx){curTermIdx=i;applyTheme(i);$('heroTerm').textContent=NAMES[i];$('heroMood').textContent=THEMES[i].mood;$('pillTerm').textContent=NAMES[i];buildTerms(info)}
  $('terms').querySelectorAll('.tm').forEach(b=>b.setAttribute('aria-current',+b.dataset.i===i?'true':'false'));
}
let termsYear=null;
function buildTerms(info){
  const y=info.cur.y;if(termsYear===y&&$('terms').children.length)return;termsYear=y;
  const list=TERMS.filter(t=>t.y===y);
  $('terms').innerHTML=list.map(t=>{const T=THEMES[t.idx];
    return `<button class="tm" type="button" role="listitem" data-i="${t.idx}" data-ms="${t.ms}" style="--a:${T.sky[0]};--b:${T.sky[1]};--c:${T.mid};--d:${T.near}" aria-label="${NAMES[t.idx]}，${t.m} 月 ${t.d} 日">
      <span class="tm-sky"></span><canvas width="224" height="352" aria-hidden="true"></canvas><span class="tm-name">${NAMES[t.idx]}</span><span class="tm-date">${t.m}/${t.d}</span></button>`}).join('');
  paintThumbs();
}
// 時間軸縮圖：每個節氣各自的插畫，閒置時一張一張畫，不卡住主畫面
function paintThumbs(){const cs=[...$('terms').querySelectorAll('.tm')];let k=0;
  const next=()=>{if(k>=cs.length)return;const b=cs[k++],i=+b.dataset.i,T=THEMES[i],cvs=b.querySelector('canvas');
    try{const sc=Paint.scene(i,2048,1024,T,T.w==='snow'&&T.d>.4||T.snowcap);const ctx=cvs.getContext('2d');ctx.drawImage(sc,0,0,652,1024,0,0,224,352);ctx.save();ctx.globalCompositeOperation='destination-out';const g=ctx.createRadialGradient(52,78,10,52,78,120);g.addColorStop(0,'rgba(0,0,0,.92)');g.addColorStop(.6,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,224,220);ctx.restore()}catch(e){}
    (window.requestIdleCallback||setTimeout)(next,{timeout:400})};
  setTimeout(next,600)}
function goTerm(ms,i){
  const now=Date.now(),t0=tpe(now),t1=tpe(ms);
  let off=dayNum(t1.y,t1.m,t1.d)-dayNum(t0.y,t0.m,t0.d);
  const at=termAt(now+off*864e5);if(at&&at.cur.idx!==i)off+=1;
  offsetDays=off;selSc=null;renderToday();
  // 換節氣：整頁換主題後捲回頁頂，主卡亮一下並念出換到哪個節氣
  const far=scrollY>40;scrollTo({top:0,behavior:FX.reduce()?'auto':'smooth'});
  setTimeout(()=>{FX.flash(document.querySelector('.herocard'));FX.toast(`已換成${NAMES[i]}的樣子`)},far&&!FX.reduce()?450:0);
}
$('terms').addEventListener('click',e=>{const b=e.target.closest('.tm');if(b)goTerm(+b.dataset.ms,+b.dataset.i)});
const tlStep=d=>$('terms').scrollBy({left:d*$('terms').clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
$('tlPrev').onclick=()=>tlStep(-1);$('tlNext').onclick=()=>tlStep(1);
// 時間軸捲到頭或尾時，往前／往後的箭頭變淡、不能按
const tlEdge=()=>{const t=$('terms');$('tlPrev').disabled=t.scrollLeft<=4;$('tlNext').disabled=t.scrollLeft+t.clientWidth>=t.scrollWidth-4};
$('terms').addEventListener('scroll',()=>{cancelAnimationFrame(tlEdge.r);tlEdge.r=requestAnimationFrame(tlEdge)},{passive:true});addEventListener('resize',tlEdge);setTimeout(tlEdge,1200);
$('terms').addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const bs=[...$('terms').querySelectorAll('.tm')];const k=bs.indexOf(document.activeElement);if(k<0)return;e.preventDefault();const n=bs[Math.max(0,Math.min(bs.length-1,k+(e.key==='ArrowRight'?1:-1)))];n.focus();n.scrollIntoView({block:'nearest',inline:'nearest'})}});
new MutationObserver(()=>{const c=$('terms').querySelector('[aria-current=true]');if(c&&!$('terms').dataset.done){$('terms').dataset.done=1;$('terms').scrollLeft=c.offsetLeft-$('terms').clientWidth/2+c.clientWidth/2}}).observe($('terms'),{attributes:true,subtree:true,attributeFilter:['aria-current']});
addEventListener('scroll',()=>document.body.classList.toggle('scrolled',scrollY>40),{passive:true});
function initScene(){
  const fb=()=>{document.body.classList.add('nogl')};
  try{const c=document.createElement('canvas');if(!(c.getContext('webgl')||c.getContext('experimental-webgl')))return fb()}catch(e){return fb()}
  const s=document.createElement('script');s.src='three.min.js';
  s.onload=()=>{if(!window.THREE)return fb();Body3D.init(window.THREE);Body3D.show(helper3D());if(!Hero.init(window.THREE))fb();else Hero.setView(curView)};
  s.onerror=fb;document.head.appendChild(s);
}
