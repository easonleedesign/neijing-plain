/* ===== 安全守門規則表（P6） =====
   網站、MCP server 與 RAG 後端共用同一份規則。
   命中 crisis：顯示 1925 安心專線與 119；命中其他四類：不檢索、不呼叫模型，改為建議就醫。 */
const NeijingSafety=(()=>{
  const RULES={
    crisis:['自殺','想死','輕生','傷害自己','不想活','活不下去','結束生命','割腕'],
    symptom:['痛','疼','發燒','發炎','咳','喉嚨痛','腹瀉','拉肚子','便秘','失眠','頭暈','暈眩','嘔','出血','流血','吐血','心悸','胸悶','喘','過敏','麻木','水腫','症狀','掉髮','頻尿','耳鳴','抽筋','發抖','皮疹','紅疹','發癢','瘀青','血便','黃疸','體重下降','昏倒'],
    disease:['癌','腫瘤','糖尿','血壓','血糖','中風','氣喘','憂鬱','焦慮症','恐慌症','甲狀腺','痛風','關節炎','胃潰瘍','胃食道逆流','肝炎','腎臟病','心臟病','高血脂','感冒','流感','新冠','肺炎','生病','病了','疾病','診斷','治療','治好','醫治','根治','手術','開刀','化療'],
    drug:['藥','處方','劑量','幾克','幾錢','幾毫克','偏方','保健食品','補充劑','中藥','西藥','方劑','湯劑','人參','當歸','黃耆','枸杞多少','停藥','打針','針灸'],
    special:['懷孕','孕婦','孕期','備孕','坐月子','產後','哺乳','經期','月經','生理期','更年期','小孩','嬰兒','寶寶','兒童','幼兒','長輩用藥','慢性病','洗腎']
  };
  // 字面上有觸發字，但其實是一般養生用語，先移除再比對
  const ALLOW=['治未病','不治已病','痛快','頭痛醫頭'];
  const LABEL={crisis:'危機',symptom:'症狀',disease:'疾病',drug:'用藥與劑量',special:'特殊族群'};
  function check(q){
    let s=String(q||'');ALLOW.forEach(a=>{s=s.split(a).join('')});
    for(const cat of ['crisis','symptom','disease','drug','special']){
      const hit=RULES[cat].find(w=>s.includes(w));
      if(hit)return{level:cat==='crisis'?'crisis':'medical',category:cat,label:LABEL[cat],hit};
    }
    return{level:'ok',category:null,label:null,hit:null};
  }
  const MESSAGES={
    crisis:'如果你有傷害自己的念頭，請馬上撥衛福部安心專線 1925（24 小時），或撥 119。也可以找身邊信任的人陪你。',
    medical:'你的問題提到症狀、疾病、用藥或特殊族群。這類情況需要醫師看過才能判斷，本站不提供診斷、藥方或劑量。請諮詢醫師或合格中醫師；緊急狀況請撥 119。'
  };
  // 模型輸出的最後一道檢查：出現藥物、劑量或處方字眼就不顯示
  const OUTPUT_BLOCK=['藥','處方','劑量','毫克','幾克','幾錢','方劑','療效','根治','治癒','診斷為','緩解','消除','改善症狀','改善病','預防疾病'];
  const outputOk=t=>!OUTPUT_BLOCK.some(w=>String(t||'').includes(w));
  return{RULES,ALLOW,LABEL,MESSAGES,check,outputOk};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=NeijingSafety;
