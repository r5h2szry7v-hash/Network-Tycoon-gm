// Twinkle Tangle's festival map (Dec 26 2026): what a player's solved levels leave behind. Each season is its own painting, dark
// at first, with a string of thirty lanterns winding down it. A solved level's lantern glows and lights up the ground around
// it, every tenth one opens a painted attraction that stays, the first of them the sky too, and a finished season shines from edge to edge. It is drawn from
// the levels already saved, so every old win counts. Loaded with the map or the first win card: window.TangleMap.
(function(root){
"use strict";
var COLS=5,ROW=76,ART="/tangle/art/";
var OPENS={spring:["The tulip carousel is open!","The tea stall is open!","The maypole is up!"],summer:["The ice cream cart is open!","The bandstand is open!","The swing ride is open!"],
 autumn:["The pie stall is open!","The hayride is open!","The bonfire is lit!"],winter:["The cocoa stall is open!","The ice slide is open!","The grand tree is lit!"]};
var PAW='<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="27" rx="10" ry="8.5"/><ellipse cx="8" cy="17" rx="4.4" ry="5.6"/><ellipse cx="15.5" cy="8.5" rx="4.4" ry="5.6"/><ellipse cx="24.5" cy="8.5" rx="4.4" ry="5.6"/><ellipse cx="32" cy="17" rx="4.4" ry="5.6"/></svg>';
function lantern(season,i){return ART+"lantern-"+season+"-"+(i%3+1)+".webp"}
function attraction(season,k){return ART+season+"-fest-"+(k+1)+".webp"}
// Where a season's lantern i hangs across the map (rows run right, then left), as a share of the width.
function across(i){var r=Math.floor(i/COLS),c=i%COLS;return .1+.2*(r%2?COLS-1-c:c)}
function pool(x,y,r){return"radial-gradient(circle "+Math.round(r)+"px at "+Math.round(x)+"px "+Math.round(y)+"px,#000 40%,#0000)"}
function mask(node,pools){var m=pools.length?pools.join(","):"linear-gradient(#0000,#0000)";node.style.webkitMaskImage=m;node.style.maskImage=m}
// One lantern: its picture, its number (drawn by map.css, so the button's own label is what is read out) and its paws. `level(n)` gives {paws, open, here, sticker}.
function node(tag,season,n,level){
 var s=level(n),b=document.createElement(tag),gift=n%10===0;
 b.className="tt-node"+(s.paws?" lit":"")+(gift?" gift":"")+(tag==="button"?" tt-level-btn":"");
 b.innerHTML='<img src="'+lantern(season.id,n-season.from)+'" alt="" draggable="false"><b data-n="'+n+'"></b><small>'+(s.paws?new Array(s.paws+1).join(PAW):"")+"</small>"+(tag==="button"&&s.sticker?s.sticker:"");
 if(tag==="button"){
  b.type="button";b.disabled=!s.open;b.dataset.n=n;
  b.setAttribute("aria-label","Level "+n+(s.open?(s.paws?", "+s.paws+(s.paws===1?" paw":" paws"):", not solved yet"):", locked")+(gift?(s.paws?", attraction open":", opens an attraction"):""));
  if(s.here){b.setAttribute("aria-current","true");b.insertAdjacentHTML("beforeend",'<span class="nt-here-pup pooch" aria-hidden="true"></span>')}
 }
 return b;
}
// Draws one season, `w` pixels wide. `cut` is where its painting's calm middle starts and ends (shares of its height).
function drawSeason(season,w,cut,level){
 var box=document.createElement("section"),count=season.to-season.from+1,h=w/.75,head=Math.round(h*cut[0]),foot=Math.round(h*(1-cut[1])),show=Math.round(w*.5),paws=0,lit=0,pools=[],cord="",glow="";
 function y(i){var r=Math.floor(i/COLS);return head+22+r*ROW+Math.floor(r/2)*show}
 var tall=y(count-1)+30+Math.max(show,foot-10);
 box.className="tt-region "+season.id;box.style.height=tall+"px";box.style.setProperty("--art",'url("'+ART+season.id+'-backdrop.webp")');
 box.style.setProperty("--edges",head+"px 0 "+foot+"px");box.style.setProperty("--cut",cut[0]*100+"% 0 "+(1-cut[1])*100+"% 0");
 for(var i=0;i<count;i++){
  var s=level(season.from+i),x=across(i)*w,at=y(i);if(s.paws){paws+=s.paws;lit++;pools.push(pool(x,at,w*.25))}
  if(i+1<count){var x2=across(i+1)*w,y2=y(i+1),seg,both=s.paws&&level(season.from+i+1).paws;
   if(y2===at)seg="M"+x.toFixed(1)+" "+(at-20)+"Q"+((x+x2)/2).toFixed(1)+" "+(at-4)+" "+x2.toFixed(1)+" "+(at-20);
   else{var out=x>w/2?w*.09:-w*.09;seg="M"+x.toFixed(1)+" "+(at-20)+"C"+(x+out).toFixed(1)+" "+(at+10)+" "+(x2+out).toFixed(1)+" "+(y2-50)+" "+x2.toFixed(1)+" "+(y2-20)}
   if(both)glow+=seg;else cord+=seg}
 }
 var full=lit===count;
 box.innerHTML='<span class="tt-land night" aria-hidden="true"></span><span class="tt-land day" aria-hidden="true"></span><h3 class="tt-season">'+season.name+"<small>"+(full?"All "+count+" lit! ":lit+" of "+count+" lit ")+"<i>"+PAW+paws+"</i></small></h3>";
 for(var k=0;k*10+9<count;k++){
  var end=k*10+9,open=!!level(season.from+end).paws,cx=w*.57,cy=y(end)+34+show/2,pic=document.createElement("img");
  pic.className="tt-show"+(open?" open":"");pic.src=attraction(season.id,k);pic.alt=open?OPENS[season.id][k].replace("!","."):"";pic.draggable=false;
  pic.style.cssText="left:"+Math.round(cx-show/2)+"px;top:"+Math.round(cy-show/2)+"px;width:"+show+"px;height:"+show+"px";
  if(open){pools.push(pool(w/2,cy,w*.86));if(!k)pools.push(pool(w/2,head*.45,w*.95))}box.appendChild(pic);
 }
 box.insertAdjacentHTML("beforeend",'<svg class="cord" width="'+w+'" height="'+tall+'" aria-hidden="true"><path class="rim" d="'+cord+glow+'"/><path d="'+cord+'"/><path class="lit" d="'+glow+'"/></svg>');
 box.style.setProperty("--night",(.3+.25*lit/count).toFixed(2));if(!full)mask(box.querySelector(".day"),pools);
 for(var n=season.from;n<=season.to;n++){var b=node("button",season,n,level);b.style.left=(across(n-season.from)*w).toFixed(1)+"px";b.style.top=y(n-season.from)+"px";box.appendChild(b)}
 return box;
}
// The win card's piece of the map. A tenth level shows its attraction opening; any other, the lantern's own row, where on a
// first solve it lights up and the ground around it with it.
function drawWin(box,season,n,level,fresh,calm){
 var i=n-season.from,first=i-i%COLS,w=box.clientWidth||320,big=n%10===0&&fresh,J=root.NTJuice,go=fresh&&!calm,me;
 box.hidden=false;box.className="tt-strip"+(big?" big":"");box.style.setProperty("--art",'url("'+ART+season.id+'-backdrop.webp")');
 box.setAttribute("aria-label","Open the festival map");w=box.clientWidth;
 box.innerHTML='<span class="tt-land night"></span><span class="tt-land day"></span><span class="tt-land day new"></span>';
 var old=[],mine,h=box.clientHeight;
 if(big){me=document.createElement("img");me.className="tt-show";me.src=attraction(season.id,Math.floor(i/10));me.alt="";box.appendChild(me);mine=pool(w/2,h/2,w)}
 else for(var k=first;k<first+COLS&&season.from+k<=season.to;k++){
  var b=node("span",season,season.from+k,level),x=across(k)*w;b.style.left=x+"px";b.style.top=h*.47+"px";box.appendChild(b);
  if(k===i){me=b;mine=pool(x,h*.47,w*.27)}else if(level(season.from+k).paws)old.push(pool(x,h*.47,w*.27));
 }
 var lands=box.querySelectorAll(".day");mask(lands[0],old);mask(lands[1],[mine]);
 function light(){me.classList.add(big?"open":"lit");lands[1].classList.add("on");if(go){me.classList.add("pop");if(J){J.play(big?"win":"match",3);J.burst(me,{count:big?26:14,power:big?380:240,size:big?10:8,hue:46})}}}
 if(!go){light();return}
 me.classList.remove("lit");setTimeout(function(){if(me.isConnected&&!box.closest("[hidden]"))light()},900);
}
root.TangleMap={drawSeason:drawSeason,drawWin:drawWin,opens:function(season,n){return OPENS[season.id][Math.floor((n-season.from)/10)]}};
})(window);
