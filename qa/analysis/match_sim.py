# Monte Carlo of a Match Garden round: a player with imperfect memory flips cards until every pair is found.
import random,statistics as st,json
PROFILES={'careful':(0.03,0.6),'casual':(0.08,0.9),'new player':(0.15,1.1)}  # forget chance per move, seconds per tap
def play(pairs,forget,tap,rng):
    cards=list(range(pairs))*2; rng.shuffle(cards)
    hidden=set(range(len(cards))); memory={}; t=0.0; moves=0
    def forget_some():
        for k in list(memory):
            if rng.random()<forget: del memory[k]
    while hidden:
        moves+=1; forget_some()
        # a remembered pair?
        seen={}
        for pos,v in memory.items():
            if pos in hidden: seen.setdefault(v,[]).append(pos)
        known=[ps for ps in seen.values() if len(ps)==2]
        if known:
            a,b=known[0]; hidden-={a,b}; [memory.pop(p,None) for p in (a,b)]; t+=2*tap; continue
        unknown=[p for p in hidden if p not in memory]
        a=rng.choice(unknown); va=cards[a]; memory[a]=va
        partner=[p for p,v in memory.items() if v==va and p!=a and p in hidden]
        if partner:
            b=partner[0]; hidden-={a,b}; memory.pop(a);memory.pop(b); t+=2*tap; continue
        rest=[p for p in hidden if p!=a and p not in memory] or [p for p in hidden if p!=a]
        b=rng.choice(rest); memory[b]=cards[b]; t+=2*tap
        if cards[b]==va: hidden-={a,b}; memory.pop(a);memory.pop(b)
        else: t+=0.54
    return t,moves
import sys
RULE=sys.argv[1] if len(sys.argv)>1 else 'block'   # 'random' = launch build, 'block' = tuned
def shape(level,rng):
    if level<=2: return 8
    if level<=4: return 10
    if level<=6: return 12
    if level<=10: return 15
    if RULE=='random': return rng.choice([8,10,12,15,18])
    return [15,18,12,18,15][(level-11)%5]
def star3(pairs): return 40 if RULE=='random' else max(40,-(-35*pairs//10))
rng=random.Random(7); out={}
for name,(f,tap) in PROFILES.items():
    for pairs in (8,10,12,15,18):
        ts=[play(pairs,f,tap,rng)[0] for _ in range(1500)]
        out[(name,pairs)]=dict(mean=round(st.mean(ts),1),p90=round(sorted(ts)[int(.9*len(ts))],1),clear=round(100*sum(t<=120 for t in ts)/len(ts)),three=round(100*sum(t<=star3(pairs) for t in ts)/len(ts)))
for k,v in out.items(): print(k,v)
# level-by-level expected clear time for the casual player, 40 levels, averaging random sizes
rows=[]
for lv in range(1,41):
    sizes=[shape(lv,rng) for _ in range(400)]
    rows.append(dict(level=lv,pairs=round(st.mean(sizes),1),casual=round(st.mean(out[('casual',p)]['mean'] for p in sizes),1),clear=round(st.mean(out[('new player',p)]['clear'] for p in sizes),1),three=round(st.mean(out[('casual',p)]['three'] for p in sizes),1),lo=min(sizes),hi=max(sizes)))
json.dump({'profiles':{f'{a}|{b}':v for (a,b),v in out.items()},'levels':rows},open(f'/home/claude/analysis/match-{RULE}.json','w'))
print(rows[:12])
