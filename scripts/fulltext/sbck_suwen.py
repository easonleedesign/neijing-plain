import re,glob,json,sys
d=sys.argv[1]
txt=''
for f in sorted(glob.glob(d+'/KR3e0001_0[0-9][0-9].txt'))[1:]:
    t=open(f,encoding='utf-8').read()
    t='\n'.join(l for l in t.split('\n') if not l.startswith('#'))
    t=re.sub(r'<pb:[^>]*>','',t).replace('¶','')
    ms=list(re.finditer(r'^重廣補[註注]黄帝内經素問卷第',t,re.M))
    if len(ms)>=2: t=t[:ms[-1].start()]
    t='\n'.join(l for l in t.split('\n') if not re.match(r'^[\s　]+\S*(篇第|論)',l) and not re.match(r'^[\s　]*啓玄子',l))
    txt+='\n'+t+'\n'
txt=re.sub(r'&KR\d+;','〓',txt)
txt=re.sub(r'\([^()]*\)','',txt)
CN={'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
def cn(s):
    if '十' in s:
        a,b=s.split('十'); return (CN.get(a,1) if a else 1)*10+(CN.get(b,0) if b else 0)
    return CN[s]
txt='\n'+re.sub(r'^重廣補[註注]黄帝内經素問卷第\S*$','',txt,flags=re.M)
parts=re.split(r'\n([^\s　][^\n]{0,11}?篇第([一二三四五六七八九十]+))[^\n]*\n',txt)
chs={}
for i in range(1,len(parts),3):
    n=cn(parts[i+1]); body=parts[i+2]
    lines=[l for l in body.split('\n') if not re.match(r'^重廣補',l) and '啓玄子' not in l and not re.match(r'^[\s　]+\S+篇第',l)]
    body=re.sub(r'[^\u3400-\u9fff\U00020000-\U0003ffff〓]','',''.join(lines))
    chs[n]={'title':parts[i],'text':body}
print(len(chs),sorted(set(range(1,82))-set(chs)))
json.dump(chs,open(sys.argv[2],'w'),ensure_ascii=False)
