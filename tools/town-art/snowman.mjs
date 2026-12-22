/* global document -- used inside the browser page */
// The Snow day snowman (home story chapter 4), rendered in 3D: a ray-marched model lit by a warm sun, a blue sky and the
// snow around it, saved as eight see-through pictures, one for each stop cleared (a base first, a top hat last).
//   node tools/town-art/snowman.mjs            writes public/images/town/snow/snowman-1.webp to snowman-8.webp
import {createRequire} from "node:module";
import {writeFileSync} from "node:fs";
const require = createRequire(import.meta.url), {chromium} = require("playwright");
const OUT = new URL("../../public/images/town/snow/", import.meta.url).pathname, W = 480, H = 640;
const FRAG = `#version 300 es
precision highp float; out vec4 o; uniform int stage; uniform vec2 res;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sph(vec3 p,float r){return length(p)-r;}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float cyl(vec3 p,float r,float h,float k){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r-k,h-k);return min(max(d.x,d.y),0.)+length(max(d,0.))-k;}
float tor(vec3 p,vec2 t){return length(vec2(length(p.xz)-t.x,p.y))-t.y;}
vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// Materials: 1 snow, 2 coal, 3 carrot, 4 twig, 5 scarf, 6 hat, 7 gold, 8 mitten, 9 hat band.
const vec3 HEAD=vec3(0,2.66,0);
vec2 map(vec3 p){
  float bump=(noise(p*3.2)-.5)*.045+(noise(p*8.)-.5)*.01;
  float s=ell(p-vec3(0,.62,0),vec3(1.04,.9,1.0));
  s=smin(s,ell(p-vec3(0,-.12,0),vec3(1.5,.22,1.25)),.35);
  if(stage>1)s=smin(s,sph(p-vec3(0,1.78,0),.72),.1);
  if(stage>2)s=smin(s,sph(p-HEAD,.64),.08);
  vec2 r=vec2(s+bump,1.);
  if(stage>3){
    vec3 q=p-HEAD;q.x=abs(q.x);r=un(r,vec2(ell(q-vec3(.22,.13,.575),vec3(.095,.13,.06)),2.));
    for(int i=0;i<3;i++){float a=float(i)*.42;r=un(r,vec2(sph(q-normalize(vec3(sin(a)*.62,-.44+.42*(1.-cos(a)),.9))*.64,.04),2.));}
    r=un(r,vec2(ell(p-vec3(0,2.02,.68),vec3(.075,.075,.05)),2.));r=un(r,vec2(ell(p-vec3(0,1.74,.72),vec3(.075,.075,.05)),2.));r=un(r,vec2(ell(p-vec3(0,1.46,.67),vec3(.075,.075,.05)),2.));
  }
  if(stage>4){float c=cap(p,HEAD+vec3(0,-.05,.56),HEAD+vec3(.26,-.08,1.16),.12,.025);r=un(r,vec2(c+sin(length(p-HEAD)*34.)*.003,3.));}
  if(stage>5){
    vec3 a=vec3(.58,1.9,.1),b=vec3(1.3,2.34,.22);float t=cap(p,a,b,.055,.04);t=min(t,cap(p,vec3(1.08,2.2,.18),vec3(1.2,2.5,.2),.03,.02));
    vec3 a2=vec3(-.58,1.9,.1),b2=vec3(-1.26,1.62,.3);t=min(t,cap(p,a2,b2,.055,.04));r=un(r,vec2(t+(noise(p*22.)-.5)*.012,4.));
    vec3 m=p-vec3(1.4,2.46,.22);m.xy*=rot(.5);float k=smin(ell(m,vec3(.16,.21,.12)),ell(m-vec3(-.15,-.02,.02),vec3(.07,.11,.07)),.06);k=min(k,cyl(m-vec3(0,-.2,0),.125,.055,.04));
    vec3 n=p-vec3(-1.38,1.5,.32);n.xy*=rot(2.2);k=min(k,smin(ell(n,vec3(.16,.21,.12)),ell(n-vec3(.15,-.02,.02),vec3(.07,.11,.07)),.06));k=min(k,cyl(n-vec3(0,-.2,0),.125,.055,.04));r=un(r,vec2(k*.9,8.));
  }
  if(stage>6){
    vec3 q=p-vec3(0,2.13,0);q.yz*=rot(-.12);float t=tor(q*vec3(1.,.8,1.),vec2(.5,.15));
    vec3 l=p-vec3(.3,1.72,.66);l.xy*=rot(.14);l.yz*=rot(.12);t=smin(t,length(max(abs(l)-vec3(.12,.4,.02),0.))-.045,.05);
    vec3 u=p-vec3(.08,1.86,.72);u.xy*=rot(-.2);t=smin(t,length(max(abs(u)-vec3(.11,.28,.02),0.))-.045,.04);
    r=un(r,vec2(t*.85+sin(p.x*70.)*.0025,5.));
  }
  if(stage>7){
    vec3 q=p-HEAD-vec3(.06,.5,-.02);q.xy*=rot(.16);q.yz*=rot(-.08);
    float h=cyl(q,.66,.05,.045);float c=cyl(q-vec3(0,.36,0),.4+q.y*.06,.36,.07);r=un(r,vec2(smin(h,c,.07)*.9,6.));
    r=un(r,vec2(cyl(q-vec3(0,.14,0),.435,.085,.03)*.9,9.));
    vec3 g=q-vec3(.12,.15,.43);float an=atan(g.x,g.y),st=cos(an*5.)*.022;r=un(r,vec2(max(length(g.xy)-.1-st,abs(g.z)-.035)*.7,7.));
    float cs=ell(q-vec3(-.03,.73,0),vec3(.38,.085,.36))+(noise(p*8.)-.5)*.04;cs=smin(cs,ell(q-vec3(-.44,.05,.18),vec3(.2,.07,.22)),.02);r=un(r,vec2(cs*.9,1.));
  }
  return r;
}
vec3 nor(vec3 p){vec2 e=vec2(.0015,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shadow(vec3 p,vec3 l){float r=1.,t=.04;for(int i=0;i<48;i++){float d=map(p+l*t).x;r=min(r,7.*d/t);t+=clamp(d,.02,.15);if(r<.01||t>4.)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<6;i++){float h=.05*float(i);a+=(h-map(p+n*h).x)*s;s*=.8;}return clamp(1.-1.5*a,0.,1.);}
vec4 shoot(vec2 f){
  vec2 uv=(f-res*.5)/res.y;vec3 ro=vec3(.0,2.25,9.),ta=vec3(0,1.72,0),w=normalize(ta-ro),u=normalize(cross(w,vec3(0,1,0))),v=cross(u,w);
  vec3 rd=normalize(uv.x*u+uv.y*v+1.98*w);float t=5.;vec2 h;bool hit=false;for(int i=0;i<170;i++){h=map(ro+rd*t);if(h.x<.0012){hit=true;break;}t+=h.x*.85;if(t>13.)break;}
  if(!hit)return vec4(0);vec3 p=ro+rd*t,n=nor(p);if(p.y<-.3)return vec4(0);
  vec3 L=normalize(vec3(.62,.85,.7)),c;float spec=.2,gl=24.,sss=0.;
  if(h.y<1.5){c=vec3(.95,.97,1.);sss=.9;spec=.1;if(stage>3){vec3 q=p-HEAD;q.x=abs(q.x);c=mix(c,vec3(1.,.66,.68),.7*(1.-smoothstep(.05,.17,length(q-vec3(.38,-.06,.5)))));}}
  else if(h.y<2.5){c=vec3(.05,.05,.09);spec=1.6;gl=22.;}
  else if(h.y<3.5){c=vec3(1.,.43,.06);spec=.4;}
  else if(h.y<4.5){c=vec3(.42,.24,.12);}
  else if(h.y<5.5){float s=step(.5,fract((p.y<2.02?p.y*3.6:atan(p.x,p.z)*2.4)));c=mix(vec3(.86,.1,.13),vec3(1.,.93,.82),s);sss=.15;}
  else if(h.y<6.5){c=vec3(.12,.13,.24);spec=.55;gl=18.;}
  else if(h.y<7.5){c=vec3(1.,.74,.16);spec=1.1;gl=40.;}
  else if(h.y<8.5){c=vec3(.1,.55,.33);sss=.2;}
  else c=vec3(.86,.1,.13);
  float nl=dot(n,L),sh=shadow(p+n*.01,L),a=ao(p,n),dif=clamp((nl+sss*.5)/(1.+sss*.5),0.,1.)*mix(sh,1.,sss*.35),sky=.5+.5*n.y,fre=pow(clamp(1.+dot(rd,n),0.,1.),3.);
  vec3 col=c*(dif*vec3(1.12,1.02,.88)*.86+sky*vec3(.5,.64,1.)*.6*mix(a,1.,.35)+clamp(-n.y,0.,1.)*vec3(.5,.66,1.)*.5*mix(a,1.,.4));
  col+=spec*pow(max(dot(reflect(rd,n),L),0.),gl)*sh*vec3(1.,.96,.88)+fre*vec3(.6,.78,1.)*.4*a;
  if(h.y<1.5)col+=step(.985,hash(floor(p*70.)))*.12*dif;
  col=pow(clamp(col,0.,1.),vec3(.88));float edge=smoothstep(-.3,-.12,p.y);
  return vec4(col*edge,edge);
}
void main(){vec4 s=vec4(0);for(int i=0;i<3;i++)for(int j=0;j<3;j++)s+=shoot(gl_FragCoord.xy+vec2(i,j)/3.-.333);s/=9.;o=s;}`;
const browser = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), page = await browser.newPage();
const pics = await page.evaluate(([frag, W, H]) => {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("webgl2", {premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false}), pr = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}"], [g.FRAGMENT_SHADER, frag]]) { const sh = g.createShader(t); g.shaderSource(sh, s); g.compileShader(sh); if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(sh)); g.attachShader(pr, sh); }
  g.linkProgram(pr); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(g.getAttribLocation(pr, "p"), 2, g.FLOAT, false, 0, 0);
  g.uniform2f(g.getUniformLocation(pr, "res"), W, H); g.enable(g.SCISSOR_TEST);
  return [1, 2, 3, 4, 5, 6, 7, 8].map(n => { g.uniform1i(g.getUniformLocation(pr, "stage"), n); for (let y = 0; y < H; y += 40) { g.scissor(0, y, W, 40); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } const c2 = document.createElement("canvas"); c2.width = W; c2.height = H; c2.getContext("2d").drawImage(cv, 0, 0); return c2.toDataURL("image/webp", .86); });
}, [FRAG, W, H]);
pics.forEach((d, i) => writeFileSync(OUT + "snowman-" + (i + 1) + ".webp", Buffer.from(d.split(",")[1], "base64")));
await browser.close();
