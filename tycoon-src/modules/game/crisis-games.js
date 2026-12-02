export const crisisMiniGameKinds=['weather','equipment','malware','poaching'];
export const crisisMiniGameSeconds=35;

const roleCards=[
 {id:'repair',icon:'🧰',name:'Repair specialist'},
 {id:'build',icon:'🏗️',name:'Build specialist'},
 {id:'routes',icon:'📡',name:'Route planner'},
 {id:'power',icon:'🔋',name:'Power specialist'},
 {id:'field',icon:'🛰️',name:'Field engineer'},
 {id:'safety',icon:'🦺',name:'Safety lead'},
];
const partIcons=['🔌','📡','🧰','🔋','⚙️','🛰️'];
function rng(seed){let x=(seed>>>0)||0x6d2b79f5;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
function hash(value){let h=2166136261;for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function int(random,max){return Math.floor(random()*max);}
function shuffle(items,random){const result=[...items];for(let i=result.length-1;i>0;i--){const j=int(random,i+1);[result[i],result[j]]=[result[j],result[i]];}return result;}

export function createCrisisMiniGame(kind,seed,severity=1){
 if(!crisisMiniGameKinds.includes(kind))throw Error('This incident uses the standard response flow.');
 const tier=Math.max(1,Math.min(3,Math.floor(severity)||1)),random=rng(hash(`${seed}:${kind}:${tier}`));
 if(kind==='weather'){
  const counts=tier===1?[3,3,4]:tier===2?[3,4,5]:[4,5,6];
  const rounds=counts.map(count=>({targets:shuffle(Array.from({length:16},(_,i)=>i),random).slice(0,count)}));
  return{kind,tier,size:16,rounds};
 }
 if(kind==='equipment'){
  const pairs=3+tier,icons=shuffle(partIcons,random).slice(0,pairs);
  return{kind,tier,pairs,cards:shuffle(icons.flatMap((icon,index)=>[{id:index*2,icon,pair:index},{id:index*2+1,icon,pair:index}]),random)};
 }
 if(kind==='malware'){
  const icons=['🛡️','🔒','⚡','🧹'];
  return{kind,tier,icons,sequence:Array.from({length:3+tier},()=>int(random,icons.length))};
 }
 const required=shuffle(roleCards.map(card=>card.id),random).slice(0,1+tier);
 return{kind,tier,roles:shuffle(roleCards,random),required};
}

export function crisisMiniGameStars({completed,elapsedSeconds=crisisMiniGameSeconds,mistakes=0}){
 if(!completed)return 0;
 if(elapsedSeconds<=16&&mistakes===0)return 3;
 if(elapsedSeconds<=27&&mistakes<=3)return 2;
 return 1;
}

export function crisisMiniGameRecoveryBonus(stars){return stars>=3?-2:stars===2?-1:0;}
