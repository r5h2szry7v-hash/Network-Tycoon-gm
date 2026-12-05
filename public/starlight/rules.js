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
 {name:"Pulsar Blue",bg:"#0a1222",bg2:"#182641",trace:"#91a7ff",accent:"#d18df2",desc:"Iris · violet",unlockLevel:25},
 {name:"Sunrise",bg:"#1a1120",bg2:"#2b1a2b",trace:"#ffb38a",accent:"#ffd98a",desc:"Peach · honey",unlockLevel:55},
 {name:"Sea Glass",bg:"#08181c",bg2:"#0f2a2e",trace:"#8fe3d0",accent:"#b7d8ff",desc:"Seafoam · sky",unlockLevel:115},
 {name:"Twilight Plum",bg:"#150f1f",bg2:"#251634",trace:"#d7a6ff",accent:"#ff9fc6",desc:"Plum · blush",unlockLevel:160},
 {name:"Moonbeam",bg:"#0e121b",bg2:"#1a2130",trace:"#e8eefc",accent:"#a9c8ff",desc:"Pearl · ice",unlockLevel:190}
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
// Star pictures: real constellations and picture shapes, traced star to star. Each lists its stars in
// tracing order (no line is ever traced twice) and a soft drawing ("art") revealed when it is finished.
// Art items are {d, fill} or {d, stroke, width}; they use the same 360 x 360 board as the stars.
var starPictures=[
 {id:"big-dipper",kind:"constellation",title:"The Big Dipper",
  fact:"Sailors followed the two stars at the end of the bowl to find the North Star.",
  stars:[[62,128],[110,110],[148,122],[184,140],[194,194],[268,204],[280,138],[184,140]],
  art:[{d:"M184 140 L194 194 L268 204 L280 138 Z",fill:"#8fb8ff"},{d:"M62 128 L110 110 L148 122 L184 140",stroke:"#8fb8ff",width:15}]},
 {id:"whale",kind:"picture",title:"A Gentle Whale",
  fact:"Blue whales are the biggest animals that have ever lived, even bigger than dinosaurs.",
  stars:[[62,192],[90,146],[158,124],[226,136],[262,162],[300,124],[290,170],[304,206],[258,190],[214,224],[140,234],[86,220]],
  art:[{d:"M62 192 C68 160 100 130 158 124 C212 120 246 140 262 162 L300 124 L290 170 L304 206 L258 190 C240 214 200 230 140 234 C100 236 70 220 62 192 Z",fill:"#6fa8dc"},{d:"M80 208 C120 222 180 224 230 206",stroke:"#d8ecff",width:10},{d:"M118 160 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0",fill:"#1b2a44"}]},
 {id:"cassiopeia",kind:"constellation",title:"Cassiopeia",
  fact:"Cassiopeia's W of stars circles the North Star all night long.",
  stars:[[58,142],[114,204],[170,152],[230,208],[298,136]],
  art:[{d:"M52 232 L58 142 L114 204 L170 152 L230 208 L298 136 L304 236 Z",fill:"#f2c46d"},{d:"M58 142 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M170 152 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M298 136 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0",fill:"#f6a6c1"}]},
 {id:"rocket",kind:"picture",title:"Little Rocket",
  fact:"A rocket has to fly about 28,000 kilometres an hour to stay in orbit around Earth.",
  stars:[[180,48],[214,106],[214,214],[252,262],[210,250],[180,290],[150,250],[108,262],[146,214],[146,106]],
  art:[{d:"M180 48 C204 70 214 92 214 110 L214 214 L252 262 L210 250 L150 250 L108 262 L146 214 L146 110 C146 92 156 70 180 48 Z",fill:"#dfe8f6"},{d:"M180 152 m-17 0 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0",fill:"#7cc8f0"},{d:"M156 252 C164 270 172 284 180 292 C188 284 196 270 204 252 Z",fill:"#ffb066"}]},
 {id:"orion",kind:"constellation",title:"Orion the Hunter",
  fact:"Orion's Belt is three stars in an almost perfect row, easy to spot on a winter night.",
  stars:[[228,104],[134,98],[164,176],[184,182],[204,188],[236,268],[138,262],[164,176]],
  art:[{d:"M134 98 C150 84 214 88 228 104 L216 176 L236 268 L138 262 L156 178 Z",fill:"#9db7ff"},{d:"M150 176 L218 190",stroke:"#f2c46d",width:12},{d:"M104 84 C68 130 68 214 104 260",stroke:"#f6a6c1",width:7}]},
 {id:"paw",kind:"picture",title:"Paw Print",
  fact:"A dog's paw pads are thick and bouncy, like built-in sneakers.",
  stars:[[100,170],[142,118],[218,118],[260,170],[224,206],[234,250],[206,274],[180,262],[154,274],[126,250],[136,206],[180,192]],
  art:[{d:"M136 206 C150 192 210 192 224 206 C240 222 240 256 206 274 C194 280 186 262 180 262 C174 262 166 280 154 274 C120 256 120 222 136 206 Z",fill:"#e6a77d"},{d:"M100 170 m-20 0 a20 24 0 1 0 40 0 a20 24 0 1 0 -40 0 M142 118 m-20 0 a20 24 0 1 0 40 0 a20 24 0 1 0 -40 0 M218 118 m-20 0 a20 24 0 1 0 40 0 a20 24 0 1 0 -40 0 M260 170 m-20 0 a20 24 0 1 0 40 0 a20 24 0 1 0 -40 0",fill:"#e6a77d"}]},
 {id:"leo",kind:"constellation",title:"Leo the Lion",
  fact:"Leo's mane is a backwards question mark of stars called the Sickle.",
  stars:[[166,76],[128,92],[140,132],[118,168],[112,212],[246,206],[298,190],[248,150],[140,132]],
  art:[{d:"M140 132 m-46 0 a46 50 0 1 0 92 0 a46 50 0 1 0 -92 0",fill:"#f2b45e"},{d:"M150 150 C190 140 240 142 298 188 C270 214 220 222 150 214 Z",fill:"#f6d08a"},{d:"M298 190 C318 180 326 160 316 146",stroke:"#f2b45e",width:8}]},
 {id:"sailboat",kind:"picture",title:"Starlight Sailboat",
  fact:"Long ago, sailors crossed whole oceans by steering with the stars.",
  stars:[[118,214],[190,52],[272,214],[192,236],[290,238],[256,282],[124,282],[92,238],[170,238]],
  art:[{d:"M190 52 L118 214 L190 214 Z",fill:"#f4f1e6"},{d:"M192 52 L272 214 L192 214 Z",fill:"#cfe3ff"},{d:"M92 238 L290 238 L256 282 L124 282 Z",fill:"#c98a5c"},{d:"M60 296 C110 286 150 300 190 294 C230 288 270 300 310 292",stroke:"#7cc8f0",width:8}]},
 {id:"scorpius",kind:"constellation",title:"Scorpius",
  fact:"The scorpion's heart is Antares, a red giant star hundreds of times wider than the Sun.",
  stars:[[96,62],[124,84],[146,116],[156,152],[164,188],[182,220],[210,246],[244,258],[274,246],[286,218],[268,198]],
  art:[{d:"M96 62 C140 90 150 130 160 180 C170 230 230 270 280 240 C292 226 286 206 268 198",stroke:"#f08a7a",width:16},{d:"M146 116 m-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0",fill:"#ff6f61"}]},
 {id:"cat",kind:"picture",title:"Moon Cat",
  fact:"Cats can see in light about six times dimmer than people need.",
  stars:[[180,276],[116,248],[88,186],[100,122],[106,56],[150,100],[210,100],[254,56],[260,122],[272,186],[244,248],[192,274]],
  art:[{d:"M180 276 C130 272 92 236 88 186 C86 150 96 128 100 122 L106 56 L150 100 C170 94 190 94 210 100 L254 56 L260 122 C266 132 274 150 272 186 C268 236 230 272 180 276 Z",fill:"#b9a6e6"},{d:"M146 170 m-12 0 a12 15 0 1 0 24 0 a12 15 0 1 0 -24 0 M214 170 m-12 0 a12 15 0 1 0 24 0 a12 15 0 1 0 -24 0",fill:"#f6e58d"},{d:"M168 214 L192 214 L180 228 Z",fill:"#f6a6c1"}]}
];
// Pack 2, "More constellations". Each pack lands after the one before it, or after a saved journey's
// furthest shape if that is later, so no shape a player has already seen changes.
var moreConstellations=[
 {id:"little-dipper",kind:"constellation",title:"The Little Dipper",
  fact:"The star at the end of the Little Dipper's handle is Polaris, the North Star. It barely moves all night.",
  stars:[[64,76],[106,96],[140,132],[168,180],[236,212],[266,160],[204,136],[168,180]],
  art:[{d:"M168 180 L236 212 L266 160 L204 136 Z",fill:"#9fc4ff"},{d:"M64 76 L106 96 L140 132 L168 180",stroke:"#9fc4ff",width:14},{d:"M64 76 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0",fill:"#f6e58d"}]},
 {id:"lyra",kind:"constellation",title:"Lyra the Harp",
  fact:"Vega, Lyra's brightest star, was the North Star 12,000 years ago, and it will be again one day.",
  stars:[[118,72],[164,140],[150,250],[236,268],[250,156],[164,140]],
  art:[{d:"M164 140 L150 250 L236 268 L250 156 Z",fill:"#c9b6f2"},{d:"M182 150 L172 256 M204 154 L194 262 M226 156 L216 266",stroke:"#f4efff",width:4},{d:"M118 72 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0",fill:"#bfe3ff"}]},
 {id:"pegasus",kind:"constellation",title:"Pegasus the Winged Horse",
  fact:"The Great Square of Pegasus is so wide that about 30 full Moons could sit side by side across it.",
  stars:[[56,234],[110,214],[168,196],[172,98],[286,92],[288,200],[168,196]],
  art:[{d:"M168 196 L172 98 L286 92 L288 200 Z",fill:"#a9c8f5"},{d:"M56 234 C80 220 130 204 168 196",stroke:"#a9c8f5",width:16},{d:"M196 96 C190 64 216 36 262 34 C246 46 244 52 256 56 C238 62 236 70 248 76 C230 80 226 86 236 92 C220 94 208 96 196 96 Z",fill:"#f4f1e6"}]},
 {id:"gemini",kind:"constellation",title:"Gemini the Twins",
  fact:"The twins' heads are two bright stars side by side, named Castor and Pollux.",
  stars:[[80,290],[100,236],[112,176],[118,112],[130,60],[214,70],[218,130],[214,192],[226,240],[244,288]],
  art:[{d:"M80 292 L100 236 L112 176 L118 112 L130 60",stroke:"#9fd6f0",width:22},{d:"M214 70 L218 130 L214 192 L226 240 L244 290",stroke:"#f6c27a",width:22},{d:"M130 60 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0",fill:"#9fd6f0"},{d:"M214 70 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0",fill:"#f6c27a"}]},
 {id:"taurus",kind:"constellation",title:"Taurus the Bull",
  fact:"Aldebaran, the bull's red eye, is a giant star about 44 times wider than the Sun.",
  stars:[[256,58],[204,136],[176,164],[148,196],[212,206],[300,150]],
  art:[{d:"M148 196 L204 136 L240 150 L212 206 Z",fill:"#e8b48a"},{d:"M204 136 C222 100 240 76 256 58 M212 206 C250 190 280 170 300 150",stroke:"#f4e3c8",width:9},{d:"M212 206 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0",fill:"#ff7a5c"},{d:"M80 86 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M96 76 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M92 96 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M108 90 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M72 102 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0",fill:"#cfe3ff"}]},
 {id:"bootes",kind:"constellation",title:"Bo\u00f6tes the Herdsman",
  fact:"Follow the curve of the Big Dipper's handle and you'll arc to Arcturus, Bo\u00f6tes's bright orange star.",
  stars:[[150,276],[216,198],[224,118],[176,52],[126,104],[130,192],[150,276]],
  art:[{d:"M150 276 L216 198 L224 118 L176 52 L126 104 L130 192 Z",fill:"#9db7ff"},{d:"M150 276 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0",fill:"#ffb066"}]},
 {id:"northern-crown",kind:"constellation",title:"The Northern Crown",
  fact:"The Northern Crown is a little half circle of stars. Its brightest jewel is called Alphecca.",
  stars:[[70,150],[96,206],[140,244],[190,256],[238,240],[276,200],[294,148]],
  art:[{d:"M70 150 C80 230 140 262 190 262 C246 262 290 220 294 148 L274 160 C268 214 236 238 190 238 C146 238 100 212 92 160 Z",fill:"#f2c46d"},{d:"M140 244 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0",fill:"#f6a6c1"}]},
 {id:"southern-cross",kind:"constellation",title:"The Southern Cross",
  fact:"The Southern Cross is the smallest constellation of all, and it shines on the flags of Australia and New Zealand.",
  stars:[[176,54],[256,166],[186,300],[110,150],[176,54]],
  art:[{d:"M176 54 L256 166 L186 300 L110 150 Z",fill:"#7fa6e8"},{d:"M176 54 L186 300 M110 150 L256 166",stroke:"#f4f1e6",width:10}]},
 {id:"draco",kind:"constellation",title:"Draco the Dragon",
  fact:"Draco curls between the two Dippers. About 5,000 years ago its star Thuban was the North Star.",
  stars:[[306,290],[256,262],[204,270],[160,240],[170,190],[220,168],[238,120],[196,92],[150,96],[108,112],[92,66],[140,52],[150,96]],
  art:[{d:"M306 290 C280 270 240 262 204 270 C170 276 150 250 160 220 C170 186 220 184 234 140 C242 110 220 92 196 92 L150 96",stroke:"#7fd1a8",width:14},{d:"M150 96 L108 112 L92 66 L140 52 Z",fill:"#7fd1a8"},{d:"M126 74 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0",fill:"#f6e58d"}]},
 {id:"andromeda",kind:"constellation",title:"Andromeda",
  fact:"The fuzzy patch near Andromeda is a whole galaxy, the farthest thing most people can see with just their eyes.",
  stars:[[92,108],[120,172],[160,236],[236,226],[296,176]],
  art:[{d:"M92 108 C100 150 130 210 160 236 C200 240 260 214 296 176",stroke:"#d9b8f0",width:16},{d:"M160 92 m-34 0 a34 13 0 1 0 68 0 a34 13 0 1 0 -68 0",fill:"#e8dcff"},{d:"M160 92 m-10 0 a10 5 0 1 0 20 0 a10 5 0 1 0 -20 0",fill:"#fff8e6"}]}
];
// Pack 3, "Ocean friends".
var oceanFriends=[
 {id:"octopus",kind:"picture",title:"Friendly Octopus",fact:"An octopus has three hearts and blue blood.",stars:[[70,290],[112,228],[118,156],[148,86],[212,86],[242,156],[248,228],[290,290],[226,252],[206,302],[180,254],[154,302],[134,252],[70,290]],art:[{d:"M112 228 C100 180 110 100 180 84 C250 100 260 180 248 228 Z",fill:"#e58fb4"},{d:"M112 228 C100 260 84 280 70 290 M134 240 C140 270 150 290 154 302 M180 240 C180 270 180 290 180 300 M226 240 C220 270 210 290 206 302 M248 228 C260 260 276 280 290 290",stroke:"#e58fb4",width:12},{d:"M156 170 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M204 170 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0",fill:"#1b2a44"}]},
 {id:"seahorse",kind:"picture",title:"Sleepy Seahorse",fact:"Seahorse dads carry the babies in a pouch until they hatch.",stars:[[60,110],[116,92],[150,56],[182,96],[204,156],[196,222],[168,268],[200,302],[244,288],[236,248],[204,258]],art:[{d:"M60 110 L116 92 L150 56 L182 96 C210 130 214 190 196 222 C186 246 172 262 168 268 C150 230 130 190 136 140 C120 128 90 122 60 110 Z",fill:"#f2b45e"},{d:"M168 268 C176 300 230 306 244 288 C252 266 236 248 214 254",stroke:"#f2b45e",width:12},{d:"M144 92 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0",fill:"#1b2a44"},{d:"M182 96 L198 84 M196 130 L214 124 M204 170 L222 168",stroke:"#f6d08a",width:5}]},
 {id:"turtle",kind:"picture",title:"Sea Turtle",fact:"Sea turtles swim thousands of kilometres and still find the beach where they hatched.",stars:[[308,178],[262,152],[270,96],[210,118],[140,118],[96,90],[108,150],[56,186],[110,214],[92,268],[146,238],[210,240],[262,276],[262,206],[308,178]],art:[{d:"M108 150 C120 112 236 108 262 152 C272 196 252 240 210 240 L146 238 C110 232 96 196 108 150 Z",fill:"#7fbf8e"},{d:"M262 152 C290 150 312 166 308 178 C304 196 280 206 262 206 Z",fill:"#a8d8a0"},{d:"M262 152 L270 96 L210 118 Z M140 118 L96 90 L108 150 Z M146 238 L92 268 L110 214 Z M210 240 L262 276 L262 206 Z",fill:"#a8d8a0"},{d:"M150 140 L184 128 L218 140 L226 180 L196 212 L156 210 L134 180 Z",stroke:"#4f8f5e",width:5},{d:"M290 172 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0",fill:"#1b2a44"}]},
 {id:"jellyfish",kind:"picture",title:"Glowing Jellyfish",fact:"Jellyfish have no brain, no heart and no bones, and they have drifted through the sea for over 500 million years.",stars:[[96,170],[116,98],[180,70],[244,98],[264,170],[244,232],[262,290],[216,240],[200,300],[176,236],[150,296],[130,232],[104,286],[96,170]],art:[{d:"M96 170 C96 110 130 70 180 70 C230 70 264 110 264 170 C240 186 120 186 96 170 Z",fill:"#c9a6f2"},{d:"M130 180 C120 220 140 250 104 286 M160 182 C170 230 140 260 150 296 M200 182 C190 230 220 260 200 300 M232 180 C250 220 230 250 262 290",stroke:"#e3d0ff",width:7},{d:"M150 120 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M200 104 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0",fill:"#f4efff"}]},
 {id:"crab",kind:"picture",title:"Busy Crab",fact:"Crabs walk sideways because their legs bend best that way.",stars:[[64,100],[100,146],[128,176],[180,160],[232,176],[260,146],[296,100],[292,152],[250,222],[292,256],[214,246],[180,262],[146,246],[68,256],[110,222],[68,152]],art:[{d:"M110 222 C96 190 120 160 180 160 C240 160 264 190 250 222 C236 252 124 252 110 222 Z",fill:"#f08a7a"},{d:"M64 100 C50 130 58 150 68 152 L100 146 Z M296 100 C310 130 302 150 292 152 L260 146 Z",fill:"#f08a7a"},{d:"M128 176 L100 146 M232 176 L260 146 M110 222 L68 256 M124 236 L96 280 M250 222 L292 256 M236 236 L264 280",stroke:"#f08a7a",width:8},{d:"M160 186 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M200 186 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0",fill:"#1b2a44"}]},
 {id:"starfish",kind:"picture",title:"Sunny Starfish",fact:"A starfish can grow back an arm it has lost.",stars:[[180,66],[211,148],[298,152],[229,206],[253,290],[180,242],[107,290],[131,206],[62,152],[149,148],[180,66]],art:[{d:"M180 66 L211 148 L298 152 L229 206 L253 290 L180 242 L107 290 L131 206 L62 152 L149 148 Z",fill:"#f6a86b"},{d:"M180 152 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M220 196 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M144 200 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M180 232 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M180 190 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0",fill:"#ffd8a8"}]},
 {id:"dolphin",kind:"picture",title:"Playful Dolphin",fact:"Dolphins sleep with half of their brain at a time, so they can keep swimming and breathing.",stars:[[60,200],[90,180],[130,140],[190,128],[214,86],[232,140],[286,186],[318,160],[304,214],[318,252],[276,216],[200,212],[176,256],[150,212],[96,212],[60,200]],art:[{d:"M60 200 C80 180 110 140 190 128 C240 124 270 160 286 186 L318 160 L304 214 L318 252 L276 216 C250 214 220 214 200 212 L176 256 L150 212 C120 214 90 212 60 200 Z",fill:"#8fb8e8"},{d:"M190 128 L214 86 L232 140 Z",fill:"#8fb8e8"},{d:"M100 204 C140 206 200 204 260 200",stroke:"#d8ecff",width:8},{d:"M116 176 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0",fill:"#1b2a44"}]},
 {id:"clownfish",kind:"picture",title:"Little Clownfish",fact:"Clownfish live safely among stinging sea anemones, protected by a special slimy coat.",stars:[[70,180],[130,120],[190,110],[240,150],[300,110],[290,180],[300,250],[240,210],[180,250],[120,240],[70,180]],art:[{d:"M70 180 L130 120 L190 110 L240 150 L300 110 L290 180 L300 250 L240 210 L180 250 L120 240 Z",fill:"#ffa24c"},{d:"M132 124 C124 160 124 200 128 238 M196 114 C186 150 186 200 192 236",stroke:"#fff6ea",width:14},{d:"M102 170 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0",fill:"#1b2a44"}]},
 {id:"scallop",kind:"picture",title:"Scallop Shell",fact:"Scallops have dozens of tiny blue eyes along the edge of their shell.",stars:[[180,290],[70,170],[100,110],[140,80],[180,72],[220,80],[260,110],[290,170],[180,290]],art:[{d:"M180 290 L70 170 L100 110 L140 80 L180 72 L220 80 L260 110 L290 170 Z",fill:"#f6c7b6"},{d:"M180 290 L100 110 M180 290 L140 80 M180 290 L180 72 M180 290 L220 80 M180 290 L260 110",stroke:"#e8a08a",width:6},{d:"M154 290 L206 290 L194 310 L166 310 Z",fill:"#e8a08a"}]},
 {id:"manta",kind:"picture",title:"Gentle Manta Ray",fact:"Manta rays have bigger brains for their size than any other fish.",stars:[[180,316],[180,250],[310,170],[230,136],[206,90],[180,124],[154,90],[130,136],[50,170],[180,250]],art:[{d:"M180 250 C230 230 280 200 310 170 C270 150 250 140 230 136 L206 90 L180 124 L154 90 L130 136 C110 140 90 150 50 170 C80 200 130 230 180 250 Z",fill:"#7f9fd0"},{d:"M180 250 L180 316",stroke:"#7f9fd0",width:6},{d:"M150 190 C170 200 190 200 210 190",stroke:"#c8daf6",width:6}]}
];
// Pack 4, "Space travel".
var spaceTravel=[
 {id:"satellite",kind:"picture",title:"Busy Satellite",fact:"Thousands of satellites circle Earth, helping with maps, weather and phone calls.",stars:[[44,150],[124,150],[140,120],[220,120],[236,150],[316,150],[316,210],[236,210],[220,240],[140,240],[124,210],[44,210],[44,150]],art:[{d:"M44 150 L124 150 L124 210 L44 210 Z M236 150 L316 150 L316 210 L236 210 Z",fill:"#6f8fd8"},{d:"M84 150 L84 210 M276 150 L276 210 M44 180 L124 180 M236 180 L316 180",stroke:"#a9c8f5",width:3},{d:"M140 120 L220 120 L236 150 L236 210 L220 240 L140 240 L124 210 L124 150 Z",fill:"#dfe8f6"},{d:"M180 120 L180 80",stroke:"#dfe8f6",width:5},{d:"M180 74 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0",fill:"#f2c46d"}]},
 {id:"lunar-lander",kind:"picture",title:"Moon Lander",fact:"Twelve people have walked on the Moon. Their footprints are still there, because there's no wind to blow them away.",stars:[[64,302],[112,226],[140,200],[128,140],[180,92],[232,140],[220,200],[248,226],[296,302]],art:[{d:"M140 200 L128 140 L180 92 L232 140 L220 200 Z",fill:"#f2d38a"},{d:"M180 148 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0",fill:"#1b2a44"},{d:"M140 200 L112 226 L64 302 M220 200 L248 226 L296 302 M150 200 L130 280 M210 200 L230 280",stroke:"#dfe8f6",width:7},{d:"M140 200 L220 200 L210 226 L150 226 Z",fill:"#c9a46a"},{d:"M40 306 C120 296 240 316 320 304",stroke:"#9aa6b8",width:6}]},
 {id:"astronaut",kind:"picture",title:"Brave Astronaut",fact:"In space, astronauts grow up to about 5 centimetres taller, because their backs stretch out without gravity.",stars:[[60,310],[110,262],[121,242],[90,199],[87,141],[118,92],[180,70],[242,92],[273,141],[270,199],[239,242],[250,262],[300,310]],art:[{d:"M180 166 m-96 0 a96 96 0 1 0 192 0 a96 96 0 1 0 -192 0",fill:"#eef2f8"},{d:"M120 150 C120 110 240 110 240 150 C240 200 120 200 120 150 Z",fill:"#26406e"},{d:"M140 136 C150 124 170 120 186 122",stroke:"#bfe3ff",width:6},{d:"M60 310 C70 280 100 262 130 258 L230 258 C260 262 290 280 300 310 Z",fill:"#dfe8f6"}]},
 {id:"telescope",kind:"picture",title:"Stargazing Telescope",fact:"In 1610, Galileo pointed his telescope at Jupiter and found four of its moons.",stars:[[120,312],[180,170],[290,130],[272,76],[56,160],[74,214],[180,170],[244,312]],art:[{d:"M56 160 L272 76 L290 130 L74 214 Z",fill:"#c98a5c"},{d:"M248 86 L272 76 L290 130 L266 140 Z",fill:"#f2c46d"},{d:"M180 170 L120 312 M180 170 L244 312 M180 170 L180 300",stroke:"#dfe8f6",width:7},{d:"M300 60 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M318 90 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0",fill:"#f6e58d"}]},
 {id:"saturn",kind:"picture",title:"Ringed Saturn",fact:"Saturn is so light for its size that it would float in a giant bathtub.",stars:[[106,176],[120,133],[157,106],[203,106],[240,133],[254,176],[320,196],[301,216],[250,231],[180,236],[110,231],[59,216],[40,196],[59,176],[132,158],[228,158],[301,176],[320,196]],art:[{d:"M180 176 m-74 0 a74 74 0 1 0 148 0 a74 74 0 1 0 -148 0",fill:"#e8c48a"},{d:"M112 160 C150 150 210 150 250 160 M108 196 C150 186 210 186 252 196",stroke:"#d6a868",width:8},{d:"M40 196 C40 160 320 160 320 196 C320 232 40 232 40 196 Z",stroke:"#f4e3c8",width:10}]},
 {id:"crescent-moon",kind:"picture",title:"Crescent Moon",fact:"The Moon drifts about 4 centimetres further from Earth every year.",stars:[[239,78],[170,62],[104,90],[66,149],[69,220],[112,277],[180,298],[239,282],[177,259],[142,213],[142,147],[177,101],[239,78]],art:[{d:"M239 78 L170 62 L104 90 L66 149 L69 220 L112 277 L180 298 L239 282 L177 259 L142 213 L142 147 L177 101 Z",fill:"#f6e58d"},{d:"M130 150 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M112 212 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0",fill:"#e8cf6a"}]},
 {id:"comet",kind:"picture",title:"Speedy Comet",fact:"A comet is a giant dirty snowball, and its glowing tail always points away from the Sun.",stars:[[312,64],[150,196],[112,184],[76,210],[74,250],[104,276],[146,268],[304,132],[176,222]],art:[{d:"M312 64 L150 196 C130 230 140 260 146 268 L304 132 Z",fill:"#9fd6f0"},{d:"M112 230 m-44 0 a44 44 0 1 0 88 0 a44 44 0 1 0 -88 0",fill:"#e8f6ff"},{d:"M112 230 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0",fill:"#ffffff"}]},
 {id:"flying-saucer",kind:"picture",title:"Friendly Flying Saucer",fact:"Nobody has met a space alien yet, but scientists keep listening for signals from the stars.",stars:[[40,200],[100,170],[130,170],[146,120],[180,104],[214,120],[230,170],[260,170],[320,200],[260,230],[100,230],[40,200]],art:[{d:"M40 200 C60 180 90 170 130 170 L230 170 C270 170 300 180 320 200 C300 220 270 230 260 230 L100 230 C90 230 60 220 40 200 Z",fill:"#a9b8d8"},{d:"M130 170 C130 120 160 104 180 104 C200 104 230 120 230 170 Z",fill:"#9fe3c8"},{d:"M100 200 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M150 206 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M210 206 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M260 200 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0",fill:"#f6e58d"},{d:"M120 232 L80 300 L280 300 L240 232 Z",fill:"#f6f0b0"}]},
 {id:"mars-rover",kind:"picture",title:"Mars Rover",fact:"Rovers on Mars are steered from Earth, and every message takes several minutes to get there.",stars:[[236,92],[292,92],[292,120],[262,120],[262,180],[300,180],[300,236],[60,236],[60,180],[262,180]],art:[{d:"M60 180 L300 180 L300 236 L60 236 Z",fill:"#e8b48a"},{d:"M236 92 L292 92 L292 120 L236 120 Z",fill:"#dfe8f6"},{d:"M262 120 L262 180",stroke:"#dfe8f6",width:7},{d:"M84 266 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M180 266 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M276 266 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0",fill:"#5b6478"},{d:"M40 296 C120 286 240 304 320 292",stroke:"#c97a5c",width:6}]},
 {id:"space-station",kind:"picture",title:"Space Station",fact:"The space station circles Earth about 16 times a day, so the crew sees 16 sunrises.",stars:[[40,100],[100,100],[100,160],[260,160],[260,100],[320,100],[320,260],[260,260],[260,200],[100,200],[100,260],[40,260],[40,100]],art:[{d:"M40 100 L100 100 L100 260 L40 260 Z M260 100 L320 100 L320 260 L260 260 Z",fill:"#6f8fd8"},{d:"M70 100 L70 260 M290 100 L290 260",stroke:"#a9c8f5",width:3},{d:"M100 160 L260 160 L260 200 L100 200 Z",fill:"#dfe8f6"},{d:"M180 180 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0",fill:"#f2c46d"}]}
];
// Every pack of pictures, in the order a journey meets them.
var picturePacks=[{id:"first-sky",pictures:starPictures},{id:"more-constellations",pictures:moreConstellations},{id:"ocean-friends",pictures:oceanFriends},{id:"space-travel",pictures:spaceTravel}];
// Builds the tracing path and each star's place along it (0 at the first star, 1 at the last).
function starPictureLevel(picture){
 var pts=picture.stars,total=0,lengths=[0];
 for(var i=1;i<pts.length;i++){total+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);lengths.push(total)}
 return {title:picture.title,chapter:picture.kind==="constellation"?"Constellations":"Star Pictures",pictureId:picture.id,kind:picture.kind,fact:picture.fact,art:picture.art,
  regionGlow:picture.kind==="constellation"?"#6f8fd8":"#b07fd0",shapeKind:"stars",
  d:"M"+pts.map(function(p){return p[0]+" "+p[1]}).join(" L"),
  stars:pts.map(function(p,i){return {x:p[0],y:p[1],at:total?lengths[i]/total:0}})}
}
var PICTURE_GAP=4;
var starStyles=[{name:"Quiet",desc:"A few gentle stars",unlockLevel:1},{name:"Aurora",desc:"More colored glimmers",unlockLevel:13},{name:"Stardust",desc:"A fuller starfield",unlockLevel:25},
 {name:"Northern Lights",desc:"Soft ribbons of green light",unlockLevel:100},{name:"Lanterns",desc:"Warm floating glows",unlockLevel:130},{name:"Twinkle",desc:"Stars that gently twinkle",unlockLevel:175}];
// Things that appear in Your Sky, unlocked along the way (palettes and starfields carry their own unlockLevel).
var skyUnlocks=[
 {id:"shootingStars",unlockLevel:40,label:"shooting stars in Your Sky"},
 {id:"goldLines",unlockLevel:70,label:"gold lines for finished star pictures"},
 {id:"moon",unlockLevel:85,label:"a moon to place in Your Sky"},
 {id:"comet",unlockLevel:145,label:"a comet that crosses Your Sky"},
 {id:"planet",unlockLevel:205,label:"a ringed planet to place in Your Sky"}
];
// Everything a journey unlocks, in order: {level, label}.
function allUnlocks(){
 var list=[];
 palettes.forEach(function(p){if(p.unlockLevel>1)list.push({level:p.unlockLevel,label:p.name+" palette"})});
 starStyles.forEach(function(st){if(st.unlockLevel>1)list.push({level:st.unlockLevel,label:st.name+" starfield"})});
 skyUnlocks.forEach(function(u){list.push({level:u.unlockLevel,label:u.label})});
 return list.sort(function(a,b){return a.level-b.level})
}
// What unlocked between two furthest shapes, as labels.
function unlocksBetween(oldHigh,newHigh){return allUnlocks().filter(function(u){return u.level>oldHigh&&u.level<=newHigh}).map(function(u){return u.label})}
function hasSkyUnlock(id,highestLevel){var u=skyUnlocks.find(function(x){return x.id===id});return !!u&&highestLevel>=u.unlockLevel}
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
// How demanding each of the first 100 shapes is to trace: its length plus how much it turns.
function shapeEffort(d){
 var pts=[],pairs=/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,m,length=0,turning=0;
 while((m=pairs.exec(d)))pts.push([Number(m[1]),Number(m[2])]);
 for(var i=1;i<pts.length;i++){
  length+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  if(i>1){var a1=Math.atan2(pts[i-1][1]-pts[i-2][1],pts[i-1][0]-pts[i-2][0]),a2=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0]),turn=Math.abs(a2-a1);if(turn>Math.PI)turn=2*Math.PI-turn;turning+=turn}
 }
 return length/300+turning/(2*Math.PI)
}
// The first 100 shapes from gentlest to most demanding (indexes into levels).
var effortOrder=levels.map(function(level,i){return {i:i,effort:shapeEffort(level.d)}}).sort(function(a,b){return a.effort-b.effort||a.i-b.i}).map(function(e){return e.i});
// After shape 100 the challenge moves in runs of five, like a saw's teeth: each run opens with an easy
// breather, then climbs over four shapes. Every run starts a little higher than the one before (a rising
// floor), and nothing goes past the hardest of the first 100. Returns 0 (gentlest) to 1 (hardest).
var DRIFT_RUN=5;
function driftTarget(k){
 var run=Math.floor(k/DRIFT_RUN),step=k%DRIFT_RUN;
 if(step===0)return Math.min(.25,.04+run*.004);
 var floor=Math.min(.62,.3+run*.008),top=Math.min(1,floor+.3+run*.006);
 return floor+(top-floor)*(step-1)/(DRIFT_RUN-2)
}
function sawtoothLevel(number){
 var k=number-101,target=driftTarget(k),run=Math.floor(k/DRIFT_RUN);
 // Pick near the target rank, nudged per run so the same few shapes don't keep coming back.
 var rank=Math.round(target*(effortOrder.length-1))+((run*7+(k%DRIFT_RUN)*3)%5)-2;
 rank=Math.max(0,Math.min(effortOrder.length-1,rank));
 var base=levels[effortOrder[rank]],cycle=Math.floor(k/levels.length)+1;
 var regionIndex=Math.floor(k/12),region=libraryRegions[regionIndex%libraryRegions.length];
 return {title:base.title+" · Drift "+cycle,chapter:region.name+(regionIndex>=libraryRegions.length?" "+(Math.floor(regionIndex/libraryRegions.length)+1):""),d:rotatePath(base.d,number),shapeKind:base.shapeKind,regionGlow:region.color,effort:target}
}
function rotatePath(d,number){
 var angle=((number-100)*137.50776405003785)*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle);
 return d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,function(match,sx,sy){var x=Number(sx)-180,y=Number(sy)-180;return (180+x*co-y*si).toFixed(2)+" "+(180+x*si+y*co).toFixed(2)})
}
// Curve shapes by their place among the curves. Past 100, a journey keeps the old Drift order for every
// curve it has already met (below driftFrom) and the sawtooth order after it.
function curveLevel(number,driftFrom){
 if(number<=levels.length)return levels[number-1];
 return driftFrom>=101&&number>=driftFrom?sawtoothLevel(number):generateLevel(number)
}
// Star pictures start at shape picturesFrom and then come every PICTURE_GAP shapes; the curve shapes
// move along to make room. Shapes before picturesFrom are exactly as they were, so a saved journey
// never changes. Without picturesFrom the original curve numbering is used. Each later pack starts at
// packStarts[pack id], or straight after the pack before it.
function packStartList(picturesFrom,packStarts){
 var starts=[],from=picturesFrom;
 for(var p=0;p<picturePacks.length;p++){
  if(p){var after=from+picturePacks[p-1].pictures.length*PICTURE_GAP,stored=packStarts&&Number(packStarts[picturePacks[p].id]);from=stored>=after?Math.floor(stored):after}
  starts.push(from)
 }
 return starts
}
function picturesBefore(number,picturesFrom,packStarts){
 if(!(picturesFrom>=1))return 0;
 var starts=packStartList(picturesFrom,packStarts),count=0;
 for(var p=0;p<starts.length;p++)if(number>starts[p])count+=Math.min(picturePacks[p].pictures.length,Math.ceil((number-starts[p])/PICTURE_GAP));
 return count
}
function pictureAt(number,picturesFrom,packStarts){
 if(!(picturesFrom>=1))return null;
 var starts=packStartList(picturesFrom,packStarts);
 for(var p=0;p<starts.length;p++)if(number>=starts[p]&&(number-starts[p])%PICTURE_GAP===0){var index=(number-starts[p])/PICTURE_GAP;if(index<picturePacks[p].pictures.length)return picturePacks[p].pictures[index]}
 return null
}
function getLevel(number,picturesFrom,driftFrom,packStarts){
 var picture=pictureAt(number,picturesFrom,packStarts);
 if(picture)return starPictureLevel(picture);
 return curveLevel(number-picturesBefore(number,picturesFrom,packStarts),driftFrom)
}
// Saved progress as the page stores it (localStorage "starlightTracer"), with anything missing or broken
// replaced by the defaults.
function loadState(stored){
 stored=stored&&typeof stored==="object"?stored:{};
 /* picturesFrom: the shape where star pictures begin. New players meet the first at shape 2; a saved journey
    meets them just after the furthest shape it has reached, so no shape already seen changes. */
 /* New players start with music off and the finish chime on. Saves that already hold a choice keep it. */
var state={theme:stored.theme||"Deep Orbit",level:Math.max(1,Number(stored.level)||1),highestLevel:Math.max(1,Number(stored.highestLevel)||Number(stored.level)||1),starStyle:stored.starStyle||"Quiet",sound:"sound" in stored?!!stored.sound:true,music:"music" in stored?stored.music!==false:false,haptics:stored.haptics!==false,ignoreDeviceReducedMotion:!!stored.ignoreDeviceReducedMotion,autoTrace:!!stored.autoTrace,unlockSeen:Number(stored.unlockSeen)>=1?Math.floor(Number(stored.unlockSeen)):("level" in stored||"highestLevel" in stored?Math.min(25,Math.max(1,Number(stored.highestLevel)||Number(stored.level)||1)):1),newUnlock:!!stored.newUnlock,skyDecor:stored.skyDecor&&typeof stored.skyDecor==="object"?stored.skyDecor:{},picturesFrom:Number(stored.picturesFrom)>=1?Math.floor(Number(stored.picturesFrom)):("level" in stored||"highestLevel" in stored?Math.max(1,Number(stored.highestLevel)||Number(stored.level)||1)+1:2),driftFrom:101,colorStudio:stored.colorStudio||null};

var colorStudioState=state.colorStudio&&typeof state.colorStudio==="object"?state.colorStudio:{scene:0,selectedColor:0,guided:false,fills:{}};
if(!colorStudioState.fills||typeof colorStudioState.fills!=="object")colorStudioState.fills={};
colorStudioState.scene=Math.max(0,Math.min(13,Number(colorStudioState.scene)||0));
colorStudioState.selectedColor=Math.max(0,Math.min(11,Number(colorStudioState.selectedColor)||0));
colorStudioState.guided=!!colorStudioState.guided;
state.colorStudio=colorStudioState;
 /* driftFrom: the first curve (counted among curves, not stars) that uses the sawtooth order. A journey keeps
    the old order for every curve it has already reached. */
 /* packStarts: where each later pack begins. Stored starts are kept. A new pack lands straight after the
    pack before it, or just after a saved journey's furthest shape if that is later. */
 var savedJourney="level" in stored||"highestLevel" in stored,storedStarts=stored.packStarts&&typeof stored.packStarts==="object"?stored.packStarts:{};
 state.packStarts={};
 for(var p=1;p<picturePacks.length;p++){
  var id=picturePacks[p].id,kept=Number(storedStarts[id]);
  if(kept>=1)state.packStarts[id]=Math.floor(kept);
  else{var after=packStartList(state.picturesFrom,state.packStarts)[p];state.packStarts[id]=savedJourney?Math.max(after,state.highestLevel+1):after}
 }
 var reachedCurve=state.highestLevel-picturesBefore(state.highestLevel+1,state.picturesFrom,state.packStarts);
 state.driftFrom=Number(stored.driftFrom)>=101?Math.floor(Number(stored.driftFrom)):Math.max(101,reachedCurve+1);
 return state
}
// The message for shapes newly reached, if they unlock something (one message, the first unlock).
function unlockMessage(oldHigh,newHigh){
 var labels=unlocksBetween(oldHigh,newHigh);
 if(!labels.length)return null;var text=labels.length>2?labels.slice(0,-1).join(", ")+" and "+labels[labels.length-1]:labels.join(" and ");return text.charAt(0).toUpperCase()+text.slice(1)+" unlocked"
}
// The point along a traced path (samples of {x,y,length}) nearest to a finger, searched between
// minLength and maxLength so a trace cannot jump ahead.
function nearestOnPath(pathSamples,totalLength,point,minLength,maxLength){var min=Math.max(0,minLength==null?0:minLength),max=Math.min(totalLength,maxLength==null?totalLength:maxLength),segments=Math.max(1,pathSamples.length-1),first=Math.max(0,Math.floor(min/totalLength*segments)-1),last=Math.min(segments-1,Math.ceil(max/totalLength*segments)+1),bestD=Infinity,bestL=min;for(var i=first;i<=last;i++){var a=pathSamples[i],b=pathSamples[i+1],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy,t=len2?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/len2)):0,px=a.x+t*dx,py=a.y+t*dy,ex=point.x-px,ey=point.y-py,d=ex*ex+ey*ey;if(d<bestD){bestD=d;bestL=a.length+t*(b.length-a.length)}}return {length:bestL,distance:Math.sqrt(bestD)}}
var api={palettes:palettes,starStyles:starStyles,levels:levels,namedLevels:namedLevels,shapeLibrary:shapeLibrary,libraryRegions:libraryRegions,
 generateLevel:generateLevel,getLevel:getLevel,skyUnlocks:skyUnlocks,allUnlocks:allUnlocks,unlocksBetween:unlocksBetween,hasSkyUnlock:hasSkyUnlock,starPictures:starPictures,picturePacks:picturePacks,PICTURE_GAP:PICTURE_GAP,driftTarget:driftTarget,effortOrder:effortOrder,shapeEffort:shapeEffort,loadState:loadState,unlockMessage:unlockMessage,nearestOnPath:nearestOnPath};
root.StarlightRules=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
