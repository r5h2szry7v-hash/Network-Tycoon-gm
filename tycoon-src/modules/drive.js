
// ---------------------------------------------------------------------------------------------
// Drive (2.5D road): the road seen from just behind the truck. A segmented pseudo-3D road with
// curves, hills and haze; neighborhoods are extruded toward the vanishing point; the sky sets
// every color; a light pass makes night glow. Mack and Pooch ride at the back of the truck, breathe,
// and react to what happens. Art rules: docs/NETWORK-TYCOON-ART-DIRECTION.md.
// The road logic (lots, weeks, forks, finds, cards) lives in route-view.js; this file only draws it
// and answers "where is that on screen?" for taps and the fork signs.
const DV={SEG:200,ROAD:380,CAMH:900,DRAW:220,ZK:16.875,FORK_D:4200,TRUCK_X:190,CAM_X:110};
DV.depth=1/Math.tan(50*Math.PI/180);DV.LS=DV.ZK/30;DV.PZ=DV.CAMH*DV.depth;
let dvTint=[1,1,1],dvFogC=[180,215,240],dvFog=0,dvNight=0,dvMute=0,dvSky=[[46,130,228],[176,220,248]],dvHY=300,dvS=370,dvNow=0,dvSkyX=0,dvLastWy=null,dvCN=0,dvCZ=1,dvPN=4,dvLast={};
let dvBgTheme='hills',dvBgPrev='hills',dvBgBlend=1,dvProj=null,dvTruckScreen=null;
const dvSegs=Array.from({length:DV.DRAW},()=>({})),dvBuckets=Array.from({length:DV.DRAW},()=>[]),dvLights=[],dvParts=[],dvFlyers=[];
const dvZ=wy=>wy*DV.ZK;
const dvLerp=(a,b,t)=>a+(b-a)*t,dvClamp=(v,a,b)=>v<a?a:v>b?b:v,dvEase=t=>t*t*(3-2*t);
const dvMixA=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const dvDk=(c,m)=>[c[0]*m,c[1]*m,c[2]*m];
const dvRgb=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255];};
// World color: muted (not connected) -> ambient tint -> haze.
function dvCol(c,a){let r=c[0],g=c[1],b=c[2];if(dvMute){r+=(205-r)*dvMute;g+=(199-g)*dvMute;b+=(187-b)*dvMute;}const f=dvFog,i=1-f;r=r*dvTint[0]*i+dvFogC[0]*f;g=g*dvTint[1]*i+dvFogC[1]*f;b=b*dvTint[2]*i+dvFogC[2]*f;return a===undefined?`rgb(${r|0},${g|0},${b|0})`:`rgba(${r|0},${g|0},${b|0},${a})`;}
// Light-emitting color: ignores the ambient tint, keeps some haze.
function dvGlowC(c,a){const f=dvFog*.6,i=1-f;return`rgba(${c[0]*i+dvFogC[0]*f|0},${c[1]*i+dvFogC[1]*f|0},${c[2]*i+dvFogC[2]*f|0},${a===undefined?1:a})`;}
const dvRaw=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a===undefined?1:a})`;
function dvPoly(){const a=arguments,c=rvCtx;c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fill();}
function dvEll(x,y,rx,ry){const c=rvCtx;c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,6.2832);c.fill();}
function dvCirc(x,y,r){const c=rvCtx;c.beginPath();c.arc(x,y,Math.max(.1,r),0,6.2832);c.fill();}
function dvRR(x,y,w,h,r){const c=rvCtx;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)));else c.rect(x,y,w,h);}
const dvFar=(px,py,r)=>[rvW/2+(px-rvW/2)*r,dvHY+(py-dvHY)*r];
function dvLight(x,y,r,c,a,sq){if(dvLights.length<180&&r>1&&a>.01)dvLights.push({x,y,r,c,a,sq:sq||1});}
function dvHash(n){n=Math.sin(n*127.1+311.7)*43758.5453;return n-Math.floor(n);}
// Road shape: smooth noise, so it is the same road wherever the drive starts.
function dvCurve(i){const a=Math.sin(i*.019+1.3)*Math.sin(i*.0071+.4)*.9+Math.sin(i*.043+2.2)*.25,m=Math.abs(a);return m<.16?0:Math.sign(a)*(m-.16)*.85;}
function dvHill(i){return 210*Math.sin(i*.0131)+90*Math.sin(i*.0337+2);}
function dvBranch(wy,lane){if(!rvFork)return 0;const split=rvFork.wy,end=split+RV_SEG*1.4;if(wy<=split||wy>=end)return 0;return Math.sin((wy-split)/(end-split)*Math.PI)*(lane-1)*DV.FORK_D;}
function dvTruckLane(wy){return rvFork&&rvFork.choice!==null?dvBranch(wy,rvFork.choice):0;}

// ----- Looks by season, theme and neighborhood type ---------------------------------------------
const dvGround={spring:[[132,194,98],[121,184,90]],summer:[[120,186,88],[109,175,80]],autumn:[[196,184,112],[184,170,100]],winter:[[238,242,245],[226,232,236]]};
const dvLeaves={spring:[[140,199,122],[246,184,203]],summer:[[94,168,90],[143,207,108]],autumn:[[224,145,58],[201,95,50]],winter:[[167,185,174],[236,242,246]]};
const dvPads={town:[[184,182,176],[172,170,165]],farm:{spring:[[160,200,100],[150,190,92]],summer:[[152,186,84],[206,184,98]],autumn:[[216,184,106],[204,170,92]],winter:[[240,243,246],[230,235,239]]}};
const dvWalls=['#FFF2DC','#FDE0C8','#E2F0E2','#EBE3F5','#FFF1B8','#DCEBF5','#F9D6D0'].map(dvRgb),dvRoofs=['#D8694A','#C45B44','#5F7EA8','#4F9A86','#B8674A'].map(dvRgb),dvDoors=['#5F7EA8','#3D8F9F','#C45B44','#7A5A44','#4F9A86','#D1A03B'].map(dvRgb);
const dvTowers=['#7C9AC4','#B4765E','#CCBC98','#707A90','#96ACAC','#D6CCBE'].map(dvRgb),dvAwn=['#DE5248','#26988E','#F2B63C','#4870CC'].map(dvRgb);
// Which region the road passes at lot k: once a region pack is open, the road spends ten lots in each region in turn.
function rvRegionAt(k){const n=Math.ceil(game.districts.length/regionSize);return game.packs&&n>1?((Math.floor(k/10)%n)+n)%n:-1;}
// The look: season plus scenery. Seaside shows palms and sand, Mountain pines and snowy peaks; elsewhere the shop theme.
// id: draw for that neighborhood (the Depot's lot scene); otherwise for the stretch of road the truck is on.
function dvLook(id){const season=seasonForMonth(game.month).id,i=id?game.districts.findIndex(d=>d.id===id):-1,r=id?(i<0?-1:Math.floor(i/regionSize)):rvRegionAt(Math.floor(rvDist/RV_LOT_GAP)),pk=r>=0?regionOf(game,r)?.id:null,theme=pk==='seaside'?'tropical':pk==='mountain'?'mountain':game.shop?.theme??'classic';return{season,theme,tree:theme==='tropical'?'palm':theme==='mountain'?'pine':'round'};}

// ----- Sky and background ----------------------------------------------------------------------
const dvSkyK=[[0,[8,12,34],[26,32,70]],[.2,[24,30,72],[74,66,112]],[.25,[62,98,172],[252,170,122]],[.31,[66,140,222],[186,222,246]],[.5,[46,130,228],[176,220,248]],[.69,[60,128,214],[202,220,236]],[.75,[66,66,142],[255,142,94]],[.8,[30,30,82],[114,72,114]],[.87,[10,14,40],[30,36,78]],[1,[8,12,34],[26,32,70]]];
function dvSkyAt(t){for(let i=0;i<dvSkyK.length-1;i++){const a=dvSkyK[i],b=dvSkyK[i+1];if(t>=a[0]&&t<=b[0]){const u=dvEase((t-a[0])/(b[0]-a[0]));return[dvMixA(a[1],b[1],u),dvMixA(a[2],b[2],u)];}}return[dvSkyK[0][1],dvSkyK[0][2]];}
// Each month is a day (artDayPhase u: 0 dawn, .6 afternoon, .74 sunset, .86 night). Map to a clock.
function dvTod(u){const K=[[0,.22],[.08,.31],[.6,.66],[.74,.755],[.86,.88],[.97,1.18],[1,1.22]];for(let i=0;i<K.length-1;i++)if(u<=K[i+1][0]){const a=K[i],b=K[i+1];return(dvLerp(a[1],b[1],(u-a[0])/(b[0]-a[0])))%1;}return .22;}
let dvTW=0,dvBF=null,dvBN=null,dvSkyline=[],dvStars=[],dvClouds=[],dvBgW=0,dvFF=[];
function dvInitBG(){
 if(dvBgW===rvW&&dvBF)return;dvBgW=rvW;dvTW=Math.round(rvW*2.4);const N=Math.ceil(dvTW/4)+2,P2=Math.PI*2;dvBF=new Float32Array(N);dvBN=new Float32Array(N);
 for(let i=0;i<N;i++){const x=i*4/dvTW*P2;dvBF[i]=.55+.28*Math.sin(2*x+1.3)+.14*Math.sin(5*x+.4)+.07*Math.sin(11*x+2.1)+.035*Math.sin(23*x+.7);dvBN[i]=.5+.3*Math.sin(3*x+.2)+.13*Math.sin(7*x+1.7)+.06*Math.sin(13*x+.9)+.03*Math.sin(29*x);}
 const r=artRng(99);dvSkyline=[];for(let x=0;x<dvTW;){const w=14+r()*34;dvSkyline.push([x,w,18+r()*r()*95,r()]);x+=w+r()*4;}
 dvStars=[];for(let i=0;i<80;i++)dvStars.push([r()*rvW,r()*.85,r()*1.3+.4,r()*6,r()*2+1]);
 dvClouds=[];for(let i=0;i<7;i++){const pf=[],n=4+(r()*3|0);for(let j=0;j<n;j++)pf.push([(j-n/2)*24+r()*10,-r()*16-(j%2)*6,16+r()*16]);dvClouds.push({x:r()*rvW*2,y:.3+r()*.3,s:.45+r()*.55,pf});}
 dvFF=[];for(let i=0;i<22;i++)dvFF.push([r(),r(),r()*6.28,.5+r()]);
}
function dvDrawSky(tod,weather){
 dvSun=null;const c=rvCtx,W=rvW,HY=dvHY,g=c.createLinearGradient(0,0,0,HY+8);g.addColorStop(0,dvRaw(dvSky[0]));g.addColorStop(1,dvRaw(dvSky[1]));c.fillStyle=g;c.fillRect(0,0,W,rvH);
 if(dvNight>.05&&!weather.on){for(const s of dvStars){c.fillStyle=`rgba(255,255,240,${dvNight*(rvStill?.75:.45+.55*Math.sin(dvNow*s[4]+s[3]))*.9})`;c.fillRect(((s[0]-dvSkyX*.03)%W+W)%W,s[1]*HY,s[2],s[2]);}}
 const sa=(tod-.22)/.56;if(sa>0&&sa<1&&!weather.on){const sx=W*(.1+.8*sa),sy=HY+12-Math.sin(Math.PI*sa)*HY*.78,warm=1-Math.sin(Math.PI*sa),gr=c.createRadialGradient(sx,sy,0,sx,sy,W*.55);gr.addColorStop(0,dvRaw(dvMixA([255,250,220],[255,190,120],warm),.75));gr.addColorStop(.12,dvRaw(dvMixA([255,240,200],[255,170,100],warm),.25));gr.addColorStop(1,'rgba(255,220,160,0)');c.fillStyle=gr;c.fillRect(0,0,W,HY+40);c.fillStyle=dvRaw(dvMixA([255,252,235],[255,206,140],warm));dvCirc(sx,sy,17);dvSun=[sx,sy,warm];}
 const ma=((tod+.28)%1)/.56;if(ma>0&&ma<1&&!weather.on){const mx=W*(.12+.76*ma),my=HY+12-Math.sin(Math.PI*ma)*HY*.7,gr=c.createRadialGradient(mx,my,0,mx,my,110);gr.addColorStop(0,'rgba(200,215,255,.32)');gr.addColorStop(1,'rgba(200,215,255,0)');c.fillStyle=gr;c.fillRect(mx-110,my-110,220,220);c.fillStyle='#eef1ff';dvCirc(mx,my,13);c.fillStyle='rgba(170,180,215,.55)';dvCirc(mx-4,my-3,3);dvCirc(mx+4,my+4,2.2);dvCirc(mx+2,my-6,1.6);}
 const grey=weather.on?.75:weather.due?.4:0,cc0=dvMixA([255,255,255],dvSky[0],dvNight*.75),cc=dvMixA(cc0,[132,146,160],grey),cs=dvMixA(cc,dvMixA(dvSky[0],dvSky[1],.5),.35),warm=(1-dvNight)*Math.max(0,1-Math.abs(Math.sin((tod-.25)*6.2832))*3)*.6,wa=dvMixA(cc,[255,190,160],warm*(1-grey)),al=.95-dvNight*.45;
 const n=weather.on?11:weather.due?9:7;for(let i=0;i<n;i++){const cl=dvClouds[i%7],x=((cl.x+i*97-dvSkyX*.12+(rvStill?0:dvNow*4*cl.s))%(rvW*2)+rvW*2)%(rvW*2)-rvW*.4,y=HY*(i<7?cl.y:.18+(i-7)*.07),s=cl.s*(i<7?1:1.4);
  if(dvFx){dvFx.cloud(cl.pf,x,y,s,wa,cs,al);continue;}for(const p of cl.pf){const px=x+p[0]*s,py=y+p[1]*s,r=p[2]*s,g2=c.createLinearGradient(0,py-r,0,py+r);g2.addColorStop(0,dvRaw(wa,al));g2.addColorStop(1,dvRaw(cs,al-.05));c.fillStyle=g2;dvCirc(px,py,r);}}
 if(weather.on){c.fillStyle='rgba(70,84,100,.22)';c.fillRect(0,0,W,HY+10);}
}
function dvDrawBG(look){
 const c=rvCtx,W=rvW,HY=dvHY,H=rvH,ox=((dvSkyX*.2)%dvTW+dvTW)%dvTW,mh=look.theme==='mountain'?.2:.12;
 dvFog=.55;c.fillStyle=dvCol([92,116,164]);c.beginPath();c.moveTo(0,HY+30);for(let px=0;px<=W+4;px+=4)c.lineTo(px,HY+4-dvBF[(((px+ox)%dvTW)/4)|0]*H*mh);c.lineTo(W,HY+30);c.fill();
 if(look.season==='winter'||look.theme==='mountain'){dvFog=.4;c.fillStyle=dvCol([255,255,255],.5);c.beginPath();c.moveTo(0,HY);for(let px=0;px<=W+4;px+=4){const h=dvBF[(((px+ox)%dvTW)/4)|0];c.lineTo(px,HY+4-h*H*mh+Math.max(0,h-.62)*H*mh*.9);}for(let px=W+4;px>=0;px-=4){const h=dvBF[(((px+ox)%dvTW)/4)|0];c.lineTo(px,HY+4-h*H*mh);}c.fill();}
 if(dvBgBlend<1){dvNear(dvBgPrev,look);c.globalAlpha=dvBgBlend;dvNear(dvBgTheme,look);c.globalAlpha=1;}else dvNear(dvBgTheme,look);
}
function dvNear(kind,look){
 const c=rvCtx,W=rvW,HY=dvHY,H=rvH,ox=((dvSkyX*.5)%dvTW+dvTW)%dvTW;
 if(kind==='town'){dvFog=.42;const col=dvCol([94,106,134]);c.fillStyle=col;c.fillRect(0,HY,W,H-HY);const lit=dvNight>.15;
  for(const b of dvSkyline){let x=b[0]-ox;if(x<-60)x+=dvTW;if(x>W)continue;c.fillStyle=col;c.fillRect(x,HY-b[2],b[1],b[2]+2);
   if(lit){c.fillStyle=`rgba(255,214,140,${dvNight*.8})`;for(let wy=HY-b[2]+5;wy<HY-3;wy+=6)for(let wx=x+3;wx<x+b[1]-3;wx+=5)if(dvHash(wx*.37+wy*1.7+b[3]*99)>.62)c.fillRect(wx,wy,2,2);}
   if(b[3]>.86){c.fillStyle=col;c.fillRect(x+b[1]/2,HY-b[2]-14,1.2,14);if(rvStill||Math.sin(dvNow*3+b[3]*20)>0){c.fillStyle='rgba(255,70,70,.9)';c.fillRect(x+b[1]/2-1,HY-b[2]-16,3,3);}}}
  return;}
 dvFog=.36;const g=dvGround[look.season]??dvGround.summer,base=kind==='farm'?dvMixA(g[0],[200,180,100],look.season==='winter'?0:.25):dvDk(g[1],.78);
 c.fillStyle=dvCol(base);c.beginPath();c.moveTo(0,H);for(let px=0;px<=W+4;px+=4)c.lineTo(px,HY+6-dvBN[(((px+ox)%dvTW)/4)|0]*H*(kind==='farm'?.035:.06));c.lineTo(W,H);c.fill();
 if(kind==='hills'){dvFog=.4;c.fillStyle=dvCol(dvDk(base,.84));for(let px=-(ox%22);px<W;px+=22){const h=dvBN[(((px+ox+dvTW)%dvTW)/4)|0];c.beginPath();c.arc(px,HY+8-h*H*.06,4+dvHash(px+ox)*5,0,6.28);c.fill();}}
}

// ----- Projection -------------------------------------------------------------------------------
// Fills dvSegs for this frame. Returns the base index and the camera.
function dvProject(){
 const pz=dvZ(rvDist),pos=pz-DV.PZ,bi=Math.floor(pos/DV.SEG),bp=pos/DV.SEG-bi,pi=Math.floor(pz/DV.SEG),pp=pz/DV.SEG-pi;
 const pY=dvLerp(dvHill(pi),dvHill(pi+1),pp),camY=pY+DV.CAMH,camX=dvTruckLane(rvDist)+DV.CAM_X;
 let x=0,dx=-(dvCurve(bi)*bp);
 for(let n=0;n<DV.DRAW;n++){const i=bi+n,s=dvSegs[n],z1=i*DV.SEG,cz1=z1-pos,cz2=cz1+DV.SEG;s.i=i;s.n=n;s.cx1=x-camX;s.cx2=x+dx-camX;s.curve=dvCurve(i);x+=dx;dx+=s.curve;
  s.wy1=z1/DV.ZK;s.wy2=(z1+DV.SEG)/DV.ZK;
  if(cz1<=DV.depth){s.ok=false;continue;}const k1=DV.depth/cz1*dvS,k2=DV.depth/cz2*dvS;s.k1=k1;s.k2=k2;s.y1=dvHY-k1*(dvHill(i)-camY);s.y2=dvHY-k2*(dvHill(i+1)-camY);s.cz=cz1;s.ok=true;s.vis=s.y2<s.y1;}
 dvPN=pi-bi;dvProj={bi,pos,camX};return dvProj;
}
// Where a world point (road distance wy, lateral offset from the road center) is on screen.
function dvScreen(wy,lat,h=0){if(!dvProj)return null;const z=dvZ(wy),n=Math.floor(z/DV.SEG)-dvProj.bi;if(n<1||n>=DV.DRAW)return null;const s=dvSegs[n];if(!s.ok)return null;const f=z/DV.SEG-s.i,k=dvLerp(s.k1,s.k2,f),cx=dvLerp(s.cx1,s.cx2,f);return{x:rvW/2+k*(lat+cx),y:dvLerp(s.y1,s.y2,f)-h*k,k,n};}
function dvFogAt(n){return Math.min(.94,Math.pow(n/DV.DRAW,1.55)*1.06);}

// ----- Ground ------------------------------------------------------------------------------------
function dvLanes(s){if(!rvFork)return null;const split=rvFork.wy,end=split+RV_SEG*1.4;if(s.wy2<=split||s.wy1>=end)return null;return[0,1,2];}
function dvDrawGround(s,look,pads){
 const c=rvCtx,k1=s.k1,k2=s.k2,y1=s.y1,y2=s.y2-.6,W=rvW,g=dvGround[look.season]??dvGround.summer,alt=((s.i/3)|0)%2;
 c.fillStyle=dvCol(look.theme==='tropical'&&look.season!=='winter'?dvMixA(g[alt],[236,214,150],.35):g[alt]);c.fillRect(0,y2,W,y1-y2+.6);
 const X1=lat=>W/2+k1*(lat+s.cx1),X2=lat=>W/2+k2*(lat+s.cx2);
 for(const p of pads){if(s.wy2<p.wy0||s.wy1>p.wy1)continue;const pc=p.col[((s.i/(p.farm?7:3))|0)%2],e=p.side*(DV.ROAD*1.13);c.fillStyle=dvCol(pc);if(p.side>0)dvPoly(X1(e),y1,W,y1,W,y2,X2(e),y2);else dvPoly(0,y1,X1(e),y1,X2(e),y2,0,y2);}
 const lanes=dvLanes(s);const road=(lat1,lat2,faded)=>{const x1=X1(lat1),x2=X2(lat2),w1=k1*DV.ROAD,w2=k2*DV.ROAD;
  if(faded){c.fillStyle=dvCol(look.season==='winter'?[214,214,210]:[196,186,160]);dvPoly(x1-w1*.55,y1,x1+w1*.55,y1,x2+w2*.55,y2,x2-w2*.55,y2);return;}
  c.fillStyle=dvCol(alt?[216,214,206]:[194,192,186]);dvPoly(x1-w1*1.13,y1,x1+w1*1.13,y1,x2+w2*1.13,y2,x2-w2*1.13,y2);
  c.fillStyle=dvCol(alt?[92,96,108]:[98,102,114]);dvPoly(x1-w1,y1,x1+w1,y1,x2+w2,y2,x2-w2,y2);
  const e1=w1*.03,e2=w2*.03,o1=w1*.9,o2=w2*.9;c.fillStyle=dvCol(look.season==='winter'?[250,252,255]:[238,238,232]);dvPoly(x1-o1-e1,y1,x1-o1+e1,y1,x2-o2+e2,y2,x2-o2-e2,y2);dvPoly(x1+o1-e1,y1,x1+o1+e1,y1,x2+o2+e2,y2,x2+o2-e2,y2);
  if(((s.i/2)|0)%2){c.fillStyle=dvCol([247,206,88]);dvPoly(x1-e1,y1,x1+e1,y1,x2+e2,y2,x2-e2,y2);}};
 if(!lanes){road(0,0,false);return;}
 const order=rvFork.choice===null?[0,2,1]:[0,1,2].filter(l=>l!==rvFork.choice).concat(rvFork.choice);
 for(const l of order)road(dvBranch(s.wy1,l),dvBranch(s.wy2,l),rvFork.choice!==null&&l!==rvFork.choice);
}

// ----- Sprites -------------------------------------------------------------------------------------
function dvShadow(x,y,rx,ry){rvCtx.fillStyle=`rgba(0,0,0,${.17*(1-dvFog)*(1-dvNight*.5)})`;dvEll(x,y,rx,ry);}
function dvSide(L,R,T,y,depth,col){const r=dvCZ/(dvCZ+depth),ex=(L+R)/2<rvW/2?R:L,fb=dvFar(ex,y,r),ft=dvFar(ex,T,r);rvCtx.fillStyle=dvCol(col);dvPoly(ex,y,ex,T,ft[0],ft[1],fb[0],fb[1]);return{ex,r};}
function dvBox(lot,x0,y0,x1,y1){if(!lot)return;const r=lot._r;if(!r){lot._r=[x0,y0,x1,y1];return;}r[0]=Math.min(r[0],x0);r[1]=Math.min(r[1],y0);r[2]=Math.max(r[2],x1);r[3]=Math.max(r[3],y1);}
function dvWinGlass(lit,seed){return lit?dvGlowC(dvMixA([255,206,130],[255,236,180],seed)):dvCol(dvMixA([150,190,222],dvSky[1],.3));}
function dvHouse(x,y,k,p,st){
 const w=560*k,h=290*k,rh=200*k,o=32*k;if(w<3)return;const c=rvCtx,wall=dvWalls[(p.s*7)|0],roof=dvRoofs[(p.s*97%1*5)|0],L=x-w/2,R=x+w/2,T=y-h,ay=T-rh;
 dvShadow(x+(x<rvW/2?w*.3:-w*.3),y,w*.7,w*.07);const sf=dvSide(L,R,T,y,520,dvDk(wall,.7));
 const eo=sf.ex>x?o:-o,fa=dvFar(x,ay,sf.r),fe=dvFar(sf.ex+eo,T+8*k,sf.r);c.fillStyle=dvCol(dvDk(roof,1.15));dvPoly(sf.ex+eo,T+8*k,x,ay,fa[0],fa[1],fe[0],fe[1]);
 if(st.snow){c.fillStyle=dvCol([250,252,255]);dvPoly(sf.ex+eo,T+8*k,x,ay,dvLerp(x,fa[0],.9),dvLerp(ay,fa[1],.9)+6*k,dvLerp(sf.ex+eo,fe[0],.9),dvLerp(T,fe[1],.9)-20*k);}
 const g=c.createLinearGradient(0,ay,0,y);g.addColorStop(0,dvCol(dvDk(wall,1.04)));g.addColorStop(1,dvCol(dvDk(wall,.88)));c.fillStyle=g;dvPoly(L,y,L,T,x,ay+8*k,R,T,R,y);
 c.strokeStyle=dvCol(st.snow?[248,250,252]:roof);c.lineWidth=Math.max(1,26*k);c.lineJoin='round';c.beginPath();c.moveTo(L-o,T+14*k);c.lineTo(x,ay);c.lineTo(R+o,T+14*k);c.stroke();
 if(p.chimney){c.fillStyle=dvCol(dvDk(roof,.9));c.fillRect(x+w*.22,ay+rh*.25-110*k,50*k,110*k);}
 if(w>14){const lit=dvNight>.18&&dvHash(p.s*31+1)<st.share,dl=p.s>.5?-1:1,glass=dvWinGlass(lit,p.s);
  if(p.garage){c.fillStyle=dvCol([228,228,224]);c.fillRect(x-dl*120*k-110*k,y-160*k,220*k,160*k);c.fillStyle=dvCol([196,196,192]);for(let j=1;j<4;j++)c.fillRect(x-dl*120*k-110*k,y-160*k+j*40*k,220*k,Math.max(.5,4*k));}
  else{c.fillStyle=dvCol([255,255,255]);c.fillRect(x-dl*150*k-70*k,y-215*k,140*k,105*k);c.fillStyle=glass;c.fillRect(x-dl*150*k-60*k,y-205*k,120*k,85*k);}
  c.fillStyle=dvCol([255,255,255]);c.fillRect(x+dl*150*k-70*k,y-215*k,140*k,105*k);c.fillStyle=glass;c.fillRect(x+dl*150*k-60*k,y-205*k,120*k,85*k);
  c.fillStyle=dvCol(dvDoors[(p.s*53|0)%6]);c.fillRect(x-dl*10*k-45*k,y-175*k,90*k,175*k);c.fillStyle=dvCol([250,220,140]);dvCirc(x-dl*10*k+(dl>0?-28:28)*k,y-88*k,6*k);
  c.fillStyle=dvCol([255,255,255]);c.fillRect(x-40*k,ay+rh*.45,80*k,60*k);c.fillStyle=glass;c.fillRect(x-32*k,ay+rh*.45+8*k,64*k,44*k);
  if(lit&&dvCN<110){dvLight(x+dl*150*k,y-160*k,170*k,[255,190,110],.5*dvNight);if(!p.garage)dvLight(x-dl*150*k,y-160*k,170*k,[255,190,110],.5*dvNight);}}
 if(dvFx){dvFx.house(x,y,k,L,R,T,ay,dvMute>0);if(p.chimney)dvFx.smoke(x+w*.22+25*k,ay+rh*.25-110*k,k,p.s);}
 if(st.conn&&dvHash(p.s*17+3)<st.share*1.6){const gy=ay+rh*.32;c.fillStyle=dvGlowC([60,236,214]);dvCirc(x,gy,Math.max(1.4,13*k));dvLight(x,gy,90*k+6,[40,230,210],(.35+.4*dvNight)*(1-dvFog));}
 return[L,ay,R,y];
}
function dvTower(x,y,k,p,st){
 const w=p.w*k,h=p.h*k;if(h<4)return;const c=rvCtx,col=dvTowers[(p.s*6)|0],L=x-w/2,R=x+w/2,T=y-h;
 dvShadow(x,y,w*.7,w*.06);dvSide(L,R,T,y,700,dvDk(col,.6));
 const g=c.createLinearGradient(0,T,0,y);g.addColorStop(0,dvCol(dvDk(col,1.1)));g.addColorStop(1,dvCol(dvDk(col,.86)));c.fillStyle=g;c.fillRect(L,T,w,h);
 c.fillStyle=dvCol(st.snow?[250,252,255]:dvDk(col,.72));c.fillRect(L-6*k,T-28*k,w+12*k,32*k);
 if(w>24){const cols=Math.max(2,Math.floor(p.w/140)),rows=Math.floor((p.h-260)/150),cw=p.w/cols,on=dvNight>.15,d1=dvCol(dvMixA([150,182,214],dvSky[1],.35)),d2=dvCol(dvMixA([126,160,198],dvSky[0],.25)),dark=dvCol([40,50,70]);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const lit=dvHash(p.s*999+j*31+i*7)<st.share;c.fillStyle=on?(lit?dvGlowC(dvMixA([255,206,130],[255,238,196],dvHash(i*3+j))):dark):(j%3?d1:d2);c.fillRect(L+(i*cw+cw*.22)*k,T+(70+j*150)*k,cw*.56*k,90*k);}}
 c.fillStyle=dvCol([60,66,78]);c.fillRect(x-60*k,y-170*k,120*k,170*k);
 if(p.tank&&w>10){c.fillStyle=dvCol([150,120,90]);c.fillRect(x+w*.15,T-150*k,140*k,120*k);c.fillStyle=dvCol([120,94,70]);dvPoly(x+w*.15-10*k,T-150*k,x+w*.15+150*k,T-150*k,x+w*.15+70*k,T-200*k);}
 if(st.conn&&w>10){c.fillStyle=dvGlowC([60,236,214]);dvCirc(L+20*k,T-40*k,Math.max(1.4,14*k));dvLight(L+20*k,T-40*k,90*k+6,[40,230,210],(.35+.4*dvNight)*(1-dvFog));}
 return[L,T-28*k,R,y];
}
function dvShop(x,y,k,p,st){
 const w=p.w*k,h=p.h*k;if(h<3)return;const c=rvCtx,wall=dvWalls[(p.s*7)|0],awn=dvAwn[(p.s*41|0)%4],L=x-w/2,R=x+w/2,T=y-h;
 dvShadow(x,y,w*.7,w*.06);dvSide(L,R,T,y,600,dvDk(wall,.66));
 const g=c.createLinearGradient(0,T,0,y);g.addColorStop(0,dvCol(dvDk(wall,1.05)));g.addColorStop(1,dvCol(dvDk(wall,.88)));c.fillStyle=g;c.fillRect(L,T,w,h);
 c.fillStyle=dvCol(st.snow?[250,252,255]:dvDk(awn,.7));c.fillRect(L-6*k,T-24*k,w+12*k,30*k);
 c.fillStyle=dvCol(awn);c.fillRect(L+30*k,T+50*k,w-60*k,90*k);
 const lit=dvNight>.15&&st.share>.05;c.fillStyle=lit?dvGlowC([255,206,140],.92):dvCol([52,62,78]);c.fillRect(L+30*k,y-250*k,w-60*k,250*k);
 if(lit&&dvCN<120)dvLight(x,y-110*k,w*.45,[255,190,120],.26*dvNight);
 c.fillStyle=dvCol(awn);dvPoly(L+14*k,y-282*k,R-14*k,y-282*k,R+8*k,y-225*k,L-8*k,y-225*k);c.fillStyle=dvCol([255,255,255],.35);for(let i=0;i<6;i++)c.fillRect(L+14*k+(w-28*k)*(i+.25)/6,y-282*k,(w-28*k)/12,57*k);
 return[L,T-24*k,R,y];
}
function dvBarn(x,y,k,p,st){
 const w=720*k,h=360*k;if(w<3)return;const c=rvCtx,red=[178,56,48],L=x-w/2,R=x+w/2,T=y-h,ay=T-300*k;
 dvShadow(x,y,w*.7,w*.06);const sf=dvSide(L,R,T,y,1000,dvDk(red,.66)),fa=dvFar(x,ay,sf.r),fe=dvFar(sf.ex,T,sf.r);c.fillStyle=dvCol(st.snow?[244,246,250]:[88,76,72]);dvPoly(sf.ex,T,x,ay,fa[0],fa[1],fe[0],fe[1]);
 c.fillStyle=dvCol(red);dvPoly(L,y,L,T,L+90*k,T-190*k,x,ay,R-90*k,T-190*k,R,T,R,y);
 c.strokeStyle=dvCol([244,240,230]);c.lineWidth=Math.max(.8,14*k);c.lineJoin='round';c.beginPath();c.moveTo(L-14*k,T+6*k);c.lineTo(L+90*k,T-190*k);c.lineTo(x,ay);c.lineTo(R-90*k,T-190*k);c.lineTo(R+14*k,T+6*k);c.stroke();
 if(w>16){c.strokeRect(x-120*k,y-260*k,240*k,260*k);c.beginPath();c.moveTo(x-120*k,y-260*k);c.lineTo(x+120*k,y);c.moveTo(x+120*k,y-260*k);c.lineTo(x-120*k,y);c.stroke();const lit=dvNight>.2&&st.share>.05;c.fillStyle=lit?dvGlowC([255,200,120]):dvCol([60,40,36]);c.fillRect(x-50*k,T-140*k,100*k,90*k);c.strokeRect(x-50*k,T-140*k,100*k,90*k);if(lit)dvLight(x,T-95*k,120*k,[255,190,110],.4*dvNight);}
 if(st.conn){const gy=T-205*k;c.fillStyle=dvGlowC([60,236,214]);dvCirc(x,gy,Math.max(1.4,13*k));dvLight(x,gy,90*k+6,[40,230,210],(.35+.4*dvNight)*(1-dvFog));}
 return[L,ay,R,y];
}
function dvSilo(x,y,k,p){const w=240*k,h=950*k;if(w<2)return;const c=rvCtx;dvShadow(x,y,w*.8,w*.12);const g=c.createLinearGradient(x-w/2,0,x+w/2,0);g.addColorStop(0,dvCol([226,226,222]));g.addColorStop(.45,dvCol([196,198,196]));g.addColorStop(1,dvCol([136,138,140]));c.fillStyle=g;c.fillRect(x-w/2,y-h,w,h);c.fillStyle=dvCol([150,156,164]);dvEll(x,y-h,w/2,w*.45);c.fillStyle=dvCol([120,124,130]);for(let j=1;j<6;j++)c.fillRect(x-w/2,y-h+j*h/6,w,Math.max(.5,5*k));return[x-w/2,y-h-w*.45,x+w/2,y];}
function dvHay(x,y,k){if(k*140<2)return;const c=rvCtx;dvShadow(x,y,90*k,14*k);c.fillStyle=dvCol([222,188,102]);dvCirc(x,y-70*k,72*k);c.strokeStyle=dvCol([176,140,66]);c.lineWidth=Math.max(.5,5*k);c.beginPath();for(let a=0;a<12;a+=.4)c.lineTo(x+Math.cos(a)*a*5*k,y-70*k+Math.sin(a)*a*5*k);c.stroke();}
function dvTree(x,y,k,s,look){
 if(look.tree==='pine')return dvPine(x,y,k,s,look);if(look.tree==='palm')return dvPalm(x,y,k,s);
 const L=dvLeaves[look.season]??dvLeaves.summer,g=look.season==='spring'&&s>.6?L[1]:L[0],kk=k*(.8+s*.5),c=rvCtx;if(kk*700<3)return;if(dvFx&&!(look.season==='winter'&&s<.5)&&dvFx.tree(x,y,kk,s,g,look.season==='winter'))return;
 dvShadow(x+50*kk,y,200*kk,30*kk);c.fillStyle=dvCol([112,80,54]);c.fillRect(x-22*kk,y-240*kk,44*kk,240*kk);
 if(look.season==='winter'&&s<.5){c.strokeStyle=dvCol([112,80,54]);c.lineWidth=Math.max(.8,16*kk);c.beginPath();c.moveTo(x,y-200*kk);c.lineTo(x-120*kk,y-420*kk);c.moveTo(x,y-230*kk);c.lineTo(x+110*kk,y-440*kk);c.moveTo(x,y-240*kk);c.lineTo(x,y-520*kk);c.stroke();return;}
 const sw=dvFx?dvFx.sway(s)*kk:0;for(const b of[[0,-480,190],[-125,-365,150],[125,-372,155],[0,-335,170]]){const cx=x+b[0]*kk-sw*b[1]/480,cy=y+b[1]*kk,r=b[2]*kk;if(r>5){const gr=c.createRadialGradient(cx-r*.38,cy-r*.42,r*.08,cx,cy,r);gr.addColorStop(0,dvCol(dvDk(g,1.28)));gr.addColorStop(1,dvCol(dvDk(g,.76)));c.fillStyle=gr;}else c.fillStyle=dvCol(g);dvCirc(cx,cy,r);}
 if(look.season==='winter'){c.fillStyle=dvCol([250,252,255]);dvEll(x+sw*1.2,y-610*kk,120*kk,40*kk);}
}
function dvPine(x,y,k,s,look){const kk=k*(.8+s*.6),c=rvCtx;if(kk*900<3)return;dvShadow(x,y,170*kk,24*kk);c.fillStyle=dvCol([96,70,48]);c.fillRect(x-16*kk,y-130*kk,32*kk,130*kk);const g=[50,112,72];
 for(let i=0;i<3;i++){const ty=y-(110+i*220)*kk,w=(270-i*65)*kk,h=(390-i*40)*kk;c.fillStyle=dvCol(dvDk(g,1.12));dvPoly(x-w,ty,x+w,ty,x,ty-h);c.fillStyle=dvCol(dvDk(g,.74));dvPoly(x,ty,x+w,ty,x,ty-h);if(look?.season==='winter'){c.fillStyle=dvCol([250,252,255]);dvPoly(x-w*.35,ty-h*.62,x+w*.35,ty-h*.62,x,ty-h);}}}
function dvPalm(x,y,k,s){const kk=k*(.85+s*.5),c=rvCtx;if(kk*800<3)return;dvShadow(x+60*kk,y,160*kk,24*kk);c.strokeStyle=dvCol([150,112,72]);c.lineWidth=Math.max(1,34*kk);c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+60*kk,y-380*kk,x+(s-.5)*160*kk,y-720*kk);c.stroke();
 const tx=x+(s-.5)*160*kk,ty=y-720*kk,sw=dvFx?dvFx.sway(s)*kk*.7:0;c.fillStyle=dvCol([72,150,78]);for(let i=0;i<6;i++){const a=-Math.PI+i*Math.PI/5+sw/900,ex=tx+Math.cos(a)*300*kk,ey=ty+Math.sin(a)*120*kk+120*kk;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo((tx+ex)/2,ty-90*kk,ex,ey);c.quadraticCurveTo((tx+ex)/2,ty-30*kk,tx,ty);c.fill();}c.lineCap='butt';}
function dvBush(x,y,k,s,look){if(k*200<2)return;const g=(dvLeaves[look.season]??dvLeaves.summer)[0],c=rvCtx;dvShadow(x,y,150*k,18*k);c.fillStyle=dvCol(dvDk(g,.85));dvCirc(x-60*k,y-60*k,75*k);dvCirc(x+60*k,y-55*k,70*k);c.fillStyle=dvCol(dvDk(g,1.1));dvCirc(x,y-85*k,85*k);if(look.season==='winter'){c.fillStyle=dvCol([250,252,255]);dvEll(x,y-150*k,70*k,22*k);}}
function dvCable(ax,ay,bx,by,sag,w,col){const c=rvCtx;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo((ax+bx)/2,(ay+by)/2+sag,bx,by);c.stroke();}
function dvPole(x,y,k,key,amp){
 const c=rvCtx,prev=dvLast[key],top=y-940*k;
 if(k*940>3){c.fillStyle=dvCol([118,90,64]);c.fillRect(x-Math.max(.6,11*k),top,Math.max(1.2,22*k),940*k);c.fillStyle=dvCol([96,72,52]);c.fillRect(x-130*k,top+30*k,260*k,Math.max(.8,12*k));c.fillStyle=dvCol([200,214,220]);c.fillRect(x-118*k,top+14*k,12*k,18*k);c.fillRect(x+106*k,top+14*k,12*k,18*k);c.fillStyle=dvCol([70,76,86]);c.fillRect(x-30*k,top+210*k,60*k,70*k);
  c.strokeStyle=dvCol([90,96,108]);c.lineWidth=Math.max(.8,9*k);c.beginPath();c.moveTo(x,top+330*k);c.quadraticCurveTo(x-60*k,top+290*k,x-150*k,top+300*k);c.stroke();const on=dvNight>.2;c.fillStyle=on?dvGlowC([255,236,180]):dvCol([214,214,206]);dvEll(x-155*k,top+306*k,26*k,8*k);if(on&&dvCN<150){dvLight(x-155*k,top+312*k,160*k,[255,210,140],.5*dvNight);dvLight(x-200*k,y,230*k,[255,196,120],.28*dvNight,.22);}}
 const me={x,a:top+22*k,b:top+200*k,k,n:dvCN};
 if(prev&&prev.n-dvCN<14){const sg=36*k,wl=Math.max(.6,4*k);dvCable(x-112*k,me.a,prev.x-112*prev.k,prev.a,sg,wl,dvCol([44,44,52],.8));dvCable(x+112*k,me.a,prev.x+112*prev.k,prev.a,sg,wl,dvCol([44,44,52],.8));dvCable(x,me.b,prev.x,prev.b,sg*1.2,Math.max(.8,7*k),dvCol([24,26,30],.95));
  if(amp){const mx=(x+prev.x)/2,my=(me.b+prev.b)/2+sg*.6;c.fillStyle=dvCol([170,176,186]);dvRR(mx-22*k,my-8*k,44*k,26*k,4*k);c.fill();}}
 dvLast[key]=me;
}

function dvCone(x,y,k){if(k*120<2)return;const c=rvCtx;c.fillStyle=dvCol([240,138,36]);dvPoly(x-40*k,y,x+40*k,y,x,y-120*k);c.fillStyle=dvCol([255,255,255]);dvPoly(x-24*k,y-50*k,x+24*k,y-50*k,x+16*k,y-74*k,x-16*k,y-74*k);}
function dvCrane(x,y,k,side){const c=rvCtx,h=1700*k;if(h<6)return;c.strokeStyle=dvCol([224,163,43]);c.lineWidth=Math.max(1,30*k);c.beginPath();c.moveTo(x,y);c.lineTo(x,y-h);c.moveTo(x-side*700*k,y-h);c.lineTo(x+side*300*k,y-h);c.stroke();c.lineWidth=Math.max(.6,6*k);c.strokeStyle=dvCol([75,58,47]);c.beginPath();c.moveTo(x-side*560*k,y-h);c.lineTo(x-side*560*k,y-h+500*k);c.stroke();c.fillStyle=dvCol([138,122,102]);c.fillRect(x-side*560*k-40*k,y-h+500*k,80*k,60*k);}
function dvPostSign(x,y,k){if(k*400<2)return;rvCtx.fillStyle=dvCol([128,100,72]);rvCtx.fillRect(x-Math.max(.6,10*k),y-420*k,Math.max(1.2,20*k),420*k);}
function dvBillboard(x,y,k,lot){
 const c=rvCtx,w=760*k,h=360*k,top=y-900*k,fiber=rrRival()?.id==='fiber',col=dvRgb(rrColor());if(w<4)return;
 c.fillStyle=dvCol([107,86,64]);c.fillRect(x-w*.32,top+h,Math.max(1,22*k),900*k-h);c.fillRect(x+w*.3,top+h,Math.max(1,22*k),900*k-h);
 dvRR(x-w/2,top,w,h,16*k);c.fillStyle=dvCol([255,255,255]);c.fill();dvRR(x-w/2+14*k,top+14*k,w-28*k,h-28*k,12*k);c.fillStyle=dvCol(col);c.fill();
 c.strokeStyle=dvRaw([75,58,47],1-dvFog);c.lineWidth=Math.max(1,10*k);dvRR(x-w/2,top,w,h,16*k);c.stroke();
 const fs=Math.min(22,90*k);if(fs>=6){c.fillStyle='#fff';c.font=`800 ${fs}px system-ui,-apple-system,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(fiber?'GO FIBER!':'SWITCH & SAVE!',x,top+h*.4);c.font=`700 ${fs*.7}px system-ui,-apple-system,sans-serif`;c.fillText(rrRival()?.name??'Rival',x,top+h*.72);c.textBaseline='alphabetic';}
 lot.board={x:x-w/2-6,y:top-30,w:w+12,h:h+42};lot._boardTop=[x,top];
}
// The Journey's Next stop signpost (Phase 2): a wooden post with a cream board, an ink outline because it can be
// tapped, a stripe in the stop's color (coral urgent, gold story, teal otherwise), the icon and a short title.
// It grows as the truck comes closer; the title shows once it is big enough to read.
function dvStopSign(x,y,k,lot){
 const s=jdNow;if(!s||s.key!==lot.stopKey||k*400<3)return;const c=rvCtx,col=s.lane==='urgent'?[226,75,74]:s.lane==='story'?[255,201,74]:[34,203,182];
 // Text stays 12-14 px (art direction: in-canvas labels 12-22 px) once the sign is close enough to read; the title
 // wraps onto two lines so the board stays narrow.
 const near=dvClamp((k-.012)/.05,0,1),fs=near>0?12+2*near:0,font=`800 ${fs}px system-ui,-apple-system,sans-serif`;c.font=font;
 const lines=[];if(fs){let cur='';for(const w of s.title.split(' ')){const t=cur?cur+' '+w:w;if(cur&&c.measureText(t).width>150){lines.push(cur);cur=w;}else cur=t;}if(cur)lines.push(cur);if(lines.length>2){lines[1]=lines.slice(1).join(' ');while(lines[1].length>4&&c.measureText(lines[1]+'…').width>150)lines[1]=lines[1].slice(0,-1);lines[1]+='…';lines.length=2;}}
 const tw=fs?Math.max(...lines.map(l=>c.measureText(l).width)):0,w=Math.max(330*k,tw+fs*3.3),h=Math.max(150*k,fs?fs*(1.25*lines.length+1.1):0),bob=rvStill?0:Math.sin(dvNow*2.2)*3*Math.min(1,k*20),top=Math.min(y-1500*k-h,y-h-8)+bob,r=Math.max(3,Math.min(12,h*.22)),bx=w<rvW-12?dvClamp(x-w/2,6,rvW-w-6):x-w/2;
 c.fillStyle=dvCol([128,100,72]);c.fillRect(x-Math.max(.8,13*k),top+h,Math.max(1.6,26*k),y-top-h);
 dvRR(bx,top,w,h,r);c.fillStyle='#fffaee';c.fill();
 c.save();dvRR(bx,top,w,h,r);c.clip();c.fillStyle=dvRaw(col,1);c.fillRect(bx,top,Math.max(3,fs*.45),h);c.restore();
 c.strokeStyle='#4b3a2f';c.lineWidth=Math.max(1.2,Math.min(2.5,h*.05));dvRR(bx,top,w,h,r);c.stroke();
 c.textBaseline='middle';c.textAlign='left';
 if(fs){const ix=bx+fs*.95;c.font=`${fs*1.1}px system-ui,-apple-system,sans-serif`;c.fillText(s.icon,ix,top+h/2);c.font=font;c.fillStyle='#173143';lines.forEach((l,i)=>c.fillText(l,ix+fs*1.65,top+h/2+(i-(lines.length-1)/2)*fs*1.25+.5));}
 else{c.font=`${Math.max(6,h*.6)}px system-ui,-apple-system,sans-serif`;c.textAlign='center';c.fillText(s.icon,bx+w/2,top+h/2);}
 c.textBaseline='alphabetic';c.textAlign='center';
 lot.signHit={x:bx-8,y:top-10,w:w+16,h:Math.max(44,h+20)};lot._signTop=[x,top];
}
function dvRivalVan(x,y,k,lot,fiber){
 const c=rvCtx,w=300*k,h=260*k,col=dvRgb(fiber?'#534ab7':'#d1495b');if(w<3)return;dvShadow(x,y,w*.6,w*.08);
 c.fillStyle=dvCol([30,32,38]);c.fillRect(x-w*.45,y-40*k,60*k,40*k);c.fillRect(x+w*.45-60*k,y-40*k,60*k,40*k);
 dvRR(x-w/2,y-h,w,h-30*k,26*k);c.fillStyle=dvCol(col);c.fill();c.strokeStyle=dvRaw([75,58,47],1-dvFog);c.lineWidth=Math.max(1,8*k);c.stroke();
 c.fillStyle=dvCol([200,224,240]);dvRR(x-w*.4,y-h+30*k,w*.8,70*k,12*k);c.fill();
 const fs=Math.min(13,60*k);if(fs>=5){c.fillStyle='#fff';c.font=`800 ${fs}px system-ui,-apple-system,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('Rival',x,y-h*.4);c.textBaseline='alphabetic';}
 c.fillStyle=dvGlowC([255,50,60]);c.fillRect(x-w/2+4*k,y-h*.55,24*k,50*k);c.fillRect(x+w/2-28*k,y-h*.55,24*k,50*k);
 dvFx?.rival(x,y,k,w,h);
 lot.van={x:x-w/2-10,y:y-h-10,w:w+20,h:h+20};
}
// Where a road prize sits (seeded, so it stays put): by the road, out in a field, tucked behind a house, tree or
// barn with only its top peeking out, or far off across the fields. dz/off/lift are in road units.
function dvPrizeSpot(lot,type){
 const g=lot.glint;if(g.spot&&g.spotType===type)return g.spot;let sp;
 if(g.place==='field')sp={dz:-3000+g.r1*4500,off:DV.ROAD+250+g.r2*900,side:g.side,lift:170};
 else if(g.place==='far')sp={dz:-2000+g.r1*1500,off:DV.ROAD+500+g.r2*1200,side:g.side,lift:2400+g.r1*3200};
 else if(g.place==='behind'){const parts=dvLotParts(lot,type).filter(p=>dvPrizeCover[p.k]),p=parts[Math.floor(g.r1*parts.length)];
  sp=p?{dz:p.dz+260,off:p.off+(g.r2-.5)*160,side:lot.side,lift:p.k==='tower'?p.h*.9:dvPrizeCover[p.k]}:null;}
 sp??={dz:-3400,off:DV.ROAD+160+g.dx*3+g.r2*500,side:g.side,lift:200};
 g.spot=sp;g.spotType=type;return sp;
}
// How high a prize sits behind each kind of scenery so its top half peeks out (road units).
const dvPrizeCover={house:560,tree:760,shop:600,barn:760,hay:260,silo:1150,tower:1};
// Prizes stay hidden until they are close enough to sit out to the left or right, then pop in (grow with a bounce),
// so they are found across the sides of the screen instead of at the road's vanishing point.
const DV_PRIZE_K=.07;
// The painted dog-treat picture for road treats (the same one as the Treats pill); null until it has loaded.
let dvTreatIm=null;function dvTreatImg(){if(!dvTreatIm){dvTreatIm=new Image();dvTreatIm.src='/images/icons/treat.webp';}return dvTreatIm.complete&&dvTreatIm.naturalWidth?dvTreatIm:null;}
// Two small white glints that circle a road treat so it catches the eye.
function dvTwinkle(x,y,s){if(rvStill)return;const c=rvCtx;c.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<2;i++){const a=dvNow*1.8+i*Math.PI,r=s*.62,z=s*.07*(1+Math.sin(dvNow*6+i*2)*.5);c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r-z*2);c.lineTo(x+Math.cos(a)*r+z*.6,y+Math.sin(a)*r);c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r+z*2);c.lineTo(x+Math.cos(a)*r-z*.6,y+Math.sin(a)*r);c.closePath();c.fill();}}
function dvGlint(x,y,k,lot){
 if(k<DV_PRIZE_K){lot.glint.pop0=null;return;}
 const g=lot.glint;g.pop0??=dvNow;const age=dvNow-g.pop0,grow=rvStill||age>=.45?1:(t=>1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2))(age/.45);
 const tr=g.kind?.id==='treat'&&dvTreatImg(),s=Math.max(tr?46:34,(tr?420:320)*k),cy=y-(g.spot?.lift??200)*k-(rvStill?0:Math.sin(dvNow*3+lot.k)*20*k),c=rvCtx,pulse=rvStill?1:1+Math.sin(dvNow*5.5)*.12;
 c.fillStyle=dvGlowC([255,226,120],.35*(1-dvFog));dvEll(x,y,s*.5,s*.11);dvLight(x,cy,s*1.3,[255,220,110],.35+.3*dvNight);
 c.save();c.translate(x,cy);c.scale(pulse*grow,pulse*grow);if(tr){c.rotate(rvStill?-.2:-.2+Math.sin(dvNow*2.2+lot.k)*.18);c.drawImage(tr,-s*.5,-s*.5,s,s);c.restore();dvTwinkle(x,cy,s);g.sx=x;g.sy=cy;return;}c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,r=i%2?s*.17:s*.5;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fillStyle='#fff3a6';c.fill();c.strokeStyle='#4b3a2f';c.lineWidth=Math.max(1.2,s*.05);c.lineJoin='round';c.stroke();c.fillStyle='#ffffff';dvCirc(0,0,s*.09);c.restore();
 g.sx=x;g.sy=cy;
}

// ----- Neighborhoods: what each lot looks like, laid out along the road --------------------------
// Each neighborhood is seeded by its id, so it looks the same every time you pass it, on the Depot map
// and in its sheet.
function dvSeedOf(id){let h=7;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))%1000003;return h;}
function dvDistrictParts(id,type){return dvLotParts({id,k:0},type);}
function dvLotParts(lot,type){
 if(lot.parts&&lot.partsType===type)return lot.parts;const r=artRng(dvSeedOf(lot.id)+(type?.length??0)),P=[];
 if(type==='mdu'){P.push({k:'tower',dz:-1500,off:950,w:720,h:1500+r()*500,s:r(),tank:true},{k:'tower',dz:0,off:1050,w:780,h:1900+r()*700,s:r()},{k:'tower',dz:1500,off:980,w:700,h:1300+r()*600,s:r()},{k:'tree',dz:-600,off:460,s:r()});}
 else if(type==='business'){P.push({k:'shop',dz:-1500,off:820,w:820,h:560,s:r()},{k:'shop',dz:-200,off:860,w:760,h:640,s:r()},{k:'shop',dz:1100,off:840,w:880,h:600,s:r()},{k:'tree',dz:-850,off:420,s:r()},{k:'tree',dz:450,off:420,s:r()});}
 else if(type==='rural'){P.push({k:'silo',dz:-1200,off:2300,s:r()},{k:'barn',dz:-400,off:1550,s:r()},{k:'hay',dz:400,off:760,s:r()},{k:'hay',dz:900,off:1100,s:r()},{k:'tree',dz:1600,off:2600,s:r()});}
 else{for(let i=0;i<4;i++)P.push({k:'house',dz:-1800+i*1150+(r()-.5)*200,off:800+r()*320,s:r(),chimney:r()>.45,garage:r()<.35});P.push({k:'house',dz:-1200+r()*1400,off:2100+r()*300,s:r(),chimney:r()>.5,garage:false});P.push({k:'tree',dz:-1900,off:560,s:r()},{k:'tree',dz:800,off:1900,s:r()});if(type==='development')P.push({k:'crane',dz:200,off:2200,s:r()});}
 P.push({k:'sign',dz:-2100,off:DV.ROAD+300});
 lot.parts=P;lot.partsType=type;return P;
}
function dvLotState(lot,look){
 const d=game.districts.find(x=>x.id===lot.id),tp=byId(lot.id);if(!d||!tp)return null;
 const served=d.status==='active'||d.status==='upgrading',building=d.status==='building'||d.status==='upgrading',outage=(d.outageMonths??0)>0;
 return{d,tp,served,building,outage,mute:!served||outage,conn:served&&!outage,share:served&&!outage?Math.min(1,.12+d.subscribers/Math.max(1,tp.premises)*1.4):0,snow:look.season==='winter'};
}
function dvDrawPart(item,x,y,k,look){
 const{p,lot,st}=item,side=lot.side;dvMute=st.mute?.7:0;let box=null;
 switch(p.k){
  case'house':box=dvHouse(x,y,k,p,st);break;case'tower':box=dvTower(x,y,k,p,st);break;case'shop':box=dvShop(x,y,k,p,st);break;
  case'barn':box=dvBarn(x,y,k,p,st);break;case'silo':box=dvSilo(x,y,k,p);break;case'hay':dvMute=0;dvHay(x,y,k);break;
  case'tree':dvMute=0;dvTree(x,y,k,p.s,look);break;case'crane':if(st.mute)dvCrane(x,y,k,side);break;
  case'sign':dvMute=0;dvPostSign(x,y,k);lot._sx=x;lot._sy=y-420*k;lot._k=k;if(st.building)for(let i=0;i<3;i++)dvCone(x+side*(160+i*150)*k,y+(i-1)*6*k,k);break;
 }
 dvMute=0;if(box)dvBox(lot,box[0],box[1],box[2],box[3]);
}

// ----- Art pack ---------------------------------------------------------------------------------
// The richer art (rigged Mack and Pooch, sky life, chimney smoke, swaying trees, seasonal air) is the
// lazy module art/pack.js. It loads once the road has drawn its first frame, when the browser is idle, so
// the first visit downloads nothing extra; until then, or if it fails, the road draws as before.
let dvFx=null,dvFxAsked=false,dvSun=null,dvLean=0,dvMoving=false;
// Loads the art pack once and hands it a live view of the road (getters, so it always sees this frame).
function dvLoadFx(){dvFxAsked=true;const go=()=>import('./art/pack.js').then(m=>{dvFx=m.install({get c(){return rvCtx},get W(){return rvW},get H(){return rvH},get HY(){return dvHY},get now(){return dvNow},get night(){return dvNight},get sky(){return dvSky},get fog(){return dvFog},get sun(){return dvSun},get still(){return rvStill},get lean(){return dvLean},get moving(){return dvMoving},get dogMode(){return dvDogMode},dogs:dvDogs,col:dvCol,raw:dvRaw,mix:dvMixA,dk:dvDk,circ:dvCirc,ell:dvEll,shadow:dvShadow,rr:dvRR,poly:dvPoly,paint:dyPaint,set:dySet,light:dyLight,initBG:dvInitBG,drawSky:dvDrawSky,drawBG:dvDrawBG,tree:dvTree,house:dvHouse,rear:dvRear,ground:dvGround,glow:dvLight,lights:dvDrawLights,react:dvDogReact,reduce:shouldReduceMotion});dvFxReady();}).catch(e=>console.warn('Network Tycoon art pack did not load',e));
 if(window.requestIdleCallback)requestIdleCallback(go,{timeout:2500});else setTimeout(go,800);}
// Once the pack is in, dress what is already on screen: the Depot map, and the yard if it is not animating.
function dvFxReady(){const m=document.getElementById('city-map');if(m?.firstChild)dvFx.map(m);if(ntScreen==='depot'&&shouldReduceMotion())dyDraw(performance.now());for(const cv of document.querySelectorAll('canvas[data-lotpic]'))dyPaintLot(cv,cv.dataset.lotpic);if(!document.getElementById('home')?.classList.contains('hidden'))renderHomeContinue();}
// ----- Mack and Pooch -----------------------------------------------------------------------------
// Whole-image motion on /images/companions/{mack,pooch}-still.svg: breathing squish anchored at the paws,
// reactions (hop, bounce, wiggle, tilt, look, duck), and blinks drawn with the -blink.svg frame.
const dvDogs={mack:{name:'Mack',period:1.9,off:0,react:null,dir:1},pooch:{name:'Pooch',period:1.35,off:.7,react:null,dir:1}};
// Blinks: every 2.8-6 s, now and then a double blink; never under reduced motion or while dozing (eyes stay open
// so the doze pose reads as calm, not asleep mid-drive).
function dvBlinking(id){const dog=dvDogs[id],t=performance.now()/1000;if(rvStill||shouldReduceMotion()||dvDogMode==='doze')return false;
 if(!dog.blinkAt){dog.blinkAt=t+1+Math.random()*3;dog.blinks=[];artDog(dog.name,'blink');}
 if(t>=dog.blinkAt){dog.blinks=Math.random()<.2?[t,t+.3]:[t];dog.blinkAt=t+2.8+Math.random()*3.2;}
 return dog.blinks.some(b=>t>=b&&t<b+.14);}
let dvDogMode=null;
const dvReactDur={hop:.55,bounce:1,wiggle:1.1,tilt:1.6,look:1.3,duck:1.4};
function dvDogReact(who,kind,o={}){if(shouldReduceMotion())return;const now=performance.now()/1000;for(const id of who==='both'?['mack','pooch']:[who]){const dog=dvDogs[id],cur=dog.react;if(cur&&now<cur.t0+cur.dur&&o.soft)continue;dog.react={kind,t0:now+(o.delay??(who==='both'&&id==='mack'?.12:0)),dur:dvReactDur[kind]??1,dir:o.dir??(id==='mack'?-1:1),amp:o.amp??1};}}
function dvDogPose(id,lean){
 const dog=dvDogs[id],t=performance.now()/1000,still=rvStill,doze=dvDogMode==='doze',b=still?0:Math.sin((t/(dog.period*(doze?2.4:1))+dog.off)*Math.PI*2),amp=doze?1.6:1;
 const P={dx:0,dy:doze?3:0,sx:1-.012*b*amp,sy:1+.028*b*amp,rot:still?0:lean+(doze?(id==='mack'?-.05:.06):0)};const r=dog.react;
 if(r&&!still){const p=(t-r.t0)/r.dur;if(p>=1)dog.react=null;else if(p>=0){const a=r.amp;
  if(r.kind==='hop'){const j=Math.sin(Math.min(1,p/.8)*Math.PI);P.dy=-j*14*a;if(p<.15){P.sy*=1-.1*(p/.15);P.sx*=1+.06*(p/.15);}else if(p>.8){const q=(p-.8)/.2,sq=Math.sin(q*Math.PI);P.sy*=1-.1*sq;P.sx*=1+.06*sq;}else{P.sy*=1+.06*j;P.sx*=1-.03*j;}}
  else if(r.kind==='bounce'){const q=(p*2)%1,j=Math.sin(q*Math.PI);P.dy=-j*11*a;P.sy*=1+.05*j-(q<.12||q>.88?.07:0);}
  else if(r.kind==='wiggle')P.rot+=Math.sin(p*Math.PI*6)*.12*(1-p)*a;
  else if(r.kind==='tilt'){const e=p<.2?dvEase(p/.2):p>.8?dvEase((1-p)/.2):1;P.rot+=.18*e*r.dir;P.dy-=2*e;}
  else if(r.kind==='look'){const e=p<.25?dvEase(p/.25):p>.75?dvEase((1-p)/.25):1;P.dx+=4*e*r.dir;P.rot+=.06*e*r.dir;}
  else if(r.kind==='duck'){const e=p<.2?dvEase(p/.2):p>.7?dvEase((1-p)/.3):1;P.dy+=9*e*a;P.sy*=1-.04*e;}}}
 return P;
}
// Draws one dog with its paws on a sill at (cx, sill), w units wide, in the vehicle's unit space.
function dvDog(id,cx,sill,w,lean){
 const P=dvDogPose(id,lean);if(dvFx?.dog(id,cx,sill,w,P))return;let im=artDog(dvDogs[id].name);const c=rvCtx;if(dvBlinking(id)){const shut=artDog(dvDogs[id].name,'blink');if(shut.complete&&shut.naturalWidth)im=shut;}
 if(!(im.complete&&im.naturalWidth)){c.fillStyle=id==='mack'?'#2b2420':'#d9b07a';dvEll(cx,sill-w*.45,w*.42,w*.42);return;}
 const h=w*im.naturalHeight/im.naturalWidth;c.save();if(dvNight>.1)c.filter=`brightness(${(1-dvNight*.3).toFixed(2)}) saturate(${(1-dvNight*.2).toFixed(2)})`;c.translate(cx+P.dx,sill+h*.08+P.dy);c.rotate(P.rot);c.scale(P.sx,P.sy);c.drawImage(im,-w/2,-h,w,h);c.restore();
}

// ----- Vehicles from behind -------------------------------------------------------------------------
// Unit space: 100 units wide, origin at the ground under the middle of the rear axle.
function dvRear(id,lean){
 const c=rvCtx,R=(x,y,w,h,r,col)=>{dvRR(x,y,w,h,r);c.fillStyle=dvCol(col);c.fill();},G=(y0,y1,a,b)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,dvCol(a));g.addColorStop(1,dvCol(b));return g;};
 const logo=game?.companyLogo??'⚡',tail=(xs,y,h)=>{for(const x of xs){R(x,y,7,h,3,dvMixA([180,30,40],[255,70,80],dvNight));c.fillStyle=dvRaw([255,150,150],.6+.4*dvNight);c.fillRect(x+1.5,y+3,2,h*.3);}},
  wheels=(xs,w=20)=>{if(dvFx)return dvFx.wheels(xs,w);for(const x of xs)R(x,-17,w,19,5,[28,30,36]);},bumper=(w=112)=>{R(-w/2,-21,w,10,4,[58,62,72]);},plate=()=>{R(-15,-33,30,11,2,[246,246,240]);c.fillStyle=dvCol([40,60,90]);c.font='700 7px system-ui,-apple-system,sans-serif';c.textAlign='center';c.textBaseline='alphabetic';c.fillText('NT',0,-24.8);},
  badge=(x,y)=>{c.font='11px system-ui,-apple-system,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,x,y);c.textBaseline='alphabetic';};
 let tl=[[-49,-70],[49,-70]];
 c.fillStyle=`rgba(0,0,0,${.38-dvNight*.1})`;dvEll(0,1,id==='rig'||id==='bus'?70:64,9);
 if(id==='pickup'){
  wheels([-51,31]);R(-46,-118,92,40,12,[71,168,156]);R(-38,-112,76,22,6,[40,52,72]);dvDog('mack',-17,-70,34,lean);dvDog('pooch',17,-70,32,lean);
  c.fillStyle=G(-78,-16,[79,182,170],[52,140,130]);dvRR(-54,-78,108,62,9);c.fill();R(-54,-80,108,6,3,[96,196,184]);R(-44,-66,88,3,1.5,[44,120,112]);bumper();R(-56,-21,112,10,4,[217,212,196]);plate();badge(0,-52);tail([-53,46],-74,22);tl=[[-49,-63],[49,-63]];
 }else if(id==='van'){
  wheels([-51,30]);c.fillStyle=G(-104,-12,[252,252,253],[200,206,216]);dvRR(-53,-104,106,90,13);c.fill();R(-47,-104,94,3,2,[255,255,255]);
  R(-40,-114,4,10,1,[66,72,86]);R(36,-114,4,10,1,[66,72,86]);R(-44,-116,88,4,2,[66,72,86]);R(-34,-127,34,13,4,[240,140,44]);c.fillStyle=dvCol([190,96,24]);for(let i=0;i<4;i++)c.fillRect(-31+i*8,-127,2,13);R(8,-123,28,3,1,[150,156,168]);R(8,-117,28,3,1,[150,156,168]);
  for(const[wx,dog]of[[-45,'mack'],[4,'pooch']]){c.save();dvRR(wx,-93,41,34,7);c.fillStyle=G(-93,-59,[58,74,98],[20,26,40]);c.fill();c.beginPath();c.rect(wx,-93,41,38);c.clip();dvDog(dog,wx+20.5,-59,dog==='mack'?36:34,lean);c.restore();c.fillStyle='rgba(255,255,255,.12)';dvPoly(wx+23,-93,wx+33,-93,wx+10,-59,wx,-59);}
  R(-.6,-104,1.2,88,0,[176,182,192]);R(-53,-54,106,9,0,[24,190,172]);R(-53,-44,106,2.2,0,[255,201,74]);R(-53,-44,4,30,0,[47,95,158]);R(49,-44,4,30,0,[47,95,158]);
  bumper();plate();badge(-26,-31);tail([-53,46],-84,27);
 }else if(id==='rig'){
  wheels([-60,-38,18,40],18);R(-44,-150,88,46,10,[240,138,36]);R(-36,-144,72,20,5,[40,52,72]);
  R(-62,-44,124,14,3,[138,106,69]);const rg=c.createRadialGradient(-12,-96,4,0,-88,52);rg.addColorStop(0,dvCol([255,178,90]));rg.addColorStop(1,dvCol([214,110,20]));c.fillStyle=dvCol([184,138,88]);dvCirc(0,-88,52);c.fillStyle=rg;dvCirc(0,-88,44);c.strokeStyle=dvCol([150,80,14],.55);c.lineWidth=1.4;for(const r of[36,28,20]){c.beginPath();c.arc(0,-88,r,0,6.28);c.stroke();}c.fillStyle=dvCol([138,106,69]);dvCirc(0,-88,9);c.fillStyle=dvCol([75,58,47]);dvCirc(0,-88,3);dvDog('mack',-30,-42,30,lean);dvDog('pooch',30,-42,28,lean);
  R(-62,-30,124,9,3,[58,62,72]);plate();tail([-62,55],-44,14);badge(0,-37);tl=[[-58,-37],[58,-37]];
 }else if(id==='ev'){
  wheels([-48,28]);if(dvNight>0){const g=c.createRadialGradient(0,-6,4,0,-6,80);g.addColorStop(0,`rgba(95,230,200,${.45*dvNight})`);g.addColorStop(1,'rgba(95,230,200,0)');c.fillStyle=g;c.fillRect(-80,-60,160,90);}
  c.fillStyle=G(-100,-14,[246,252,250],[200,220,216]);dvRR(-52,-100,104,86,26);c.fill();c.save();dvRR(-40,-92,80,38,16);c.fillStyle=G(-92,-54,[120,190,210],[40,70,92]);c.fill();c.clip();dvDog('mack',-16,-54,30,lean);dvDog('pooch',16,-54,28,lean);c.restore();c.fillStyle='rgba(255,255,255,.14)';dvPoly(6,-92,20,-92,-6,-54,-20,-54);
  R(-52,-48,104,4,2,[47,198,162]);R(-50,-36,22,8,4,[255,60,70]);R(28,-36,22,8,4,[255,60,70]);bumper(108);plate();badge(0,-41);tl=[[-39,-32],[39,-32]];
 }else if(id==='bus'){
  wheels([-56,36]);c.fillStyle=G(-150,-14,[56,88,132],[38,62,100]);dvRR(-60,-150,120,136,12);c.fill();R(-60,-120,120,5,0,[255,211,107]);R(-60,-60,120,5,0,[255,211,107]);
  c.fillStyle=dvCol([244,246,248]);dvEll(26,-162,16,8);c.fillStyle=dvCol([200,208,216]);c.fillRect(24,-156,4,8);
  c.save();dvRR(-44,-112,88,44,8);c.fillStyle=G(-112,-68,[70,90,118],[22,30,46]);c.fill();c.clip();dvDog('mack',-19,-68,36,lean);dvDog('pooch',19,-68,34,lean);c.restore();
  bumper(124);plate();badge(0,-44);tail([-60,53],-100,30);tl=[[-56,-85],[56,-85]];
 }else{
  // bucket truck: utility body with the boom above; Mack and Pooch ride in the open hatch at the top
  wheels([-51,30]);if(dvFx)dvFx.boom(lean);else{c.strokeStyle=dvCol([242,201,76]);c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(18,-108);c.lineTo(30,-162);c.stroke();c.lineCap='butt';R(16,-186,32,26,5,[240,138,36]);R(16,-186,32,4,2,[255,255,255]);}
  c.fillStyle=G(-112,-14,[255,255,255],[206,212,220]);dvRR(-55,-112,110,98,10);c.fill();R(-55,-112,110,3,2,[255,255,255]);
  c.save();dvRR(-42,-104,84,40,7);c.fillStyle=G(-104,-64,[52,64,84],[22,28,40]);c.fill();c.beginPath();c.rect(-42,-104,84,46);c.clip();dvDog('mack',-19,-64,36,lean);dvDog('pooch',19,-64,34,lean);c.restore();
  R(-55,-58,110,8,0,[29,158,117]);R(-55,-48,110,2,0,[255,201,74]);for(const x of[-50,2])R(x,-44,48,22,3,[232,236,239]);R(-.6,-58,1.2,40,0,[176,182,192]);R(-10,-36,6,3,1.5,[150,156,168]);R(4,-36,6,3,1.5,[150,156,168]);
  bumper();plate();badge(-36,-33);tail([-55,48],-104,22);tl=[[-51,-93],[51,-93]];
 }
 dvFx?.rear(id);
 return tl;
}

// ----- Particles, flyers and the dogs' reactions to events -------------------------------------
function dvBurst(x,y,col,n){if(rvStill)return;for(let i=0;i<n;i++){const a=Math.random()*6.28,v=80+Math.random()*200;dvParts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,g:300,life:0,max:.6+Math.random()*.4,r:2+Math.random()*2.5,c:col,t:Math.random()<.5?'star':'dot'});}dvParts.push({x,y,life:0,max:.5,r:10,c:col,t:'ring'});}
function dvFly(x,y,sel,kind){const el=rvRoot?.querySelector(sel);if(!el||rvStill)return;const r=el.getBoundingClientRect(),cv=rvCanvas.getBoundingClientRect();dvFlyers.push({x0:x,y0:y,x1:r.left-cv.left+18,y1:r.top-cv.top+r.height/2,t:0,dur:.75,kind,el});}
// Called by route-view.js.
function dvOnFind(lot){const g=lot.glint;if(g?.sx!==undefined){dvBurst(g.sx,g.sy,[255,214,90],16);dvFly(g.sx,g.sy,'[data-rv-journal]','star');}dvDogReact('pooch','hop',{amp:1.2});dvDogReact('mack','hop',{delay:.14,amp:.8});}
function dvOnAdds(lot){lot.pulse=performance.now();if(lot._bx!==undefined)dvFly(lot._bx,lot._by,'[data-rv-cash]','coin');dvDogReact('pooch','hop',{soft:true,amp:.7});}
function dvOnFork(){dvDogReact('mack','tilt',{dir:-1});dvDogReact('pooch','tilt',{dir:1,delay:.25});}
function dvOnForkChosen(){dvDogReact('both','bounce');}
function dvOnMonth(good){if(good)dvDogReact('both','wiggle');if(game&&game.cash<0)dvDogReact('both','duck',{delay:.3});}
function dvNotice(lot,st){
 // Mack watches for trouble; Pooch is shy around rivals; both cheer a neighborhood coming online.
 if(lot._noticed||!(lot._k>.05))return;const dir=lot.side;
 if(lot.fx==='online'){lot._noticed=1;dvDogReact('both','wiggle');dvDogReact('pooch','hop',{delay:.5});return;}
 if(lot.van||lot.board){lot._noticed=1;dvDogReact('mack','look',{dir});dvDogReact('pooch','duck',{delay:.2});return;}
 if(st.outage||game.pendingDecision?.districtId===lot.id||(st.served&&(st.d.satisfaction??75)<45)){lot._noticed=1;dvDogReact('mack','tilt',{dir});if(st.outage)dvDogReact('pooch','duck',{delay:.3});}
}
function dvDrawStar(s){const c=rvCtx;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,r=i%2?s*.17:s*.5;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fillStyle='#fff3a6';c.fill();c.strokeStyle='#4b3a2f';c.lineWidth=1.4;c.stroke();}
function dvDrawCoin(s){const c=rvCtx,g=c.createRadialGradient(-s*.15,-s*.15,s*.05,0,0,s*.5);g.addColorStop(0,'#fff0a8');g.addColorStop(1,'#f0a818');c.fillStyle=g;dvCirc(0,0,s*.5);c.strokeStyle='#4b3a2f';c.lineWidth=1.3;c.beginPath();c.arc(0,0,s*.5,0,6.28);c.stroke();c.strokeStyle='#c98a0e';c.beginPath();c.arc(0,0,s*.32,0,6.28);c.stroke();}
function dvDrawFx(dt){
 const c=rvCtx;
 for(let i=dvParts.length-1;i>=0;i--){const p=dvParts[i];p.life+=dt;if(p.life>=p.max){dvParts.splice(i,1);continue;}const a=1-p.life/p.max;
  if(p.t==='ring'){c.strokeStyle=dvRaw(p.c,a*.9);c.lineWidth=3*a+1;c.beginPath();c.arc(p.x,p.y,p.r+p.life*150,0,6.28);c.stroke();continue;}
  p.vy+=(p.g??0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.t==='dust'){c.fillStyle=dvRaw(p.c,a*p.o);dvCirc(p.x,p.y,p.r*(1+p.life*2.2));}
  else if(p.t==='rain'){c.strokeStyle=`rgba(170,200,230,${.5*a})`;c.lineWidth=1.2;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-3,p.y+11);c.stroke();}
  else if(p.t==='star'){c.fillStyle=dvRaw(p.c,a);const r=p.r*1.6;dvPoly(p.x,p.y-r,p.x+r*.3,p.y-r*.3,p.x+r,p.y,p.x+r*.3,p.y+r*.3,p.x,p.y+r,p.x-r*.3,p.y+r*.3,p.x-r,p.y,p.x-r*.3,p.y-r*.3);}
  else{c.fillStyle=dvRaw(p.c,a);dvCirc(p.x,p.y,p.r);}}
 for(let i=dvFlyers.length-1;i>=0;i--){const f=dvFlyers[i];f.t+=dt/f.dur;const t=dvEase(Math.min(1,f.t)),cx=(f.x0+f.x1)/2+30,cy=Math.min(f.y0,f.y1)-80,x=(1-t)*(1-t)*f.x0+2*(1-t)*t*cx+t*t*f.x1,y=(1-t)*(1-t)*f.y0+2*(1-t)*t*cy+t*t*f.y1;
  c.save();c.translate(x,y);const s=dvLerp(26,16,t);if(f.kind==='coin')dvDrawCoin(s);else dvDrawStar(s*1.2);c.restore();
  if(f.t>=1){dvFlyers.splice(i,1);f.el.classList.remove('rv-bump');void f.el.offsetWidth;f.el.classList.add('rv-bump');}}
}
function dvDrawLights(){const c=rvCtx;c.save();c.globalCompositeOperation='lighter';for(const l of dvLights){let x=l.x,y=l.y;if(l.sq!==1){c.save();c.translate(x,y);c.scale(1,l.sq);x=0;y=0;}const g=c.createRadialGradient(x,y,0,x,y,l.r);g.addColorStop(0,dvRaw(l.c,l.a));g.addColorStop(.4,dvRaw(l.c,l.a*.35));g.addColorStop(1,dvRaw(l.c,0));c.fillStyle=g;c.fillRect(x-l.r,y-l.r,l.r*2,l.r*2);if(l.sq!==1)c.restore();}c.restore();dvLights.length=0;}

// ----- Labels: names, status and pop-ups above the neighborhoods (always crisp, never tinted) -----
function dvPill(x,y,text,bg,fg,size){const c=rvCtx;c.font=`800 ${size}px system-ui,-apple-system,sans-serif`;const w=c.measureText(text).width+size*1.4,h=size*1.9;dvRR(x-w/2,y-h/2,w,h,h/2);c.fillStyle=bg;c.fill();c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+.5);c.textBaseline='alphabetic';return w;}
function dvLabels(lots,t){
 const c=rvCtx,goal=rvGoalLot();
 for(const lot of lots){const st=lot._st;if(!st||lot._sx===undefined||!(lot._k>0))continue;const k=lot._k,al=dvClamp((k-.03)/.016,0,1);if(al<=0||lot._sy<70||lot._sy>dvHY+dvS*.62||lot._sx<-10||lot._sx>rvW+10)continue;
  const q=dvClamp(k*6.5,.8,1),{d,tp,served,building,outage}=st;c.globalAlpha=al;
  // weather over unhappy neighborhoods
  const wm=served&&d.status==='active'?speedMood(d):null;if((wm==='meh'||wm==='sad')&&lot._r){const sad=wm==='sad',cx=(lot._r[0]+lot._r[2])/2,cy=lot._r[1]-20*q,s=q*(sad?1.15:1);c.fillStyle=sad?'#5d6b78':'#9aa8b3';dvCirc(cx-14*s,cy+2*s,10*s);dvCirc(cx,cy-4*s,13*s);dvCirc(cx+14*s,cy+2*s,10*s);c.fillRect(cx-14*s,cy+2*s,28*s,10*s);
   if(sad){c.strokeStyle='#7fb0d8';c.lineWidth=1.6;const off=rvStill?0:(t/70)%12;for(let i=0;i<5;i++){const rx=cx-18*s+i*9*s,ry=cy+12*s+((off+i*5)%12);c.beginPath();c.moveTo(rx,ry);c.lineTo(rx-3,ry+8);c.stroke();}}}
  // name sign
  const label=tp.name,sub=served?`${d.subscribers.toLocaleString()} of ${tp.premises.toLocaleString()} homes`:building?'Crews at work':'No service yet',fs=11*q,ss=8.8*q;c.font=`800 ${fs}px system-ui,-apple-system,sans-serif`;const nw=c.measureText(label).width;c.font=`700 ${ss}px system-ui,-apple-system,sans-serif`;const lw=Math.max(nw,c.measureText(sub).width)+16*q,lh=30*q,bx=dvClamp(lot._sx-lw/2,4,rvW-lw-4),by=lot._sy-lh;
  dvRR(bx+1.5,by+2,lw,lh,7*q);c.fillStyle='rgba(0,0,0,.25)';c.fill();dvRR(bx,by,lw,lh,7*q);c.fillStyle=served?'#145a4c':building?'#854f0b':'#5f5e5a';c.fill();
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font=`800 ${fs}px system-ui,-apple-system,sans-serif`;c.fillText(label,bx+lw/2,by+10*q);c.fillStyle='#e8f4ef';c.font=`700 ${ss}px system-ui,-apple-system,sans-serif`;c.fillText(sub,bx+lw/2,by+21.5*q);c.textBaseline='alphabetic';
  if(served&&tp.premises){const pct=Math.min(1,d.subscribers/tp.premises);dvRR(bx+6*q,by+lh-4*q,lw-12*q,3*q,2);c.fillStyle='rgba(255,255,255,.25)';c.fill();dvRR(bx+6*q,by+lh-4*q,(lw-12*q)*pct,3*q,2);c.fillStyle='#ffd36b';c.fill();}
  let topY=by;
  const who=tfPeople.find(p=>p.home===lot.id);if(who){const unread=tfUnread().some(l=>l.who===who.id),txt=`${who.short} ${unread?'✉️':tfMoodFor(who)}`;c.font=`800 ${8.5*q}px system-ui,-apple-system,sans-serif`;const pw=c.measureText(txt).width+30*q,px=bx+lw/2-pw/2,py=by-12*q;dvRR(px,py-10*q,pw,20*q,10*q);c.fillStyle='#fffaf0';c.fill();const im=artFaceImg(who.id);if(im.complete&&im.naturalWidth)c.drawImage(im,px+2*q,py-8*q,16*q,16*q);c.fillStyle='#5f4a1f';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,px+19*q+(pw-21*q)/2,py);c.textBaseline='alphabetic';topY=py-10*q;}
  // status pill above the buildings
  const sx=lot._r?(lot._r[0]+lot._r[2])/2:lot._sx,sy=Math.min(lot._r?lot._r[1]-14*q:topY-14*q,topY-14*q),fsz=9.5*q;
  if(lot.fx==='online'){const age=(t-lot.born)/1000;if(!rvStill)for(let i=0;i<14;i++){const a=i/14*Math.PI*2+age*1.4,r=(24+((age*26+i*3)%34))*q;c.fillStyle=['#ffd36b','#5dcaa5','#f4b6c8','#85b7eb'][i%4];dvCirc(sx+Math.cos(a)*r*1.4,sy+26*q+Math.sin(a)*r*.7,3*q);}dvPill(sx,sy,'🎉 Now online!','#1d9e75','#fff',10.5*q);}
  else if(lot.fx==='alert'&&game.pendingDecision?.districtId===lot.id){dvPill(sx,sy+(rvStill?0:Math.sin(t/250)*3),'❗ Needs a choice','#e24b4a','#fff',10*q);}
  else if(building)dvPill(sx,sy,`🚧 ${d.monthsRemaining} mo to go`,'#fff3d6','#854f0b',fsz);
  else if(outage)dvPill(sx,sy,'⚡ Outage','#e24b4a','#fff',fsz);
  else if(served&&(d.satisfaction??75)<45)dvPill(sx,sy,'😟 Grumpy · may leave','#fff','#a32d2d',fsz);
  else{const m=speedMood(d);if(served&&m==='sad')dvPill(sx,sy,'😟 Wants more speed','#fff','#a32d2d',fsz);else if(served&&m==='meh')dvPill(sx,sy,'😐 Wants more speed','#fff','#854f0b',fsz);}
  // A callback (Phase 2): balloons for a happy result, then the pill until the truck has passed.
  if(lot.cb&&lot._r){const bx0=sx,by0=sy-14*q;if(lot.cb.fx!=='lights')for(let i=0;i<5;i++){const a=i-2,sw=rvStill?0:Math.sin(t/600+i)*2*q,cx=bx0+a*9*q+sw,cy=by0-38*q+Math.abs(a)*3*q;c.strokeStyle='rgba(75,58,47,.6)';c.lineWidth=1;c.beginPath();c.moveTo(cx,cy+7*q);c.lineTo(bx0,by0);c.stroke();c.fillStyle=['#ffd36b','#5dcaa5','#f4b6c8','#85b7eb','#e2786b'][i];c.beginPath();c.ellipse(cx,cy,5.5*q,7*q,0,0,6.28);c.fill();}
   dvPill(bx0,by0-10*q,lot.cb.fx==='lights'?'💡 Lights back on':lot.cb.fx==='gone'?'🎉 Billboard gone':'🎉 Thanks!','#fffaf0','#5f4a1f',9.5*q);}
  if(lot.board&&lot._boardTop)dvPill(lot._boardTop[0],lot._boardTop[1]-12*q,'🪧 Tap to answer','#fff','#a32d2d',8.5*q);
  // teal ripple when new neighbors join this week
  if(lot.pulse&&lot._r){const a=(performance.now()-lot.pulse)/1400;if(a<1&&!rvStill){c.strokeStyle=`rgba(60,230,210,${(1-a)*.9})`;c.lineWidth=2.4;for(let j=0;j<2;j++){const tt=dvClamp(a*1.3-j*.25,0,1);if(tt<=0)continue;c.beginPath();c.ellipse((lot._r[0]+lot._r[2])/2,lot._r[3]-6,(lot._r[2]-lot._r[0])*.3+tt*60,(10+tt*22),0,0,6.28);c.stroke();}}}
  // Tap cues: a pulsing gold ring on the goal's next neighborhood (with a tag), a soft ring where something needs you.
  {const isGoal=lot.id===goal,needs=!isGoal&&(outage||d.deferredRepair||game.pendingDecision?.districtId===lot.id||(who&&tfUnread().some(l=>l.who===who.id)));if(isGoal||needs){const p=rvStill?.6:(Math.sin(t/360)+1)/2,g=(isGoal?4:2.5)*p*q;c.save();c.globalAlpha=al*(isGoal?.6+.4*p:.35+.35*p);c.strokeStyle=isGoal?'#ffd36b':'#ffffff';c.lineWidth=(isGoal?3:2)*q;c.shadowColor=isGoal?'#ffd36b':'rgba(255,255,255,.8)';c.shadowBlur=(isGoal?10:6)*q;dvRR(bx-3*q-g,by-3*q-g,lw+6*q+g*2,lh+6*q+g*2,9*q);c.stroke();c.restore();
   if(isGoal&&!building){const ty=by+lh+11*q+(rvStill?0:p*2*q);dvPill(bx+lw/2,ty,'👆 Tap to connect','#ffd36b','#5f3d07',9.5*q);}}}
  c.globalAlpha=1;
  // tap area: the buildings and the sign
  const r=lot._r??[lot._sx-30,lot._sy-40,lot._sx+30,lot._sy];lot.hit={x:Math.min(r[0],bx)-4,y:Math.min(r[1],by)-8,w:Math.max(r[2],bx+lw)-Math.min(r[0],bx)+8,h:Math.max(r[3],lot._sy+8)-Math.min(r[1],by)+8};
 }
}

// ----- The frame ----------------------------------------------------------------------------------
let dvPrevT=0,dvDustT=0;
function rvDraw(t){
 rvStill=shouldReduceMotion();const dt=Math.min(.08,Math.max(0,(t-dvPrevT)/1000));dvPrevT=t;dvNow=t/1000;
 if(Math.abs(rvCanvas.clientWidth-rvW)>.5||Math.abs(rvCanvas.clientHeight-rvH)>.5)rvResize();
 const c=rvCtx,W=rvW,H=rvH;c.setTransform(rvDpr,0,0,rvDpr,0,0);c.globalAlpha=1;dvHY=Math.round(H*.4);dvS=H*.845-dvHY;dvInitBG();
 const look=dvLook(),ph=artDayPhase(),tod=dvTod(ph.u);
 dvSky=dvSkyAt(tod);const e=Math.sin((tod-.25)*6.2832),dayF=dvEase(dvClamp((e+.1)/.38,0,1));dvNight=1-dayF;const warm=Math.exp(-Math.pow(e/.22,2))*.75;
 const tint=dvMixA([.42,.46,.66],[1,1,1],dayF);dvTint=[tint[0],tint[1]*dvLerp(1,.86,warm),tint[2]*dvLerp(1,.72,warm)];dvFogC=dvMixA(dvSky[1],dvSky[0],.12);
 const weather={due:!!game.speedWaves?.heralded,on:Boolean(game.pendingSpeedWave)||game.districts.some(d=>d.status==='active'&&speedMood(d)==='sad')};
 if(weather.on){dvTint=dvMixA(dvTint,[.78,.8,.86],.5);dvFogC=dvMixA(dvFogC,[150,160,172],.5);}
 if(dvLastWy!==null){const moved=rvDist-dvLastWy;if(moved>0&&moved<200)dvSkyX+=dvCurve(Math.floor(dvZ(rvDist)/DV.SEG))*dvZ(moved)/DV.SEG*9;}dvLastWy=rvDist;
 const pr=dvProject(),bi=pr.bi;
 // lots in view (route-view.js decides which neighborhood sits where)
 const zNear=bi*DV.SEG,zFar=(bi+DV.DRAW)*DV.SEG,k0=Math.floor((zNear/DV.ZK-RV_LOT_GAP)/RV_LOT_GAP),k1=Math.ceil((zFar/DV.ZK+RV_LOT_GAP)/RV_LOT_GAP),lots=[],pads=[];
 for(const b of dvBuckets)b.length=0;
 let nearType=null;
 for(let k=k0;k<=k1;k++){const lot=rvLotAt(k);if(!lot)continue;lot.hit=null;lot.van=null;if(lot.glint)lot.glint.sx=undefined;lot.board=null;lot.signHit=null;lot._r=null;lot._sx=undefined;lot._k=0;
  if(rvFork&&lot.wy>rvFork.wy-RV_SEG*.2&&lot.wy<rvFork.wy+RV_SEG*1.5)continue;
  const st=dvLotState(lot,look);lot._st=st;if(!st)continue;lots.push(lot);const lz=dvZ(lot.wy),type=st.tp.type;
  if(!nearType&&lz>dvZ(rvDist))nearType=type;
  const town=type==='mdu'||type==='business',farm=type==='rural';if(town||farm)pads.push({wy0:lot.wy-2400*DV.LS/DV.ZK,wy1:lot.wy+2000*DV.LS/DV.ZK,side:lot.side,col:town?dvPads.town:(dvPads.farm[look.season]??dvPads.farm.summer),farm});
  for(const p of dvLotParts(lot,type)){const z=lz+p.dz*DV.LS,n=Math.floor(z/DV.SEG)-bi;if(n>=1&&n<DV.DRAW)dvBuckets[n].push({p,lot,st,z});}
  const rivals=rivalsInDistrict(game,lot.id),boards=rrBoards().includes(lot.id);
  if(boards){const z=lz-2900*DV.LS,n=Math.floor(z/DV.SEG)-bi;if(n>=1&&n<DV.DRAW)dvBuckets[n].push({p:{k:'board',off:600},lot,st,z});}
  if(lot.stopKey){const z=lz-1100*DV.LS,n=Math.floor(z/DV.SEG)-bi;if(n>=1&&n<DV.DRAW)dvBuckets[n].push({p:{k:'jdsign',off:DV.ROAD+900},lot,st,z});}
  if(rivals.length||boards){const z=lz-1500*DV.LS,n=Math.floor(z/DV.SEG)-bi;if(n>=1&&n<DV.DRAW)dvBuckets[n].push({p:{k:'rvan',off:DV.ROAD+40,fiber:rivals[0]?.rival?.id==='fiber'||(!rivals.length&&rrRival()?.id==='fiber')},lot,st,z});}
  if(lot.glint&&!lot.glint.taken){const sp=dvPrizeSpot(lot,type),z=lz+sp.dz*DV.LS,n=Math.floor(z/DV.SEG)-bi;if(n>=1&&n<DV.DRAW)dvBuckets[n].push({p:{k:'glint',off:sp.off,side:sp.side},lot,st,z});}
 }
 for(const k of [...rvLots.keys()])if(k<k0-2)rvLots.delete(k);
 const bg=nearType==='mdu'||nearType==='business'?'town':nearType==='rural'?'farm':nearType?'hills':dvBgTheme;if(bg!==dvBgTheme){dvBgPrev=dvBgTheme;dvBgTheme=bg;dvBgBlend=0;}if(dvBgBlend<1)dvBgBlend=rvStill?1:Math.min(1,dvBgBlend+dt/2);
 dvDrawSky(tod,weather);if(dvFx){dvFx.frame(dt);dvFx.sky(tod,weather,look);}dvDrawBG(look);
 // ground and sprites, far to near (sprites two segments behind the ground so hills still hide them)
 dvLast={};const pn=dvPN,trunkOff=(s,wy)=>dvBranch(wy,rvFork?.choice??1);
 const drawSeg=n=>{const s=dvSegs[n];if(!s.ok)return;c.globalAlpha=1;dvCN=n;dvCZ=s.cz;dvFog=dvFogAt(n);const k=s.k1,y=s.y1,X=lat=>rvW/2+k*(lat+s.cx1),inFork=dvLanes(s)!==null,wide=inFork?DV.FORK_D+DV.ROAD:0;
  // scenery: same road, same trees, wherever the drive starts
  const i=s.i;if(n>=pn+9)for(const side of[-1,1]){const h=dvHash(i*3+(side>0?1:2)),h2=dvHash(i*7+(side>0?4:9));let busy=false;for(const p of pads)if(p.side===side&&s.wy1>=p.wy0-20&&s.wy1<=p.wy1+20)busy=true;
   for(const lot of lots)if(lot.side===side&&Math.abs(s.wy1-lot.wy)<2600*DV.LS/DV.ZK)busy=true;
   const near=busy?3000:420,off=wide+DV.ROAD+near+h2*(busy?2200:3200);
   if(h<.34)dvTree(X(side*off),y,k,h2,look);else if(h<.46)dvBush(X(side*(wide+DV.ROAD+260+h2*300)),y,k,h2,look);else if(h>.985&&look.theme!=='tropical')dvPine(X(side*off),y,k,h2,look);}
  if(i%8===0&&n>=pn+3)dvPole(X(trunkOff(s,s.wy1)+DV.ROAD+150),y,k,'pole',i%16===0);
  const wk=Math.ceil(s.wy1/RV_SEG-1e-9);if(wk*RV_SEG<s.wy2){const w=((wk%WEEKS_PER_MONTH)+WEEKS_PER_MONTH)%WEEKS_PER_MONTH,cx=trunkOff(s,s.wy1);
   if(w===0)dvGate(X(cx),y,k,Math.floor(wk/WEEKS_PER_MONTH));else dvWeekPost(X(cx+DV.ROAD+330),y,k,w);}
  const near=n<pn+8?dvClamp((n-pn-1)/7,0,1):1;if(near<=0)return;c.globalAlpha=near;
  for(const it of dvBuckets[n].sort((a,b)=>b.z-a.z)){const p=it.p,lat=(p.side??it.lot.side)*p.off,x=X(lat);
   if(p.k==='board'){dvMute=0;dvBillboard(x,y,k,it.lot);}else if(p.k==='rvan'){dvMute=0;dvRivalVan(x,y,k,it.lot,p.fiber);}else if(p.k==='glint')dvGlint(x,y,k,it.lot);else if(p.k==='jdsign'){dvMute=0;dvStopSign(x,y,k,it.lot);}else dvDrawPart(it,x,y,k,look);
   if(p.k==='sign'){const lot=it.lot;lot._bx=x;lot._by=y-300*k;}}
  c.globalAlpha=1;
 };
 for(let n=DV.DRAW-1;n>=1;n--){const s=dvSegs[n];if(s.ok&&s.vis&&s.y2<H+2){dvFog=dvFogAt(n);dvDrawGround(s,look,pads);}const m=n+2;if(m<DV.DRAW&&m>=pn)drawSeg(m);}
 for(let m=Math.min(2,DV.DRAW-1);m>=1;m--)if(m>=pn)drawSeg(m);
 // the truck, Mack and Pooch
 dvFog=0;const u=Math.min(W*.0031,H*.0019),ps=dvSegs[pn]?.ok?dvSegs[pn]:null,vx=W/2+(dvS/DV.CAMH)*(DV.TRUCK_X-DV.CAM_X+0),curve=dvCurve(Math.floor(dvZ(rvDist)/DV.SEG)),moving=!rvPaused&&!rvStill;
 const bob=moving?(Math.sin(t/1000*13)*.7+Math.sin(t/1000*5.3)*.5):0,vy=dvHY+dvS+bob,tilt=dvClamp(-curve*.035,-.06,.06),lean=dvClamp(curve*.06,-.08,.08);dvLean=lean;dvMoving=moving;
 if(dvNight>.05){c.save();c.globalCompositeOperation='lighter';const hy=dvHY+(vy-dvHY)*.25,g=c.createLinearGradient(0,vy,0,hy);g.addColorStop(0,`rgba(255,232,180,${.42*dvNight})`);g.addColorStop(.55,`rgba(255,232,180,${.12*dvNight})`);g.addColorStop(1,'rgba(255,232,180,0)');c.fillStyle=g;dvPoly(vx-40*u,vy-28*u,vx+40*u,vy-28*u,vx+(W/2-vx)*.75+34,hy,vx+(W/2-vx)*.75-34,hy);c.restore();}
 c.save();c.translate(vx,vy);c.rotate(tilt);c.scale(u,u);const tl=dvRear(game.shop?.vehicle??'bucket',lean);c.restore();
 for(const[lx,ly]of tl)dvLight(vx+lx*u,vy+ly*u,(24+40*dvNight)*u,[255,40,50],.3+.5*dvNight);
 dvTruckScreen={x:vx,y:vy,u};
 if(moving&&(dvDustT+=dt)>.05){dvDustT=0;const dc=look.season==='winter'?[235,240,245]:look.theme==='tropical'?[230,210,160]:[200,192,170];for(const sx of[-40,40])dvParts.push({x:vx+sx*u+(Math.random()-.5)*8,y:vy-4,vx:sx*.5+(Math.random()-.5)*30,vy:18+Math.random()*26,g:-10,life:0,max:.7+Math.random()*.4,r:2.2+Math.random()*2,c:dvMixA(dc,[0,0,0],dvNight*.5),o:.28*(1-dvNight*.6),t:'dust'});}
 for(let m=pn-1;m>=1;m--)drawSeg(m);
 // night lights, fireflies, weather, vignette
 if(dvNight>.35&&look.theme!=='tropical'&&look.season!=='winter'&&bg!=='town'&&!rvStill){const a=(dvNight-.35)/.65;for(const f of dvFF){const side=f[0]<.5?-1:1,x=W/2+side*(W*.3+f[0]%.5*W*.5)+Math.sin(dvNow*f[3]+f[2])*14,y=dvHY+20+f[1]*(H-dvHY)*.45+Math.cos(dvNow*f[3]*.7+f[2])*10,tw=.5+.5*Math.sin(dvNow*3*f[3]+f[2]*3);c.fillStyle=`rgba(230,255,150,${a*tw})`;dvCirc(x,y,1.5);dvLight(x,y,11,[200,255,120],.5*a*tw);}}
 dvDrawLights();
 if(weather.on&&!rvStill)for(let i=0;i<3;i++)dvParts.push({x:Math.random()*W*1.1,y:-10,vx:-40,vy:520+Math.random()*120,g:0,life:0,max:1.4,t:'rain'});
 if(dvFx)dvFx.post(dt,look,weather);
 const vg=c.createRadialGradient(W/2,H*.55,H*.3,W/2,H*.55,H*.8);vg.addColorStop(0,'rgba(0,0,10,0)');vg.addColorStop(1,`rgba(0,0,20,${.2+dvNight*.28})`);c.fillStyle=vg;c.fillRect(0,0,W,H);
 // labels, pop-ups and feedback
 for(const lot of lots)if(lot._st)dvNotice(lot,lot._st);
 dvLabels(lots,t);
 rvFloaters=rvFloaters.filter(f=>t-f.t0<1600);for(const f of rvFloaters){if(f.lot&&f.lot._bx!==undefined){f.x=f.lot._bx;f.y=f.lot._r?f.lot._r[1]-30:f.lot._by;}const a=(t-f.t0)/1600,rise=rvStill?0:a*30;c.globalAlpha=rvStill?1:1-a;dvRR(f.x-28,f.y-rise-10,56,20,10);c.fillStyle=f.bg??'#ffffffe0';c.fill();c.fillStyle=f.col??'#145a4c';c.font='800 10.5px system-ui,-apple-system,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(f.text,f.x,f.y-rise);c.textBaseline='alphabetic';c.globalAlpha=1;}
 dvDrawFx(dt);
 if(rvPaused&&!rvRoot.querySelector('.rv-hint')&&!rvRoot.querySelector('.rv-fork')){dvRR(W/2-46,H*.5-15,92,30,15);c.fillStyle='#173143cc';c.fill();c.fillStyle='#fff';c.font='800 12px system-ui,-apple-system,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Paused',W/2,H*.5);c.textBaseline='alphabetic';}
 if(!dvFxAsked)dvLoadFx();
}
function dvGate(x,y,k,month){
 const c=rvCtx,hw=(DV.ROAD+160)*k,top=y-1100*k;if(hw<6)return;c.fillStyle=dvCol([138,106,69]);c.fillRect(x-hw-12*k,top,Math.max(1.2,26*k),1100*k);c.fillRect(x+hw-14*k,top,Math.max(1.2,26*k),1100*k);
 dvRR(x-hw*.62,top-20*k,hw*1.24,170*k,30*k);c.fillStyle=dvCol([23,49,67]);c.fill();c.strokeStyle=dvCol([75,58,47]);c.lineWidth=Math.max(1,8*k);c.stroke();
 const fs=Math.min(20,92*k);if(fs>=6){const ofYear=((month%12)+12)%12+1;c.fillStyle=dvGlowC([255,255,255]);c.font=`800 ${fs}px system-ui,-apple-system,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(`Month ${ofYear}`,x,top+65*k);c.textBaseline='alphabetic';}
 for(const s of[-1,1])dvLight(x+s*hw*.55,top+10*k,60*k,[255,214,140],.35*dvNight);
}
function dvWeekPost(x,y,k,w){if(k*300<3)return;const c=rvCtx;c.fillStyle=dvCol([138,106,69]);c.fillRect(x-Math.max(.6,9*k),y-300*k,Math.max(1.2,18*k),300*k);dvRR(x-70*k,y-420*k,140*k,130*k,18*k);c.fillStyle=dvCol([255,255,255]);c.fill();const fs=Math.min(14,90*k);if(fs>=5){c.fillStyle=dvCol([95,94,90]);c.font=`800 ${fs}px system-ui,-apple-system,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(String(w),x,y-354*k);c.textBaseline='alphabetic';}}
// The three road signs of the yearly fork sit over their roads.
function rvPlaceForkSigns(){
 const panel=rvRoot?.querySelector('.rv-fork');if(!panel||!rvFork)return;const split=rvFork.wy,end=split+RV_SEG*1.4,wy=split+(end-split)*.42,cw=Math.min(118,rvW*0.3-6);
 const signs=[...panel.querySelectorAll('.rv-road-sign')].map(b=>{const lane=Number(b.dataset.rvLane),p=dvScreen(wy,dvBranch(wy,lane),900);return{b,lane,x:p?p.x:rvW/2+(lane-1)*cw,y:p?p.y:rvH*.45};}).sort((a,b)=>a.lane-b.lane);
 // keep the three signs over their roads, but never overlapping and never off screen
 const gap=6,span=signs.length*cw+(signs.length-1)*gap;let left=signs.map(s=>s.x-cw/2);for(let i=1;i<left.length;i++)left[i]=Math.max(left[i],left[i-1]+cw+gap);const shift=Math.min(0,rvW-4-(left.at(-1)+cw))+Math.max(0,4-left[0]);left=left.map(x=>x+shift);if(span>rvW-8||left[0]<4||left.at(-1)+cw>rvW-4)left=signs.map((s,i)=>4+i*(rvW-8-cw)/Math.max(1,signs.length-1));
 signs.forEach((s,i)=>{s.b.style.boxSizing="border-box";s.b.style.left=`${left[i]}px`;s.b.style.top=`${Math.max(70,Math.min(rvH-170,s.y-60))}px`;s.b.style.width=`${cw}px`;});
}
// Test hook: make the dogs react on demand (screenshots and QA).
setTimeout(()=>{if(window.__routeView){window.__routeView.dog=(who,kind)=>dvDogReact(who,kind);window.__routeView.artPack=()=>dvFx?{lite:dvFx.lite,rigs:dvFx.rigs()}:null;}},0);
