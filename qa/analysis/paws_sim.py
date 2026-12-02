# Pawprint Pursuit level simulator, ported from the game's own rules (maze, items, cats, catches).
import random,json,statistics as st,sys,os
RULE=os.environ.get('PAWS_RULE','tuned')   # 'launch' = launch build, 'tuned' = tune/launch-games
from collections import deque
def dims(level,phone):
    s=min(3,(level-1)//3)
    return ([13,13],[13,15],[15,15],[15,17])[s] if phone else ([17,13],[19,15],[21,15],[23,17])[s]
def build(level,phone,rng):
    W,H=dims(level,phone); g=[[1]*W for _ in range(H)]; g[1][1]=0; seen={(1,1)}; stack=[(1,1)]
    while stack:
        x,y=stack[-1]; ch=[(x+dx,y+dy,dx,dy) for dx,dy in((0,-2),(2,0),(0,2),(-2,0)) if 0<x+dx<W-1 and 0<y+dy<H-1 and (x+dx,y+dy) not in seen]
        if not ch: stack.pop(); continue
        nx,ny,dx,dy=ch[rng.randrange(len(ch))]; g[y+dy//2][x+dx//2]=0; g[ny][nx]=0; seen.add((nx,ny)); stack.append((nx,ny))
    for y in range(1,H-1):
        for x in range(1,W-1):
            if g[y][x]==1 and ((x%2==0 and g[y][x-1]==0 and g[y][x+1]==0) or (y%2==0 and g[y-1][x]==0 and g[y+1][x]==0)) and rng.random()<.13: g[y][x]=0
    ex=(W-2,H-2); g[ex[1]][ex[0]]=0
    obj=('treats','toys','bells')[(level%3+2)%3] if False else ('treats' if level%3==1 else 'toys' if level%3==2 else 'bells')
    req=min(22,9+level//2) if obj=='treats' else 3
    if RULE=='tuned' and obj=='treats': req=max(6,round(req*(([121,143,169,195][min(3,(level-1)//3)])/((W-2)*(H-2)))**1.2))
    reserved={(1,1),(2,1),(1,2),ex}; floors=[(x,y) for y in range(1,H-1) for x in range(1,W-1) if not g[y][x] and (x,y) not in reserved]
    items={}
    for _ in range(req):
        if floors: items[floors.pop(rng.randrange(len(floors)))]='goal'
    prizes=['zoom','squeak','magnet']
    for i in range(min(2+level//5,4)):
        if floors: items[floors.pop(rng.randrange(len(floors)))]=prizes[(i+level)%3]
    dist=bfs(g,(1,1)); safe=min(10,(W+H)//4); n=(1 if level<4 else 2 if level<7 else 3) if RULE=='launch' else (1 if level<5 else 2 if level<8 else 3); cats=[]
    for i in range(n):
        c=[p for p in floors if dist.get(p,0)>=safe and abs(p[0]-ex[0])+abs(p[1]-ex[1])>=3 and all(abs(p[0]-q[0])+abs(p[1]-q[1])>=4 for q in cats)] or [p for p in floors if dist.get(p,0)>=safe and p not in cats] or [p for p in floors if p not in cats]
        p=c[rng.randrange(len(c))]; floors.remove(p); cats.append(p)
    return g,W,H,ex,obj,req,items,cats
def bfs(g,s,block=()):
    H=len(g);W=len(g[0]); d={s:0}; q=deque([s])
    while q:
        x,y=q.popleft()
        for dx,dy in((0,-1),(1,0),(0,1),(-1,0)):
            n=(x+dx,y+dy)
            if 0<=n[0]<W and 0<=n[1]<H and not g[n[1]][n[0]] and n not in d and n not in block: d[n]=d[(x,y)]+1; q.append(n)
    return d
def step_toward(g,a,b):
    H=len(g);W=len(g[0]); prev={a:None}; q=deque([a])
    while q:
        p=q.popleft()
        if p==b: break
        for dx,dy in((0,-1),(1,0),(0,1),(-1,0)):
            n=(p[0]+dx,p[1]+dy)
            if 0<=n[0]<W and 0<=n[1]<H and not g[n[1]][n[0]] and n not in prev: prev[n]=p; q.append(n)
    if b not in prev: return a
    k=b
    while prev[k] and prev[k]!=a: k=prev[k]
    return k
def path_to(g,s,targets,avoid):
    H=len(g);W=len(g[0]); prev={s:None}; q=deque([s])
    while q:
        p=q.popleft()
        if p in targets:
            out=[]
            while prev[p]: out.append(p); p=prev[p]
            return out[::-1]
        for dx,dy in((0,-1),(1,0),(0,1),(-1,0)):
            n=(p[0]+dx,p[1]+dy)
            if 0<=n[0]<W and 0<=n[1]<H and not g[n[1]][n[0]] and n not in prev and n not in avoid: prev[n]=p; q.append(n)
    return None
PROFILES={'skilled':dict(step=.16,avoid=2,slip=.03,think=.0),'casual':dict(step=.22,avoid=1,slip=.10,think=.25)}
def play(level,phone,prof,rng,limit=240):
    g,W,H,ex,obj,req,items,cats=build(level,phone,rng); P=PROFILES[prof]
    base=max(.62,1.25-min(level,16)*.038) if (RULE=='launch' or level<=16) else max(.48,.642*.98**((level-16)//3)); mult=[1,1.22,1.42]
    nxt=[i*.26 for i in range(len(cats))]; t=0.0; me=(1,1); lives=3; got=0; stun=0; zoom=0; lastdir=(1,0); moves=0; pend=P['think']
    while t<limit:
        # player move?
        speed=.105 if t<zoom else P['step']
        pend-=0.02
        if pend<=0:
            pend=speed; targets={p for p,v in items.items() if v=='goal'} if got<req else {ex}
            if me==ex and got>=req: return dict(win=True,t=t,lives=lives,moves=moves)
            avoid=set()
            if t>=stun:
                for c in cats:
                    for dx in range(-P['avoid'],P['avoid']+1):
                        for dy in range(-P['avoid'],P['avoid']+1):
                            if abs(dx)+abs(dy)<=P['avoid']: avoid.add((c[0]+dx,c[1]+dy))
            avoid.discard(me)
            path=path_to(g,me,targets,avoid) or path_to(g,me,targets,set(cats))
            if path:
                n=path[0]
                if rng.random()<P['slip']:
                    opts=[(me[0]+dx,me[1]+dy) for dx,dy in((0,-1),(1,0),(0,1),(-1,0)) if not g[me[1]+dy][me[0]+dx]]
                    n=rng.choice(opts)
                lastdir=(n[0]-me[0],n[1]-me[1]); me=n; moves+=1
                it=items.pop(me,None)
                if it=='goal': got+=1
                elif it=='zoom': zoom=t+4.2
                elif it=='squeak': stun=t+10
                elif it=='magnet':
                    for p in [p for p,v in items.items() if v=='goal' and abs(p[0]-me[0])+abs(p[1]-me[1])<=5]: items.pop(p); got+=1
                if me in cats and t>=stun:
                    lives-=1
                    if lives<=0: return dict(win=False,t=t,lives=0,moves=moves)
                    me=(1,1); d=bfs(g,(1,1)); far=sorted([p for p in d if d[p]>=6 and p!=ex and p not in items],key=lambda p:-d[p]); cats=far[:len(cats)] or cats; t+=1.8
        # cats
        if t>=stun:
            for i,c in enumerate(cats):
                if t<nxt[i]: continue
                nxt[i]=t+base*mult[i]; target=me
                if i==1:
                    a=(me[0]+lastdir[0],me[1]+lastdir[1])
                    if 0<=a[0]<W and 0<=a[1]<H and not g[a[1]][a[0]]: target=a
                if i==2 and rng.random()<.48:
                    opts=[(c[0]+dx,c[1]+dy) for dx,dy in((0,-1),(1,0),(0,1),(-1,0)) if not g[c[1]+dy][c[0]+dx]]
                    cats[i]=rng.choice(opts)
                else:
                    s=step_toward(g,c,target)
                    if s==me and rng.random()>=.65: continue
                    cats[i]=s
                if cats[i]==me:
                    lives-=1
                    if lives<=0: return dict(win=False,t=t,lives=0,moves=moves)
                    me=(1,1); d=bfs(g,(1,1)); far=sorted([p for p in d if d[p]>=6 and p!=ex and p not in items],key=lambda p:-d[p]); cats=far[:len(cats)] or cats; t+=1.8; break
        t+=0.02
    return dict(win=False,t=t,lives=lives,moves=moves,timeout=True)
if __name__=='__main__':
    rng=random.Random(11); out=[]; LEVELS=int(os.environ.get('PAWS_LEVELS','24')); RUNS=int(os.environ.get('PAWS_RUNS','120'))
    for phone in (True,False):
        for level in range(1,LEVELS+1):
            for prof in ('skilled','casual'):
                rs=[play(level,phone,prof,rng) for _ in range(RUNS)]
                wins=[r for r in rs if r['win']]
                out.append(dict(level=level,phone=phone,prof=prof,clear=round(100*len(wins)/len(rs)),time=round(st.median([r['t'] for r in wins]),1) if wins else None,livesLost=round(st.mean(3-r['lives'] for r in rs),2)))
            print(level,'phone' if phone else 'desk',[ (o['prof'],o['clear'],o['time'],o['livesLost']) for o in out[-2:]],flush=True)
    json.dump(out,open(f'/home/claude/analysis/paws-{RULE}.json','w'))
