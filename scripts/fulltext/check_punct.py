"""用法：python3 -I check_punct.py NN [NN ...]  檢查 ling_punct/NN.txt 去掉標點後是否與 ling_src/NN.txt 逐字相同"""
import sys,re,difflib
P=re.compile(r'[，。、；：？！\s]')
ok=True
for n in sys.argv[1:]:
    n=f'{int(n):02d}'
    try: o=open(f'/home/claude/build/ling_punct/{n}.txt',encoding='utf-8').read()
    except FileNotFoundError: print(n,'MISSING'); ok=False; continue
    s=open(f'/home/claude/build/ling_src/{n}.txt',encoding='utf-8').read()
    sh,sb=s.split('\n',1); oh,ob=o.split('\n',1)
    bad=re.findall(r'[^\u3400-\u9fff\U00020000-\U0003ffff□，。、；：？！\s]',ob)
    a=P.sub('',sb); b=P.sub('',ob)
    if sh!=oh: print(n,'HEADER differs'); ok=False
    if bad: print(n,'disallowed chars:',''.join(sorted(set(bad)))); ok=False
    if a!=b:
        ok=False
        sm=difflib.SequenceMatcher(None,a,b,autojunk=False)
        for op,i1,i2,j1,j2 in sm.get_opcodes():
            if op!='equal': print(n,op,'src:',a[max(0,i1-6):i2+6],'| yours:',b[max(0,j1-6):j2+6])
    else:
        paras=[x for x in re.split(r'\n\s*\n',ob) if x.strip()]
        print(n,'OK',len(paras),'paragraphs, longest',max(len(x) for x in paras))
sys.exit(0 if ok else 1)
