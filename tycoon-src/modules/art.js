// ----- Road art (art pass): hand-drawn, tilted (3/4) neighborhoods like the depot map, scenery, -----
// vehicles with Mack and Pooch, day and night, and neighbor portraits. Everything is drawn in code.
// Lots are painted once into an offscreen canvas (artLotSprite) and reused while their look holds.
const ART_INK='#4b3a2f';
function artRng(seed){let s=(Math.floor(Math.abs(seed)*7919)%2147483646)+1;return()=>{s=s*16807%2147483647;return(s-1)/2147483646;};}
function artHex(h){const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255];}
function artMix(a,b,t){const x=artHex(a),y=artHex(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function artShade(h,f){return artMix(h,f<0?'#000000':'#ffffff',Math.abs(f));}
function artPath(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();}
// A filled shape with a slightly wobbly ink outline, like a felt-tip drawing.
function artPoly(c,pts,fill,o={}){
 artPath(c,pts);if(fill){c.fillStyle=fill;c.fill();}
 if(o.stroke===false)return;const r=o.rng??artRng(((pts[1][0]-pts[0][0])*131+(pts[1][1]-pts[0][1])*71+pts.length*13)|0),wob=o.wob??.5,v=pts.map(p=>[p[0]+(r()-.5)*wob,p[1]+(r()-.5)*wob]),n=v.length;
 c.beginPath();c.moveTo(v[0][0],v[0][1]);for(let i=1;i<=n;i++){if(o.open&&i===n)break;const a=v[i-1],b=v[i%n];c.quadraticCurveTo((a[0]+b[0])/2+(r()-.5)*wob*1.4,(a[1]+b[1])/2+(r()-.5)*wob*1.4,b[0],b[1]);}
 c.strokeStyle=o.stroke??ART_INK;c.lineWidth=o.lw??1.2;c.lineJoin='round';c.lineCap='round';c.stroke();
}
function artLine(c,pts,col=ART_INK,lw=1.2){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.stroke();}
function artBlob(c,x,y,rx,ry,fill,o={}){c.beginPath();c.ellipse(x,y,rx,ry,o.rot??0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(o.stroke!==false){c.strokeStyle=o.stroke??ART_INK;c.lineWidth=o.lw??1.2;c.stroke();}}
function artHatch(c,pts,col='rgba(75,58,47,.17)',gap=3.5){
 c.save();artPath(c,pts);c.clip();const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),h=y1-y0;
 c.strokeStyle=col;c.lineWidth=.9;c.beginPath();for(let k=x0-h;k<x1;k+=gap){c.moveTo(k,y1);c.lineTo(k+h,y0);}c.stroke();c.restore();
}
// Points on a box face: oblique projection, depth runs up and to the right like the depot map.
const ART_OX=.62,ART_OY=-.4;
function artMute(col,mute){return mute?artMix(col,'#cdc7bb',.72):col;}
function artWindow(c,pts,lit,mute,lights,rng){
 const glass=lit?'#ffd66e':mute?'#9a9890':'#a9cfe2';artPoly(c,pts,glass,{rng,lw:.9,wob:.25});
 if(!lit&&!mute){c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.moveTo(pts[0][0]+1,pts[0][1]-1);c.lineTo(pts[0][0]+(pts[1][0]-pts[0][0])*.45,pts[0][1]-1+(pts[1][1]-pts[0][1])*.45);c.lineTo(pts[3][0]+1+(pts[2][0]-pts[3][0])*.15,pts[3][1]+1);c.closePath();c.fill();}
 const mx=(pts[0][0]+pts[1][0])/2,my0=(pts[0][1]+pts[1][1])/2,mx2=(pts[3][0]+pts[2][0])/2,my1=(pts[3][1]+pts[2][1])/2;artLine(c,[[mx,my0],[mx2,my1]],'rgba(75,58,47,.6)',.7);
 if(lit&&lights){const cx=(pts[0][0]+pts[2][0])/2,cy=(pts[0][1]+pts[2][1])/2;lights.push([cx,cy,Math.max(5,Math.abs(pts[1][0]-pts[0][0])*1.25)]);}
}
const artFaceWin=(x,y,w,h)=>[[x,y+h],[x+w,y+h],[x+w,y],[x,y]];
function artSideWin(bx,by,ox,oy,s0,s1,z0,z1){const P=(s,z)=>[bx+s*ox,by+s*oy-z];return[P(s0,z0),P(s1,z0),P(s1,z1),P(s0,z1)];}
// A gabled house: (x,y) is the front-left corner on the ground.
function artHouse(c,x,y,o){
 const{w,h,d,rh,rng,mute,lights,lit}=o,ox=d*ART_OX,oy=d*ART_OY,wall=artMute(o.wall,mute),roof=artMute(o.roof,mute),winter=o.season==='winter';
 const rF=[x+ox/2,y+oy/2-h-rh],rB=[x+w+ox/2,y+oy/2-h-rh];
 artPoly(c,[[x+ox,y+oy-h],[x+w+ox,y+oy-h],rB,rF],artShade(roof,-.28),{rng});
 const side=[[x+w,y],[x+w+ox,y+oy],[x+w+ox,y+oy-h],rB,[x+w,y-h]];artPoly(c,side,artShade(wall,-.16),{rng});artHatch(c,side);
 artPoly(c,[[x,y],[x+w,y],[x+w,y-h],[x,y-h]],wall,{rng});
 if(o.chimney){const cx=x+w*.68,cy=y-h-rh*.45;artPoly(c,[[cx,cy+3],[cx+4,cy+3],[cx+4,cy-7],[cx,cy-7]],artMute('#b9674b',mute),{rng,lw:1});artPoly(c,[[cx+4,cy+3],[cx+6,cy+1.6],[cx+6,cy-8.4],[cx+4,cy-7]],artMute('#8e4c37',mute),{rng,lw:1});}
 const eave=[[x-2.5,y-h+2],[x+w+2.5,y-h+2],[rB[0]+1.5,rB[1]],[rF[0]-1.5,rF[1]]];artPoly(c,eave,winter?'#f5f8fb':roof,{rng});
 if(winter){artPoly(c,[[x-2.5,y-h+2],[x+w+2.5,y-h+2],[x+w+2.2,y-h],[x-2.2,y-h]],roof,{rng,lw:.8});}
 else{c.strokeStyle='rgba(75,58,47,.28)';c.lineWidth=.8;c.beginPath();for(const t of[.33,.66]){const ax=x-2.5+(rF[0]-1.5-x+2.5)*t,ay=y-h+2+(rF[1]-(y-h+2))*t,bx=x+w+2.5+(rB[0]+1.5-x-w-2.5)*t;c.moveTo(ax,ay);c.lineTo(bx,ay);}c.stroke();c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=1.2;c.beginPath();c.moveTo(rF[0],rF[1]+1);c.lineTo(rB[0],rB[1]+1);c.stroke();}
 artPoly(c,[[x+w,y-h],[x+w+ox,y+oy-h],rB],artShade(wall,-.1),{rng,lw:1});
 // door, windows, step, flower box
 const dw=Math.max(5,w*.2),dx=x+(o.doorLeft?w*.18:w*.5-dw/2);artPoly(c,artFaceWin(dx,y-h*.62,dw,h*.62),artMute(o.door,mute),{rng,lw:1});c.fillStyle=ART_INK;c.beginPath();c.arc(dx+dw-1.6,y-h*.3,.8,0,7);c.fill();
 artPoly(c,[[dx-1.5,y+1.5],[dx+dw+1.5,y+1.5],[dx+dw+1.5,y],[dx-1.5,y]],'#d9cfbd',{rng,lw:.8});
 const ww=Math.max(5,w*.2),wh=Math.max(4.5,h*.32);for(const wx of o.doorLeft?[x+w*.48,x+w*.75]:[x+w*.12,x+w*.88-ww])artWindow(c,artFaceWin(wx,y-h*.78,ww,wh),lit(),mute,lights,rng);
 if(!mute&&!winter&&o.flowers){c.fillStyle='#8a5a3a';c.fillRect(x+w*.1,y-h*.78+wh,ww+2,2);for(let i=0;i<3;i++){c.fillStyle=['#f28aa8','#ffd36b','#b996e6'][i];c.beginPath();c.arc(x+w*.1+1.5+i*(ww/2.2),y-h*.78+wh-.3,1.3,0,7);c.fill();}}
 artWindow(c,artSideWin(x+w,y,ox,oy,.3,.7,h*.35,h*.7),lit(),mute,lights,rng);
}
// A flat-roofed block (apartments, shops).
function artBlock(c,x,y,o){
 const{w,h,d,rng,mute}=o,ox=d*ART_OX,oy=d*ART_OY,wall=artMute(o.wall,mute),top=artMute(o.top??'#d8d2c4',mute),winter=o.season==='winter';
 const side=[[x+w,y],[x+w+ox,y+oy],[x+w+ox,y+oy-h],[x+w,y-h]];artPoly(c,side,artShade(wall,-.16),{rng});artHatch(c,side);
 artPoly(c,[[x,y],[x+w,y],[x+w,y-h],[x,y-h]],wall,{rng});
 artPoly(c,[[x,y-h],[x+w,y-h],[x+w+ox,y+oy-h],[x+ox,y+oy-h]],winter?'#f4f7fa':top,{rng});
 artLine(c,[[x+1.5,y-h+1.5],[x+w-1,y-h+1.5]],'rgba(255,255,255,.6)',1);return{ox,oy};
}
function artTower(c,x,y,o){
 const{w,h,rng,mute,lights,lit}=o,{ox,oy}=artBlock(c,x,y,o);
 const rows=Math.max(3,Math.floor((h-10)/11)),cols=3,gw=(w-8)/cols,gh=(h-12)/rows;
 for(let r=0;r<rows-1;r++)for(let q=0;q<cols;q++)artWindow(c,artFaceWin(x+4+q*gw+1,y-h+5+r*gh,gw-3,gh-4),lit(),mute,lights,rng);
 for(let r=0;r<rows-1;r++)artWindow(c,artSideWin(x+w,y,ox,oy,.25,.7,h-5-r*gh-(gh-4),h-5-r*gh),lit(),mute,lights,rng);
 artPoly(c,[[x+w/2-4,y],[x+w/2+4,y],[x+w/2+4,y-9],[x+w/2-4,y-9]],artMute('#6b7f96',mute),{rng,lw:1});artPoly(c,[[x+w/2-6,y-9],[x+w/2+6,y-9],[x+w/2+7,y-12],[x+w/2-7,y-12]],artMute(o.trim,mute),{rng,lw:1});
 if(o.tank){const tx=x+w*.62+ox*.4,ty=y-h+oy*.5;artPoly(c,[[tx-1,ty],[tx-1,ty-5],[tx+9,ty-5],[tx+9,ty]],'#8a7a66',{rng,lw:.8});artPoly(c,[[tx,ty-5],[tx,ty-13],[tx+8,ty-13],[tx+8,ty-5]],artMute('#b98b5c',mute),{rng,lw:1});artPoly(c,[[tx-1,ty-13],[tx+4,ty-17],[tx+9,ty-13]],artMute('#8e5f3c',mute),{rng,lw:1});}
 else{const ax=x+w*.25+ox*.45,ay=y-h+oy*.55;artPoly(c,[[ax,ay],[ax+8,ay],[ax+8,ay-5],[ax,ay-5]],'#cfd6da',{rng,lw:.9});}
}
function artShop(c,x,y,o){
 const{w,h,rng,mute,lights,lit}=o;artBlock(c,x,y,o);const aw=artMute(o.awning,mute),ay=y-h*.62;
 artWindow(c,artFaceWin(x+3,ay+4,w-12,h*.5),lit(),mute,lights,rng);artPoly(c,artFaceWin(x+w-8,y-h*.5,6,h*.5),artMute('#7a5a44',mute),{rng,lw:.9});
 const awn=[[x-2,ay+5],[x+w+2,ay+5],[x+w,ay-1],[x,ay-1]];artPoly(c,awn,'#fffaf0',{rng});c.save();artPath(c,awn);c.clip();c.fillStyle=aw;for(let i=0;i<w+4;i+=6)c.fillRect(x-2+i,ay-2,3,8);c.restore();artPoly(c,awn,null,{rng});
 c.fillStyle=aw;for(let i=0;i<w+4;i+=6){c.beginPath();c.arc(x-.5+i,ay+5,1.5,0,Math.PI);c.fill();}
 const sw=w*.7,sx=x+(w-sw)/2,sy=y-h-7;artPoly(c,[[sx,sy+7],[sx+sw,sy+7],[sx+sw,sy],[sx,sy]],artMute(o.sign,mute),{rng,lw:1});artLine(c,[[sx+3,sy+3.5],[sx+sw*.3,sy+3],[sx+sw*.55,sy+4],[sx+sw-3,sy+3.2]],'rgba(255,255,255,.85)',1.1);
 c.strokeStyle=ART_INK;c.lineWidth=.8;c.beginPath();c.moveTo(sx+3,sy+7);c.lineTo(sx+3,y-h);c.moveTo(sx+sw-3,sy+7);c.lineTo(sx+sw-3,y-h);c.stroke();
}
function artBarn(c,x,y,o){
 const{w,h,d,rh,rng,mute,lights,lit}=o,ox=d*ART_OX,oy=d*ART_OY,red=artMute('#c0533a',mute),winter=o.season==='winter';
 const side=[[x+w,y],[x+w+ox,y+oy],[x+w+ox,y+oy-h],[x+w,y-h]];artPoly(c,side,artShade(red,-.2),{rng});artHatch(c,side);
 artPoly(c,[[x+w,y-h],[x+w/2,y-h-rh],[x+w/2+ox,y-h-rh+oy],[x+w+ox,y+oy-h]],winter?'#f3f6f9':artMute('#7d3a2a',mute),{rng});
 artPoly(c,[[x,y],[x+w,y],[x+w,y-h],[x+w/2,y-h-rh],[x,y-h]],red,{rng});
 artPoly(c,[[x-1.5,y-h+.5],[x+w/2,y-h-rh-1.5],[x+w+1.5,y-h+.5]],null,{rng,lw:2.2,stroke:'#fff8ec',open:true});
 const dw=w*.46,dx=x+(w-dw)/2;artPoly(c,artFaceWin(dx,y-h*.72,dw,h*.72),artMute('#a8452f',mute),{rng,lw:1});artLine(c,[[dx,y-h*.72],[dx+dw,y],[dx+dw/2,y-h*.36],[dx+dw,y-h*.72],[dx,y]],'#fff8ec',1.1);
 artWindow(c,artFaceWin(x+w/2-3,y-h-rh*.55,6,5),lit(),mute,lights,rng);
}
function artSilo(c,x,y,r,h,o){const{rng,mute}=o,col=artMute('#c9cfd3',mute);artPoly(c,[[x-r,y],[x+r,y],[x+r,y-h],[x-r,y-h]],col,{rng});artHatch(c,[[x,y],[x+r,y],[x+r,y-h],[x,y-h]]);c.strokeStyle='rgba(75,58,47,.3)';c.lineWidth=.8;c.beginPath();for(let k=6;k<h;k+=6){c.moveTo(x-r,y-k);c.lineTo(x+r,y-k);}c.stroke();c.beginPath();c.ellipse(x,y-h,r,r*.9,0,Math.PI,0);c.fillStyle=o.season==='winter'?'#f4f7fa':artMute('#8fa3ad',mute);c.fill();c.strokeStyle=ART_INK;c.lineWidth=1.2;c.stroke();}
// Trees and bushes (also used on the road edge)
const artLeaves={spring:['#8cc77a','#f6b8cb'],summer:['#5ea85a','#8fcf6c'],autumn:['#e0913a','#c95f32'],winter:['#a7b9ae','#ffffff']};
function artTree(c,x,y,s,season,seed,kind='round'){
 const rng=artRng(seed*1000+7),r=rng;c.fillStyle='rgba(60,50,40,.17)';c.beginPath();c.ellipse(x+s*.25,y+s*.12,s*.8,s*.28,0,0,7);c.fill();
 if(kind==='palm'){artLine(c,[[x,y],[x+s*.15,y-s*.7],[x+s*.05,y-s*1.4]],'#8a6a45',3);artLine(c,[[x,y],[x+s*.15,y-s*.7],[x+s*.05,y-s*1.4]],ART_INK,.8);for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*.75;c.beginPath();c.moveTo(x+s*.05,y-s*1.4);c.quadraticCurveTo(x+s*.05+Math.cos(a)*s*.6,y-s*1.4+Math.sin(a)*s*.6-s*.25,x+s*.05+Math.cos(a)*s*1.05,y-s*1.4+Math.sin(a)*s*.9+s*.15);c.strokeStyle='#3f9a5a';c.lineWidth=3.2;c.stroke();c.strokeStyle=ART_INK;c.lineWidth=.6;c.stroke();}return;}
 if(kind==='pine'){artPoly(c,[[x-1.4,y],[x+1.4,y],[x+1.4,y-s*.4],[x-1.4,y-s*.4]],'#7a5a3a',{rng,lw:.8});const g=season==='winter'?'#6f9584':'#3f8a5c';for(let i=0;i<3;i++){const ty=y-s*.3-i*s*.38,tw=s*(.62-i*.14);artPoly(c,[[x-tw,ty],[x+tw,ty],[x,ty-s*.62]],i===2?artShade(g,.12):g,{rng,lw:1});if(season==='winter')artPoly(c,[[x-tw*.45,ty-s*.34],[x+tw*.45,ty-s*.34],[x,ty-s*.62]],'#ffffff',{rng,lw:.7});}return;}
 const[lead,accent]=artLeaves[season]??artLeaves.summer;artPoly(c,[[x-1.6,y],[x+1.6,y],[x+1.2,y-s*.55],[x-1.2,y-s*.55]],'#86603d',{rng,lw:.9});
 if(season==='winter'){const br=[[[x,y-s*.5],[x-s*.45,y-s*.95],[x-s*.6,y-s*1.1]],[[x,y-s*.45],[x+s*.42,y-s*.92],[x+s*.55,y-s*1.12]],[[x,y-s*.55],[x+s*.04,y-s*1.25]],[[x-s*.2,y-s*.72],[x-s*.12,y-s*1.08]],[[x+s*.2,y-s*.7],[x+s*.3,y-s*1.02]]];for(const b of br){artLine(c,b,ART_INK,2.4);artLine(c,b,'#9a7452',1.3);}c.fillStyle='#ffffff';for(const b of br){const q=b[b.length-1];c.beginPath();c.ellipse(q[0],q[1]+.5,2.4,1.3,0,0,7);c.fill();}return;}
 c.beginPath();const lobes=[[0,-.85,.5],[-.38,-.62,.38],[.38,-.62,.38],[-.18,-1.08,.32],[.22,-1.05,.3]];for(const[dx,dy,rr]of lobes)c.moveTo(x+dx*s+rr*s,y+dy*s),c.arc(x+dx*s,y+dy*s,rr*s,0,7);c.fillStyle=lead;c.fill();c.strokeStyle=ART_INK;c.lineWidth=1.1;c.stroke();
 c.fillStyle=lead;for(const[dx,dy,rr]of lobes){c.beginPath();c.arc(x+dx*s,y+dy*s,rr*s-1.1,0,7);c.fill();}
 c.fillStyle=artShade(lead,.25);c.beginPath();c.arc(x-s*.18,y-s*1.05,s*.17,0,7);c.arc(x-s*.42,y-s*.72,s*.12,0,7);c.fill();
 c.fillStyle=artShade(lead,-.15);c.beginPath();c.arc(x+s*.3,y-s*.52,s*.2,0,7);c.fill();
 if(season==='spring'||season==='autumn'){c.fillStyle=accent;for(let i=0;i<5;i++){c.beginPath();c.arc(x+(r()-.5)*s*1.1,y-s*(.55+r()*.6),1.4,0,7);c.fill();}}
}
function artBush(c,x,y,s,season,seed){const r=artRng(seed*500+3),g=season==='autumn'?'#c68f3a':season==='winter'?'#b2c3b8':'#69a957';c.beginPath();c.arc(x,y,s,0,7);c.arc(x+s*.9,y+.5,s*.75,0,7);c.arc(x-s*.8,y+.8,s*.6,0,7);c.fillStyle=g;c.fill();c.strokeStyle=ART_INK;c.lineWidth=1;c.stroke();c.fillStyle=g;c.beginPath();c.arc(x,y,s-1,0,7);c.arc(x+s*.9,y+.5,s*.75-1,0,7);c.arc(x-s*.8,y+.8,s*.6-1,0,7);c.fill();c.fillStyle=artShade(g,.25);c.beginPath();c.arc(x-s*.3,y-s*.35,s*.32,0,7);c.fill();
 if(season==='winter'){c.fillStyle='#fff';c.beginPath();c.ellipse(x,y-s*.6,s*.9,s*.35,0,0,7);c.fill();}else if((season==='spring'||season==='summer')&&r()>.4){for(let i=0;i<3;i++){c.fillStyle=r()>.5?'#f6a5bf':'#fff3a6';c.beginPath();c.arc(x-s*.6+i*s*.6,y-s*.2+(i%2)*s*.35,1.3,0,7);c.fill();}}}
function artTufts(c,x0,y0,w,h,n,rng,col){c.strokeStyle=col;c.lineWidth=.9;c.beginPath();for(let i=0;i<n;i++){const x=x0+rng()*w,y=y0+rng()*h;c.moveTo(x-2,y);c.lineTo(x-1,y-2.5);c.moveTo(x,y);c.lineTo(x,y-3.2);c.moveTo(x+2,y);c.lineTo(x+1,y-2.5);}c.stroke();}
// Landmarks, drawn small at the far side of each neighborhood. (x,y) is the ground point.
function artLandmark(c,type,x,y,season,growth,rng,lights){
 c.fillStyle='rgba(60,50,40,.14)';c.beginPath();c.ellipse(x,y+2,20,7,0,0,7);c.fill();
 if(growth>=1){artBlob(c,x,y,21,8.5,'#f6f1d8',{lw:.9,stroke:'rgba(75,58,47,.45)'});for(const dx of[-17,17]){c.fillStyle=season==='autumn'?'#e59b52':'#f5b9cb';c.beginPath();c.arc(x+dx,y+1,2.6,0,7);c.fill();}}
 const T=type,W=(pts,f,lw)=>artPoly(c,pts,f,{rng,lw:lw??1.1});
 if(T==='oak'){artTree(c,x,y,22,season,7);}
 else if(T==='playground'){artLine(c,[[x-14,y],[x-14,y-16],[x-4,y-16],[x+6,y-2]],'#d27b50',2.4);artLine(c,[[x-16,y-16],[x-2,y-16]],'#e6a146',2);W([[x-15,y-19],[x-3,y-19],[x-9,y-25]],'#5fb3c9');artLine(c,[[x+8,y],[x+10,y-18],[x+18,y-18],[x+20,y]],'#4f8fb0',2);artLine(c,[[x+13,y-18],[x+13,y-6]],ART_INK,.8);W([[x+10,y-6],[x+16,y-6],[x+16,y-4],[x+10,y-4]],'#f0c84d',.8);}
 else if(T==='garden'){for(let i=0;i<5;i++){const fx=x-14+i*7,fh=8+(i%2)*4;artLine(c,[[fx,y],[fx,y-fh]],'#5e9a4a',1.4);c.fillStyle=['#f28aa8','#ffd36b','#b996e6','#ff9f68','#f6e36b'][i];c.beginPath();c.arc(fx,y-fh,3,0,7);c.fill();c.strokeStyle=ART_INK;c.lineWidth=.8;c.stroke();c.fillStyle='#8a5a3a';c.beginPath();c.arc(fx,y-fh,1,0,7);c.fill();}}
 else if(T==='lookout'){W([[x-20,y],[x-6,y-22],[x+4,y]],'#9fb0a8');W([[x-3,y],[x+9,y-16],[x+20,y]],'#d4bf98');if(season==='winter')W([[x-10,y-16],[x-6,y-22],[x-2,y-16]],'#fff',.8);artLine(c,[[x-12,y-2],[x+14,y-2]],'#a97951',2.2);}
 else if(T==='plaza'||T==='park'){artBlob(c,x,y-2,17,7,T==='park'?(season==='winter'?'#eef3f5':'#8fcf9c'):'#efdfb3',{lw:1});artLine(c,[[x-10,y],[x+10,y-4]],'#fff8e6',2.4);artPoly(c,[[x-3,y-4],[x+3,y-4],[x+3,y-12],[x-3,y-12]],'#c9b48a',{rng,lw:.9});artBlob(c,x,y-14,4,4,'#9fd3c7',{lw:.9});if(lights)lights.push([x,y-14,6]);}
 else if(T==='waterfront'||T==='marina'){artBlob(c,x,y-1,19,7.5,'#7dcdd7',{lw:1});c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=1;c.beginPath();c.moveTo(x-10,y-2);c.lineTo(x-4,y-2);c.moveTo(x+3,y+1);c.lineTo(x+10,y+1);c.stroke();if(T==='waterfront'){artLine(c,[[x-16,y+2],[x+4,y-6]],'#a97951',3);artLine(c,[[x-12,y+3],[x-12,y-3],[x-4,y-1]],'#7a5a3a',1.3);}else{W([[x-7,y-2],[x+8,y-2],[x+5,y+2],[x-4,y+2]],'#fbf3dd',.9);artLine(c,[[x,y-2],[x,y-18]],'#806a4f',1.2);W([[x+1,y-17],[x+9,y-5],[x+1,y-5]],'#fffdf5',.9);W([[x-1,y-14],[x-7,y-5],[x-1,y-5]],'#f6a77a',.9);}}
 else if(T==='fountain'){artBlob(c,x,y-1,16,6.5,'#d9c99a',{lw:1});artBlob(c,x,y-2,11,4,'#65c6d5',{lw:.9});artLine(c,[[x,y-3],[x,y-12]],'#c9b48a',2.2);c.strokeStyle='#8fdbe8';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y-12);c.quadraticCurveTo(x-6,y-17,x-8,y-5);c.moveTo(x,y-12);c.quadraticCurveTo(x+6,y-17,x+8,y-5);c.stroke();if(lights)lights.push([x,y-6,8]);}
 else if(T==='industrial'){artBlock(c,x-14,y,{w:20,h:12,d:10,rng,wall:'#9fb3b6',top:'#c3d0d2',season});artPoly(c,[[x+8,y-6],[x+12,y-6],[x+12,y-26],[x+8,y-26]],'#7b8f92',{rng,lw:1});c.fillStyle='rgba(220,228,226,.85)';c.beginPath();c.arc(x+11,y-30,3.5,0,7);c.arc(x+14,y-34,2.6,0,7);c.fill();}
 else if(T==='forest'){artTree(c,x-9,y,16,season,2,'pine');artTree(c,x+8,y+1,19,season,3,'pine');}
 else if(T==='farm'){for(let i=0;i<3;i++)artBlob(c,x-10+i*9,y-3+(i%2),5,4,'#e6c56d',{lw:.9});artLine(c,[[x-14,y-3],[x+12,y-3]],'rgba(160,120,50,.6)',.8);}
 else if(T==='pavilion'){W([[x-14,y-10],[x,y-20],[x+14,y-10]],'#d58b58');artLine(c,[[x-11,y-10],[x-11,y]],'#8c7458',1.6);artLine(c,[[x+11,y-10],[x+11,y]],'#8c7458',1.6);artLine(c,[[x,y-10],[x,y]],'#8c7458',1.6);artBlob(c,x,y-21,2,2,'#f5d878',{lw:.7});if(lights)lights.push([x,y-14,9]);}
 else artTree(c,x,y,16,season,5);
 if(growth>=2){c.strokeStyle='rgba(75,58,47,.6)';c.lineWidth=.7;c.beginPath();c.moveTo(x-20,y-12);c.quadraticCurveTo(x,y-3,x+20,y-12);c.stroke();for(let i=0;i<5;i++){const t=i/4,bx=x-20+40*t,by=y-12+Math.sin(t*Math.PI)*6.5;c.fillStyle=['#f28aa8','#ffd36b','#5fb3c9','#8fcf6c','#b996e6'][i];c.beginPath();c.moveTo(bx-2,by);c.lineTo(bx+2,by);c.lineTo(bx,by+3.5);c.fill();if(lights&&i%2===0)lights.push([bx,by+1,4]);}}
}
// ----- Lot sprites ------------------------------------------------------------------------------
const artWallsWarm=['#fff2dc','#fde0c8','#e2f0e2','#ebe3f5','#fff1b8','#dcebf5','#f9d6d0'];
const artRoofs={suburb:['#d8694a','#c45b44','#5f7ea8','#4f9a86','#b8674a'],mdu:['#6f7f99'],business:['#3d8f9f'],rural:['#8a5a2b'],development:['#c98a3e','#d8694a']};
const artDoors=['#5f7ea8','#3d8f9f','#c45b44','#7a5a44','#4f9a86','#d1a03b'];
const artLotCache=new Map();
function artLotSprite(lot,box,d,tp,season){
 const served=d.status==='active'||d.status==='upgrading',outage=(d.outageMonths??0)>0,mute=!served||outage,share=served&&!outage?Math.min(1,.12+d.subscribers/Math.max(1,tp.premises)*1.4):0;
 let growth=0;try{growth=landmarkGrowth(d,tp.premises);}catch{}
 const theme=game.shop?.theme??'classic',W=Math.round(box.w),key=`${lot.k}|${lot.id}|${season}|${mute?1:0}|${Math.round(share*10)}|${growth}|${W}|${lot.side}|${theme}|${rvDpr}`;
 const hit=artLotCache.get(key);if(hit){artLotCache.delete(key);artLotCache.set(key,hit);return hit;}
 const PX=12,PY=64,cw=W+PX*2,ch=118+PY+14,cv=document.createElement('canvas');cv.width=Math.ceil(cw*rvDpr);cv.height=Math.ceil(ch*rvDpr);const c=cv.getContext('2d');c.setTransform(rvDpr,0,0,rvDpr,0,0);
 const lights=[],sprite={cv,lights,ox:PX,oy:PY};artPaintLot(c,PX,PY,W,118,{lot,d,tp,season,mute,share,growth,lights,theme,served});
 artLotCache.set(key,sprite);if(artLotCache.size>48)artLotCache.delete(artLotCache.keys().next().value);return sprite;
}
function artPaintLot(c,x,y,w,h,o){
 const{lot,tp,season,mute,share,growth,lights,theme}=o,rng=artRng(lot.k*131+7),side=lot.side,type=tp.type;let wi=0;const lit=()=>rng()<share&&!mute;
 const lawn={spring:'#b8de98',summer:'#a6d383',autumn:'#d9c48c',winter:'#f2f6f8'}[season]??'#a6d383',lawnT=theme==='tropical'&&season!=='winter'?artMix(lawn,'#f0dca0',.25):lawn;
 // raised plate like the depot map tiles
 c.fillStyle=artShade(lawnT,-.28);c.beginPath();c.roundRect(x,y+5,w,h,14);c.fill();
 c.fillStyle=lawnT;c.beginPath();c.roundRect(x,y,w,h,14);c.fill();c.strokeStyle='rgba(75,58,47,.55)';c.lineWidth=1.2;c.beginPath();c.roundRect(x,y,w,h+5,14);c.stroke();
 c.save();c.beginPath();c.roundRect(x,y,w,h,14);c.clip();c.fillStyle='rgba(255,255,255,.13)';for(let i=0;i<w;i+=16)c.fillRect(x+i,y,8,h);c.restore();
 artTufts(c,x+8,y+12,w-16,h-24,season==='winter'?6:14,rng,season==='winter'?'rgba(140,160,170,.5)':'rgba(70,110,50,.45)');
 if(season==='autumn'){for(let i=0;i<10;i++){c.fillStyle=rng()>.5?'#d9822b':'#c9572e';c.beginPath();c.ellipse(x+8+rng()*(w-16),y+10+rng()*(h-20),1.8,1,rng()*3,0,7);c.fill();}}
 // sidewalk path from the road edge toward the homes
 const midY=y+h*.62;
 const far=side>0?x+w-28:x+28,z0=side>0?x+12:x+52,z1=side>0?x+w-52:x+w-12,zw=Math.max(40,z1-z0),yb=y+60;
 // landmark on the far side
 const lm=landmarkForDistrict(tp);
 const roofs=artRoofs[type]??artRoofs.suburb,pickRoof=()=>roofs[Math.floor(rng()*roofs.length)],pickWall=()=>artWallsWarm[Math.floor(rng()*artWallsWarm.length)];
 // a tree behind the buildings for depth
 artTree(c,side>0?z0+zw*.55:z0+zw*.45,y+20,13,season,lot.k*3+1,theme==='tropical'?'palm':theme==='mountain'?'pine':'round');
 const things=[];
 if(type==='mdu'){const tw=Math.min(36,zw/2-4);things.push(()=>artTower(c,z0+2,yb-2,{w:tw,h:54,d:14,rng,wall:pickWall(),top:'#d6cfc0',trim:'#6f7f99',mute,lights,lit,season,tank:true}));things.push(()=>artTower(c,z0+zw/2+4,yb+6,{w:tw,h:64,d:14,rng,wall:'#e8e2d6',top:'#d6cfc0',trim:'#5f7ea8',mute,lights,lit,season}));}
 else if(type==='business'){const sw=Math.min(40,zw/2-2);const pal=[['#3d8f9f','#e65d5d'],['#e0913a','#3d8f9f'],['#4f9a86','#d8694a'],['#b996e6','#4f9a86']];for(let i=0;i<2;i++){const p=pal[Math.floor(rng()*pal.length)];things.push(()=>artShop(c,z0+i*(zw/2)+2,yb+(i?6:-2),{w:sw,h:30+i*4,d:14,rng,wall:pickWall(),top:'#d6cfc0',awning:p[1],sign:p[0],mute,lights,lit,season}));}}
 else if(type==='rural'){const fx0=side>0?z0+zw*.5:z0,fw=zw*.5;c.save();c.beginPath();c.moveTo(fx0,yb+6);c.lineTo(fx0+fw,yb+6);c.lineTo(fx0+fw+10,yb-20);c.lineTo(fx0+10,yb-20);c.closePath();c.fillStyle=season==='winter'?'#f6f8fa':season==='autumn'?'#d8b46a':season==='spring'?'#9fcf74':'#b9cf6a';c.fill();c.strokeStyle='rgba(75,58,47,.45)';c.lineWidth=1;c.stroke();c.clip();c.strokeStyle=season==='winter'?'rgba(150,170,180,.35)':'rgba(90,70,30,.3)';c.lineWidth=1.4;for(let k=0;k<7;k++){c.beginPath();c.moveTo(fx0-5+k*(fw/6),yb+6);c.lineTo(fx0+5+k*(fw/6),yb-20);c.stroke();}c.restore();
  const bx=side>0?z0:z0+zw*.52;things.push(()=>artSilo(c,bx+42,yb-4,6,36,{rng,mute,season}));things.push(()=>artBarn(c,bx,yb+6,{w:36,h:24,d:18,rh:14,rng,mute,lights,lit,season}));}
 else{const n=zw>=78?3:2,hw=Math.min(n===3?30:34,zw/(n===3?2.3:2));const spots=n===3?[[0,-12],[zw-hw-12,-9],[(zw-hw)/2-6,9]]:[[2,-6],[zw-hw-14,8]];
  spots.forEach(([dx,dy],i)=>things.push({y:dy,f:()=>artHouse(c,z0+dx,yb+dy,{w:hw,h:19+rng()*4,d:15,rh:12+rng()*3,rng,wall:pickWall(),roof:pickRoof(),door:artDoors[Math.floor(rng()*artDoors.length)],mute,lights,lit,season,chimney:rng()>.45,doorLeft:rng()>.5,flowers:rng()>.35})}));
  if(type==='development'&&mute){things.push({y:20,f:()=>{const cx=side>0?z1-6:z0+6;artLine(c,[[cx,yb+12],[cx,yb-44]],'#e0a32b',2.6);artLine(c,[[cx-22*side,yb-44],[cx+12*side,yb-44]],'#e0a32b',2.2);artLine(c,[[cx-18*side,yb-44],[cx-18*side,yb-30]],ART_INK,.8);artPoly(c,[[cx-21*side,yb-30],[cx-15*side,yb-30],[cx-15*side,yb-26],[cx-21*side,yb-26]],'#8a7a66',{rng,lw:.8});}});}}
 things.map(t=>typeof t==='function'?{y:0,f:t}:t).sort((a,b)=>a.y-b.y).forEach(t=>t.f());
 // picket fence along the front of homes
 if(type==='suburb'||type==='development'){c.strokeStyle=mute?'#e2ddd2':'#fffaf0';c.lineWidth=1.3;const fy=yb+20;c.beginPath();for(let fx=z0-4;fx<z0+zw-8;fx+=4.5){c.moveTo(fx,fy);c.lineTo(fx,fy-5);}c.moveTo(z0-4,fy-3.5);c.lineTo(z0+zw-8,fy-3.5);c.stroke();c.strokeStyle='rgba(75,58,47,.45)';c.lineWidth=.6;c.beginPath();c.moveTo(z0-4,fy+.5);c.lineTo(z0+zw-8,fy+.5);c.stroke();}
 artLandmark(c,lm.type,far,y+66,season,growth,rng,mute?null:lights);
 artBush(c,side>0?x+w-14:x+14,y+h-14,4.5,season,lot.k);artBush(c,side>0?x+w-36:x+36,y+h-8,3.6,season,lot.k+5);
 if(!mute&&(type==='suburb'||type==='development')){const mx=side>0?x+20:x+w-20,my=midY-6;artLine(c,[[mx,my+6],[mx,my-2]],'#7a5a3a',1.4);artPoly(c,[[mx-3,my-2],[mx+3,my-2],[mx+3,my-6],[mx-3,my-6]],'#5f7ea8',{rng,lw:.8});c.fillStyle='#e24b4a';c.fillRect(mx+3,my-7,1.2,3);}
}
// ----- Day and night: each month is a day. Week 1 is morning, week 4 turns to dusk and night. ----
function artPhaseAt(u){
 let dark=0,warm=0;
 if(u<.08)dark=.5*(1-u/.08);else if(u<.6)dark=0;else if(u<.74){dark=.12*(u-.6)/.14;warm=(u-.6)/.14;}else if(u<.86){dark=.12+.6*(u-.74)/.12;warm=1-(u-.74)/.12;}else if(u<.97)dark=.72;else dark=.72-.22*(u-.97)/.03;
 if(u<.1)warm=Math.max(warm,.5*(1-u/.1));return{u,dark,warm};
}
// window.__routeViewDay (0..1) pins the time of day for screenshots and tests.
function artDayPhase(){const o=window.__routeViewDay;return artPhaseAt(typeof o==='number'?o:((rvDist/(RV_SEG*WEEKS_PER_MONTH))%1+1)%1);}
function artNightOverlay(c,ph){
 if(ph.warm>0){c.globalCompositeOperation='soft-light';c.globalAlpha=Math.min(1,ph.warm*.7);c.fillStyle='#ff8f5a';c.fillRect(0,0,rvW,rvH);c.globalAlpha=1;c.globalCompositeOperation='screen';const g=c.createLinearGradient(0,0,0,rvH*.6);g.addColorStop(0,`rgba(255,150,110,${.28*ph.warm})`);g.addColorStop(1,'rgba(255,150,110,0)');c.fillStyle=g;c.fillRect(0,0,rvW,rvH*.6);}
 if(ph.dark>0){c.globalCompositeOperation='multiply';c.fillStyle=artMix('#ffffff','#3b4a86',ph.dark);c.fillRect(0,0,rvW,rvH);}
 c.globalCompositeOperation='source-over';
}
function artGlow(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col.replace('A',String(a)));g.addColorStop(1,col.replace('A','0'));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();}
// ----- Vehicles ---------------------------------------------------------------------------------
const artVehicles=[
 {id:'bucket',icon:'🚚',name:'Bucket Truck',desc:'Your trusty first truck. Mack and Pooch ride in the back.',price:0,customers:0},
 {id:'pickup',icon:'🛻',name:'Old Faithful',desc:'A cheerful old pickup. The dogs love the open bed.',price:25000,customers:0},
 {id:'van',icon:'🚐',name:'Fiber Van',desc:'Ladders on the roof and a spool of fiber inside.',price:60000,customers:1000},
 {id:'rig',icon:'🚛',name:'Cable Rig',desc:'Hauls a giant spool of cable from town to town.',price:120000,customers:2500},
 {id:'ev',icon:'⚡',name:'Spark EV',desc:'Quiet, electric, and it glows a little at night.',price:200000,customers:5000},
 {id:'bus',icon:'🚌',name:'Mobile HQ',desc:'A whole office on wheels, satellite dish included.',price:350000,customers:8000},
];
const artDogs={};function artDog(n){if(!artDogs[n]){const im=new Image();im.src=n==='Mack'?'/images/dog-dark.webp':'/images/dog-tan.webp';artDogs[n]=im;}return artDogs[n];}
function artDogPair(c,x,y,s){for(const[n,dx]of[['Mack',-s-1],['Pooch',1]]){const im=artDog(n);if(im.complete&&im.naturalWidth){c.drawImage(im,x+dx,y,s,s*(im.naturalHeight/im.naturalWidth));}else{artBlob(c,x+dx+s/2,y+s/2,s/2,s/2,n==='Mack'?'#2b2420':'#d9b07a',{lw:.8});}}}
function artWheel(c,x,y,w,h){c.fillStyle='#2f2a27';c.beginPath();c.roundRect(x,y,w,h,1.6);c.fill();}
// Draws the vehicle centered at 0,0 pointing up. Returns where its headlights and tail lights are.
function artVehicle(c,id,t,o={}){
 const rng=artRng(3),logo=o.logo??'⚡',R=(x,y,w,h,r,f,lw=1.2)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill();if(lw){c.strokeStyle=ART_INK;c.lineWidth=lw;c.stroke();}};
 c.fillStyle='rgba(40,30,25,.22)';const len={bucket:[-40,32],pickup:[-44,30],van:[-38,34],rig:[-44,46],ev:[-36,32],bus:[-48,44]}[id]??[-40,32];c.beginPath();c.ellipse(3,(len[0]+len[1])/2+4,19,(len[1]-len[0])/2+2,0,0,7);c.fill();
 let lights={head:[[-8,len[0]+2],[8,len[0]+2]],tail:[[-12,len[1]-1],[12,len[1]-1]]};
 if(id==='pickup'){
  for(const[x,y]of[[-17,-34],[13,-34],[-17,10],[13,10]])artWheel(c,x,y,4,11);
  R(-14,-44,28,14,7,'#47a89c');R(-15,-31,30,20,6,'#3f9c94');R(-11,-29,22,6,2,'#bfe3ec',1);R(-12,-21,24,8,3,'#4fb2a6',1);
  R(-15,-11,30,40,4,'#3f9c94');R(-12,-8,24,33,2,'#2f7b74',1);artDogPair(c,0,6,15);R(-15,26,30,5,2,'#d9d4c4');
  c.fillStyle='#fff7c2';for(const x of[-9,9]){c.beginPath();c.arc(x,-42,2.6,0,7);c.fill();c.strokeStyle=ART_INK;c.lineWidth=.8;c.stroke();}
  c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,-17);lights={head:[[-9,-44],[9,-44]],tail:[[-13,29],[13,29]]};
 }else if(id==='van'){
  for(const[x,y]of[[-17,-30],[13,-30],[-17,14],[13,14]])artWheel(c,x,y,4,11);
  R(-15,-38,30,72,7,'#f7f9fb');c.fillStyle='#2f5f9e';c.fillRect(-15,-12,3,40);c.fillRect(12,-12,3,40);R(-11,-36,22,7,3,'#bfe3ec',1);
  c.strokeStyle='#8a8f97';c.lineWidth=1.6;c.beginPath();c.moveTo(-8,-24);c.lineTo(-8,22);c.moveTo(8,-24);c.lineTo(8,22);for(let i=0;i<8;i++){c.moveTo(-8,-21+i*6);c.lineTo(8,-21+i*6);}c.stroke();
  artBlob(c,0,-6,6,6,'#f08a24',{lw:1});artBlob(c,0,-6,2.4,2.4,'#fff1d6',{lw:.8});R(-13,24,26,9,2,'#dfe6ea',1);R(-11,25,10,6,1.5,'#9cc6d8',.8);R(1,25,10,6,1.5,'#9cc6d8',.8);
  c.save();c.beginPath();c.rect(-11,24,22,7);c.clip();artDogPair(c,0,23,9.5);c.restore();
  c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,10);lights={head:[[-9,-38],[9,-38]],tail:[[-13,33],[13,33]]};
 }else if(id==='rig'){
  for(const[x,y]of[[-17,-38],[13,-38],[-17,-16],[13,-16],[-18,24],[14,24],[-18,34],[14,34]])artWheel(c,x,y,4,9);
  R(-14,-44,28,26,6,'#f08a24');R(-11,-42,22,7,3,'#bfe3ec',1);R(-12,-32,24,10,3,'#e07a1a',1);c.save();c.beginPath();c.rect(-10,-26,20,6);c.clip();R(-10,-26,20,6,1.5,'#9cc6d8',.8);artDogPair(c,0,-26,8);c.restore();
  R(-4,-18,8,6,1,'#5a5a5a',1);R(-16,-12,32,58,4,'#8a6a45');
  c.fillStyle='rgba(40,30,25,.25)';c.beginPath();c.ellipse(2,20,16,8,0,0,7);c.fill();artBlob(c,0,15,16,16,'#b88a58',{lw:1.3});artBlob(c,0,15,13,13,'#f08a24',{lw:1});c.strokeStyle='rgba(120,60,10,.55)';c.lineWidth=.9;for(const r of[10.5,8,5.5]){c.beginPath();c.arc(0,15,r,0,7);c.stroke();}artBlob(c,0,15,3.4,3.4,'#8a6a45',{lw:1});artBlob(c,0,15,1.2,1.2,'#4b3a2f',{stroke:false});
  c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,-37);lights={head:[[-9,-44],[9,-44]],tail:[[-14,46],[14,46]]};
 }else if(id==='ev'){
  for(const[x,y]of[[-16,-28],[12,-28],[-16,12],[12,12]])artWheel(c,x,y,4,11);
  if(o.night>0)artGlow(c,0,0,34,'rgba(95,230,200,A)',.35*o.night);
  R(-14,-36,28,68,13,'#f4fbf9');R(-11,-26,22,34,9,'#9fd7e8',1);c.save();c.beginPath();c.roundRect(-11,-26,22,34,9);c.clip();artDogPair(c,0,-12,10);c.restore();
  c.fillStyle='#2fc6a2';c.beginPath();c.moveTo(2,12);c.lineTo(-4,21);c.lineTo(0,21);c.lineTo(-2,28);c.lineTo(5,18);c.lineTo(1,18);c.closePath();c.fill();c.strokeStyle=ART_INK;c.lineWidth=.8;c.stroke();
  R(-14,-36,28,4,2,'#2fc6a2',0);c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,-31);lights={head:[[-9,-36],[9,-36]],tail:[[-12,32],[12,32]]};
 }else if(id==='bus'){
  for(const[x,y]of[[-18,-36],[14,-36],[-18,24],[14,24]])artWheel(c,x,y,4,12);
  R(-16,-48,32,92,8,'#2f4f7a');R(-13,-46,26,7,3,'#bfe3ec',1);c.fillStyle='#ffd36b';c.fillRect(-16,-30,2.5,62);c.fillRect(13.5,-30,2.5,62);
  R(-9,-34,18,12,2,'#d8dee6',1);R(-9,10,18,10,2,'#d8dee6',1);artBlob(c,0,-6,9,9,'#f4f6f8',{lw:1.2});artBlob(c,0,-6,3,3,'#c9d1d8',{lw:.8});artLine(c,[[0,-6],[5,-12]],ART_INK,1);artBlob(c,5,-12,1.4,1.4,'#e24b4a',{lw:.6});
  R(-12,32,24,9,2,'#9cc6d8',1);c.save();c.beginPath();c.rect(-12,32,24,9);c.clip();artDogPair(c,0,31,10);c.restore();
  c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,24);lights={head:[[-10,-48],[10,-48]],tail:[[-14,43],[14,43]]};
 }else{
  // bucket truck (the starter)
  for(const[x,y]of[[-17,-30],[13,-30],[-17,8],[13,8],[-17,19],[13,19]])artWheel(c,x,y,4,10);
  R(-14,-40,28,22,7,'#ffffff');R(-11,-38,22,6,3,'#bfe3ec',1);R(-8,-30,16,3,1.5,'#f5a623',1);c.fillStyle='#2f2a27';c.fillRect(-17,-33,3,4);c.fillRect(14,-33,3,4);
  R(-15,-17,30,47,4,'#ffffff');c.fillStyle='#1d9e75';c.fillRect(-15,-15,3,43);c.fillRect(12,-15,3,43);
  R(-12,-14,7,24,1.5,'#e8ecef',1);R(5,-14,7,24,1.5,'#e8ecef',1);c.strokeStyle='rgba(75,58,47,.5)';c.lineWidth=.8;c.beginPath();for(const yy of[-6,2]){c.moveTo(-12,yy);c.lineTo(-5,yy);c.moveTo(5,yy);c.lineTo(12,yy);}c.stroke();
  artBlob(c,0,-8,5,5,'#8a8f97',{lw:1});R(-3,-44,6,38,3,'#f2c94c',1);R(-6.5,-52,13,10,2.5,'#f08a24',1.1);c.fillStyle='#ffffff';c.fillRect(-4.5,-50,9,1.6);
  R(-12,12,24,14,2,'#d7dde2',1);artDogPair(c,0,8,12.5);R(-15,27,30,4,2,'#9aa1a8');
  c.font='8px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,-8.5,-24);lights={head:[[-9,-40],[9,-40]],tail:[[-13,30],[13,30]]};
 }
 return lights;
}
function artVehicleLights(c,lights,x,y,night){
 if(night<=.05)return;c.globalCompositeOperation='screen';
 for(const[hx,hy]of lights.head){const g=c.createLinearGradient(x+hx,y+hy,x+hx,y+hy-78);g.addColorStop(0,`rgba(255,240,190,${.55*night})`);g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.beginPath();c.moveTo(x+hx-2,y+hy);c.lineTo(x+hx-12,y+hy-78);c.lineTo(x+hx+12,y+hy-78);c.lineTo(x+hx+2,y+hy);c.closePath();c.fill();artGlow(c,x+hx,y+hy,6,'rgba(255,246,210,A)',.9*night);}
 for(const[tx,ty]of lights.tail)artGlow(c,x+tx,y+ty,6,'rgba(255,80,70,A)',.7*night);
 c.globalCompositeOperation='source-over';
}
// A small picture of a vehicle for the shop.
function artVehiclePreview(id){
 try{const cv=document.createElement('canvas'),s=2;cv.width=72*s;cv.height=110*s;const c=cv.getContext('2d');c.setTransform(s,0,0,s,0,0);c.fillStyle='#8a8d95';c.fillRect(14,0,44,110);c.fillStyle='#f3e7b5';for(let y=4;y<110;y+=16)c.fillRect(35,y,2,8);c.translate(36,58);artVehicle(c,id,0,{logo:game?.companyLogo??'⚡'});return cv.toDataURL();}catch{return '';}
}
// ----- Neighbor portraits (shared by letters, the Neighbors card and the road name tags) ----------
const artInkS='stroke="#4b3a2f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const artFaces={
 rosa:`<circle cx="32" cy="32" r="31" fill="#f9d9c8"/><path d="M10 62c2-12 11-18 22-18s20 6 22 18z" fill="#e88fae" ${artInkS}/><path d="M26 44l6 6 6-6" fill="#fff" ${artInkS}/><circle cx="32" cy="12" r="7" fill="#d9d4cf" ${artInkS}/><ellipse cx="32" cy="29" rx="13" ry="14" fill="#b97b56" ${artInkS}/><path d="M19 27c0-10 6-14 13-14s13 4 13 14c-3-6-8-8-13-8s-10 2-13 8z" fill="#e4e0db" ${artInkS}/><circle cx="26.5" cy="29" r="4" fill="#fff" fill-opacity=".5" ${artInkS}/><circle cx="37.5" cy="29" r="4" fill="#fff" fill-opacity=".5" ${artInkS}/><path d="M30.5 29h3" ${artInkS}/><circle cx="26.5" cy="29" r="1.2" fill="#4b3a2f"/><circle cx="37.5" cy="29" r="1.2" fill="#4b3a2f"/><path d="M27 36c3 3 7 3 10 0" fill="none" ${artInkS}/><circle cx="22.5" cy="34" r="2.2" fill="#e88a7a" opacity=".6"/><circle cx="41.5" cy="34" r="2.2" fill="#e88a7a" opacity=".6"/>`,
 dev:`<circle cx="32" cy="32" r="31" fill="#cfe3f5"/><path d="M9 62c2-12 11-19 23-19s21 7 23 19z" fill="#2f9d8a" ${artInkS}/><path d="M24 44c2 4 14 4 16 0" fill="none" ${artInkS}/><ellipse cx="32" cy="29" rx="12.5" ry="14" fill="#a86f4c" ${artInkS}/><path d="M19.5 26c-1-9 5-13 12-13 8 0 14 4 12 13-4-5-10-7-15-5-3 1-6 3-9 5z" fill="#2b2420" ${artInkS}/><path d="M17 31c0-12 6-19 15-19s15 7 15 19" fill="none" stroke="#4b3a2f" stroke-width="3"/><rect x="14" y="27" width="6" height="10" rx="3" fill="#e65d5d" ${artInkS}/><rect x="44" y="27" width="6" height="10" rx="3" fill="#e65d5d" ${artInkS}/><path d="M17 36c2 5 6 6 10 6" fill="none" ${artInkS}/><circle cx="27" cy="29" r="1.5" fill="#4b3a2f"/><circle cx="37" cy="29" r="1.5" fill="#4b3a2f"/><path d="M28 36c2 2 6 2 8 0" fill="none" ${artInkS}/>`,
 okafor:`<circle cx="32" cy="32" r="31" fill="#fde7b8"/><path d="M2 60c2-10 8-15 16-15s14 5 16 15z" fill="#5f7ea8" ${artInkS}/><path d="M30 60c2-10 8-15 16-15s14 5 16 15z" fill="#e0913a" ${artInkS}/><ellipse cx="18" cy="31" rx="9.5" ry="11" fill="#5a3a2a" ${artInkS}/><path d="M9 28c0-7 4-10 9-10s9 3 9 10c-3-3-6-4-9-4s-6 1-9 4z" fill="#1f1a18" ${artInkS}/><circle cx="15" cy="31" r="1.2" fill="#fff"/><circle cx="21" cy="31" r="1.2" fill="#fff"/><path d="M15 36c2 1.6 4 1.6 6 0" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="46" cy="31" rx="9.5" ry="11" fill="#6b4532" ${artInkS}/><path d="M35 27c0-9 5-13 11-13s11 4 11 13c-3-2-7-3-11-3s-8 1-11 3z" fill="#e65d5d" ${artInkS}/><circle cx="43" cy="31" r="1.2" fill="#fff"/><circle cx="49" cy="31" r="1.2" fill="#fff"/><path d="M43 36c2 1.6 4 1.6 6 0" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M20 64c1-8 6-12 12-12s11 4 12 12z" fill="#f6c94c" ${artInkS}/><circle cx="25" cy="38" r="4" fill="#2b211c" ${artInkS}/><circle cx="39" cy="38" r="4" fill="#2b211c" ${artInkS}/><ellipse cx="32" cy="45" rx="8" ry="8.5" fill="#5a3a2a" ${artInkS}/><circle cx="29.5" cy="45" r="1.1" fill="#fff"/><circle cx="34.5" cy="45" r="1.1" fill="#fff"/><path d="M29.5 49c1.6 1.3 3.4 1.3 5 0" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`,
 mei:`<circle cx="32" cy="32" r="31" fill="#ffe1e8"/><path d="M10 62c2-12 11-18 22-18s20 6 22 18z" fill="#fff8ec" ${artInkS}/><path d="M24 46v16M40 46v16" ${artInkS}/><ellipse cx="32" cy="30" rx="12.5" ry="13.5" fill="#f2cfb0" ${artInkS}/><path d="M19 31c-2-10 4-17 13-17s15 7 13 17c-1-5-4-8-7-9-5 3-12 4-19 9z" fill="#1f1a18" ${artInkS}/><path d="M18 17c3-7 25-7 28 0l-2 5c-6-3-18-3-24 0z" fill="#fff" ${artInkS}/><circle cx="27" cy="31" r="1.5" fill="#4b3a2f"/><circle cx="37" cy="31" r="1.5" fill="#4b3a2f"/><path d="M28 37c2 2.5 6 2.5 8 0" fill="none" ${artInkS}/><circle cx="40" cy="36" r="1.6" fill="#fff" opacity=".9"/><circle cx="23" cy="35" r="2.2" fill="#f28aa8" opacity=".55"/><circle cx="41" cy="35" r="2.2" fill="#f28aa8" opacity=".55"/>`,
 hank:`<circle cx="32" cy="32" r="31" fill="#e3f0d2"/><path d="M10 62c2-12 11-18 22-18s20 6 22 18z" fill="#c9473a" ${artInkS}/><path d="M18 52l4 10M46 52l-4 10" stroke="#3d6f9f" stroke-width="4"/><path d="M14 48h36" stroke="#f6d8b6" stroke-width="1.5" opacity=".6"/><ellipse cx="32" cy="31" rx="12" ry="13" fill="#e8b991" ${artInkS}/><path d="M21 33c1 9 5 12 11 12s10-3 11-12c-3 3-6 3-11 3s-8 0-11-3z" fill="#cfc8bf" ${artInkS}/><path d="M28 36c2 1.5 6 1.5 8 0" fill="none" ${artInkS}/><circle cx="27.5" cy="29" r="1.4" fill="#4b3a2f"/><circle cx="36.5" cy="29" r="1.4" fill="#4b3a2f"/><ellipse cx="32" cy="21" rx="22" ry="5" fill="#e6c06a" ${artInkS}/><path d="M21 21c0-8 4-12 11-12s11 4 11 12z" fill="#e6c06a" ${artInkS}/><path d="M21 18h22" stroke="#c9473a" stroke-width="2.5"/>`,
 novak:`<circle cx="32" cy="32" r="31" fill="#d8ecf0"/><path d="M2 62c2-11 8-16 16-16s14 5 16 16z" fill="#b996e6" ${artInkS}/><path d="M30 62c2-11 8-16 16-16s14 5 16 16z" fill="#4f9a86" ${artInkS}/><path d="M7 42c-2-14 3-24 12-24s14 10 12 24z" fill="#f2c76a" ${artInkS}/><ellipse cx="19" cy="32" rx="9" ry="10.5" fill="#f1c9a5" ${artInkS}/><path d="M10 30c0-7 4-11 9-11s9 4 9 11c-4-4-9-5-14-2z" fill="#f2c76a" ${artInkS}/><circle cx="16" cy="32" r="1.3" fill="#4b3a2f"/><circle cx="22" cy="32" r="1.3" fill="#4b3a2f"/><path d="M16.5 37c1.6 1.4 3.4 1.4 5 0" fill="none" ${artInkS}/><ellipse cx="45" cy="31" rx="9.5" ry="11" fill="#e0b08a" ${artInkS}/><path d="M36 29c-1-7 3-11 9-11s10 4 9 11c-2-3-5-5-9-5s-7 2-9 5z" fill="#7a4b2f" ${artInkS}/><path d="M37 34c1 6 4 8 8 8s7-2 8-8c-2 2-5 2-8 2s-6 0-8-2z" fill="#7a4b2f" ${artInkS}/><circle cx="42" cy="30.5" r="1.3" fill="#4b3a2f"/><circle cx="48" cy="30.5" r="1.3" fill="#4b3a2f"/>`,
};
function artFaceSrc(id){const body=artFaces[id];return body?`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><clipPath id="c"><circle cx="32" cy="32" r="31"/></clipPath><g clip-path="url(#c)">${body}</g><circle cx="32" cy="32" r="31" fill="none" stroke="#4b3a2f" stroke-width="2"/></svg>`)}`:'';}
function tfFace(p,size=32){const src=artFaceSrc(p.id);return src?`<img class="tf-face" src="${src}" width="${size}" height="${size}" alt="" aria-hidden="true">`:`<span aria-hidden="true">${p.icon}</span>`;}
const artFaceImgs={};function artFaceImg(id){if(!artFaceImgs[id]){const im=new Image();im.src=artFaceSrc(id);artFaceImgs[id]=im;}return artFaceImgs[id];}
// Test hook: vehicle previews and portraits for screenshots.
setTimeout(()=>{if(window.__routeView)window.__routeView.art={vehicles:artVehicles,preview:artVehiclePreview,face:(id,s)=>tfFace({id,icon:''},s)};},0);

// ----- Garage (Company room and the Tycoon Shop): pick which vehicle drives the road ----------------
function artVehicleName(id){return artVehicles.find(v=>v.id===id)?.name??'Bucket Truck';}
function showGarage(){
 if(!game)return;const own=game.shop.vehicles??['bucket'],cur=game.shop.vehicle??'bucket',cust=totalCustomers(game);
 const cards=artVehicles.map(v=>{const cat=vehicleCatalog.find(x=>x.id===v.id),has=own.includes(v.id),locked=!has&&cust<cat.customers;
  const btn=has?(cur===v.id?'<button class="shop-action" disabled>✓ Driving now</button>':`<button class="shop-action" data-garage-drive="${v.id}">Drive it</button>`):locked?`<button class="shop-action" disabled>🔒 At ${cat.customers.toLocaleString()} customers</button>`:`<button class="shop-action" data-garage-buy="${v.id}" ${canFundPurchase(cat.price)?'':'disabled'}>Buy · ${money(cat.price)}</button>`;
  return `<article class="garage-car${cur===v.id?' driving':''}${locked?' locked':''}"><img src="${artVehiclePreview(v.id)}" alt="" width="66" height="101"><div><strong>${v.icon} ${escapeHtml(v.name)}</strong><p>${escapeHtml(v.desc)}</p>${btn}</div></article>`;}).join('');
 openModal('🚚 Garage',`<p>Pick what you drive around town. Mack and Pooch come along in every one. Just for looks; it doesn't change the game.</p><p class="garage-cash">Available: <strong>${money(game.cash)}</strong> · ${cust.toLocaleString()} customers</p><div class="garage-list">${cards}</div>`);
 document.querySelectorAll('[data-garage-drive]').forEach(b=>b.addEventListener('click',()=>{try{game=driveVehicle(game,b.dataset.garageDrive);save();render();ntEvent('garage',{kind:b.dataset.garageDrive,how:'drive'});showGarage();toast(`🚚 Now driving the ${artVehicleName(game.shop.vehicle)}!`);}catch(err){toast(err.message);}}));
 document.querySelectorAll('[data-garage-buy]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.garageBuy,cat=vehicleCatalog.find(x=>x.id===id);confirmPurchaseFunding('Garage',cat.price,()=>{try{game=buyVehicle(game,id);save();render();ntEvent('garage',{kind:id,how:'buy'});showGarage();toast(`🎉 The ${artVehicleName(id)} is yours. Mack and Pooch hop in!`);}catch(err){toast(err.message);}});}));
}
