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
// Later packs are loaded from js/star-packs.js when a journey reaches them (see addPacks). Until then
// only their size and kind are known here, which is all the shape numbering needs.
// Every pack of pictures, in the order a journey meets them.
var picturePacks=[{id:"first-sky",count:starPictures.length,pictures:starPictures},{id:"more-constellations",count:10,kind:"constellation",note:"More constellations! Ten more real star patterns to find"},{id:"ocean-friends",count:10,kind:"picture",note:"Ocean friends! Sea creatures made of stars"},{id:"space-travel",count:10,kind:"picture",note:"Space travel! Things that zoom through space"},{id:"cozy-things",count:10,kind:"picture",note:"Cozy things! Warm, snug pictures to trace"},{id:"animals",count:10,kind:"picture",note:"Animals! Furry and feathered friends"},{id:"two-part",count:10,kind:"picture",note:"Two-part pictures! Lift your finger between parts"},{id:"finish-the-picture",count:10,kind:"picture",note:"Finish the picture! Part of each line is already drawn"},{id:"mirror-shapes",count:10,kind:"picture",note:"Mirror shapes! Trace one side and the other draws itself"},{id:"garden",count:10,kind:"picture",note:"In the garden! Things that grow, with a few surprises"},{id:"things-that-go",count:10,kind:"picture",note:"Things that go! Wheels, wings and more"}];
// Adds the pictures of later packs ({pack id: [pictures]}, from js/star-packs.js).
function addPacks(data){
 picturePacks.forEach(function(pack){var list=data&&data[pack.id];if(!pack.pictures&&Array.isArray(list)&&list.length===pack.count)pack.pictures=list});
 if(data&&Array.isArray(data.seasonal))seasonalPictures=data.seasonal;
 if(data&&data.letters)starLetters=data.letters;
}
// Seasonal pictures: one bonus picture around its time of year, outside the numbered journey, so no shape
// number ever changes. Earlier entries win where windows overlap. Their pictures come from js/star-packs.js.
var seasons=[{id:"heart",from:[2,1],to:[2,14],invite:"A sweet heart surprise"},{id:"blossom",from:[3,20],to:[4,30],invite:"A spring surprise"},
 {id:"sandcastle",from:[6,21],to:[8,31],invite:"A summer surprise"},{id:"pumpkin",from:[10,1],to:[10,31],invite:"A pumpkin surprise"},
 {id:"lantern",from:[11,1],to:[11,30],invite:"A glowing lantern surprise"},{id:"snowflake",from:[12,1],to:[2,28],invite:"A snowy surprise"}],seasonalPictures=[];
// The season on a date: {id, invite, key}. key names this year's turn of the season (a winter that starts in December keeps that year).
function seasonNow(date){
 var m=date.getMonth()+1,d=date.getDate(),y=date.getFullYear(),md=m*100+d;
 for(var i=0;i<seasons.length;i++){var s=seasons[i],from=s.from[0]*100+s.from[1],to=s.to[0]*100+s.to[1],wraps=from>to;
  if(wraps?md>=from||md<=to:md>=from&&md<=to)return {id:s.id,invite:s.invite,key:s.id+":"+(wraps&&md<=to?y-1:y)}}
 return null
}
function seasonalLevel(id){var p=seasonalPictures.find(function(pic){return pic.id===id});if(!p)return null;var level=starPictureLevel(p);level.chapter="Seasonal surprise";level.seasonal=true;return level}
// Star letters: a player's own initials, a short word or the year, made of stars. Each pen stroke is one part
// of the picture. Letter shapes (on a 4 by 6 grid) come from js/star-packs.js.
var starLetters=null,LETTERS_MAX=6,KEEPSAKES_MAX=60;
// Keepsakes: finished seasonal pictures ({season, key}) and star letters ({text}), kept for Your Sky. No repeats, newest last.
function addKeepsake(list,item){list=(list||[]).filter(function(k){return item.text?k.text!==item.text:k.key!==item.key});list.push(item);return list.slice(-KEEPSAKES_MAX)}
function keepsakeLevel(item){return item.text?lettersLevel(item.text):seasonalLevel(item.season)}
function cleanLetters(text){return String(text||"").toUpperCase().replace(/[^A-Z0-9 ]/g,"").replace(/ +/g," ").trim().slice(0,LETTERS_MAX).trim()}
function lettersLevel(text){
 text=cleanLetters(text);if(!starLetters||!text)return null;
 /* More than four characters go on two rows (split at a space if there is one), so letters stay big enough to trace. */
 var rows=[text];if(text.indexOf(" ")>0)rows=text.split(" ").length===2?text.split(" "):[text.slice(0,text.lastIndexOf(" ")),text.slice(text.lastIndexOf(" ")+1)];else if(text.length>4)rows=[text.slice(0,Math.ceil(text.length/2)),text.slice(Math.ceil(text.length/2))];
 rows=rows.map(function(row){return row.trim()});
 function rowWidth(row){return row.length*4+(row.length-1)*1.5}
 var widest=Math.max.apply(null,rows.map(rowWidth)),unit=Math.min(260/widest,215/(rows.length*6+(rows.length-1)*2.5),25),parts=[];
 rows.forEach(function(row,r){var x=180-rowWidth(row)*unit/2,top=170-(rows.length*6+(rows.length-1)*2.5)*unit/2+r*8.5*unit;
  row.split("").forEach(function(ch,i){if(i)x+=1.5*unit;
   (starLetters[ch]||[]).forEach(function(stroke){parts.push(stroke.map(function(p){return [Math.round((x+p[0]*unit)*10)/10,Math.round((top+p[1]*unit)*10)/10]}))});x+=4*unit})});
 var level=starPictureLevel({id:"letters",kind:"picture",title:text,fact:"Every letter you traced is made of stars, just like a constellation.",parts:parts,
  art:[{d:parts.map(function(pts){return "M"+pts.map(function(p){return p[0]+" "+p[1]}).join(" L")}).join(" "),stroke:"#f6a6c1",width:Math.max(10,Math.round(unit*.9))}]});
 level.chapter="Star letters";level.letters=true;return level
}
// True if shape number is a picture from a pack that hasn't loaded yet.
function needsPacks(number,picturesFrom,packStarts){var slot=pictureAt(number,picturesFrom,packStarts);return !!slot&&!slot.pack.pictures}
function packsLoaded(){return picturePacks.every(function(pack){return !!pack.pictures})}
// Builds the tracing path and each star's place along it (0 at the first star, 1 at the last).
// A picture may come in parts ({parts: [[stars], [stars]]}): trace one, lift, and start the next from its
// first star. Each star knows its part, and breaks lists where along the path each later part begins.
function starPictureLevel(picture){
 var parts=picture.parts||[picture.stars],total=0,stars=[],breaks=[],d="";
 parts.forEach(function(pts,part){
  if(part)breaks.push(total);
  d+=(part?" ":"")+"M"+pts.map(function(p){return p[0]+" "+p[1]}).join(" L");
  pts.forEach(function(p,i){if(i)total+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]);stars.push({x:p[0],y:p[1],at:total,part:part,first:i===0,last:i===pts.length-1})});
 });
 stars.forEach(function(star){star.at=total?star.at/total:0});
 /* "Finish the picture": the first prelit stars are already joined, and tracing starts from the last of them. */
 /* Mirror shapes: trace one half and the other half (reflected across the middle) draws itself. */
 var mirror={d:"",stars:[]};if(picture.mirror){mirror.d="M"+picture.stars.map(function(p){return (360-p[0])+" "+p[1]}).join(" L");stars.forEach(function(star){if(star.x!==180)mirror.stars.push({x:360-star.x,y:star.y,at:star.at})})}
 var prelit=picture.prelit>1&&picture.prelit<stars.length?stars[picture.prelit-1].at:0;
 return {title:picture.title,chapter:picture.kind==="constellation"?"Constellations":"Star Pictures",pictureId:picture.id,kind:picture.kind,fact:picture.fact,art:picture.art,
  regionGlow:picture.kind==="constellation"?"#6f8fd8":"#b07fd0",shapeKind:"stars",d:d,stars:stars,
  breaks:breaks.map(function(at){return total?at/total:0}),prelit:prelit,mirror:mirror.d,mirrorStars:mirror.stars}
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
  if(p){var after=from+picturePacks[p-1].count*PICTURE_GAP,stored=packStarts&&Number(packStarts[picturePacks[p].id]);from=stored>=after?Math.floor(stored):after}
  starts.push(from)
 }
 return starts
}
function picturesBefore(number,picturesFrom,packStarts){
 if(!(picturesFrom>=1))return 0;
 var starts=packStartList(picturesFrom,packStarts),count=0;
 for(var p=0;p<starts.length;p++)if(number>starts[p])count+=Math.min(picturePacks[p].count,Math.ceil((number-starts[p])/PICTURE_GAP));
 return count
}
function pictureAt(number,picturesFrom,packStarts){
 if(!(picturesFrom>=1))return null;
 var starts=packStartList(picturesFrom,packStarts);
 for(var p=0;p<starts.length;p++)if(number>=starts[p]&&(number-starts[p])%PICTURE_GAP===0){var index=(number-starts[p])/PICTURE_GAP;if(index<picturePacks[p].count)return {pack:picturePacks[p],index:index}}
 return null
}
function getLevel(number,picturesFrom,driftFrom,packStarts){
 var slot=pictureAt(number,picturesFrom,packStarts);
 if(slot&&slot.pack.pictures)return starPictureLevel(slot.pack.pictures[slot.index]);
 /* A picture whose pack is still on its way: a single star, so nothing breaks while the page loads it. */
 if(slot)return {title:"A new picture",chapter:slot.pack.kind==="constellation"?"Constellations":"Star Pictures",kind:slot.pack.kind,pending:true,fact:"",art:[],
  regionGlow:"#6f8fd8",shapeKind:"stars",d:"M180 180 L181 180",stars:[{x:180,y:180,at:0},{x:181,y:180,at:1}]};
 return curveLevel(number-picturesBefore(number,picturesFrom,packStarts),driftFrom)
}
// Saved progress as the page stores it (localStorage "starlightTracer"), with anything missing or broken
// replaced by the defaults.
function loadState(stored){
 stored=stored&&typeof stored==="object"?stored:{};
 /* picturesFrom: the shape where star pictures begin. New players meet the first at shape 2; a saved journey
    meets them just after the furthest shape it has reached, so no shape already seen changes. */
 /* New players start with music off and the finish chime on. Saves that already hold a choice keep it. */
var state={theme:stored.theme||"Deep Orbit",level:Math.max(1,Number(stored.level)||1),highestLevel:Math.max(1,Number(stored.level)||1,Number(stored.highestLevel)||1),starStyle:stored.starStyle||"Quiet",sound:"sound" in stored?!!stored.sound:true,music:"music" in stored?stored.music!==false:false,haptics:stored.haptics!==false,ignoreDeviceReducedMotion:!!stored.ignoreDeviceReducedMotion,autoTrace:!!stored.autoTrace,numberStars:!!stored.numberStars,seasonDone:stored.seasonDone&&typeof stored.seasonDone==="object"?stored.seasonDone:{},keepsakes:Array.isArray(stored.keepsakes)?stored.keepsakes.filter(function(k){return k&&(typeof k.text==="string"||typeof k.season==="string")}).slice(-KEEPSAKES_MAX):[],unlockSeen:Number(stored.unlockSeen)>=1?Math.floor(Number(stored.unlockSeen)):("level" in stored||"highestLevel" in stored?Math.min(25,Math.max(1,Number(stored.highestLevel)||Number(stored.level)||1)):1),newUnlock:!!stored.newUnlock,skyDecor:stored.skyDecor&&typeof stored.skyDecor==="object"?stored.skyDecor:{},picturesFrom:Number(stored.picturesFrom)>=1?Math.floor(Number(stored.picturesFrom)):("level" in stored||"highestLevel" in stored?Math.max(1,Number(stored.highestLevel)||Number(stored.level)||1)+1:2),driftFrom:101,colorStudio:stored.colorStudio||null,stars:cleanStars(stored.stars),twistsSeen:cleanSeen(stored.twistsSeen),puzzles:stored.puzzles&&typeof stored.puzzles==="object"&&!Array.isArray(stored.puzzles)?stored.puzzles:null,atlasClaims:cleanClaims(stored.atlasClaims)};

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
// The note for a pack of pictures that begins at this shape, or null.
function packNote(number,picturesFrom,packStarts){var i=packStartList(picturesFrom,packStarts).indexOf(number);return i>0&&picturePacks[i].note?"New pictures: "+picturePacks[i].note:null}
function unlockMessage(oldHigh,newHigh){
 var labels=unlocksBetween(oldHigh,newHigh);
 if(!labels.length)return null;var text=labels.length>2?labels.slice(0,-1).join(", ")+" and "+labels[labels.length-1]:labels.join(" and ");return text.charAt(0).toUpperCase()+text.slice(1)+" unlocked"
}
// The point along a traced path (samples of {x,y,length}) nearest to a finger, searched between
// minLength and maxLength so a trace cannot jump ahead.
function nearestOnPath(pathSamples,totalLength,point,minLength,maxLength){var min=Math.max(0,minLength==null?0:minLength),max=Math.min(totalLength,maxLength==null?totalLength:maxLength),segments=Math.max(1,pathSamples.length-1),first=Math.max(0,Math.floor(min/totalLength*segments)-1),last=Math.min(segments-1,Math.ceil(max/totalLength*segments)+1),bestD=Infinity,bestL=min;for(var i=first;i<=last;i++){var a=pathSamples[i],b=pathSamples[i+1],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy,gap=3*(b.length-a.length)+2;if(len2>gap*gap)continue;var t=len2?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/len2)):0,px=a.x+t*dx,py=a.y+t*dy,ex=point.x-px,ey=point.y-py,d=ex*ex+ey*ey;if(d<bestD){bestD=d;bestL=a.length+t*(b.length-a.length)}}return {length:bestL,distance:Math.sqrt(bestD)}}
/* Star grades and sparks. A trace earns 1 to 3 stars for how close it stays to the line (the average gap, in screen
   pixels, between the finger and the path) and how often it slips off the glow. From MISS_FROM on, a shape gives
   3 sparks: each slip off the glow costs one, and losing all three misses the shape. The line's grip (corridor) and
   the star marks both tighten slowly as the journey goes on. Bonus pictures never cost sparks. */
var MISS_FROM=13,SPARKS=3;
// How much of the starting grip a shape keeps: 1 at shape 1, easing down to 0.72 by about shape 80.
function gripFor(level){level=Math.max(1,Math.floor(Number(level))||1);return Math.max(.72,1-(level-1)*.0035)}
// Sparks a shape gives, or 0 when it cannot be missed (early shapes and bonus pictures).
function sparksFor(level,isBonus){return isBonus||(Number(level)||1)<MISS_FROM?0:SPARKS}
// The average gaps (screen pixels) that still earn 3 and 2 stars, for touch or a mouse/pen, eased for a twist.
function gradeMarks(level,touch,twist){var g=gripFor(level)*(twist&&twist.ease||1);return touch?{three:10*g,two:18*g}:{three:7*g,two:13*g}}
// Stars (1 to 3) for one finished trace. assisted = traced with keys or hold-to-trace, which always earns 1.
function gradeTrace(t){t=t||{};if(t.assisted)return 1;var m=gradeMarks(t.level,t.touch,t.twist),gap=Number(t.gap),slips=Math.max(0,Math.floor(Number(t.slips))||0);if(!(gap>=0))gap=Infinity;if(gap<=m.three&&slips===0)return 3;if(gap<=m.two&&slips<=1)return 2;return 1}
// A saved star map {shape number: best stars 1-3}, repaired so a bad save never breaks the game.
function cleanStars(value){var out={};if(value&&typeof value==="object"&&!Array.isArray(value))Object.keys(value).forEach(function(k){var n=Number(k),v=Math.floor(Number(value[k]));if(n>=1&&n<100000&&Math.floor(n)===n&&v>=1&&v<=3)out[n]=v});return out}
// Which twists have been introduced: {id: 1}, keeping only known ids.
function cleanSeen(value){var out={};if(value&&typeof value==="object")TWISTS.forEach(function(t){if(value[t.id]===1)out[t.id]=1});return out}
// Every star earned across the journey.
function starTotal(stars){var t=0;Object.keys(stars||{}).forEach(function(k){t+=stars[k]});return t}
/* Twists: from shape 15 some shapes add one challenge. Each is introduced on its own shape (from), then comes back on
   about every third shape (two of every three from shape 60), cycling through the ones met so far. ease widens the star
   marks for that twist. */
var TWISTS=[
 {id:"memory",from:15,name:"Memory",tip:"The path hides when you start. Trace it from memory!",ease:1.3},
 {id:"lantern",from:25,name:"Lantern",tip:"Only the path near your star glows. Follow the light!",ease:1.15},
 {id:"spin",from:35,name:"Turning sky",tip:"The sky turns while you trace. Keep up with it!",ease:1.2},
 {id:"stroke",from:45,name:"One stroke",tip:"Lifting your finger costs a spark. Trace it in one go!",ease:1}
];
// The twist on a journey shape, or null. Bonus pictures never have one.
function twistFor(level,isBonus){level=Math.floor(Number(level))||1;if(isBonus||level<TWISTS[0].from)return null;for(var i=0;i<TWISTS.length;i++)if(TWISTS[i].from===level)return TWISTS[i];var met=TWISTS.filter(function(t){return t.from<=level}),on=level>=60?level%3!==1:level%3===0;if(!on)return null;var k=level>=60?Math.floor(level/3)*2+(level%3===2?1:0):Math.floor(level/3);return met[k%met.length]}
/* Sky Atlas: the journey's first 120 shapes fill six sky regions of 20 shapes, each with four constellations of five
   shapes. Finishing a region reveals a Mack and Pooch constellation and pays its reward once (Treats through
   goal_reached "atlas-N", and in some regions a closet piece). The art and map live in js/atlas.js. */
var ATLAS=[
 {id:"harbor",name:"Harbor Sky",figure:"Pooch",item:""},
 {id:"aurora",name:"Northern Lights",figure:"Mack",item:"bandana-starry"},
 {id:"desert",name:"Desert Night",figure:"Mack's Bone",item:""},
 {id:"garden",name:"Moon Garden",figure:"Pooch's Kite",item:"scarf-cozy"},
 {id:"coast",name:"Comet Coast",figure:"The Doghouse",item:""},
 {id:"pupstars",name:"Pup Stars",figure:"Mack and Pooch's Ball",item:"medal-star"}
],ATLAS_REGION=20,ATLAS_GROUP=5;
// Regions (numbered from 1) whose every shape is finished, given the furthest shape reached (finished shapes are below it).
function atlasDone(highestLevel){var done=[],finished=Math.max(0,(Math.floor(Number(highestLevel))||1)-1);for(var r=1;r<=ATLAS.length;r++)if(finished>=r*ATLAS_REGION)done.push(r);return done}
// The region (1-6) and constellation (1-4) a journey shape belongs to, or null past the Atlas.
function atlasPlace(n){n=Math.floor(Number(n));if(!(n>=1&&n<=ATLAS.length*ATLAS_REGION))return null;return {region:Math.ceil(n/ATLAS_REGION),group:Math.ceil(((n-1)%ATLAS_REGION+1)/ATLAS_GROUP)}}
// Regions whose reward was given: {N: 1}.
function cleanClaims(v){var out={};if(v&&typeof v==="object")for(var r=1;r<=ATLAS.length;r++)if(v[r]===1)out[r]=1;return out}
var api={palettes:palettes,starStyles:starStyles,levels:levels,namedLevels:namedLevels,shapeLibrary:shapeLibrary,libraryRegions:libraryRegions,
 generateLevel:generateLevel,getLevel:getLevel,skyUnlocks:skyUnlocks,allUnlocks:allUnlocks,unlocksBetween:unlocksBetween,hasSkyUnlock:hasSkyUnlock,starPictures:starPictures,picturePacks:picturePacks,packNote:packNote,addPacks:addPacks,seasons:seasons,seasonNow:seasonNow,seasonalLevel:seasonalLevel,cleanLetters:cleanLetters,lettersLevel:lettersLevel,addKeepsake:addKeepsake,keepsakeLevel:keepsakeLevel,LETTERS_MAX:LETTERS_MAX,needsPacks:needsPacks,packsLoaded:packsLoaded,PICTURE_GAP:PICTURE_GAP,driftTarget:driftTarget,effortOrder:effortOrder,shapeEffort:shapeEffort,loadState:loadState,unlockMessage:unlockMessage,nearestOnPath:nearestOnPath,MISS_FROM:MISS_FROM,SPARKS:SPARKS,gripFor:gripFor,sparksFor:sparksFor,gradeMarks:gradeMarks,gradeTrace:gradeTrace,cleanStars:cleanStars,starTotal:starTotal,TWISTS:TWISTS,twistFor:twistFor,ATLAS:ATLAS,ATLAS_REGION:ATLAS_REGION,ATLAS_GROUP:ATLAS_GROUP,atlasDone:atlasDone,atlasPlace:atlasPlace,cleanClaims:cleanClaims};
root.StarlightRules=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
