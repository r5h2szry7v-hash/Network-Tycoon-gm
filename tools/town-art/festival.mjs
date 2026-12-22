/* global document, Image -- used inside the browser page */
// The Grand Festival art (home story chapter 7), from Gary's painted batch 19: the bandstand's eight build steps, Pip, the train and
// the Town Hero medal fitted for the map and the story, the two marshal collars laid out like every closet piece (neck
// line across y=90 from x=60 to x=540), and hot-air balloons and paper sky lanterns rendered in 3D in the same light.
//   node tools/town-art/festival.mjs <folder>     <folder> holds the painted pictures (art branch, toon-festival/)
//                                                 writes public/images/town/festival/ and public/images/closet/collar-marshal*.webp
import {createRequire} from "node:module";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
const require = createRequire(import.meta.url), {chromium} = require("playwright");
const IMG = new URL("../../public/images/", import.meta.url).pathname, OUT = IMG + "town/festival/", ART = process.argv[2]; if (!ART) throw Error("Give the folder with the painted pictures");
const NAMES = [...[1, 2, 3, 4, 5, 6, 7, 8].map(n => "stage-" + n), "pip-wave", "pip-cheer", "train", "badge-town-hero", "outfit-mack", "outfit-pooch"];
const shots = Object.fromEntries(NAMES.map(n => [n, "data:image/webp;base64," + readFileSync(ART + "/" + n + ".webp").toString("base64")]));
const FRAG = `#version 300 es
precision highp float; out vec4 o; uniform int kind; uniform vec2 res; uniform vec3 ca, cb;
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-4);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float r,float h,float k){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r-k,h-k);return min(max(d.x,d.y),0.)+length(max(d,0.))-k;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){
  if(kind==0){ // hot-air balloon
    float a=atan(p.x,p.z),y=p.y-.55,r=1.2*(y>0.?1.:1.-.52*smoothstep(0.,-1.55,y)*smoothstep(0.,-1.55,y)*1.25);float g=1.-.05*pow(abs(sin(a*6.)),.5)*-1.-.05;
    float d=(length(vec3(p.x/(r/1.2*g),y*(y>0.?1.:.8),p.z/(r/1.2*g)))-1.2)*.62;vec2 m=vec2(max(d,-1.02-y),1.);
    m=un(m,vec2(cyl(p-vec3(0,-.52,0),.46,.07,.05),3.));m=un(m,vec2(cyl(p-vec3(0,-1.42,0),.3-.05*(p.y+1.42),.2,.06),2.));m=un(m,vec2(cyl(p-vec3(0,-1.22,0),.33,.05,.04),3.));
    vec3 q=vec3(abs(p.x),p.y,abs(p.z));return un(m,vec2(cap(q,vec3(.2,-1.2,.2),vec3(.3,-.5,.3),.025),3.));
  }
  float t=1.+.16*(p.y+.2);vec3 q=p;q.xz/=t;vec2 m=vec2(box(q-vec3(0,.05,0),vec3(.72,.95,.72),.3)*.8,4.); // paper sky lantern
  return un(m,vec2(cyl(p-vec3(0,-.92,0),.5,.07,.05),3.));
}
vec3 nor(vec3 p){vec2 e=vec2(.003,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
vec4 shoot(vec2 f){vec2 uv=(f-res*.5)/res.y;vec3 ro=vec3(0,-.6,9.),ta=vec3(0,kind==0?.05:0.,0),w=normalize(ta-ro),u=normalize(cross(w,vec3(0,1,0))),v=cross(u,w),rd=normalize(uv.x*u+uv.y*v+(kind==0?2.5:3.6)*w);float t=6.;vec2 h;bool hit=false;
  for(int i=0;i<120;i++){h=map(ro+rd*t);if(h.x<.002){hit=true;break;}t+=h.x*.8;if(t>12.)break;}if(!hit)return vec4(0);vec3 p=ro+rd*t,n=nor(p),L=normalize(vec3(.6,.8,.65)),c;float spec=.5;
  if(h.y<1.5){float s=mod(floor((atan(p.x,p.z)/6.28318+1.)*12.),2.);c=s<.5?ca:cb;if(abs(p.y-.55)<.13)c=vec3(1.,.8,.2);}else if(h.y<2.5){c=mix(vec3(.62,.36,.14),vec3(.85,.56,.24),step(.5,fract(p.y*9.+floor(atan(p.x,p.z)*4.)*.5)));spec=.1;}else if(h.y<3.5)c=vec3(.98,.72,.16);
  else{float k=smoothstep(1.1,-.9,p.y);vec3 g=mix(vec3(1.,.5,.2),vec3(1.,.93,.6),k);return vec4(g*(.82+.25*max(dot(n,-rd),0.)),1.);}
  float dif=clamp((dot(n,L)+.3)/1.3,0.,1.),fre=pow(clamp(1.+dot(rd,n),0.,1.),3.);vec3 col=c*(dif*vec3(1.1,1.02,.9)*.95+(.5+.5*n.y)*vec3(.6,.72,1.)*.4+vec3(.2,.15,.18))+spec*pow(max(dot(reflect(rd,n),L),0.),28.)+fre*clamp(-n.x+.3,0.,1.)*vec3(1.,.8,.5)*.6;return vec4(pow(clamp(col,0.,1.),vec3(.94)),1.);}
void main(){vec4 s=vec4(0);for(int i=0;i<3;i++)for(int j=0;j<3;j++)s+=shoot(gl_FragCoord.xy+vec2(i,j)/3.-.333);o=s/9.;}`;
const browser = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), page = await browser.newPage();
const pics = await page.evaluate(async ([shots, frag]) => {
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }), im = {}, out = {}; for (const [n, s] of Object.entries(shots)) im[n] = await load(s);
  const fit = (n, w, h, name = n, box = [0, 0, w, h]) => { const c = canvas(w, h), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im[n], ...box); out[name] = c.toDataURL("image/webp", .87); };
  for (let n = 1; n <= 8; n++) fit("stage-" + n, 640, 640); fit("pip-wave", 400, 400); fit("pip-cheer", 400, 400); fit("train", 720, 480); fit("badge-town-hero", 400, 400, "medal");
  fit("outfit-mack", 600, 360, "closet/collar-marshal", [15, 14, 570, 342]); fit("outfit-pooch", 600, 360, "closet/collar-marshal-ruby", [15, 14, 570, 342]);
  const cv = canvas(240, 320), g = cv.getContext("webgl2", {premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false}), pr = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}"], [g.FRAGMENT_SHADER, frag]]) { const sh = g.createShader(t); g.shaderSource(sh, s); g.compileShader(sh); if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(sh)); g.attachShader(pr, sh); }
  g.linkProgram(pr); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(g.getAttribLocation(pr, "p"), 2, g.FLOAT, false, 0, 0); const U = n => g.getUniformLocation(pr, n);
  const sky = canvas(960, 320), x = sky.getContext("2d"); // three balloons and a lantern, side by side
  [[0, [.95, .16, .2], [1, .95, .85]], [0, [.08, .66, .7], [1, .8, .22]], [0, [.55, .28, .92], [1, .56, .74]], [1, [1, 1, 1], [1, 1, 1]]].forEach(([k, a, b], i) => { g.uniform2f(U("res"), 240, 320); g.uniform1i(U("kind"), k); g.uniform3f(U("ca"), ...a); g.uniform3f(U("cb"), ...b); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); const raw = canvas(240, 320), r = raw.getContext("2d"); r.drawImage(cv, 0, 0); const ink = canvas(240, 320), q = ink.getContext("2d"); q.drawImage(raw, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = k ? "#a8480e" : "#3c1a22"; q.fillRect(0, 0, 240, 320); for (let j = 0; j < 14; j++) x.drawImage(ink, i * 240 + Math.cos(j * .4488) * 2.6, Math.sin(j * .4488) * 2.6); x.drawImage(raw, i * 240, 0); });
  out.sky = sky.toDataURL("image/webp", .87); return out;
}, [shots, FRAG]);
mkdirSync(OUT, {recursive: true}); for (const [n, d] of Object.entries(pics)) writeFileSync(n.startsWith("closet/") ? IMG + n + ".webp" : OUT + n + ".webp", Buffer.from(d.split(",")[1], "base64"));
await browser.close();
