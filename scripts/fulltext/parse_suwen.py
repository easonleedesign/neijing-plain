import re,glob,json,os,sys
d=sys.argv[1]; out=sys.argv[2]
CN='零一二三四五六七八九'
chs=[]
for f in sorted(glob.glob(d+'/KR3e0001_0[0-9][0-9].txt')):
    n=int(f[-7:-4])
    if n==0: continue
    t=open(f,encoding='utf-8').read()
    m=re.search(r'^\*\* (\d+) (.+)$',t,re.M); title=m.group(2).strip()
    lines=[]
    for l in t.split('\n'):
        if l.startswith('#') or l.startswith('** '): continue
        l=re.sub(r'<pb:[^>]*>','',l).replace('¶','').strip()
        lines.append(l)
    body='\n'.join(lines)
    # paragraphs: blank line separated blocks
    blocks=[re.sub(r'\s+','',b) for b in re.split(r'\n\s*\n',body)]
    blocks=[b for b in blocks if b]
    paras=[];
    for b in blocks:
        m2=re.match(r'^\d+(?:\.\d+)+',b)
        sec=None
        if m2: sec=m2.group(0); b=b[len(sec):]
        b=b.lstrip('.')
        b=re.sub(r'(?<=[\u4e00-\u9fff])\.(?=[\u4e00-\u9fff])','，',b)
        b=b.replace('\U000f01b7','瞚').replace('\U000f00bd','敶')
        paras.append({'sec':sec,'text':b})
    name=re.sub(r'篇?第[一二三四五六七八九十百]+$','',title)
    name=re.sub(r'論篇$','論',name)
    chs.append({'n':n,'title':title,'name':name,'paras':paras})
json.dump(chs,open(out,'w'),ensure_ascii=False,indent=0)
print(len(chs),sum(len(c['paras']) for c in chs))
for c in chs[:3]+chs[70:74]: print(c['n'],c['title'],c['name'],len(c['paras']),c['paras'][0]['text'][:40])
