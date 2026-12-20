import re,glob,json,sys
d=sys.argv[1]; VAR=json.load(open('display_variants.json'))
CN={'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
def cn(s):
    if '十' in s:
        a,b=s.split('十'); return (CN.get(a,1) if a else 1)*10+(CN.get(b,0) if b else 0)
    return CN[s]
chs=[];cur=None;unk=0
for f in sorted(glob.glob(d+'/KR3e0002_0[0-9][0-9].txt'))[1:]:
    t=open(f,encoding='utf-8').read()
    for l in t.split('\n'):
        if l.startswith('#'): continue
        l=re.sub(r'<pb:[^>]*>','',l).replace('¶','')
        m=re.match(r'^　[〇○](.+?)第([一二三四五六七八九十]+)',l)
        if m:
            cur={'n':cn(m.group(2)),'name':m.group(1),'raw':''}; chs.append(cur); continue
        if l.startswith('　') or re.match(r'^黄帝素問靈樞經卷',l) or not l.strip(): continue
        if cur: cur['raw']+=l
for c in chs:
    r=re.sub(r'\([^()]*\)','',c['raw'])
    r=re.sub(r'&KR\d+;','〓',r)
    segs=[s for s in r.split('○') if s.strip()]
    c['segs']=[''.join(VAR.get(ch,ch) for ch in re.sub(r'\s','',s)) for s in segs]
    c['name']=''.join(VAR.get(ch,ch) for ch in c['name'])
    del c['raw']
print(len(chs),[c['n'] for c in chs]==list(range(1,82)))
print(sum(len(''.join(c['segs'])) for c in chs), sum(len(c['segs']) for c in chs), sum(''.join(c['segs']).count('〓') for c in chs))
for c in chs[:12]: print(c['n'],c['name'],len(c['segs']),[len(s) for s in c['segs']][:8])
json.dump(chs,open(sys.argv[2],'w'),ensure_ascii=False)
import collections
print(collections.Counter(ch for c in chs for s in c['segs'] for ch in s if not re.match(r'[\u4e00-\u9fff]',ch)).most_common(20))
