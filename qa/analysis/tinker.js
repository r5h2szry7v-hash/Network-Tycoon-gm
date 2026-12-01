// Run Tinker Factory's own puzzle generators for levels 1-70 and measure each puzzle.
const fs=require('fs'),vm=require('vm');
const s=fs.readFileSync('/home/claude/network-tycoon-gm/public/tinker/index.html','utf8');
const parts=s.slice(s.indexOf('const PARTS'),s.indexOf('const HINT_BLUEPRINTS'));
const helpers=s.slice(s.indexOf('const DIRS = '),s.indexOf('const app = document'));
const gsz=s.slice(s.indexOf('function gridSizeForLevel'),s.indexOf('function migrateLegacyLayout'));
const sr=s.slice(s.indexOf('function seededRandom'),s.indexOf('function generatedPuzzle'));
const gi=s.indexOf('function generatedPuzzle'),bi=s.indexOf('function generatedBranchPuzzle'),be=s.indexOf('\nfunction ',bi+10);
const code=`${parts}\n${helpers}\n${gsz}\n${sr}\n${s.slice(gi,be)}\nconst out=[];for(let i=0;i<70;i++){const p=i<LEVELS.length?Object.assign({},LEVELS[i],{size:5,hand:true}):generatedPuzzle(i);out.push(p)};out`;
const stub={querySelectorAll:()=>[],getElementById:()=>null,querySelector:()=>null};const res=vm.runInNewContext(code,{console,document:stub,window:{},localStorage:{getItem:()=>null}});
const rows=res.map((p,i)=>{const sol=p.solution||[];const types=new Set(sol.map(x=>x.type));const stock=p.stock||{};const stockTotal=Object.values(stock).reduce((a,b)=>a+b,0);
 return {level:i+1,size:p.size||5,title:p.title,parts:sol.length||stockTotal,types:[...types].sort().join('+')||Object.keys(stock).filter(k=>stock[k]>0).sort().join('+'),walls:(p.walls||[]).length,targets:(p.targets||[]).length,signals:(p.signalGoals||[]).length,budget:p.partBudget??null,breather:/lighter|shorter|easier/i.test(p.title+p.copy),difficulty:p.difficulty||'',sig:JSON.stringify([p.size,p.start,p.goal,(p.walls||[]).slice().sort(),(sol||[]).map(x=>x.index+x.type+x.rotation)])}});
fs.writeFileSync('/home/claude/analysis/tinker.json',JSON.stringify(rows));
for(const r of rows) console.log(r.level,r.size+'x'+r.size,'parts',r.parts,'walls',r.walls,'chk',r.targets,'bulbs',r.signals,r.breather?'BREATHER':'',r.title.slice(0,30),'|',r.types);
const seen={};let repeats=0;for(const r of rows){if(seen[r.sig]){repeats++;}seen[r.sig]=(seen[r.sig]||0)+1}console.log('distinct puzzles',Object.keys(seen).length,'of',rows.length,'| exact repeats',repeats);
