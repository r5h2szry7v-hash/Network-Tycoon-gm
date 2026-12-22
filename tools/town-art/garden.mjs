/* global document, Image -- used inside the browser page */
// The Garden party art (home story chapter 5): spring for Mack and Pooch's town. Flowers, a stone planter and an arch are
// rendered in 3D (ray-marched, in the light of the town's paintings), then planted: in eight pictures of the festival
// flower bed, one for each stop cleared, round the foot and along the ledges of each house, and over the four town
// backdrops, whose trees come into pink blossom.
//   node tools/town-art/garden.mjs             writes public/images/town/spring/
//   node tools/town-art/garden.mjs --sheet f   also saves every rendered flower on one sheet, to look at
import {createRequire} from "node:module";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
const require = createRequire(import.meta.url), {chromium} = require("playwright");
const TOWN = new URL("../../public/images/town/", import.meta.url).pathname, OUT = TOWN + "spring/", SHEET = process.argv.indexOf("--sheet") + 1;
const FRAG = `#version 300 es
precision highp float; out vec4 o; uniform int kind; uniform vec2 res; uniform vec3 tint;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// Turns p about the y axis into the nearest of n equal slices.
vec3 slice(vec3 p,float n,float off){float s=6.28318/n,a=atan(p.x,p.z)+off;a=mod(a+s*.5,s)-s*.5;float r=length(p.xz);return vec3(sin(a)*r,p.y,cos(a)*r);}
// Materials: 1 the flower's own colour, 2 leaf, 3 yellow heart, 4 brown heart, 5 stone, 6 soil, 7 white wood, 8 gold.
float leaves(vec3 p,float n,float len,float lift,float off){vec3 q=slice(p,n,off);q.yz*=rot(-lift);float w=.13*len;q.y-=q.z*q.z*-.22/len;return max(ell(q-vec3(0,0,len*.52),vec3(w*1.5,.035,len*.52)),-(abs(q.x)-.012+q.y*0.)-.03)*.75;}
vec2 head(vec3 p,float n,float len,float wid,float heart,float mat){ // a flat flower facing +z
  vec3 q=p.xzy;q.y=p.z;vec3 a=slice(q,n,0.);a.y-=.1*a.z*a.z/len;float d=ell(a-vec3(0,0,len*.6),vec3(wid,.055,len*.46));a=slice(q,n,3.14159/n);d=min(d,ell(a-vec3(0,-.05,len*.58),vec3(wid,.05,len*.44)));
  return un(vec2(d*.7,1.),vec2((ell(p-vec3(0,0,.05),vec3(heart,heart,heart*.55))+sin(p.x*60.)*sin(p.y*60.)*.006)*.8,mat));}
vec2 map(vec3 p){
  vec2 r=vec2(9.,0.);
  const float B=-1.2; // the ground
  if(kind==0){ // tulip
    r=un(r,vec2(cap(p,vec3(0,B,0),vec3(0,.3,0),.075,.065),2.));vec3 c=p-vec3(0,.72,0);c.xy*=rot(-.07);
    vec3 q=slice(c,3.,.0),s=slice(c,3.,1.047);q.yz*=rot(-.1);s.yz*=rot(.02);float pq=1.-.34*smoothstep(-.1,.8,q.y),ps=1.-.34*smoothstep(-.1,.8,s.y);
    float d=ell(vec3(q.x/pq,q.y,q.z)-vec3(0,0,.27),vec3(.47,.7,.27))*.62;d=min(d,ell(vec3(s.x/ps,s.y,s.z)-vec3(0,.06,.2),vec3(.47,.76,.25))*.62);
    r=un(r,vec2(d,1.));r=un(r,vec2(leaves(p-vec3(0,B,0),2.,1.5,1.1,1.25),2.));r=un(r,vec2(leaves(p-vec3(0,B,0),3.,1.1,.75,-.2),2.));
  }else if(kind==1||kind==2){ // daisy, sunflower
    float big=kind==2?1.:0.;vec3 h=p-vec3(0,big>.5?.75:.45,.1);h.yz*=rot(.28);
    r=un(r,vec2(cap(p,vec3(.06,B,-.05),vec3(0,.5,0),.08,.065),2.));
    vec2 f=big>.5?head(h,11.,.96,.17,.42,4.):head(h,7.,.92,.24,.29,3.);r=un(r,f);
    if(big>.5)r=un(r,vec2(leaves(p-vec3(0,-.75,0),3.,.8,.55,1.),2.));r=un(r,vec2(leaves(p-vec3(0,B,0),5.,.95,.5,.2),2.));
  }else if(kind==3){ // hydrangea: a ball of small florets
    vec3 c=p-vec3(0,.3,0);float d=length(c)-.84;if(d<.3){d=length(c)-.7;for(int i=0;i<46;i++){float y=1.-(float(i)+.5)/23.,a=float(i)*2.39996,s=sqrt(1.-y*y);vec3 n=vec3(cos(a)*s,y,sin(a)*s);if(n.z<-.35)continue;vec3 q=c-n*.76;d=smin(d,length(q)-.17+.03*sin(atan(dot(q,cross(n,vec3(0,1,.01))),q.y)*4.),.03);}}
    r=un(r,vec2(d*.8,1.));r=un(r,vec2(cap(p,vec3(0,B,0),vec3(0,-.2,0),.08,.07),2.));r=un(r,vec2(leaves(p-vec3(0,-.55,0),5.,1.15,.2,.3),2.));r=un(r,vec2(leaves(p-vec3(0,B,0),4.,1.1,.5,.9),2.));
  }else if(kind==4){ // rose: cups of round petals, opening outward, face turned up to the viewer
    vec3 c=p-vec3(0,.45,.05);c.yz*=rot(-.92);float d=ell(c-vec3(0,.2,0),vec3(.17,.26,.17))*.8;
    for(int i=0;i<4;i++){float f=float(i);vec3 q=slice(c,4.+f*.67-mod(f*.67,1.),f*.8);q.z-=.12+f*.155;q.yz*=rot(-.12-f*.22);d=min(d,max(ell(q-vec3(0,.17-f*.055,0),vec3(.25+f*.09,.33,.09)),-9.)*.65);}
    r=un(r,vec2(d,1.));r=un(r,vec2(cap(p,vec3(0,B,0),vec3(0,.3,-.1),.08,.07),2.));r=un(r,vec2(leaves(p-vec3(0,-.45,0),3.,.85,.4,.6),2.));r=un(r,vec2(leaves(p-vec3(0,B,0),5.,1.05,.6,0.),2.));
  }else if(kind==5){ // a mound of leaves
    float d=9.;for(int i=0;i<5;i++){float f=float(i);d=min(d,leaves(p-vec3(0,-1.1+f*.09,0),9.-f,1.35-f*.17,.12+f*.27,f*.7));}r=un(r,vec2(d,2.));
  }else if(kind==6){ // a blossom, for trees and garlands
    vec3 q=slice(p.xzy,5.,0.);float d=ell(q-vec3(0,.05*q.z,.5),vec3(.4,.13,.48));r=un(r,vec2(d*.8,1.));r=un(r,vec2(ell(p-vec3(0,0,.1),vec3(.2,.2,.16)),3.));
  }else if(kind==7){ // the round stone planter
    float l=length(p.xz),a=atan(p.x,p.z);vec3 q=slice(p,17.,0.);q.z-=2.9;float bump=(noise(p*4.)-.5)*.04;
    r=un(r,vec2((box(q-vec3(0,-.05,0),vec3(.51,.4,.34),.15)+bump)*.85,5.));vec3 q2=slice(p,20.,.15);q2.z-=2.95;r=un(r,vec2((box(q2-vec3(0,-.62,0),vec3(.445,.24,.42),.12)+bump)*.85,5.));
    r=un(r,vec2(max(l-2.75,abs(p.y+.05)-.18)+(noise(p*7.)-.5)*.1,6.));
  }else if(kind==8){ // the arch, white wood
    float rr=1.7,z=.26;for(int s=0;s<2;s++){float zz=s==0?-z:z;vec3 q=p-vec3(0,.35,zz);float arc=q.y>0.?length(vec2(length(q.xy)-rr,q.z))-.1:9.;r=un(r,vec2(arc,7.));vec3 a=p;a.x=abs(a.x);r=un(r,vec2(box(a-vec3(rr,-.85,zz),vec3(.1,1.25,.1),.05),7.));}
    vec3 q=p-vec3(0,.35,0);float an=atan(q.x,q.y);if(q.y>-.1){float st=.39,k=clamp(floor(an/st+.5),-4.,4.)*st;vec2 c=vec2(sin(k),cos(k))*rr;r=un(r,vec2(max(length(q.xy-c)-.07,abs(q.z)-.34)*.8,7.));}
    vec3 b=p;b.x=abs(b.x)-rr;b.y=mod(b.y+2.1,.5)-.25;if(p.y<.3&&p.y>-2.1)r=un(r,vec2(max(length(b.xy)-.055,abs(b.z)-.32)*.8,7.));
  }else{ // a gold star
    float a=atan(p.x,p.y),s=6.28318/5.;a=abs(mod(a+s*.5,s)-s*.5);float l=length(p.xy);vec2 q=vec2(sin(a),cos(a))*l;vec2 n=normalize(vec2(.62,.42));float d=dot(q-vec2(0.,1.1),n)+abs(p.z)*.75;r=un(r,vec2(d*.6-.07,8.));
  }
  return r;
}
vec3 nor(vec3 p){vec2 e=vec2(.0025,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shadow(vec3 p,vec3 l){float r=1.,t=.09;for(int i=0;i<30;i++){float d=map(p+l*t).x;r=min(r,4.5*d/t);t+=clamp(d,.05,.2);if(r<.01||t>3.)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<5;i++){float h=.07*float(i);a+=(h-map(p+n*h).x)*s;s*=.75;}return clamp(1.-1.3*a,0.,1.);}
vec4 shoot(vec2 f){
  vec2 uv=(f-res*.5)/res.y;bool wide=kind==7;float el=wide?.44:kind==6||kind==9?0.:.2,di=wide?15.:9.;vec3 ta=wide?vec3(0,-.55,0):vec3(0,-.1,0),ro=ta+vec3(0,sin(el),cos(el))*di,w=normalize(ta-ro),u=normalize(cross(w,vec3(0,1,0))),v=cross(u,w);
  vec3 rd=normalize(uv.x*u+uv.y*v+(wide?3.45:kind==6?3.7:kind==9?2.9:kind==8?1.9:kind==5?2.6:2.5)*w);float t=di-4.;vec2 h;bool hit=false;for(int i=0;i<110;i++){h=map(ro+rd*t);if(h.x<.003){hit=true;break;}t+=h.x*.9;if(t>di+4.5)break;}
  if(!hit)return vec4(0);vec3 p=ro+rd*t,n=nor(p),L=normalize(vec3(.6,.85,.65)),c;float spec=.35,gl=26.,sss=.35;
  if(h.y<1.5){c=tint;if(kind==0)c=mix(c*vec3(.86,.7,.75),mix(c,vec3(1),.22),smoothstep(.2,1.5,p.y));if(kind==2)c=mix(vec3(1.,.5,.03),c,smoothstep(.35,.75,length(p-vec3(0,.75,.1))));if(kind==3)c=mix(c,vec3(1),.35*noise(p*5.));if(kind==6)c=mix(c*vec3(1.,.55,.68),c,smoothstep(.15,.6,length(p.xy)));}
  else if(h.y<2.5){c=mix(vec3(.13,.47,.1),vec3(.5,.82,.16),clamp(.35+.35*(p.y+1.6)/1.6+.4*n.y,0.,1.));sss=.3;}
  else if(h.y<3.5){c=vec3(1.,.76,.1);}
  else if(h.y<4.5){c=mix(vec3(.45,.2,.06),vec3(.8,.45,.1),smoothstep(-.1,.5,sin(p.x*34.)*sin(p.y*34.)));spec=.15;}
  else if(h.y<5.5){c=mix(vec3(.86,.74,.62),vec3(.98,.89,.76),noise(p*2.6));sss=.1;spec=.25;}
  else if(h.y<6.5){c=vec3(.36,.2,.12)*(.8+.4*noise(p*9.));spec=.03;sss=0.;}
  else if(h.y<7.5){c=vec3(1.,.97,.93);sss=.3;}
  else{c=vec3(1.,.77,.14);spec=1.;}
  float nl=dot(n,L),sh=shadow(p+n*.015,L),a=ao(p,n),dif=clamp((nl+sss)/(1.+sss),0.,1.)*mix(sh,1.,sss*.4),fre=pow(clamp(1.+dot(rd,n),0.,1.),3.);
  vec3 col=c*(dif*vec3(1.12,1.02,.86)*.98+(.5+.5*n.y)*vec3(.62,.74,1.)*.42*mix(a,1.,.3)+vec3(.24,.17,.2)*a);
  col+=spec*pow(max(dot(reflect(rd,n),L),0.),gl)*sh*vec3(1.,.97,.9)+fre*clamp(-n.x*.8+.35,0.,1.)*vec3(1.,.8,.5)*.45*a;
  return vec4(pow(clamp(col,0.,1.),vec3(.92)),1.);
}
void main(){vec4 s=vec4(0);for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec4 q=shoot(gl_FragCoord.xy+vec2(i,j)/3.-.333);s+=q;}o=s/9.;}`;

const file = f => "data:image/webp;base64," + readFileSync(TOWN + f).toString("base64"), GAMES = ["starlight", "paws", "flow", "match", "tinker", "rescue", "tangle", "tycoon2"];
const shots = Object.fromEntries([...["tall-day", "tall-night", "wide-day", "wide-night"].map(n => "backdrop-" + n), ...GAMES.map(g => g + "-on")].map(n => [n, file(n + ".webp")]));
const browser = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), page = await browser.newPage();
const pics = await page.evaluate(async ([frag, shots, GAMES]) => {
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  // ---- The flowers, each rendered once with a soft dark outline like the paintings'. ----
  const cv = canvas(640, 480), g = cv.getContext("webgl2", {premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false}), pr = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}"], [g.FRAGMENT_SHADER, frag]]) { const sh = g.createShader(t); g.shaderSource(sh, s); g.compileShader(sh); if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(sh)); g.attachShader(pr, sh); }
  g.linkProgram(pr); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(g.getAttribLocation(pr, "p"), 2, g.FLOAT, false, 0, 0); g.enable(g.SCISSOR_TEST);
  const U = n => g.getUniformLocation(pr, n), tone = (c, col) => { const t = canvas(c.width, c.height), x = t.getContext("2d"); x.drawImage(c, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, t.width, t.height); return t; };
  const render = (kind, tint, w, h, line = 2.6) => {
    cv.width = w; cv.height = h; g.viewport(0, 0, w, h); g.uniform2f(U("res"), w, h); g.uniform1i(U("kind"), kind); g.uniform3f(U("tint"), ...tint);
    for (let y = 0; y < h; y += 40) { g.scissor(0, y, w, 40); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); }
    const c = canvas(w, h), x = c.getContext("2d"), raw = canvas(w, h); raw.getContext("2d").drawImage(cv, 0, 0); const ink = tone(raw, kind === 5 ? "#123d12" : kind === 7 ? "#5b3a26" : "#3c2230");
    for (let i = 0; i < 14; i++) x.drawImage(ink, Math.cos(i * .4488) * line, Math.sin(i * .4488) * line); x.drawImage(raw, 0, 0); return c;
  };
  const S = {red: [0, [.96, .13, .2]], pink: [0, [1, .36, .62]], gold: [0, [1, .72, .08]], violet: [0, [.62, .3, .95]], daisy: [1, [1, .98, .95]], rosy: [1, [1, .5, .72]], sun: [2, [1, .8, .08]], blue: [3, [.42, .52, 1]], plum: [3, [.74, .42, .98]], rose: [4, [.98, .2, .36]], peach: [4, [1, .6, .36]], cream: [4, [1, .9, .74]], leaf: [5, [0, 1, 0]], bloom: [6, [1, .68, .82]], white: [6, [1, .97, .96]], lemon: [6, [1, .86, .3]], lilac: [6, [.76, .58, 1]], coral: [6, [1, .42, .42]]};
  const F = {}; for (const [n, [k, t]] of Object.entries(S)) F[n] = render(k, t, 240, k === 5 ? 200 : k === 6 ? 240 : 320);
  F.planter = render(7, [1, 1, 1], 640, 400, 3); F.arch = render(8, [1, 1, 1], 640, 640, 3); F.star = render(9, [1, 1, 1], 200, 200, 3);
  // A flower drawn small is taken from a copy already halved near its size, so its edges stay smooth.
  const small = {}, near = (n, px) => { let c = F[n], k = 0; while (Math.max(c.width, c.height) > px * 2.2) { const id = n + ++k; if (!small[id]) { const t = canvas(Math.ceil(c.width / 2), Math.ceil(c.height / 2)), x = t.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, t.width, t.height); small[id] = t; } c = small[id]; } return c; };
  // Plants a flower with its foot at (x, y), h tall; heads (no stem) are placed by their middle.
  const plant = (c, n, x, y, h, lean = 0, flip = false) => { const f = F[n], w = h * f.width / f.height, foot = S[n]?.[0] === 5 ? .74 : .83; c.save(); c.translate(x, y); c.rotate(lean); if (flip) c.scale(-1, 1); c.drawImage(near(n, Math.max(w, h)), -w / 2, -h * foot, w, h); c.restore(); };
  const top = (c, n, x, y, r, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(near(n, r * 2), -r, -r, r * 2, r * 2); c.restore(); };
  const shade = (c, x, y, rx, ry, a, col = "40,24,60") => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const q = c.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); };
  const out = {}, save = (n, c, q = .84) => { out[n] = c.toDataURL("image/webp", q); };
  // ---- The flower bed in the square, a piece for each stop: planter, leaves, tulips, daisies, roses, hydrangeas, the arch with its climbing flowers, then sunflowers and a star. ----
  const bed = n => {
    const c = canvas(640, 700), x = c.getContext("2d"), cx = 320, cy = 486, put = []; shade(x, cx + 10, 576, 306, 56, .5);
    x.drawImage(F.planter, 24, cy - 152, 592, 370);
    const at = (a, r) => [cx + Math.sin(a) * r * 206, cy - 18 + Math.cos(a) * r * 80], add = (name, a, r, h, lean) => { const [px, py] = at(a, r); put.push({name, x: px, y: py, h, lean: lean ?? (px - cx) / 1500, flip: put.length % 2}); };
    seed = 11;
    if (n >= 2) for (let i = 0; i < 26; i++) add("leaf", i * 2.4, Math.sqrt((i + .5) / 26) * .98, 84 + 30 * rnd());
    if (n >= 3) for (let i = 0; i < 15; i++) add(["red", "pink", "gold"][i % 3], Math.PI + (i - 7) * .235, .8 + .1 * (i % 2), 158 + 22 * rnd());
    if (n >= 4) for (let i = 0; i < 13; i++) add(i % 3 === 1 ? "rosy" : "daisy", (i - 6) * .235, .97, 84 + 12 * rnd());
    if (n >= 5) for (let i = 0; i < 8; i++) add(["rose", "cream", "peach"][i % 3], (i - 3.5) * .4, .7, 112 + 12 * rnd());
    if (n >= 6) for (let i = 0; i < 7; i++) add(i % 2 ? "plum" : "blue", (i - 3) * .62, .4, 142 + 16 * rnd());
    if (n >= 8) for (const [a, r, h] of [[-2.1, .78, 262], [2.1, .78, 262], [-1.72, .93, 212], [1.72, .93, 212]]) add("sun", a, r, h);
    if (n >= 7) { x.drawImage(F.arch, cx - 256, 12, 512, 512); // roses and leaves climb the arch, thick at the foot
      const pts = []; for (let i = 0; i <= 34; i++) { const u = i / 34 * 2 - 1, an = u * 2.2; pts.push(Math.abs(an) < Math.PI / 2 ? [cx + Math.sin(an) * 188, 222 - Math.cos(an) * 188] : [cx + Math.sign(an) * 188, 222 + (Math.abs(an) - Math.PI / 2) * 370]); }
      for (const [i, [px, py]] of pts.entries()) plant(x, "leaf", px + (rnd() - .5) * 26, py + 26, 88 + rnd() * 20, (px - cx) / 400, i % 2);
      for (const [i, [px, py]] of pts.entries()) top(x, ["bloom", "white", "coral", "lilac", "lemon"][(i * 3) % 5], px + (rnd() - .5) * 36, py + (rnd() - .5) * 28, 17 + rnd() * 9, rnd() * 6);
      if (n >= 8) x.drawImage(F.star, cx - 56, -4, 112, 112); }
    if (n === 1) for (let i = 0; i < 9; i++) { const [px, py] = at(i * 2.4 + .4, Math.sqrt((i + .5) / 9) * .85); plant(x, "leaf", px, py, 30); }
    put.sort((a, b) => a.y - b.y); for (const p of put) { shade(x, p.x, p.y, p.h * .26, p.h * .1, .28, "20,30,20"); plant(x, p.name, p.x, p.y + 4, p.h, p.lean, p.flip); }
    return c;
  };
  for (let n = 1; n <= 8; n++) { const c = canvas(640, 640); c.getContext("2d").drawImage(bed(n), 27, 0, 585, 640); save("bed-" + n, c, .85); }
  // ---- Each house in bloom: beds either side of its steps and a flower garland along its ledges (its 1024 x 1536 picture). ----
  const STEPS = {starlight: [250, 557], paws: [319, 590], flow: [330, 543], match: [461, 674], tinker: [287, 614], rescue: [285, 547], tangle: [262, 590], tycoon2: [360, 590]};
  const SWAG = {
    starlight: [[[246, 905], [369, 936], [522, 944], [686, 930], [801, 892]]], paws: [[[262, 946], [350, 806], [450, 652]], [[450, 652], [510, 770], [578, 950]]], flow: [[[242, 860], [420, 886], [600, 886], [786, 852]]],
    match: [[[168, 1034], [287, 1000], [420, 1034], [590, 1034], [740, 1000], [868, 1034]]], tinker: [[[240, 1030], [350, 885], [462, 760]], [[462, 760], [540, 880], [650, 1052]]], rescue: [[[212, 1014], [300, 860], [396, 700]], [[396, 700], [500, 860], [626, 1040]]],
    tangle: [[[300, 1010], [390, 1048], [440, 1050], [530, 1048], [630, 1010]]], tycoon2: [[[203, 445], [330, 482], [455, 445]], [[455, 445], [580, 482], [707, 445]], [[203, 1140], [270, 1160], [330, 1140]], [[620, 1140], [670, 1160], [715, 1140]]]};
  const SETS = {starlight: ["lilac", "white", "bloom"], paws: ["coral", "lemon", "white"], flow: ["white", "lilac", "lemon"], match: ["bloom", "coral", "white"], tinker: ["lemon", "coral", "white"], rescue: ["white", "bloom", "lemon"], tangle: ["lemon", "bloom", "white"], tycoon2: ["white", "lemon", "bloom"]};
  for (const id of GAMES) {
    const im = await load(shots[id + "-on"]), c = canvas(1024, 1536), x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(im, 0, 0, 1024, 1536); const a = x.getImageData(0, 0, 1024, 1536).data; x.clearRect(0, 0, 1024, 1536); seed = 40 + id.length * 7 + id.charCodeAt(0);
    const foot = q => { for (let y = 1535; y > 900; y--) if (a[(y * 1024 + Math.round(q)) * 4 + 3] > 200) return y; return 0; }, xs = []; for (let q = 0; q < 1024; q += 4) if (foot(q)) xs.push(q);
    const lo = xs[0], hi = xs[xs.length - 1], cluster = SETS[id];
    for (const line of SWAG[id]) { const pts = []; for (let i = 0; i < line.length - 1; i++) { const [p0, p1, p2, p3] = [line[i - 1] || line[i], line[i], line[i + 1], line[i + 2] || line[i + 1]], n = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 25)); for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3); pts.push([f(0), f(1)]); } } pts.push(line[line.length - 1]);
      for (const [i, [px, py]] of pts.entries()) plant(x, "leaf", px, py + 16, 66 + rnd() * 14, (i % 2 ? .5 : -.5), i % 2);
      for (const [i, [px, py]] of pts.entries()) top(x, cluster[i % 3], px + (rnd() - .5) * 12, py + (rnd() - .5) * 14, i % 3 ? 20 : 27, rnd() * 6); }
    const spots = []; for (let q = lo + 24; q < hi - 16; q += 38) if (foot(q) > 1290 && (q < STEPS[id][0] - 30 || q > STEPS[id][1] + 34)) spots.push(q);
    for (const q of spots) { shade(x, q, foot(q) - 2, 60, 18, .35); plant(x, "leaf", q, foot(q) + 4, 118 + rnd() * 20, 0, rnd() > .5); }
    for (const [i, q] of spots.entries()) plant(x, ["pink", "daisy", "blue", "gold", "rose", "violet", "rosy", "plum", "red"][(i * 2 + id.length) % 9], q + (rnd() - .5) * 14, foot(q) + 6, 128 + rnd() * 34, (rnd() - .5) * .16, rnd() > .5);
    save(id, c, .8);
  }
  // ---- The backdrops: tree crowns turn to blossom, keeping the painting's own light and shade, and the lawns fill with flowers. ----
  const CROWNS = {tall: [[150, 395, 168, 152], [362, 510, 62, 48], [645, 512, 38, 24], [752, 488, 68, 50], [848, 528, 40, 24], [1110, 465, 158, 106]], wide: [[195, 280, 262, 205], [568, 408, 116, 84], [806, 458, 72, 48], [1340, 438, 62, 40], [1514, 392, 102, 62], [1714, 464, 72, 46], [2250, 392, 176, 146]]};
  const RAMP = {day: [[176, 40, 104], [255, 132, 184], [255, 226, 238]], night: [[70, 26, 108], [176, 84, 176], [250, 178, 226]]}, mixc = (t, r) => { const [p, q, k] = t < .5 ? [r[0], r[1], t * 2] : [r[1], r[2], t * 2 - 1]; return p.map((v, i) => v + (q[i] - v) * k); }, st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (const name of ["tall-day", "tall-night", "wide-day", "wide-night"]) {
    const [shape, time] = name.split("-"), night = time === "night", im = await load(shots["backdrop-" + name]), w = im.naturalWidth, h = im.naturalHeight, c = canvas(w, h), x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h), a = d.data, src = new Uint8ClampedArray(a);
    const green = i => { const r = src[i], q = src[i + 1], b = src[i + 2]; return night ? st(4, 26, q - b) * st(0, 16, q - r) : st(30, 80, q - b) * st(-12, 4, q - r); };
    const crown = i => Math.max(green(i), st(20, 60, src[i + 1] - src[i + 2]) * (1 - st(48, 78, src[i] - src[i + 1])) * st(90, 130, src[i + 1])); // the painting's warm rim light too, but not the trunk
    for (const [cx, cy, rx, ry] of CROWNS[shape]) {
      const ls = []; for (let y = Math.max(0, cy - ry); y < cy + ry; y += 3) for (let q = Math.max(0, cx - rx); q < Math.min(w, cx + rx); q += 3) { const i = (y * w + q) * 4; if (green(i) > .6) ls.push(src[i] * .3 + src[i + 1] * .59 + src[i + 2] * .11); } ls.sort((p, q) => p - q); const lo = ls[Math.floor(ls.length * .03)], hi = ls[Math.floor(ls.length * .97)];
      for (let y = Math.max(0, cy - ry - 8); y < cy + ry + 8; y++) for (let q = Math.max(0, cx - rx - 8); q < Math.min(w, cx + rx + 8); q++) { const e = Math.hypot((q - cx) / (rx + 6), (y - cy) / (ry + 6)), i = (y * w + q) * 4, m = crown(i) * (1 - st(.96, 1.04, e)); if (m <= 0) continue; const l = src[i] * .3 + src[i + 1] * .59 + src[i + 2] * .11, col = mixc(Math.min(1, Math.max(0, (l - lo) / (hi - lo))) ** .85, RAMP[time]); for (let k = 0; k < 3; k++) a[i + k] = src[i + k] * (1 - m) + col[k] * m; }
    }
    x.putImageData(d, 0, 0); seed = 77; x.filter = night ? "brightness(.66) saturate(1.05) hue-rotate(-8deg)" : "none";
    for (const [cx, cy, rx, ry] of CROWNS[shape]) for (let i = 0; i < Math.round(rx * ry / 260); i++) { const an = rnd() * 6.283, r = Math.sqrt(rnd()) * .9, q = Math.round(cx + Math.cos(an) * r * rx), y = Math.round(cy + Math.sin(an) * r * ry); if (q < 0 || q >= w || green((y * w + q) * 4) < .7) continue; top(x, rnd() > .4 ? "bloom" : "white", q, y, Math.min(11, 4 + rx * .045) * (.7 + rnd() * .5), rnd() * 6); }
    // Lawn flowers in drifts, back to front, smaller far away; only where the painting is lawn.
    const [y0, y1, near] = shape === "tall" ? [664, 836, 1] : [606, 762, .95], beds = [];
    for (let i = 0; i < (shape === "tall" ? 30 : 46); i++) { const y = y0 + (y1 - y0) * rnd() ** .8, q = rnd() * w, kind = ["pink", "daisy", "gold", "violet", "rosy", "red", "daisy"][i % 7]; for (let k = 0; k < 6; k++) beds.push([q + (rnd() - .5) * 110, y + (rnd() - .5) * 26, kind]); }
    for (let q = 6; q < w; q += 25) beds.push([q + rnd() * 6, y1 + 4, ["red", "gold", "pink", "violet"][Math.floor(q / 100) % 4]]); // tulips along the kerb
    beds.sort((p, q) => p[1] - q[1]); for (const [q, y, kind] of beds) { const X = Math.round(q), Y = Math.round(Math.min(y, y1 + 6)), ok = v => { const i = (Math.min(h - 1, Y) * w + Math.min(w - 1, Math.max(0, v))) * 4; return green(i) > .75; }; if (!ok(X) || !ok(X - 16) || !ok(X + 16)) continue; const s = (30 + 36 * (Y - y0) / (y1 - y0)) * near * (.88 + rnd() * .24); shade(x, X, Y, s * .3, s * .1, .3, "10,50,10"); plant(x, kind, X, Y, s, (rnd() - .5) * .2, rnd() > .5); }
    x.filter = "none"; save("backdrop-" + name, c, .8);
  }
  // The bits the map draws live: a leaf sprig, five blossoms and three petals, side by side in 96 px cells.
  const bits = canvas(96 * 9, 96), bx = bits.getContext("2d"); plant(bx, "leaf", 48, 74, 88); ["bloom", "lemon", "white", "lilac", "coral"].forEach((n, i) => top(bx, n, 144 + i * 96, 48, 46));
  for (const [i, col] of [["#fff", "#ff9cc4"], ["#fff", "#ffc4dc"], ["#ffe6f2", "#f97bb0"]].entries()) { bx.save(); bx.translate(624 + i * 96, 48); bx.rotate(.5 + i); const q = bx.createRadialGradient(-8, -14, 2, 0, 0, 44); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); bx.fillStyle = q; bx.beginPath(); bx.moveTo(0, 38); bx.bezierCurveTo(-44, 8, -24, -40, -4, -34); bx.lineTo(0, -26); bx.lineTo(6, -34); bx.bezierCurveTo(28, -38, 40, 8, 0, 38); bx.fill(); bx.restore(); }
  save("bits", bits, .9);
  const names = Object.keys(F), sh = canvas(240 * 7, 330 * 3), sx = sh.getContext("2d"); sx.fillStyle = "#8fc46a"; sx.fillRect(0, 0, sh.width, sh.height); names.forEach((n, i) => { const f = F[n], k = Math.min(240 / f.width, 320 / f.height); sx.drawImage(f, i % 7 * 240, Math.floor(i / 7) * 330, f.width * k, f.height * k); }); out._sheet = sh.toDataURL("image/webp", .9);
  return out;
}, [FRAG, shots, GAMES]);
mkdirSync(OUT, {recursive: true});
for (const [n, d] of Object.entries(pics)) { const b = Buffer.from(d.split(",")[1], "base64"); if (n !== "_sheet") writeFileSync(OUT + n + ".webp", b); else if (SHEET) writeFileSync(process.argv[SHEET], b); }
await browser.close();
