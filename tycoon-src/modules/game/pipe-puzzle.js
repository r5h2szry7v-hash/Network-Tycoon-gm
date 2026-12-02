const directions=['N','E','S','W'];
const opposite={N:'S',E:'W',S:'N',W:'E'};
const shapes=[['N'],['E'],['S'],['W'],['N','S'],['E','W'],['N','E'],['E','S'],['S','W'],['W','N']];

export function freshPipePuzzleSeed(){
 const values=new Uint32Array(1);
 if(globalThis.crypto?.getRandomValues){globalThis.crypto.getRandomValues(values);return values[0];}
 return (Date.now()^Math.floor(Math.random()*0x100000000))>>>0;
}

function seededRandom(seed){
 let state=seed>>>0;
 return ()=>{state=(state+0x6D2B79F5)>>>0;let value=state;value=Math.imul(value^value>>>15,value|1);value^=value+Math.imul(value^value>>>7,value|61);return ((value^value>>>14)>>>0)/0x100000000;};
}

function shuffled(items,random){
 const result=[...items];
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
 return result;
}

function connected(tiles,size){
 const count=size*size,step={N:-size,E:1,S:size,W:-1},visited=new Set([0]),queue=[0];
 while(queue.length){const index=queue.shift();for(const direction of tiles[index]){const next=index+step[direction];if(next<0||next>=count||direction==='E'&&index%size===size-1||direction==='W'&&index%size===0)continue;if(tiles[next].includes(opposite[direction])&&!visited.has(next)){visited.add(next);queue.push(next);}}}
 return visited.has(count-1);
}

function signatureOf(tiles){return tiles.map(tile=>[...tile].sort().join('')).join('|');}

export function generatePipePuzzle(size,seed,recentSignatures=[]){
 if(!Number.isInteger(size)||size<2)throw new TypeError('Pipe puzzle size must be an integer of at least 2');
 const random=seededRandom(seed),count=size*size,target=count-1,step={N:-size,E:1,S:size,W:-1},recent=new Set(recentSignatures);
 for(let attempt=0;attempt<128;attempt++){
  const links=Array.from({length:count},()=>[]),visited=new Set([0]),path=[0];
  function carve(index){
   if(index===target)return true;
   const options=shuffled(directions,random);
   for(const direction of options){
    const next=index+step[direction];
    if(next<0||next>=count||direction==='E'&&index%size===size-1||direction==='W'&&index%size===0||visited.has(next))continue;
    visited.add(next);path.push(next);
    if(carve(next))return true;
    path.pop();visited.delete(next);
   }
   return false;
  }
  if(!carve(0))continue;
  for(let i=0;i<path.length-1;i++){
   const from=path[i],to=path[i+1],direction=directions.find(d=>from+step[d]===to);
   links[from].push(direction);links[to].push(opposite[direction]);
  }
  const tiles=links.map(link=>link.length?[...link]:[...shapes[Math.floor(random()*shapes.length)]]);
  for(let i=0;i<count;i++){const turns=Math.floor(random()*4);for(let j=0;j<turns;j++)tiles[i]=tiles[i].map(d=>directions[(directions.indexOf(d)+1)%4]);}
  const signature=signatureOf(tiles);
  if(recent.has(signature)||connected(tiles,size))continue;
  return {size,tiles,signature,seed:seed>>>0};
 }
 throw new Error('Could not generate a fresh Pipe Works puzzle');
}
