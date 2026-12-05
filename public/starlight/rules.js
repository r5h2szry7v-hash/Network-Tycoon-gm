/* global module */
// Starlight's rules: palettes and star styles with the shape that unlocks them, the 100-shape level
// library, endless "Drift" levels after it, and how a saved game is read back. The page and
// tests/starlight-rules.test.mjs both run this file. Paths are drawn on a 360 x 360 board.
(function(root){
"use strict";
var palettes=[
 {name:"Deep Orbit",bg:"#080f20",bg2:"#101b32",trace:"#72d7f2",accent:"#a7bdf7",desc:"Cyan · blue",unlockLevel:1},
 {name:"Nebula",bg:"#160d22",bg2:"#24132e",trace:"#c6a0f5",accent:"#f2a9d2",desc:"Lavender · rose",unlockLevel:1},
 {name:"Aurora",bg:"#08191b",bg2:"#102926",trace:"#77d8be",accent:"#a5c9f5",desc:"Mint · teal",unlockLevel:1},
 {name:"Lunar",bg:"#101722",bg2:"#1b2633",trace:"#c7d7e8",accent:"#8ccfe0",desc:"Silver · aqua",unlockLevel:1},
 {name:"Solar Drift",bg:"#171320",bg2:"#241b2b",trace:"#ffc77a",accent:"#f49a82",desc:"Amber · coral",unlockLevel:1},
 {name:"Comet Dust",bg:"#19131b",bg2:"#2b1e25",trace:"#ffab8f",accent:"#f6d18c",desc:"Rose · gold",unlockLevel:13},
 {name:"Pulsar Blue",bg:"#0a1222",bg2:"#182641",trace:"#91a7ff",accent:"#d18df2",desc:"Iris · violet",unlockLevel:25}
];
var levels=[
 {title:"First Light",chapter:"Drifting"},
 {title:"Three Stars",chapter:"Drifting"},
 {title:"Crescent Trail",chapter:"Drifting"},
 {title:"Little Orbit",chapter:"Soft Glow"},
 {title:"Lantern",chapter:"Soft Glow"},
 {title:"Quiet Comet",chapter:"Soft Glow"},
 {title:"Moonflower",chapter:"Farther Out"},
 {title:"Faraway",chapter:"Farther Out"},
 {title:"Blue Hour",chapter:"Farther Out"},
 {title:"Sleeping Satellite",chapter:"Deep Space"},
 {title:"Nebula Fold",chapter:"Deep Space"},
 {title:"Homeward",chapter:"Deep Space"}
];
function smoothCurvePath(points){
 var path="M"+points[0].x.toFixed(2)+" "+points[0].y.toFixed(2);
 for(var i=0;i<points.length-1;i++){
  var p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
  var c1x=p1.x+(p2.x-p0.x)/6,c1y=p1.y+(p2.y-p0.y)/6;
  var c2x=p2.x-(p3.x-p1.x)/6,c2y=p2.y-(p3.y-p1.y)/6;
  path+=" C"+c1x.toFixed(2)+" "+c1y.toFixed(2)+" "+c2x.toFixed(2)+" "+c2y.toFixed(2)+" "+p2.x.toFixed(2)+" "+p2.y.toFixed(2)
 }
 return path
}
function fitShapeToBoard(path){
 var pairPattern=/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,maxRadius=0;
 path.replace(pairPattern,function(match,sx,sy){maxRadius=Math.max(maxRadius,Math.hypot(Number(sx)-180,Number(sy)-180));return match});
 var scale=Math.min(1,136/Math.max(1,maxRadius));
 return path.replace(pairPattern,function(match,sx,sy){var x=(Number(sx)-180)*scale,y=(Number(sy)-180)*scale;return (180+x).toFixed(2)+" "+(180+y).toFixed(2)})
}
function buildSmoothShapeLibrary(){
 var waves=[],spirals=[],arcs=[],ovals=[],squiggles=[],amplitudes=[48,66,84,102,120];
 function seeded(seed){return function(){seed=(seed*48271)%2147483647;return seed/2147483647}}
 function sampleCurve(fn,count){var points=[];for(var i=0;i<=count;i++){var u=i/count,p=fn(u);points.push({x:p.x,y:p.y})}return fitShapeToBoard(smoothCurvePath(points))}
 for(var cycles=1;cycles<=5;cycles++){
  for(var ai=0;ai<amplitudes.length;ai++){
   var amplitude=amplitudes[ai];
   waves.push({kind:"wave",d:sampleCurve(function(u){return{x:34+292*u,y:180+amplitude*Math.sin(2*Math.PI*cycles*u)}},Math.max(72,cycles*24))})
  }
 }
 var profiles=[
  {curve:.78,rx:1,ry:.72,phase:0},
  {curve:.94,rx:1.16,ry:.84,phase:.14},
  {curve:1.08,rx:.82,ry:1.12,phase:-.10},
  {curve:1.22,rx:1.05,ry:.98,phase:.25},
  {curve:1.36,rx:.9,ry:1.2,phase:-.2}
 ];
 for(var turns=1;turns<=5;turns++){
  for(var pi=0;pi<profiles.length;pi++){
   var profile=profiles[pi],samples=Math.max(100,turns*48);
   spirals.push({kind:"spiral",turns:turns,spacing:pi+1,d:sampleCurve(function(u){
    var radius=14+108*Math.pow(u,profile.curve),angle=2*Math.PI*turns*u+profile.phase;
    return{x:180+radius*profile.rx*Math.cos(angle),y:180+radius*profile.ry*Math.sin(angle)}
   },samples)})
  }
 }
 for(var ar=0;ar<20;ar++){
  var arcRng=seeded(9401+ar*97),arcRx=68+(ar%5)*10,arcRy=54+Math.floor(ar/5)*13;
  var arcStart=-Math.PI/2+ar*.31,arcSweep=Math.PI*(1.13+(ar%6)*.105),arcTilt=(arcRng()-.5)*1.2,arcCx=180+(arcRng()-.5)*28,arcCy=180+(arcRng()-.5)*24;
  arcs.push({kind:"arc",d:sampleCurve(function(u){
   var t=arcStart+arcSweep*u,co=Math.cos(arcTilt),si=Math.sin(arcTilt),x=arcRx*Math.cos(t),y=arcRy*Math.sin(t);
   return{x:arcCx+x*co-y*si,y:arcCy+x*si+y*co}
  },144)})
 }
 for(var oi=0;oi<15;oi++){
  var ovalRng=seeded(17389+oi*131),ovalRx=55+(oi%5)*12,ovalRy=42+Math.floor(oi/5)*17;
  var ovalStart=-Math.PI/2+oi*.23,ovalSweep=2*Math.PI-(.27+(oi%5)*.12),ovalTilt=(ovalRng()-.5)*1.5;
  var ovalCx=180+(ovalRng()-.5)*22,ovalCy=180+(ovalRng()-.5)*22;
  ovals.push({kind:"oval",d:sampleCurve(function(u){
   var t=ovalStart+ovalSweep*u,co=Math.cos(ovalTilt),si=Math.sin(ovalTilt),x=ovalRx*Math.cos(t),y=ovalRy*Math.sin(t);
   return{x:ovalCx+x*co-y*si,y:ovalCy+x*si+y*co}
  },156)})
 }
 for(var qi=0;qi<15;qi++){
  var qRng=seeded(38191+qi*193),qCycles=1.6+(qi%6)*.47,qAmp=42+qRng()*50,qSecondary=10+qRng()*25;
  var qFreq=1.1+qRng()*1.8,qPhase=qRng()*Math.PI*2,qPhase2=qRng()*Math.PI*2,qTilt=(qRng()-.5)*.8;
  squiggles.push({kind:"squiggle",d:sampleCurve(function(u){
   var primary=qAmp*Math.sin(2*Math.PI*qCycles*u+qPhase),secondary=qSecondary*Math.sin(2*Math.PI*qFreq*u+qPhase2),ease=Math.sin(Math.PI*u),drift=(u-.5)*14*ease;
   var x=34+292*u,y=180+primary+secondary+drift,co=Math.cos(qTilt),si=Math.sin(qTilt),dx=x-180,dy=y-180;
   return{x:180+dx*co-dy*si,y:180+dx*si+dy*co}
  },144)})
 }
 var ordered=[];
 for(var mix=0;mix<15;mix++)ordered.push(waves[mix],spirals[mix],arcs[mix],ovals[mix],squiggles[mix]);
 for(var rest=15;rest<20;rest++)ordered.push(waves[rest],spirals[rest],arcs[rest]);
 for(var tail=20;tail<25;tail++)ordered.push(waves[tail],spirals[tail]);
 return ordered
}
var shapeLibrary=buildSmoothShapeLibrary();
var libraryAdjectives=["Quiet","Silver","Wandering","Velvet","Hidden","Frosted","Soft","Distant","Glowing","Amber","Lunar","Gentle"];
var libraryNouns=["Ribbon","Lantern","Bloom","Current","Spiral","Comet","Petal","Sail","Echo","Orbit","Whisper","Arc"];
var libraryRegions=[{name:"Nebula Fields",color:"#8a6bc3"},{name:"Aurora Reach",color:"#42a88f"},{name:"Comet Veil",color:"#c47c60"},{name:"Deep Current",color:"#6285c9"},{name:"Stellar Expanse",color:"#a66da8"}];
var namedLevels=levels.length;
for(var libraryIndex=0;libraryIndex<shapeLibrary.length;libraryIndex++){
 if(libraryIndex<namedLevels){levels[libraryIndex].d=shapeLibrary[libraryIndex].d;levels[libraryIndex].shapeKind=shapeLibrary[libraryIndex].kind;continue}
 var regionOffset=Math.floor((libraryIndex-12)/12),libraryRegion=libraryRegions[regionOffset%libraryRegions.length];
 levels.push({
  title:libraryAdjectives[libraryIndex%libraryAdjectives.length]+" "+libraryNouns[(libraryIndex*5+3)%libraryNouns.length]+" "+(libraryIndex+1),
  chapter:libraryRegion.name+(regionOffset>=libraryRegions.length?" "+(Math.floor(regionOffset/libraryRegions.length)+1):""),
  d:shapeLibrary[libraryIndex].d,shapeKind:shapeLibrary[libraryIndex].kind,regionGlow:libraryRegion.color
 })
}
var starStyles=[{name:"Quiet",desc:"A few gentle stars",unlockLevel:1},{name:"Aurora",desc:"More colored glimmers",unlockLevel:13},{name:"Stardust",desc:"A fuller starfield",unlockLevel:25}];
function generateLevel(number){
 var baseIndex=(number-101)%shapeLibrary.length,base=levels[baseIndex],cycle=Math.floor((number-101)/shapeLibrary.length)+1;
 var regionIndex=Math.floor((number-101)/12),region=libraryRegions[regionIndex%libraryRegions.length];
 var angle=((number-100)*137.50776405003785)*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle);
 var pairPattern=/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g;
 var d=base.d.replace(pairPattern,function(match,sx,sy){
  var x=Number(sx)-180,y=Number(sy)-180;
  return (180+x*co-y*si).toFixed(2)+" "+(180+x*si+y*co).toFixed(2)
 });
 return {title:base.title+" · Drift "+cycle,chapter:region.name+(regionIndex>=libraryRegions.length?" "+(Math.floor(regionIndex/libraryRegions.length)+1):""),d:d,shapeKind:base.shapeKind,regionGlow:region.color}
}
function getLevel(number){return number<=levels.length?levels[number-1]:generateLevel(number)}
// Saved progress as the page stores it (localStorage "starlightTracer"), with anything missing or broken
// replaced by the defaults.
function loadState(stored){
 stored=stored&&typeof stored==="object"?stored:{};
 /* New players start with music off and the finish chime on. Saves that already hold a choice keep it. */
var state={theme:stored.theme||"Deep Orbit",level:Math.max(1,Number(stored.level)||1),highestLevel:Math.max(1,Number(stored.highestLevel)||Number(stored.level)||1),starStyle:stored.starStyle||"Quiet",sound:"sound" in stored?!!stored.sound:true,music:"music" in stored?stored.music!==false:false,haptics:stored.haptics!==false,ignoreDeviceReducedMotion:!!stored.ignoreDeviceReducedMotion,autoTrace:!!stored.autoTrace,colorStudio:stored.colorStudio||null};

var colorStudioState=state.colorStudio&&typeof state.colorStudio==="object"?state.colorStudio:{scene:0,selectedColor:0,guided:false,fills:{}};
if(!colorStudioState.fills||typeof colorStudioState.fills!=="object")colorStudioState.fills={};
colorStudioState.scene=Math.max(0,Math.min(13,Number(colorStudioState.scene)||0));
colorStudioState.selectedColor=Math.max(0,Math.min(11,Number(colorStudioState.selectedColor)||0));
colorStudioState.guided=!!colorStudioState.guided;
state.colorStudio=colorStudioState;
 return state
}
// The message for shapes newly reached, if they unlock something (one message, the first unlock).
function unlockMessage(oldHigh,newHigh){
 if(oldHigh<13&&newHigh>=13)return "Comet Dust palette and Aurora stars unlocked";
 if(oldHigh<25&&newHigh>=25)return "Pulsar Blue palette and Stardust unlocked";
 return null
}
// The point along a traced path (samples of {x,y,length}) nearest to a finger, searched between
// minLength and maxLength so a trace cannot jump ahead.
function nearestOnPath(pathSamples,totalLength,point,minLength,maxLength){var min=Math.max(0,minLength==null?0:minLength),max=Math.min(totalLength,maxLength==null?totalLength:maxLength),segments=Math.max(1,pathSamples.length-1),first=Math.max(0,Math.floor(min/totalLength*segments)-1),last=Math.min(segments-1,Math.ceil(max/totalLength*segments)+1),bestD=Infinity,bestL=min;for(var i=first;i<=last;i++){var a=pathSamples[i],b=pathSamples[i+1],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy,t=len2?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/len2)):0,px=a.x+t*dx,py=a.y+t*dy,ex=point.x-px,ey=point.y-py,d=ex*ex+ey*ey;if(d<bestD){bestD=d;bestL=a.length+t*(b.length-a.length)}}return {length:bestL,distance:Math.sqrt(bestD)}}
var api={palettes:palettes,starStyles:starStyles,levels:levels,namedLevels:namedLevels,shapeLibrary:shapeLibrary,libraryRegions:libraryRegions,
 generateLevel:generateLevel,getLevel:getLevel,loadState:loadState,unlockMessage:unlockMessage,nearestOnPath:nearestOnPath};
root.StarlightRules=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
