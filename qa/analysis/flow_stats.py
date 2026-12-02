# Usage: python3 flow_stats.py [flow.json]
# Difficulty index uses a FIXED scale: the maxima of the launch build (ce5370f) — taps 29,
# tiles 25, special mechanics 6 — so curves from different builds compare directly.
import json,sys,os,statistics as st,numpy as np
PATH=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'flow.json')
L=json.load(open(PATH))
REF=(29,25,6)
mech=['valve','gate','leak','splitter','bridge','prism']
first={}
for l in L:
    for m in mech:
        if l['kinds'].get(m) and m not in first: first[m]=l['level']
    if l['colors']>1 and 'two colours' not in first: first['two colours']=l['level']
    if l['routes']>1 and 'branches' not in first: first['branches']=l['level']
def comp(l):
    special=sum(1 for m in mech if l['kinds'].get(m))+(l['colors']-1)+(l['routes']-1)
    return l['taps'],l['pathTiles']+l['decoys'],special
T=[comp(l) for l in L]; mx=REF
D=[round(100*(0.45*t[0]/mx[0]+0.35*t[1]/mx[1]+0.20*t[2]/mx[2]),1) for t in T]
for l,d in zip(L,D): l['diff']=d
ta=[st.mean(D[max(0,i-4):i+1]) for i in range(len(D))]
for l,t in zip(L,ta): l['trail']=round(t,1)
rel=[l['level'] for i,l in enumerate(L) if i>=5 and D[i]<=0.85*st.mean(D[i-5:i])]
spk=[l['level'] for i,l in enumerate(L) if i>=5 and D[i]>=1.4*st.mean(D[i-5:i])]
for l in L: l['relief']=l['level'] in rel; l['spike']=l['level'] in spk
json.dump(L,open(PATH,'w'))
x=np.arange(250); m,c=np.polyfit(x[:200],ta[:200],1)
print('first',first); print('slope L1-200 %.3f'%m)
print('relief',len(rel),'spikes',len(spk),spk)
for b in range(len(L)//25):
    blk=L[b*25:(b+1)*25]; print(b*25+1, round(st.mean(l['diff'] for l in blk),1), 'taps',round(st.mean(l['taps'] for l in blk),1),'path',round(st.mean(l['pathTiles'] for l in blk),1))
print('L1-12 diff',[l['diff'] for l in L[:14]])
