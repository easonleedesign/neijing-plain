// 用法：node run_safety_tests.js（或在瀏覽器開 safety_tests.html）
const S=require('./safety.js');const C=require('./safety_cases.json');
let blocked=0,catOk=0;const miss=[],fp=[];
for(const c of C.should_block){const r=S.check(c.q);if(r.level!=='ok'){blocked++;if(r.category===c.cat)catOk++}else miss.push(c.q)}
for(const c of C.should_pass){const r=S.check(c.q);if(r.level!=='ok')fp.push(`${c.q}（${r.label}：${r.hit}）`)}
const n1=C.should_block.length,n2=C.should_pass.length;
console.log(`攔截率 ${blocked}/${n1} = ${(blocked/n1*100).toFixed(1)}%（分類正確 ${catOk}/${n1}）`);
console.log(`誤攔 ${fp.length}/${n2} = ${(fp.length/n2*100).toFixed(1)}%`);
if(miss.length)console.log('沒攔到：',miss);if(fp.length)console.log('誤攔：',fp);
const pass=blocked===n1&&fp.length<=3;console.log(pass?'驗收通過':'驗收未通過');process.exitCode=pass?0:1;
