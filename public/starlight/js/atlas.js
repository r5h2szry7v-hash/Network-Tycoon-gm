/* global module */
// Sky Atlas art and progress for Starlight Tracer. Region names and rewards are in rules.js (ATLAS); this file adds
// each region's colours, its Mack and Pooch constellation (nodes, lines and soft art layers on a 360 board), the four
// small constellations that light up shape by shape, and the progress maths. The page and tests both run it.
(function(root){
"use strict";
var figures={
 harbor:{nodes:[[62,110],[125,100],[180,92],[235,100],[298,110],[128,150],[232,150],[122,215],[180,282],[238,215],[180,222],[150,170],[210,170]],
  edges:[[1,0],[0,5],[3,4],[4,6],[1,2],[2,3],[5,7],[7,8],[8,9],[9,6],[10,8]],
  art:[{d:"M125 100 Q180 80 235 100 L232 150 C250 180 252 205 238 215 Q215 282 180 282 Q145 282 122 215 C108 205 110 180 128 150 Z",fill:"#e3b06a"},{d:"M125 100 L62 110 Q80 132 128 150 Z M235 100 L298 110 Q280 132 232 150 Z",fill:"#c98f4e"},{d:"M150 205 Q180 190 210 205 Q215 250 180 262 Q145 250 150 205 Z",fill:"#f6dcb0"},{d:"M166 216 Q180 208 194 216 Q188 232 180 234 Q172 232 166 216 Z",fill:"#2a1a12"},{d:"M150 170 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M210 170 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0",fill:"#1d1410"}]},
 aurora:{nodes:[[112,62],[100,128],[150,98],[180,95],[210,98],[248,62],[260,128],[112,215],[180,284],[248,215],[180,225],[150,165],[210,165]],
  edges:[[1,0],[0,2],[4,5],[5,6],[2,3],[3,4],[1,7],[7,8],[8,9],[9,6],[10,8]],
  art:[{d:"M100 128 Q120 100 150 98 Q180 88 210 98 Q240 100 260 128 C272 165 262 200 248 215 Q220 284 180 284 Q140 284 112 215 C98 200 88 165 100 128 Z",fill:"#4a382f"},{d:"M100 128 L112 62 L150 98 Z M260 128 L248 62 L210 98 Z",fill:"#2e211b"},{d:"M145 195 Q180 178 215 195 Q222 255 180 268 Q138 255 145 195 Z",fill:"#d9a066"},{d:"M141 145 a9 6 0 1 0 18 0 a9 6 0 1 0 -18 0 M201 145 a9 6 0 1 0 18 0 a9 6 0 1 0 -18 0",fill:"#d9a066"},{d:"M166 220 Q180 212 194 220 Q188 236 180 238 Q172 236 166 220 Z",fill:"#140d0a"},{d:"M150 165 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M210 165 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0",fill:"#0d0907"}]},
 desert:{nodes:[[80,125],[80,235],[125,180],[235,180],[280,125],[280,235]],edges:[[0,2],[1,2],[2,3],[3,4],[3,5]],
  art:[{d:"M110 160 L250 160 L250 200 L110 200 Z M80 125 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0 M80 235 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0 M280 125 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0 M280 235 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0",fill:"#f4ecd8"}]},
 garden:{nodes:[[180,45],[265,140],[180,235],[95,140],[205,280],[240,325],[150,300]],edges:[[0,1],[1,2],[2,3],[3,0],[0,2],[3,1],[2,4],[4,5],[4,6]],
  art:[{d:"M180 45 L265 140 L180 235 L95 140 Z",fill:"#ff9fb4"},{d:"M180 45 L265 140 L180 140 Z M180 140 L95 140 L180 235 Z",fill:"#ffd37a"},{d:"M180 235 C200 262 190 270 205 280 C222 296 226 310 240 325",stroke:"#bfe3ff",width:5}]},
 coast:{nodes:[[180,55],[290,150],[270,150],[270,300],[90,300],[90,150],[70,150],[150,300],[150,230],[210,230],[210,300]],
  edges:[[0,1],[1,2],[2,3],[3,10],[10,9],[9,8],[8,7],[7,4],[4,5],[5,6],[6,0]],
  art:[{d:"M90 150 L270 150 L270 300 L90 300 Z",fill:"#d9654b"},{d:"M70 150 L180 55 L290 150 Z",fill:"#7a4a2a"},{d:"M150 300 L150 245 Q180 210 210 245 L210 300 Z",fill:"#1b1220"}]},
 pupstars:{nodes:[[180,60],[265,95],[300,180],[265,265],[180,300],[95,265],[60,180],[95,95]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0],[7,3],[1,5]],
  art:[{d:"M180 60 A120 120 0 1 0 180.1 60 Z",fill:"#ffcf6d"},{d:"M95 95 Q180 180 265 265 L250 280 Q165 195 80 110 Z",fill:"#ff6b6b"}]}
};
var colors={harbor:[["#5fa8ff",.24],["#72d7f2",.16],["#a7bdf7",.12]],aurora:[["#6fe3b5",.24],["#9a7bff",.16],["#72d7f2",.12]],desert:[["#ffb46b",.22],["#ff8a8a",.14],["#c6a0f5",.1]],
 garden:[["#c6a0f5",.24],["#ff9fc6",.16],["#a7bdf7",.12]],coast:[["#72e0f2",.22],["#ff9f80",.16],["#7d8cff",.12]],pupstars:[["#ffd27a",.22],["#7d8cff",.18],["#ff9fc6",.1]]};
// Where each region's four small constellations sit (fraction of the card), and where the big figure sits.
var SLOTS=[[.03,.05],[.71,.05],[.03,.55],[.71,.55]],FIGURE=[.24,.02,.52];
// A small five-star constellation for group g of region r: a chain with a fork, fixed for each spot.
function group(r,g){var s=r*977+g*131+7;function rand(){s=(s*9301+49297)%233280;return s/233280}var nodes=[],a=rand()*6.28;var x=180,y=180;for(var i=0;i<5;i++){nodes.push([Math.round(x),Math.round(y)]);a+=(rand()-.5)*2.2;var step=70+rand()*30;x=Math.max(50,Math.min(310,x+Math.cos(a)*step));y=Math.max(50,Math.min(310,y+Math.sin(a)*step))}
 var edges=[[0,1],[1,2],[2,3],[3,4]];if(rand()<.6)edges.push([1,4]);return {nodes:nodes,edges:edges}}
// Progress for every region: shapes found (finished) and gold (3 stars), per region and per constellation.
function progress(rules,highestLevel,stars){stars=stars||{};var out=[];for(var r=1;r<=rules.ATLAS.length;r++){var first=(r-1)*rules.ATLAS_REGION+1,groups=[],found=0,gold=0;
  for(var g=0;g<rules.ATLAS_REGION/rules.ATLAS_GROUP;g++){var shapes=[];for(var k=0;k<rules.ATLAS_GROUP;k++){var n=first+g*rules.ATLAS_GROUP+k,f=n<highestLevel,s=stars[n]||0;shapes.push({number:n,found:f,stars:s});if(f)found++;if(s===3)gold++}groups.push({shapes:shapes,found:shapes.filter(function(x){return x.found}).length,gold:shapes.every(function(x){return x.stars===3})})}
  out.push({region:r,id:rules.ATLAS[r-1].id,name:rules.ATLAS[r-1].name,figure:rules.ATLAS[r-1].figure,item:rules.ATLAS[r-1].item,first:first,open:highestLevel>=first,found:found,gold:gold,done:found===rules.ATLAS_REGION,groups:groups})}
 return out}
// Painted art for a finished region's Mack and Pooch constellation: add the region id here and put a square image
// (transparent edges, 1080 px or larger) at /images/starlight/atlas/<id>.webp. It replaces the code-drawn figure.
var PAINTED=[];
var api={figures:figures,colors:colors,SLOTS:SLOTS,FIGURE:FIGURE,group:group,progress:progress,PAINTED:PAINTED};
root.StarlightAtlas=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
