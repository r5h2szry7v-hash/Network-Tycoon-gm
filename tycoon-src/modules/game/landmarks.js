// Stable district identities. Frontier landmarks are derived from the district type.
const named={
 north:{name:'Oak Commons',icon:'🌳',type:'oak',tag:'COMMONS'},
 maple:{name:'Maple Playground',icon:'🛝',type:'playground',tag:'PLAYGROUND'},
 east:{name:'Meadow Gardens',icon:'🌻',type:'garden',tag:'GARDENS'},
 ridge:{name:'Sunset Lookout',icon:'🌄',type:'lookout',tag:'LOOKOUT'},
 center:{name:'Cedar Courtyard',icon:'🏘️',type:'plaza',tag:'COURTYARD'},
 harbor:{name:'Harbor Pier',icon:'⚓',type:'waterfront',tag:'PIER'},
 square:{name:'Market Fountain',icon:'⛲',type:'fountain',tag:'FOUNTAIN'},
 industrial:{name:'Commerce Depot',icon:'🏭',type:'industrial',tag:'DEPOT'},
 grove:{name:'Pine Trailhead',icon:'🌲',type:'forest',tag:'TRAILHEAD'},
 farms:{name:'West Farmstead',icon:'🚜',type:'farm',tag:'FARMSTEAD'},
 shore:{name:'Lakeside Marina',icon:'🛶',type:'marina',tag:'MARINA'},
 newtown:{name:'Newhaven Pavilion',icon:'🎡',type:'pavilion',tag:'PAVILION'},
};
const frontier={suburb:{icon:'🏡',type:'park',tag:'GREEN'},mdu:{icon:'🏢',type:'plaza',tag:'COURT'},business:{icon:'🏙️',type:'plaza',tag:'SQUARE'},rural:{icon:'🌾',type:'farm',tag:'FIELDS'},development:{icon:'🏗️',type:'garden',tag:'GROVE'}};
export function landmarkForDistrict(district){
 if(named[district.id])return named[district.id];
 const fallback=frontier[district.type]??frontier.suburb;
 return {...fallback,name:`${district.name} ${fallback.tag[0]}${fallback.tag.slice(1).toLowerCase()}`};
}
export function landmarkGrowth(district,premises){
 if(district.status!=='active'&&district.status!=='upgrading')return 0;
 if((district.outageMonths||0)>0||district.deferredRepair)return 0;
 const adoption=Math.max(0,(district.subscribers||0)/Math.max(1,premises));
 const satisfaction=Number.isFinite(district.satisfaction)?district.satisfaction:70;
 if(adoption>=.55&&satisfaction>=80)return 2;
 if(adoption>=.25&&satisfaction>=65)return 1;
 return 0;
}
