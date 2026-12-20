
/* ===== 畫面 ===== */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const WD='日一二三四五六';
let offsetDays=0,selSc=null;
function polar(cx,cy,r,deg){const a=deg*Math.PI/180;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]}
function arc(cx,cy,r1,r2,a1,a2){const[x1,y1]=polar(cx,cy,r2,a1),[x2,y2]=polar(cx,cy,r2,a2),[x3,y3]=polar(cx,cy,r1,a2),[x4,y4]=polar(cx,cy,r1,a1);const lg=a2-a1>180?1:0;return`M${x1} ${y1}A${r2} ${r2} 0 ${lg} 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 ${lg} 0 ${x4} ${y4}Z`}
const SCOL={春:'#5a8a5e',夏:'#c2513b',秋:'#a07a45',冬:'#3f6386'};
const f1=n=>Math.round(n*10)/10;

/* --- 節氣插畫：原創 SVG，依季節換景、依節氣加天氣 --- */
const PAPER={春:'#f0efe2',夏:'#f3eddb',秋:'#f3e8d6',冬:'#eceeea'};
const RAIN=['雨水','清明','穀雨','芒種'],SNOW=['小雪','大雪','小寒','大寒'],DEW=['白露','寒露'],FROST=['霜降','立冬','小寒','大寒','大雪','小雪'];
function drawArt(idx){
  const name=NAMES[idx],sea=SEASON[idx];let s=idx*7919+17;const rnd=()=>(s=(s*9301+49297)%233280)/233280;
  const W=600,H=440,ink='#25312e';let g='';
  const night=name==='冬至';
  g+=`<defs><linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAPER[sea]}" stop-opacity="0"/><stop offset=".5" stop-color="${PAPER[sea]}" stop-opacity=".95"/><stop offset="1" stop-color="${PAPER[sea]}" stop-opacity="0"/></linearGradient>
  <linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f9ea6"/><stop offset="1" stop-color="${PAPER[sea]}"/></linearGradient>
  <linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6f80"/><stop offset=".45" stop-color="#5f9c7a"/><stop offset="1" stop-color="#cdb07c"/></linearGradient>
  <linearGradient id="m3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#256a66"/><stop offset=".5" stop-color="#4f8f5f"/><stop offset="1" stop-color="#b98d55"/></linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="#e0533a"/><stop offset="1" stop-color="#c7361f"/></radialGradient></defs>`;
  g+=`<rect width="${W}" height="${H}" fill="${night?'#dcdfdc':PAPER[sea]}"/>`;
  // 日或月
  if(night)g+=`<circle cx="470" cy="92" r="36" fill="#fbf8ef" stroke="#b9b3a2" stroke-width="2"/><circle cx="484" cy="84" r="30" fill="#dcdfdc"/>`;
  else g+=`<circle cx="470" cy="92" r="${name==='夏至'?52:name==='大暑'||name==='小暑'?46:38}" fill="url(#sun)" opacity=".9"/>`;
  if(name==='驚蟄')g+=`<path d="M150 40 l-18 46 h16 l-14 44" fill="none" stroke="#c9a24a" stroke-width="3" opacity=".8"/>`;
  // 遠山、中山、近山
  const ridge=(base,amp,n,op,snowcap,gid)=>{let d=`M0 ${base}`,pts=[];const step=W/n;
    for(let i=0;i<=n;i++){const x=i*step,y=base-amp*(0.35+0.65*rnd());pts.push([x,y])}
    pts.forEach((p,i)=>{if(i===0){d=`M0 ${f1(p[1]+amp*.3)}`;return}const pv=pts[i-1];const cx=(pv[0]+p[0])/2;d+=` Q${f1(pv[0]+step*.25)} ${f1(pv[1]-8)} ${f1(cx)} ${f1((pv[1]+p[1])/2+amp*.18)} T${f1(p[0])} ${f1(p[1])}`});
    let out=`<path d="${d} L${W} ${H} L0 ${H}Z" fill="url(#${gid})" opacity="${op}"/><path d="${d}" fill="none" stroke="${ink}" stroke-width="1.4" opacity=".55"/>`;
    if(snowcap)out+=`<path d="${d}" fill="none" stroke="#ffffff" stroke-width="5" opacity=".75"/>`;
    return out};
  const cap=FROST.includes(name);
  g+=ridge(250,130,5,.6,cap,'m1')+`<rect y="230" width="${W}" height="60" fill="url(#mist)"/>`;
  g+=ridge(305,90,6,.85,cap&&SNOW.includes(name),'m2')+`<rect y="290" width="${W}" height="50" fill="url(#mist)"/>`;
  g+=ridge(360,55,7,.95,false,'m3');
  // 水面
  g+=`<rect y="385" width="${W}" height="55" fill="${PAPER[sea]}"/>`;
  for(let i=0;i<7;i++){const y=395+i*7,x=40+rnd()*420;g+=`<path d="M${f1(x)} ${y} h${f1(40+rnd()*90)}" stroke="${ink}" stroke-width="1" opacity=".25"/>`}
  // 季節前景
  if(sea==='春'){
    for(let i=0;i<9;i++){const x0=10+i*16,len=150+rnd()*110,sw=30+rnd()*30;let d=`M${x0} 0 C${x0+sw} ${len*.3} ${x0+sw*.6} ${len*.7} ${x0+sw*.4} ${len}`;
      g+=`<path d="${d}" fill="none" stroke="#5d7f43" stroke-width="1.4"/>`;
      for(let t=.15;t<1;t+=.11){const yy=len*t,xx=x0+sw*(t<.5?t*1.6:1-(t-.5)*1.2)*.9;g+=`<ellipse cx="${f1(xx)}" cy="${f1(yy)}" rx="2.2" ry="6" fill="#7aa35a" transform="rotate(${f1(20+rnd()*30)} ${f1(xx)} ${f1(yy)})"/>`}}
    [[300,70],[340,96]].forEach(([x,y])=>g+=`<path d="M${x} ${y} q9 -7 18 0 q9 -7 18 0" fill="none" stroke="${ink}" stroke-width="2.2"/>`);
  }else if(sea==='夏'){
    [[90,404,60],[200,414,44],[330,402,56],[450,416,40]].forEach(([x,y,r])=>g+=`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.24}" fill="#4f7d43" opacity=".85"/><path d="M${x} ${y} l${r*.6} ${-r*.08}" stroke="#2e5228" stroke-width="1"/>`);
    [[160,330],[390,345]].forEach(([x,y])=>{g+=`<path d="M${x} ${y+12} Q${x+6} ${y+50} ${x-2} 400" stroke="#4f7d43" stroke-width="2.5" fill="none"/>`;
      for(let k=-2;k<=2;k++)g+=`<ellipse cx="${x}" cy="${y}" rx="7" ry="20" fill="#e8909c" stroke="#c45c6d" stroke-width="1" transform="rotate(${k*24} ${x} ${y+14})"/>`;
      g+=`<circle cx="${x}" cy="${y+12}" r="5" fill="#e3c25a"/>`});
  }else if(sea==='秋'){
    for(let i=0;i<5;i++){const x=250+i*22,y=70+Math.abs(i-2)*14;g+=`<path d="M${x} ${y} l7 6 l7 -6" fill="none" stroke="${ink}" stroke-width="2"/>`}
    g+=`<path d="M600 30 C520 60 470 70 400 120 M520 58 C500 90 490 110 470 140" fill="none" stroke="#4a3a2e" stroke-width="4" stroke-linecap="round"/>`;
    const leaf=(x,y,c,cls)=>{let d='';for(let k=0;k<5;k++){const[a,b]=polar(x,y,9,k*72-90),[c2,d2]=polar(x,y,4,k*72-54);d+=(k?'L':'M')+f1(a)+' '+f1(b)+'L'+f1(c2)+' '+f1(d2)}return`<path class="${cls}" d="${d}Z" fill="${c}"/>`};
    for(let i=0;i<14;i++)g+=leaf(400+rnd()*190,60+rnd()*90,rnd()>.5?'#c8553d':'#d9893a','');
    for(let i=0;i<6;i++)g+=leaf(80+rnd()*440,150+rnd()*180,'#c8553d','fall');
    const cx=70,cy=372;for(let k=0;k<16;k++){const[a,b]=polar(cx,cy,16,k*22.5);g+=`<line x1="${cx}" y1="${cy}" x2="${f1(a)}" y2="${f1(b)}" stroke="#d9a12e" stroke-width="3" stroke-linecap="round"/>`}
    g+=`<circle cx="${cx}" cy="${cy}" r="5" fill="#a86a1f"/>`;
  }else{
    g+=`<path d="M0 420 L60 360 L95 340 L150 300 M60 360 L70 300 L60 260 M95 340 L140 345 L180 330 M150 300 L170 250" fill="none" stroke="#3a2e2a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    [[70,300],[60,262],[140,345],[180,330],[170,252],[150,300],[95,340],[118,320]].forEach(([x,y])=>{for(let k=0;k<5;k++){const[a,b]=polar(x,y,6,k*72);g+=`<circle cx="${f1(a)}" cy="${f1(b)}" r="4.6" fill="#d4442e"/>`}g+=`<circle cx="${x}" cy="${y}" r="2.2" fill="#f0c94a"/>`});
  }
  if(RAIN.includes(name))for(let i=0;i<70;i++){const x=rnd()*W,y=rnd()*360;g+=`<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x-6)}" y2="${f1(y+18)}" stroke="#5b6b72" stroke-width="1" opacity=".35"/>`}
  if(SNOW.includes(name))for(let i=0;i<80;i++){g+=`<circle class="${i%3?'':'fall'}" cx="${f1(rnd()*W)}" cy="${f1(rnd()*380)}" r="${f1(1.2+rnd()*2.4)}" fill="#ffffff" stroke="#b9c2c4" stroke-width=".5"/>`}
  if(DEW.includes(name))for(let i=0;i<9;i++){const x=40+rnd()*520,y=340+rnd()*30;g+=`<path d="M${f1(x)} ${f1(y)} q4 6 0 9 q-4 -3 0 -9z" fill="#cfe3ea" stroke="#7fa3b0" stroke-width=".8"/>`}
  // 印章
  g+=`<g transform="translate(526 292)"><rect width="54" height="104" rx="6" fill="#c0392b"/><rect x="4" y="4" width="46" height="96" rx="4" fill="none" stroke="#f4e9d8" stroke-width="1.5"/>
  <text x="27" y="38" text-anchor="middle" font-size="34" font-weight="800" fill="#f8efe0" style="font-family:var(--serif)">${name[0]}</text><text x="27" y="84" text-anchor="middle" font-size="34" font-weight="800" fill="#f8efe0" style="font-family:var(--serif)">${name[1]}</text></g>`;
  $('art').innerHTML=g;if(document.body.classList.contains('nogl'))$('fallback').innerHTML=g;$('art').setAttribute('aria-label',`${name}節氣插畫：${sea}季山水`);
}
const artNone=()=>{$('art').innerHTML=`<rect width="600" height="440" fill="#eceeea"/><text x="300" y="225" text-anchor="middle" font-size="22" fill="#5a6662">這一天的節氣資料尚未匯入</text>`};

/* --- 天時盤 --- */
function drawDial(info,scI){
  const C=200;let h='';
  NAMES.forEach((n,i)=>{const a=(i-11)*15-90-7.5;const on=info&&info.cur.idx===i;
    h+=`<path d="${arc(C,C,150,196,a+.6,a+14.4)}" fill="${on?'#b8392a':SCOL[SEASON[i]]}" opacity="${on?1:.62}"/>`;
    const[x,y]=polar(C,C,173,a+7.5);h+=`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="12" fill="#fff" font-weight="${on?700:400}">${n}</text>`});
  SHICHEN.forEach((s,k)=>{const a=(k-6)*30-90-15;const on=k===scI,sel=k===selSc;
    h+=`<path class="seg" data-k="${k}" tabindex="0" role="button" aria-label="${s[0]}時 ${s[1]}點 ${s[2]}" d="${arc(C,C,98,144,a+.8,a+29.2)}" fill="${on?'#b48a3c':'var(--paper2)'}" stroke="${sel?'var(--seal)':'var(--line)'}" stroke-width="2"/>`;
    const[x,y]=polar(C,C,121,a+15);h+=`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="17" fill="${on?'#fff':'var(--ink)'}" font-weight="700" pointer-events="none">${s[0]}</text>`});
  if(info&&info.nxt){const a=(info.cur.idx+info.frac-11)*15-90-7.5;const[x,y]=polar(C,C,198,a);h+=`<circle cx="${x}" cy="${y}" r="5" fill="var(--paper)" stroke="#b8392a" stroke-width="2"/>`}
  h+=`<circle cx="${C}" cy="${C}" r="92" fill="var(--paper2)"/>`;
  h+=`<text x="${C}" y="${C-12}" text-anchor="middle" font-size="40" font-weight="900" fill="var(--ink)">${info?info.cur.name:'—'}</text>`;
  h+=`<text x="${C}" y="${C+26}" text-anchor="middle" font-size="15" fill="var(--soft)">${info?'第 '+info.day+' 天':'尚未匯入'}</text>`;
  h+=`<text x="${C}" y="${C+48}" text-anchor="middle" font-size="12" fill="var(--soft)">外圈節氣・內圈時辰</text>`;
  $('dial').innerHTML=h;
}
function showSc(k){const s=SHICHEN[k];$('scDetail').innerHTML=`<h3>${s[0]}時（${s[1]} 點）・${esc(s[2])}</h3><p style="margin:0"><span class="tag">傳統觀點</span>${esc(s[3])}</p>`}

let lastArt=-2;
function renderToday(){
  const ms=Date.now()+offsetDays*864e5,t=tpe(ms),info=termAt(ms),scI=shichenIdx(t.h);
  $('dateLine').textContent=`${t.y} 年 ${t.m} 月 ${t.d} 日（週${WD[t.wd]}）台灣時間`+(offsetDays?'・預覽':'');
  if(info){
    const c=info.cur,sea=SEASON[c.idx],D=SEASON_DO[sea],F=FOODS[c.idx];onTerm(c.idx,info);
    if(lastArt!==c.idx){drawArt(c.idx);lastArt=c.idx}
    $('termName').textContent=c.name;
    $('dayCount').textContent=`${c.name}第 ${info.day} 天・始於 ${c.m} 月 ${c.d} 日 ${pad(c.h)}:${pad(c.mi)}`;
    $('todo').innerHTML=`<li><b>起居</b><span>${esc(D.live)}</span></li>
      <li><b>飲食</b><span><span class="foods">${F[0].map(x=>`<span class="food">${esc(x)}</span>`).join('')}</span>${esc(F[1])}</span></li>
      <li><b>心情</b><span>${esc(D.mind)}</span></li>
      <li><b>提醒</b><span>${esc(ADVICE[c.idx])}</span></li>`;
    $('todo').insertAdjacentHTML('afterend','');
    const ids=SEASON_Q[sea];const ps=ids.map(id=>PASSAGES.find(p=>p.id===id));
    $('whyTitle').textContent=D.title;
    $('todayQuote').innerHTML=ps.map(p=>`<span data-qid="${p.id}">${esc(p.t)}</span>`).join('……');
    $('todayCite').textContent=`《${ps[0].c}》：${ps.map(p=>p.p).join('')}`;
    $('whyText').textContent=D.why+' 當令食材依台灣產季整理；進補請溫和適量，體質容易上火、血壓血糖偏高、懷孕或正在用藥的人，進補前先問中醫師。';
    if(info.nxt){const n=info.nxt;$('nextTerm').textContent=n.name;$('nextWhen').textContent=`${n.m} 月 ${n.d} 日 ${pad(n.h)}:${pad(n.mi)}・${info.left===0?'今天交節':'還有 '+info.left+' 天'}`}
    else{$('nextTerm').textContent='—';$('nextWhen').textContent='下一年資料尚未匯入'}
  }else{
    if(lastArt!==-1){artNone();lastArt=-1}
    $('termName').textContent='尚未匯入';$('dayCount').textContent='這一天的節氣資料尚未匯入（目前涵蓋 2026–2027 年）';
    $('todo').innerHTML='<li><b>說明</b><span>等官方資料表公布後再匯入，不由程式推算。</span></li>';
    $('todayQuote').textContent='';$('todayCite').textContent='';$('whyText').textContent='';
    $('nextTerm').textContent='—';$('nextWhen').textContent='';
  }
  const s=SHICHEN[scI];$('scName').textContent=`${s[0]}時・${s[2]}`;$('scInfo').textContent=`${s[1]} 點・${s[3]}`;
  drawDial(info,scI);showSc(selSc??scI);
  $('todayBtn').disabled=!offsetDays;$('todayBtn').title=offsetDays?'回到今天':'已經是今天';
  $('scTable').tBodies[0].innerHTML=SHICHEN.map((r,k)=>`<tr class="${k===scI?'hl':''}"><td><b>${r[0]}時</b>${k===scI?'<span class="now">此刻</span>':''}</td><td>${r[1]} 點</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('');
  verifyQuotes();
}
const scShown=()=>FX.reveal($('scDetail'),{mode:'peek',focus:false,msg:$('scDetail').querySelector('h3,b')?.textContent||''});
$('dial').addEventListener('click',e=>{const g=e.target.closest('.seg');if(g){selSc=+g.dataset.k;renderToday();scShown()}});
$('dial').addEventListener('keydown',e=>{const g=e.target.closest('.seg');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selSc=+g.dataset.k;renderToday();scShown();$('dial').querySelector(`.seg[data-k="${selSc}"]`)?.focus()}});
// 換日：主卡亮一下，並念出換到哪一天
const dayShown=()=>{FX.flash(document.querySelector('.herocard'));FX.say(`${$('dateLine').textContent.replace('台灣時間','')}，${$('dayCount').textContent.split('・')[0]}`)};
$('prevDay').onclick=()=>{offsetDays--;renderToday();dayShown()};
$('nextDay').onclick=()=>{offsetDays++;renderToday();dayShown()};
$('todayBtn').onclick=()=>{offsetDays=0;selSc=null;renderToday();dayShown()};

/* --- 身體狀態 → 陰陽五行 --- */
let stSel=0,wxSel=4;
$('stChips').innerHTML=STATES.map((s,i)=>`<button class="chip" type="button" data-i="${i}" aria-pressed="false">${esc(s.label)}</button>`).join('');
function renderState(){
  const s=STATES[stSel];
  $('stChips').querySelectorAll('.chip').forEach((b,i)=>b.setAttribute('aria-pressed',i===stSel));
  const els=s.el.map(i=>`<span class="dot" style="background:var(${WX[i].v})"></span>${WX[i].k}`).join('　');
  $('stOut').innerHTML=`<h3>${esc(s.label)}</h3>
  <div class="meter" aria-label="寒熱傾向示意"><span>偏寒</span><div class="bar"><i style="left:${s.heat}%"></i></div><span>偏熱</span></div>
  <div class="rows">
    <div class="row"><b>傳統常見說法</b><span>${esc(s.type)}（不是體質診斷）</span></div>
    <div class="row"><b>相關臟腑</b><span>${esc(s.organs)}・五行屬 ${els}</span></div>
    <div class="row"><b>常見原因</b><span><span class="tag">中醫觀點</span>${esc(s.why)}</span></div>
    <div class="row"><b>可以這樣做</b><ul>${s.tips.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
  </div>
  <div class="alert"><b>這些情況請就醫：</b>${esc(s.doctor)} 以上只是傳統養生觀點，不是診斷；不舒服持續或加重，請找醫師。</div>`;
  wxSel=s.el[0];drawWx();
}
$('stChips').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b){stSel=+b.dataset.i;renderState();FX.reveal($('stOut'),{mode:'peek',focus:false,msg:STATES[stSel].label})}});

function drawWx(){
  const C=200,R=140,ang=[198,-90,-18,54,126];const P=ang.map(a=>polar(C,C,R,a));
  const line=(i,j,cls)=>{const[x1,y1]=P[i],[x2,y2]=P[j];const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),r=38;
    const on=cls.includes(' on');return`<line class="${cls}" x1="${f1(x1+dx/L*r)}" y1="${f1(y1+dy/L*r)}" x2="${f1(x2-dx/L*(r+3))}" y2="${f1(y2-dy/L*(r+3))}" marker-end="url(#${on?'ahOn':'ah'})"/>`};
  const mk=(id,c)=>`<marker id="${id}" viewBox="0 0 12 12" refX="10.5" refY="6" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto"><path d="M1.5 2.2L10.5 6L1.5 9.8" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>`;
  let h=`<defs>${mk('ah','var(--soft)')}${mk('ahOn','var(--accent)')}</defs>`;
  for(let i=0;i<5;i++)h+=line(i,(i+1)%5,'gen'+(wxSel===i||wxSel===(i+1)%5?' on':''));
  for(let i=0;i<5;i++)h+=line(i,(i+2)%5,'ctl'+(wxSel===i||wxSel===(i+2)%5?' on':''));
  WX.forEach((w,i)=>{const[x,y]=P[i];h+=`<g class="node" data-i="${i}" tabindex="0" role="button" aria-label="${w.k}"><circle cx="${f1(x)}" cy="${f1(y)}" r="${wxSel===i?38:32}" fill="var(${w.v})"/><text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" dominant-baseline="central" font-size="${wxSel===i?30:26}" fill="#fff" font-weight="800" style="font-family:var(--serif)">${w.k}</text></g>`});
  $('wx').innerHTML=h;
  const w=WX[wxSel],k=n=>WX[(wxSel+n+5)%5].k;
  $('wxDetail').innerHTML=`<h3><span class="dot" style="background:var(${w.v})"></span>${w.k}：${WXNOTE[w.k]}</h3>
  <p style="margin:.3em 0"><b>${w.k}生${k(1)}</b>：${w.k}支持${k(1)}。</p>
  <p style="margin:.3em 0"><b>${k(-1)}生${w.k}</b>：${w.k}得到${k(-1)}的支持。</p>
  <p style="margin:.3em 0"><b>${w.k}剋${k(2)}</b>：${w.k}制衡${k(2)}，避免它過頭。</p>
  <p style="margin:.3em 0"><b>${k(-2)}剋${w.k}</b>：${w.k}受到${k(-2)}的制衡。</p>
  <p style="margin:.8em 0 0;color:var(--soft)">對應：${w.zang}、${w.fu}、${w.season}、${w.taste}味、${w.emo}</p>
  ${w.k==='木'?`<p class="quote" style="margin-top:14px;font-size:17px" data-qid="p15">${esc(PASSAGES[14].t)}</p><p class="cite">《素問・陰陽應象大論》</p>`:''}`;
  $('wxTable').tBodies[0].innerHTML=WX.map((r,i)=>`<tr class="${i===wxSel?'hl':''}"><td><span class="dot" style="background:var(${r.v})"></span><b>${r.k}</b></td><td>${r.zang}</td><td>${r.fu}</td><td>${r.season}</td><td>${r.dir}</td><td>${r.taste}</td><td>${r.color}</td><td>${r.emo}</td><td>${r.sense}</td><td>${r.body}</td><td>${r.clim}</td></tr>`).join('');
  verifyQuotes();
}
$('wx').addEventListener('click',e=>{const g=e.target.closest('.node');if(g){wxSel=+g.dataset.i;drawWx();FX.reveal($('wxDetail'),{mode:'peek',focus:false,msg:$('wxDetail').querySelector('h3')?.textContent||''})}});
$('wx').addEventListener('keydown',e=>{const g=e.target.closest('.node');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();wxSel=+g.dataset.i;drawWx();$('wx').querySelector(`.node[data-i="${wxSel}"]`)?.focus()}});

/* --- 哪裡不舒服 → 穴位 --- */
let aSel=0;
const REGIONS=[['head','<circle cx="100" cy="36" r="27"/>'],['eyes','<rect x="82" y="24" width="36" height="14" rx="7"/>'],['neck','<rect x="58" y="60" width="84" height="30" rx="12"/>'],
 ['arm','<path d="M40 90 L66 92 L60 250 L22 250Z"/><path d="M134 92 L160 90 L178 250 L142 250Z"/>'],['stomach','<rect x="68" y="118" width="64" height="52" rx="10"/>'],
 ['back','<rect x="66" y="172" width="68" height="24" rx="8"/>'],['legs','<path d="M64 200 L100 200 L96 430 L56 430Z"/><path d="M100 200 L136 200 L144 430 L104 430Z"/>']];
$('areaChips').innerHTML=AREAS.map((a,i)=>`<button class="chip" type="button" data-i="${i}" aria-pressed="false">${esc(a.label)}</button>`).join('');
function renderArea(){
  const A=AREAS[aSel];
  $('areaChips').querySelectorAll('.chip').forEach((b,i)=>b.setAttribute('aria-pressed',i===aSel));
  let b=`<g fill="none" stroke="var(--soft)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="100" cy="36" r="24"/><path d="M90 60v12M110 60v12"/>
  <path d="M62 78q38-10 76 0l6 110q-44 14-88 0z"/>
  <path d="M62 80q-18 20-20 70l-6 80M138 80q18 20 20 70l6 50"/>
  <path d="M68 192l-4 110 8 100M132 192l4 110-8 100M100 196v24"/>
  <path d="M60 402h24M116 402h24"/></g>`;
  b+=REGIONS.map(([id,shape])=>`<g class="area${id===A.id?' sel':''}" data-a="${id}" role="button" tabindex="0" aria-label="${esc(AREAS.find(x=>x.id===id).label)}">${shape}</g>`).join('');
  b+=A.pts.map(n=>{const p=PT[n];const right=p.x>=100;return`<g pointer-events="none"><circle cx="${p.x}" cy="${p.y}" r="7" fill="#d4442e" stroke="#fff" stroke-width="2"/><text x="${p.x+(right?11:-11)}" y="${p.y}" text-anchor="${right?'start':'end'}" dominant-baseline="central" font-size="12" font-weight="700" fill="var(--ink)">${n}${p.side?'（'+p.side+'）':''}</text></g>`}).join('');
  $('bodySvg').innerHTML=b;
  $('areaWhy').innerHTML=`<h3>${esc(A.label)}：可以按這 ${A.pts.length} 個穴位</h3><p style="margin:0 0 16px"><span class="tag">傳統觀點</span>${esc(A.why)}</p>`;
  $('points').innerHTML=A.pts.map(n=>{const p=PT[n];return`<article class="card point"><h3>${n}</h3><div class="code">${p.code}・${esc(p.m)}${p.side?'・'+p.side:''}</div>
   <p><b>位置</b>　${esc(p.loc)}</p><p><b>按法</b>　${esc(p.how)}每次 1 到 3 分鐘，以微痠不痛為度。</p><p><b>為什麼</b>　${esc(p.why)}</p><p><b>注意</b>　${esc(p.note)}</p><button class="btn" type="button" data-find="${n}">3D 看怎麼找</button></article>`}).join('');
}
$('areaChips').addEventListener('click',e=>{const c=e.target.closest('[data-i]');if(c){aSel=+c.dataset.i;renderArea()}});
const pickArea=id=>{const i=AREAS.findIndex(a=>a.id===id);if(i>=0){aSel=i;renderArea();$('areaWhy').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}};
$('bodySvg').addEventListener('click',e=>{const g=e.target.closest('.area');if(g)pickArea(g.dataset.a)});
$('bodySvg').addEventListener('keydown',e=>{const g=e.target.closest('.area');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pickArea(g.dataset.a)}});

const FILTERS=[['全部',()=>true],['手經',m=>m[1]==='手'],['足經',m=>m[1]==='足'],['陰經',m=>m[2]==='陰'],['陽經',m=>m[2]==='陽']];
let mF=0;
function drawMer(){
  const nowSc=SHICHEN[shichenIdx(tpe(Date.now()).h)][0];
  $('mFilter').innerHTML=FILTERS.map((f,i)=>`<button class="chip" data-f="${i}" aria-pressed="${i===mF}">${f[0]}</button>`).join('');
  $('mTable').tBodies[0].innerHTML=MER.filter(FILTERS[mF][1]).map(m=>`<tr class="${m[4]===nowSc?'hl':''}"><td><b>${m[0]}</b>${m[4]===nowSc?'<span class="now">此刻當令</span>':''}</td><td>${m[1]}</td><td>${m[2]}</td><td>${m[3]}</td><td>${m[4]}時（${SHICHEN.find(s=>s[0]===m[4])[1]} 點）</td></tr>`).join('');
}
$('mFilter').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){mF=+b.dataset.f;drawMer();FX.flash($('mTable'));FX.say(`${FILTERS[mF][0]}：${$('mTable').tBodies[0].rows.length} 條經脈`)}});

/* --- 雲帶 --- */
function drawClouds(){document.querySelectorAll('svg.cloud').forEach((el,k)=>{let s2=k*131+7;const r=()=>(s2=(s2*9301+49297)%233280)/233280;let h='';
  for(let i=0;i<9;i++){const x=r()*1200,y=30+r()*30,rx=120+r()*220,ry=14+r()*16;h+=`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="var(--soft)" opacity="${f1(.08+r()*.1)}" filter="url(#cloudf)"/>`}
  el.innerHTML=h})}
drawClouds();
