// Visual seasons are derived from the simulation month. They do not affect finances.
export const seasons=[
 {id:'spring',name:'Spring',icon:'🌸',sky:'#d8f5ed',ground:'#bde9c3'},
 {id:'summer',name:'Summer',icon:'☀️',sky:'#ddf5e9',ground:'#9cddae'},
 {id:'autumn',name:'Fall',icon:'🍂',sky:'#fbe9d5',ground:'#dbbb83'},
 {id:'winter',name:'Winter',icon:'❄️',sky:'#e6f0f8',ground:'#d4e7e6'},
];
export function seasonForMonth(month){
 const safe=Number.isFinite(month)?Math.max(1,Math.floor(month)):1;
 return seasons[Math.floor(((safe-1)%12)/3)];
}
export function districtAppearance(district,premises){
 const active=district.status==='active'||district.status==='upgrading';
 const adoption=Math.min(1,Math.max(0,(district.subscribers||0)/Math.max(1,premises)));
 const satisfaction=Number.isFinite(district.satisfaction)?district.satisfaction:70;
 const impaired=(district.outageMonths||0)>0||Boolean(district.deferredRepair);
 const contested=(district.competitorBonus||0)>.04;
 return {active,adoption,satisfaction,impaired,contested,
  prosperity:active&&!impaired&&adoption>=.48&&satisfaction>=65,
  lively:active&&!impaired&&adoption>=.22&&satisfaction>=55,
  struggling:active&&(impaired||satisfaction<55)};
}
