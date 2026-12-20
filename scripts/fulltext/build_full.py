import json,re,difflib,collections
VAR=json.load(open('variants.json')); DISP=json.load(open('display_variants.json'))
han_re=re.compile(r'[\u3400-\u9fff\U00020000-\U0003ffff〓□]')
norm=lambda s:''.join(VAR.get(c,c) for c in s)
disp=lambda s:''.join(DISP.get(c,c) for c in s)
CNUM='一二三四五六七八九'
def cnum(n):
    if n<10: return CNUM[n-1]
    t,o=divmod(n,10); return ('' if t==1 else CNUM[t-1])+'十'+(CNUM[o-1] if o else '')
# ---------- 素問 ----------
tls=json.load(open('suwen_raw.json')); sb={int(k):v for k,v in json.load(open('sbck_suwen.json')).items()}
merge={26:25,46:45,50:49}
groups=collections.defaultdict(list)
for c in tls:
    for p in c['paras']: p['text']=p['text'].replace('旡','無')
    if c['n'] not in (72,73): groups[merge.get(c['n'],c['n'])].append(c)
cmpres={}
for g,cs in groups.items():
    plist=[(c['n'],i,p) for c in cs for i,p in enumerate(c['paras'])]
    a='';owner=[]
    for k,(n,i,p) in enumerate(plist):
        h=''.join(han_re.findall(p['text'])); a+=h; owner+= [k]*len(h)
    braw=sb[g]['text']; an=norm(a); bn=norm(braw)
    sm=difflib.SequenceMatcher(None,an,bn,autojunk=False)
    res=[{'match':0,'miss':0,'diffs':[]} for _ in plist]
    for op,i1,i2,j1,j2 in sm.get_opcodes():
        if op=='equal':
            for i in range(i1,i2): res[owner[i]]['match']+=1
            continue
        if op=='insert':
            if j2-j1<=6 and i1<len(a) and set(bn[j1:j2])!={'〓'}:
                k=owner[min(i1,len(a)-1)]; res[k]['diffs'].append(['',disp(braw[j1:j2]),a[max(i1-4,0):i1]])
            continue
        small=(i2-i1)<=6 and (j2-j1)<=6
        if set(bn[j1:j2])=={'〓'} and i2-i1==j2-j1:
            for i in range(i1,i2): res[owner[i]]['match']+=1
            continue
        for i in range(i1,i2):
            if not small: res[owner[i]]['miss']+=1
        if small:
            res[owner[i1]]['diffs'].append([a[i1:i2],disp(braw[j1:j2]),a[max(i1-4,0):i1]])
    for k,(n,i,p) in enumerate(plist): cmpres[(n,i)]=res[k]
books=[]
schs=[]
stat=collections.Counter()
for c in tls:
    paras=[]
    for i,p in enumerate(c['paras']):
        r=cmpres.get((c['n'],i)); tot=len(han_re.findall(p['text']))
        item={'id':f"s{c['n']:02d}-{i+1:02d}",'t':p['text']}
        if r is None: item['x']='none'
        elif r['miss']>tot*0.3: item['x']='none'
        elif r['diffs']: item['x']='diff'; item['d']=r['diffs']
        else: item['x']='same'
        stat[item['x']]+=1
        paras.append(item)
    ch={'n':c['n'],'name':c['name'],'title':c['title'],'chapter':'素問・'+c['name'],'paras':paras}
    if c['n'] in (72,73): ch['note']='本篇為「遺篇」：宋代林億校本只存篇名，正文是後世流傳的補篇，四部叢刊本沒有這篇，無法比對。'
    if c['n'] in (26,46,50): ch['note']='四部叢刊轉錄本少了本篇的篇題，比對時與前一篇合併處理。'
    schs.append(ch)
print('素問',stat,sum(len(c['paras']) for c in schs))
# ---------- 靈樞 ----------
raw=json.load(open('lingshu_raw.json'))
JUNK_LAST={1,4,6,21,27,29,30}
lchs=[]
for c in raw:
    t=open(f"ling_punct/{c['n']:02d}.txt",encoding='utf-8').read().split('\n',1)[1]
    ps=[re.sub(r'\s+','',p) for p in re.split(r'\n\s*\n',t) if p.strip()]
    ps=[p for p in ps if not re.match(r'^黃帝素問靈樞經卷',p)]
    if c['n'] in JUNK_LAST: ps=ps[:-1]
    ps[-1]=re.sub(r'(?<=[。！？；])[^，。、；：？！]{1,6}$','',ps[-1])
    note=None
    if c['n']==74:
        ps=[p for p in ps if not p.startswith('抑其運氣')]
        note='四部叢刊轉錄本在「尺炬然熱，人迎大者，當奪」之後錯收了一頁《素問・六元正紀大論》的文字，已刪除；通行本此處「目赤色者病在心」到「嬰兒病」一段，這個轉錄本缺漏。'
    if c['n']==9:
        note='這個轉錄本在「是謂得氣」之後缺了一段（通行本的「凡刺之禁」一段），待與其他版本核對。'
    if c['name']=='衛氣夫常': c['name']='衛氣失常'
    ch={'n':c['n'],'name':c['name'],'title':f"{c['name']}第{cnum(c['n'])}",'chapter':'靈樞・'+c['name'],
        'paras':[{'id':f"l{c['n']:02d}-{i+1:02d}",'t':p,'x':'ai'} for i,p in enumerate(ps)]}
    if note: ch['note']=note
    lchs.append(ch)
print('靈樞',sum(len(c['paras']) for c in lchs))
meta={
 'title':'《黃帝內經》全文（素問 81 篇、靈樞 81 篇）',
 'license':'CC BY-SA 4.0','license_url':'https://creativecommons.org/licenses/by-sa/4.0/',
 'attribution':'原文轉錄來自漢籍リポジトリ（Kanseki Repository, https://www.kanripo.org/），以 CC BY-SA 4.0 授權；本站做了分段、異體字轉換、標點與比對標註，改作部分同樣以 CC BY-SA 4.0 授權。《黃帝內經》古文本身為公有領域。',
 'books':{
  '素問':{'source':'https://github.com/kanripo/KR3e0001/tree/tls','edition':'漢籍リポジトリ KR3e0001 tls 分支（已標點，逐段註明參照人民衛生出版社 1982 年本頁碼）','compare':'https://github.com/kanripo/KR3e0001','compare_edition':'四部叢刊《重廣補注黃帝內經素問》（涵芬樓藏明翻北宋本，漢籍リポジトリ轉錄）','changes':'「旡」改為「無」；去除段落編號。'},
  '靈樞':{'source':'https://github.com/kanripo/KR3e0002','edition':'四部叢刊《黃帝素問靈樞經》（漢籍リポジトリ KR3e0002 轉錄，原本無標點）','changes':'刪除小字注音與注文、卷末音釋與卷次標記；異體字改為通行繁體字；標點與分段由 AI 加上，程式檢查過沒有增刪或改動任何字，但未經人工校對。第五十九篇篇名轉錄作「衛氣夫常」，依通行本改為「衛氣失常」。'}},
 'status':{'same':'與四部叢刊本比對，用字相同（異體字不算差異）','diff':'與四部叢刊本有少數用字不同，見差異','none':'四部叢刊轉錄本找不到對應段落，無法比對','ai':'標點由 AI 加上，未經人工校對'},
 'caveat':'尚未與顧從德本逐字校對。四部叢刊《素問》是明代翻刻北宋本，是否即顧從德本尚未確認。'
}
full={'meta':meta,'books':[{'book':'素問','chapters':schs},{'book':'靈樞','chapters':lchs}]}
json.dump(full,open('neijing_fulltext.json','w'),ensure_ascii=False,separators=(',',':'))
import os; print(os.path.getsize('neijing_fulltext.json'))
