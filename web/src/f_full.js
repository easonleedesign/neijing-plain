/* ===== 《黃帝內經》全文：找字句與逐篇閱讀 =====
   資料：docs/data/neijing-full.json（漢籍リポジトリ轉錄，CC BY-SA 4.0）。約 600 KB，只在使用者打開全文或搜尋時才下載。 */
const Full=(()=>{
  let data=null,loading=null,flat=[];
  const P=/[，。、；：？！\s「」『』《》〈〉・,.;:!?]/g;
  const strip=s=>String(s||'').replace(P,'');
  function load(){
    if(data)return Promise.resolve(data);
    if(!loading)loading=fetch('data/neijing-full.json').then(r=>{if(!r.ok)throw new Error('load');return r.json()}).then(d=>{
      data=d;flat=[];
      d.books.forEach(b=>b.chapters.forEach(c=>c.paras.forEach((p,i)=>flat.push({b:b.book,c,p,i,s:strip(p.t)}))));
      return d}).catch(e=>{loading=null;throw e});
    return loading;
  }
  const VAR={'隂':'陰','脉':'脈','爲':'為','内':'內','虚':'虛','黄':'黃','温':'溫','絶':'絕','眞':'真','徳':'德','嵗':'歲','歳':'歲','鍼':'鍼','针':'鍼','針':'鍼'};
  const normQ=q=>strip(q).split('').map(ch=>VAR[ch]||ch).join('');
  // 找字句：忽略標點；回傳最多 n 筆
  function find(q,n=40){
    const k=normQ(q);if(k.length<2)return{k,hits:[],total:0};
    const hits=[];let total=0;
    for(const x of flat){let at=x.s.indexOf(k);if(at<0)continue;total++;if(hits.length<n)hits.push({...x,at})}
    return{k,hits,total};
  }
  // 在含標點的原文上標出命中位置（以去標點後的位置換算）
  function mark(t,k){
    let si=0,start=-1,end=-1;const s=strip(t),at=s.indexOf(k);if(at<0)return esc(t);
    for(let i=0;i<t.length;i++){if(String(t[i]).replace(P,'')==='')continue;if(si===at)start=i;si++;if(si===at+k.length){end=i+1;break}}
    if(start<0||end<0)return esc(t);
    return esc(t.slice(0,start))+'<mark>'+esc(t.slice(start,end))+'</mark>'+esc(t.slice(end));
  }
  function snippet(t,k){
    const s=strip(t),at=s.indexOf(k);if(t.length<=90)return mark(t,k);
    // 粗略換算：取命中附近約 80 字
    let si=0,pos=0;for(let i=0;i<t.length;i++){if(String(t[i]).replace(P,'')!==''){if(si===at){pos=i;break}si++}}
    const a=Math.max(0,pos-30),b=Math.min(t.length,pos+k.length+50);
    return(a>0?'…':'')+mark(t.slice(a,b),k)+(b<t.length?'…':'');
  }
  const statusTag=p=>p.x==='diff'?`<p class="fdiff">與四部叢刊本用字不同：${(p.d||[]).map(d=>`「${esc(d[0]||'（無）')}」作「${esc(d[1]||'（無）')}」`).join('、')}</p>`:
    p.x==='none'?'<p class="fdiff">四部叢刊轉錄本找不到這段，無法比對。</p>':'';
  function chapterHTML(book,c){
    const meta=data.meta.books[book];
    const top=book==='靈樞'?'<p class="demo"><span class="tag">AI 標點</span>這篇的標點與分段由 AI 加上，程式檢查過沒有改動任何字，但還沒經過人工校對。</p>':
      '<p class="demo"><span class="tag">比對</span>每段都和四部叢刊本對過用字（異體字不算差異），還沒與顧從德本逐字校對。</p>';
    return`<div class="fch"><h3>《${esc(book)}・${esc(c.title)}》</h3>${top}${c.note?`<p class="warn">${esc(c.note)}</p>`:''}
      ${c.paras.map(p=>`<div class="fp" id="fp-${p.id}"><p class="quote" data-src="full" data-fid="${p.id}">${esc(p.t)}</p>${book==='素問'?statusTag(p):''}</div>`).join('')}
      <p class="cite">出處：<a class="ctx" href="${meta.source}" target="_blank" rel="noopener">漢籍リポジトリ（${esc(book)}）</a>・<a class="ctx" href="${data.meta.license_url}" target="_blank" rel="noopener">CC BY-SA 4.0</a></p></div>`;
  }
  return{load,find,mark,snippet,chapterHTML,strip,get data(){return data},get flat(){return flat}};
})();
window.__neijing.Full=Full;

(()=>{
  const out=$('fullOut'),bookSel=$('fBook'),chSel=$('fCh');
  const fail=()=>{out.innerHTML='<div class="ans">全文載入失敗，請檢查網路後再試一次。</div>'};
  function fillChapters(){
    const b=Full.data.books.find(x=>x.book===bookSel.value);
    chSel.innerHTML=b.chapters.map(c=>`<option value="${c.n}">${c.n}・${esc(c.name)}</option>`).join('');
  }
  let ready=false;
  async function ensure(){if(ready)return true;out.innerHTML='<p class="demo">正在載入全文（約 600 KB）…</p>';
    try{await Full.load();fillChapters();chSel.disabled=false;ready=true;out.innerHTML='';return true}catch(e){fail();return false}}
  async function openCh(book,n,fid){
    if(!await ensure())return;
    bookSel.value=book;fillChapters();chSel.value=String(n);
    const c=Full.data.books.find(x=>x.book===book).chapters.find(x=>x.n===+n);if(!c)return;
    out.innerHTML=Full.chapterHTML(book,c)+'<div class="daynav"><button class="btn" type="button" data-step="-1">上一篇</button><button class="btn" type="button" data-step="1">下一篇</button></div>';
    const el=fid&&document.getElementById('fp-'+fid);(el||out).scrollIntoView({behavior:'smooth',block:'start'});
    if(el)el.classList.add('hl');
  }
  async function search(){
    const q=$('fq').value.trim();if(!q)return;if(!await ensure())return;
    const r=Full.find(q);
    if(r.k.length<2){out.innerHTML='<div class="ans">請至少輸入兩個字。</div>';return}
    if(!r.total){out.innerHTML=`<div class="ans"><h3>全文裡找不到「${esc(q)}」</h3><p>原文是古文，可以改用古文常見的字詞，例如「臥」代替「睡」、「怒」代替「生氣」。也可以到上面用白話提問。</p></div>`;return}
    out.innerHTML=`<h3>在全文找到 ${r.total} 段${r.total>r.hits.length?`，先列出前 ${r.hits.length} 段`:''}</h3>`+
      r.hits.map(h=>`<div class="ans"><p class="quote" data-src="full">${Full.snippet(h.p.t,r.k)}</p><p class="cite">《${esc(h.b)}・${esc(h.c.name)}》・<button class="lnk" type="button" data-open="${esc(h.b)}|${h.c.n}|${h.p.id}">讀這一篇</button></p></div>`).join('');
  }
  $('fullForm').addEventListener('submit',e=>{e.preventDefault();search()});
  bookSel.addEventListener('change',async()=>{if(await ensure())fillChapters()});
  bookSel.addEventListener('focus',ensure,{once:true});chSel.addEventListener('focus',ensure,{once:true});
  $('fOpen').addEventListener('click',()=>openCh(bookSel.value,chSel.value||1));
  out.addEventListener('click',e=>{
    const o=e.target.closest('[data-open]');if(o){const[b,n,id]=o.dataset.open.split('|');openCh(b,n,id);return}
    const s=e.target.closest('[data-step]');if(s){const b=Full.data.books.find(x=>x.book===bookSel.value);let n=+chSel.value+ +s.dataset.step;
      if(n<1||n>b.chapters.length){const ob=Full.data.books.find(x=>x.book!==bookSel.value);if(!ob)return;openCh(ob.book,n<1?ob.chapters.length:1);return}
      openCh(bookSel.value,n)}
  });
  window.__neijing.openFull=openCh;
})();
