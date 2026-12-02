export const mapArcadeGames={
 word:{icon:'🔎',name:'Word Search',description:'Find twelve hidden words in the neighborhood grid.',seconds:165},
 code:{icon:'🔐',name:'Codebreaker',description:'Crack three symbol codes using the position clues.',seconds:165},
 spot:{icon:'🖼️',name:'Spot the Difference',description:'Compare three neighborhood scenes and find eighteen changes.',seconds:165},
 domino:{icon:'🁣',name:'Domino Chain',description:'Build a long matching chain from a shuffled set of tiles.',seconds:165},
 sudoku:{icon:'🔢',name:'Mini Sudoku',description:'Complete a compact 6×6 number puzzle.',seconds:165}
};

function rng(seed){let x=(seed>>>0)||0x6d2b79f5;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
function hash(value){let h=2166136261;for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
const int=(random,max)=>Math.floor(random()*max);
function shuffle(items,random){const result=[...items];for(let i=result.length-1;i>0;i--){const j=int(random,i+1);[result[i],result[j]]=[result[j],result[i]];}return result;}

function makeWordSearch(random){
 const size=12,pool=['BROADBAND','NEIGHBOR','NETWORK','SIGNAL','FIBER','GROWTH','TOWER','MARKET','REPAIR','CONNECT','PARK','BUILDER','WIFI','CABLE','COMMUNITY','SERVICE'],words=shuffle(pool,random).slice(0,12),grid=Array.from({length:size},()=>Array(size).fill('')),directions=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
 for(const word of [...words].sort((a,b)=>b.length-a.length)){
  let placed=false;
  for(let attempt=0;attempt<500&&!placed;attempt++){
   const [dr,dc]=directions[int(random,directions.length)],r=int(random,size),c=int(random,size),endR=r+dr*(word.length-1),endC=c+dc*(word.length-1);if(endR<0||endR>=size||endC<0||endC>=size)continue;
   let fits=true;for(let i=0;i<word.length;i++){const cell=grid[r+dr*i][c+dc*i];if(cell&&cell!==word[i]){fits=false;break;}}
   if(fits){for(let i=0;i<word.length;i++)grid[r+dr*i][c+dc*i]=word[i];placed=true;}
  }
  if(!placed)throw Error('Could not generate a fresh word search.');
 }
 const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ';for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(!grid[r][c])grid[r][c]=letters[int(random,letters.length)];
 return{size,grid,words};
}

function makeCodes(random){const symbols=['🔵','🟠','🟣','🟢','🔺','⭐'];return{symbols,codes:Array.from({length:3},()=>shuffle(symbols,random).slice(0,4))};}

function makeSpotDifference(random){
 const size=30,pool=['🏠','🌳','🌼','🚲','🛝','☁️','🐦','🪴','⛲','🚗','🌞','🎈','🛍️','🦋','🧺','🌷','🛶','🪁','🪴','🏪','🚦','🐕','☂️','🚌'];
 const rounds=Array.from({length:3},()=>{const left=Array.from({length:size},()=>pool[int(random,pool.length)]),right=[...left],changes=shuffle(Array.from({length:size},(_,i)=>i),random).slice(0,6);for(const index of changes){let next=left[index];while(next===left[index])next=pool[int(random,pool.length)];right[index]=next;}return{left,right,changes:new Set(changes)};});
 return{rounds};
}

function makeDominoes(random){const nodes=shuffle(Array.from({length:18},(_,i)=>i),random),chain=Array.from({length:17},(_,i)=>[nodes[i],nodes[i+1]]);return{start:chain[0],tiles:shuffle(chain.slice(1).map((ends,index)=>({id:index+1,ends})),random),total:chain.length};}

function solveCount(board,limit=2){
 let best=null,bestCandidates=null;
 for(let r=0;r<6;r++)for(let c=0;c<6;c++)if(!board[r][c]){const used=new Set([...board[r],...board.map(row=>row[c]),...board.slice(Math.floor(r/2)*2,Math.floor(r/2)*2+2).flatMap(row=>row.slice(Math.floor(c/3)*3,Math.floor(c/3)*3+3))]),candidates=[1,2,3,4,5,6].filter(n=>!used.has(n));if(!bestCandidates||candidates.length<bestCandidates.length){best=[r,c];bestCandidates=candidates;}if(candidates.length===0)return 0;}
 if(!best)return 1;let count=0;const [r,c]=best;for(const n of bestCandidates){board[r][c]=n;count+=solveCount(board,limit-count);board[r][c]=0;if(count>=limit)return count;}return count;
}
function makeSudoku(random){
 const base=Array.from({length:6},(_,r)=>Array.from({length:6},(_,c)=>(r*3+Math.floor(r/2)+c)%6+1)),bands=shuffle([0,1,2],random),rows=bands.flatMap(band=>shuffle([0,1],random).map(offset=>band*2+offset)),stacks=shuffle([0,1],random),cols=stacks.flatMap(stack=>shuffle([0,1,2],random).map(offset=>stack*3+offset)),digits=shuffle([1,2,3,4,5,6],random),solution=rows.map(r=>cols.map(c=>digits[base[r][c]-1])),puzzle=solution.map(row=>[...row]),positions=shuffle(Array.from({length:36},(_,i)=>i),random);let removed=0;
 for(const index of positions){if(removed>=18)break;const r=Math.floor(index/6),c=index%6,value=puzzle[r][c];puzzle[r][c]=0;if(solveCount(puzzle.map(row=>[...row]))===1)removed++;else puzzle[r][c]=value;}
 return{puzzle,solution,blanks:removed};
}

export function createMapArcadePuzzle(kind,seed){const random=rng(hash(String(seed)));if(kind==='word')return makeWordSearch(random);if(kind==='code')return makeCodes(random);if(kind==='spot')return makeSpotDifference(random);if(kind==='domino')return makeDominoes(random);if(kind==='sudoku')return makeSudoku(random);throw Error('Unknown neighborhood arcade game.');}

export function mapArcadeStars(kind,elapsedMs,stats={}){
 const seconds=elapsedMs/1000;
 if(kind==='word'){if(!stats.completed)return 0;if(seconds<=118&&stats.mistakes<=1)return 3;if(seconds<=150&&stats.mistakes<=4)return 2;return 1;}
 if(kind==='code'){if(stats.solved>=3&&seconds<=125&&stats.guesses<=12)return 3;if(stats.solved>=3&&seconds<=155&&stats.guesses<=16)return 2;return stats.solved>=1?1:0;}
 if(kind==='spot'){if(!stats.completed)return 0;if(seconds<=125&&stats.mistakes<=2)return 3;if(seconds<=155&&stats.mistakes<=6)return 2;return 1;}
 if(kind==='domino'){if(!stats.completed)return 0;if(seconds<=115&&stats.mistakes<=2)return 3;if(seconds<=150&&stats.mistakes<=5)return 2;return 1;}
 if(kind==='sudoku'){if(!stats.completed)return 0;if(seconds<=125&&stats.mistakes<=3)return 3;if(seconds<=155&&stats.mistakes<=7)return 2;return 1;}
 return 0;
}
