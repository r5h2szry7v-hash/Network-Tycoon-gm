// Faithful port of public/paws buildMaze + moveCats; a bot plays to measure difficulty.
const key=(x,y)=>`${x},${y}`; const R=Math.random, rand=n=>Math.floor(R()*n);
const D4=[[0,-1],[1,0],[0,1],[-1,0]];
function dims(level,phone){const s=Math.min(3,Math.floor((level-1)/3));return phone?[[13,13],[13,15],[15,15],[15,17]][s]:[[17,13],[19,15],[21,15],[23,17]][s]}
function build(level,phone){
  const [W,H]=dims(level,phone),g=Array.from({length:H},()=>Array(W).fill(1));
  const seen=new Set([key(1,1)]),st=[{x:1,y:1}];g[1][1]=0;
  while(st.length){const h=st[st.length-1],c=[];for(const [dx,dy] of [[0,-2],[2,0],[0,2],[-2,0]]){const nx=h.x+dx,ny=h.y+dy;if(nx>0&&ny>0&&nx<W-1&&ny<H-1&&!seen.has(key(nx,ny)))c.push({x:nx,y:ny,dx,dy})}if(!c.length){st.pop();continue}const n=c[rand(c.length)];g[h.y+n.dy/2][h.x+n.dx/2]=0;g[n.y][n.x]=0;seen.add(key(n.x,n.y));st.push({x:n.x,y:n.y})}
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(g[y][x]!==1)continue;const j=(x%2===0&&g[y][x-1]===0&&g[y][x+1]===0)||(y%2===0&&g[y-1][x]===0&&g[y+1][x]===0);if(j&&R()<.13)g[y][x]=0}
  const exit={x:W-2,y:H-2},items=new Map();const obj=level%3===1?"treats":level%3===2?"toys":"bells";
  const pa=[121,143,169,195][Math.min(3,Math.floor((level-1)/3))],tb=Math.min(22,9+Math.floor(level/2));
  const req=obj==="treats"?Math.max(6,Math.round(tb*Math.pow(pa/((W-2)*(H-2)),1.2))):3;
  const res=new Set([key(1,1),key(2,1),key(1,2),key(exit.x,exit.y)]);const fl=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(!g[y][x]&&!res.has(key(x,y)))fl.push({x,y});
  for(let i=0;i<req;i++){const p=fl.splice(rand(fl.length),1)[0];items.set(key(p.x,p.y),"goal")}
  const pr=["zoom","squeak","magnet"],pc=Math.min(2+Math.floor(level/5),4);for(let i=0;i<pc;i++){const p=fl.splice(rand(fl.length),1)[0];items.set(key(p.x,p.y),pr[(i+level)%3])}
  const dist=bfs(g,{x:1,y:1});const sd=Math.min(10,Math.floor((W+H)/4)),cc=level<5?1:level<8?2:3,cats=[];
  for(let i=0;i<cc;i++){let ch=fl.filter(p=>(dist.get(key(p.x,p.y))||0)>=sd&&Math.abs(p.x-exit.x)+Math.abs(p.y-exit.y)>=3&&!cats.some(c=>Math.abs(c.x-p.x)+Math.abs(c.y-p.y)<4));if(!ch.length)ch=fl.filter(p=>(dist.get(key(p.x,p.y))||0)>=sd);const p=ch[rand(ch.length)];fl.splice(fl.indexOf(p),1);cats.push({...p,id:i,stun:0,next:i*260})}
  return {W,H,g,exit,items,obj,req,cats};
}
function bfs(g,s,block){const d=new Map([[key(s.x,s.y),0]]),q=[s],prev=new Map();for(let i=0;i<q.length;i++){const p=q[i],dd=d.get(key(p.x,p.y));for(const [dx,dy] of D4){const nx=p.x+dx,ny=p.y+dy,k=key(nx,ny);if(g[ny]?.[nx]===0&&!d.has(k)&&!(block&&block.has(k))){d.set(k,dd+1);prev.set(k,key(p.x,p.y));q.push({x:nx,y:ny})}}}d.prev=prev;return d}
function step1(g,a,t){const d=bfs(g,a);let k=key(t.x,t.y);if(!d.has(k))return a;while(d.prev.get(k)&&d.prev.get(k)!==key(a.x,a.y))k=d.prev.get(k);const [x,y]=k.split(",").map(Number);return{x,y}}
function stats(m){let dead=0,floor=0;for(let y=1;y<m.H-1;y++)for(let x=1;x<m.W-1;x++)if(!m.g[y][x]){floor++;let n=0;for(const[dx,dy]of D4)if(!m.g[y+dy][x+dx])n++;if(n===1)dead++}return{dead:dead/floor,exitDist:bfs(m.g,{x:1,y:1}).get(key(m.exit.x,m.exit.y))}}
// Bot: skill = reaction; it plans to nearest needed target avoiding cells near cats; uses prizes passively; optionally uses Splash/Toy when a cat gets within 2.
function play(level,phone,{useHelpers=true,caution=2,limitMs=240000}={}){
  const m=build(level,phone);let p={x:1,y:1},lives=3,col=0,t=0,nextP=0,nextCatTick=0,zoomUntil=0,lockUntil=0,bucket=useHelpers,toy=useHelpers,toyUntil=0,toyT=null,catches=0,moves=0;
  const near=()=>Math.min(...m.cats.map(c=>Math.abs(c.x-p.x)+Math.abs(c.y-p.y)));
  const hit=()=>{lives--;catches++;if(lives<=0)return true;lockUntil=t+3000;p={x:1,y:1};const d=bfs(m.g,p);const ch=[...d.entries()].filter(([k,v])=>v>=6&&!m.items.has(k)).sort((a,b)=>b[1]-a[1]);m.cats.forEach((c,i)=>{const s=ch[i*4]||ch[0];[c.x,c.y]=s[0].split(",").map(Number);c.stun=0;c.next=t+3000+900+i*280});return false};
  while(t<limitMs){
    if(t>=nextCatTick){nextCatTick+=160;if(t>=lockUntil){const base=level<=16?Math.max(620,1250-level*38):Math.max(480,Math.round(642*Math.pow(.98,Math.floor((level-16)/3))));const dis=toyT&&t<toyUntil;
      for(const c of m.cats){if((!dis&&t<c.stun)||t<c.next)continue;c.next=t+base*[1,1.22,1.42][c.id];let tg=dis?toyT:p;
        if(!dis&&c.id===2&&R()<.48){const o=D4.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy})).filter(q=>!m.g[q.y][q.x]);const n=o[rand(o.length)];c.x=n.x;c.y=n.y}else{const s=step1(m.g,c,tg);c.x=s.x;c.y=s.y}
        if(!dis&&c.x===p.x&&c.y===p.y){if(hit())return{won:false,t,catches,level,m};break}}}}
    if(t>=nextP&&t>=lockUntil){nextP=t+(t<zoomUntil?105:145);
      const dis=toyT&&t<toyUntil;
      if(useHelpers&&!dis&&near()<=2){if(toy){toy=false;const d=bfs(m.g,p);const c=[...d.entries()].filter(([k,v])=>v>=4).sort((a,b)=>b[1]-a[1]).slice(0,5);const [x,y]=c[rand(c.length)][0].split(",").map(Number);toyT={x,y};toyUntil=t+12000;m.cats.forEach(c=>c.stun=0)}else if(bucket){bucket=false;const d=bfs(m.g,p);const c=[...d.entries()].filter(([k,v])=>v>=7).sort(()=>R()-.5);m.cats.forEach((cat,i)=>{if(c[i]){[cat.x,cat.y]=c[i][0].split(",").map(Number);cat.stun=t+950;cat.next=t+1250}})}}
      const danger=new Set();if(!dis)for(const c of m.cats){if(t<c.stun)continue;danger.add(key(c.x,c.y));if(caution>=1)for(const[dx,dy]of D4)danger.add(key(c.x+dx,c.y+dy))}
      const done=col>=m.req;const targets=done?[key(m.exit.x,m.exit.y)]:[...m.items].filter(([k,v])=>v==="goal").map(([k])=>k);
      let d=bfs(m.g,p,danger);let best=null;for(const k of targets)if(d.has(k)&&(best===null||d.get(k)<d.get(best)))best=k;
      let nxt=null;if(best){let k=best;while(d.prev.get(k)&&d.prev.get(k)!==key(p.x,p.y))k=d.prev.get(k);if(k!==key(p.x,p.y))nxt=k}
      if(!nxt){// flee: step maximizing distance to nearest cat
        let bs=-1;for(const[dx,dy]of D4){const nx=p.x+dx,ny=p.y+dy;if(m.g[ny][nx])continue;const s=Math.min(...m.cats.map(c=>Math.abs(c.x-nx)+Math.abs(c.y-ny)));if(s>bs){bs=s;nxt=key(nx,ny)}}}
      if(nxt){[p.x,p.y]=nxt.split(",").map(Number);moves++;const it=m.items.get(nxt);if(it){m.items.delete(nxt);if(it==="goal")col++;else if(it==="zoom")zoomUntil=t+4200;else if(it==="squeak")m.cats.forEach(c=>c.stun=t+10000);else if(it==="magnet"&&m.obj==="treats"){for(const [k,v] of [...m.items]){if(v!=="goal")continue;const[ix,iy]=k.split(",").map(Number);if(Math.abs(ix-p.x)+Math.abs(iy-p.y)<=5){m.items.delete(k);col++}}}}
        if(p.x===m.exit.x&&p.y===m.exit.y&&col>=m.req)return{won:true,t,catches,level,moves,m};
        const c=m.cats.find(c=>c.x===p.x&&c.y===p.y);if(c&&!(toyT&&t<toyUntil)&&t>=c.stun){if(hit())return{won:false,t,catches,level,m}}}}
    t+=5;
  }
  return{won:false,t,catches,level,timeout:true,m};
}
const N=+process.argv[2]||200;
for(const phone of [true,false]){
 console.log(phone?"\n== PHONE portrait dims":"\n== DESKTOP dims");
 console.log("lvl obj    size  cats req  catInt  dead%  exitPath | win%  avgSec catch/run | noHelp win% catch | careless win% catch");
 for(const level of [1,2,3,4,5,7,8,10,13,16,17,20,25,30,40,60]){
  const a=[],b=[],c=[];for(let i=0;i<N;i++){a.push(play(level,phone));b.push(play(level,phone,{useHelpers:false}));c.push(play(level,phone,{useHelpers:false,caution:0}))}
  const m0=build(level,phone);let ds=0,ep=0;for(let i=0;i<50;i++){const s=stats(build(level,phone));ds+=s.dead;ep+=s.exitDist}
  const base=level<=16?Math.max(620,1250-level*38):Math.max(480,Math.round(642*Math.pow(.98,Math.floor((level-16)/3))));const eff=Math.ceil(base/160)*160;
  const f=(arr)=>[(100*arr.filter(r=>r.won).length/N).toFixed(0),(arr.filter(r=>r.won).reduce((s,r)=>s+r.t,0)/Math.max(1,arr.filter(r=>r.won).length)/1000).toFixed(1),(arr.reduce((s,r)=>s+r.catches,0)/N).toFixed(2)];
  const A=f(a),B=f(b),C=f(c);
  console.log(`${String(level).padStart(3)} ${m0.obj.padEnd(6)} ${m0.W}x${m0.H} ${m0.cats.length}   ${String(m0.req).padStart(2)}  ${base}/${eff}  ${(ds/50*100).toFixed(0)}%   ${(ep/50).toFixed(0)}     | ${A[0].padStart(3)}  ${A[1].padStart(5)}  ${A[2]}     | ${B[0].padStart(3)} ${B[2]}     | ${C[0].padStart(3)} ${C[2]}`);
 }
}
