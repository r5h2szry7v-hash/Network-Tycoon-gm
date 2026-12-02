









export const modes = {
  casual: { openingCash: 200_000, buildMultiplier: 0.75, acquisitionMultiplier: 1.3, operatingMultiplier: 0.8, churnMultiplier: 0.65 },
  balanced: { openingCash: 150_000, buildMultiplier: 1, acquisitionMultiplier: 1, operatingMultiplier: 1, churnMultiplier: 1 },
}         ;

export const technologies = {
  wireless: { name: 'Wide Wireless', buildMultiplier: 0.65, capacityRatio: 0.45, maintenance: 360, reliability: 0.965, duration: 3 },
  coax: { name: 'Classic Coax', buildMultiplier: 0.9, capacityRatio: 0.75, maintenance: 475, reliability: 0.975, duration: 6 },
  fiber: { name: 'Fast Fiber', buildMultiplier: 1.2, capacityRatio: 1, maintenance: 260, reliability: 0.993, duration: 9 },
}         ;

export const prices = {
  value: { residential: 49, business: 129, attractiveness: 1.2, churn: 0.85, satisfaction: 3 },
  standard: { residential: 65, business: 169, attractiveness: 1, churn: 1, satisfaction: 0 },
  premium: { residential: 85, business: 229, attractiveness: 0.78, churn: 1.25, satisfaction: -3 },
}         ;

// Invented city economics for balancing, not operator market data.
export const districtTemplates                     = [
  { id:'north',name:'North Oaks',type:'suburb',premises:200,buildCost:85_000,baseAdoption:.095,competitorShare:.1,adjacent:['maple','center'] },
  { id:'maple',name:'Maple Park',type:'suburb',premises:260,buildCost:110_000,baseAdoption:.09,competitorShare:.18,adjacent:['north','east','center'] },
  { id:'east',name:'East Meadow',type:'suburb',premises:290,buildCost:120_000,baseAdoption:.085,competitorShare:.22,adjacent:['maple','ridge'] },
  { id:'ridge',name:'Sunset Ridge',type:'suburb',premises:185,buildCost:92_000,baseAdoption:.1,competitorShare:.08,adjacent:['east','grove'] },
  { id:'center',name:'Cedar Flats',type:'mdu',premises:410,buildCost:125_000,baseAdoption:.115,competitorShare:.25,adjacent:['north','maple','square','harbor'] },
  { id:'harbor',name:'Harbor Towers',type:'mdu',premises:360,buildCost:130_000,baseAdoption:.105,competitorShare:.3,adjacent:['center','square','shore'] },
  { id:'square',name:'Market Square',type:'business',premises:125,buildCost:140_000,baseAdoption:.08,competitorShare:.2,adjacent:['center','harbor','industrial'] },
  { id:'industrial',name:'Commerce Yard',type:'business',premises:110,buildCost:115_000,baseAdoption:.085,competitorShare:.16,adjacent:['square','grove'] },
  { id:'grove',name:'Pine Grove',type:'rural',premises:95,buildCost:110_000,baseAdoption:.105,competitorShare:.04,adjacent:['ridge','industrial','farms'] },
  { id:'farms',name:'West Farms',type:'rural',premises:70,buildCost:115_000,baseAdoption:.11,competitorShare:.02,adjacent:['grove','shore'] },
  { id:'shore',name:'Lakeshore',type:'development',premises:230,buildCost:95_000,baseAdoption:.07,competitorShare:.07,adjacent:['harbor','farms','newtown'] },
  { id:'newtown',name:'Newhaven',type:'development',premises:310,buildCost:115_000,baseAdoption:.065,competitorShare:.03,adjacent:['shore'] },
];

export const firstWords = ['Cedar','Copper','Crystal','Golden','Maple','Silver','Pine','Sunny','River','Oak','Emerald','Willow']         ;
export const secondWords = ['Bay','Falls','Hills','Springs','Valley','Grove','Harbor','Ridge','Creek','Haven','Point','Crossing']         ;
export const companyFirstWords = ['Beacon','Bright','Copper','Evergreen','Frontier','Golden','Lightning','Nova','Pioneer','Rocket','Summit','Turbo']         ;
export const companySecondWords = ['Broadband','Networks','Connect','Communications','Fiber','Link','Internet','Wave','Signal','Telecom','Digital','Net']         ;
export const companyLogos = [
  {icon:'⚡',label:'Lightning'}, {icon:'🌐',label:'Globe'}, {icon:'🚀',label:'Rocket'},
  {icon:'🦊',label:'Fox'}, {icon:'🌲',label:'Pine'}, {icon:'🦅',label:'Eagle'},
  {icon:'🌊',label:'Wave'}, {icon:'💎',label:'Gem'}, {icon:'⭐',label:'Star'},
  {icon:'🛰️',label:'Satellite'}, {icon:'🐺',label:'Wolf'}, {icon:'🔥',label:'Flame'},
]         ;
