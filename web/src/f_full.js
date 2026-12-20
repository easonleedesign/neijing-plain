/* ===== 《黃帝內經》全文資料：只用來核對問答後端引用的原文，網站上沒有閱讀介面 =====
   資料：docs/data/neijing-full.json（漢籍リポジトリ轉錄，CC BY-SA 4.0）。只有後端引用到 117 段精選以外的原文時才下載。 */
const Full=(()=>{
  let data=null,loading=null,flat=[];
  function load(){
    if(data)return Promise.resolve(data);
    if(!loading)loading=fetch('data/neijing-full.json').then(r=>{if(!r.ok)throw new Error('load');return r.json()}).then(d=>{
      data=d;flat=[];d.books.forEach(b=>b.chapters.forEach(c=>c.paras.forEach(p=>flat.push({c,p}))));return d}).catch(e=>{loading=null;throw e});
    return loading;
  }
  return{load,get flat(){return flat}};
})();
