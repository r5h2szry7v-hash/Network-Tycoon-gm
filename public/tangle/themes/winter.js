// Twinkle Tangle theme: Winter, a snowy festival night. Same fields as themes/spring.js (the field list
// is at the top of that file). Placeholder vector art.
(function(root){
"use strict";
var themes=root.TangleThemes=root.TangleThemes||{};
var flake='<path d="M0-6V6M-5.2-3L5.2 3M-5.2 3L5.2-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
themes.winter={
 id:"winter",name:"Winter",
 welcome:{title:"Winter!",text:"Snow on the roofs and the big festival night ahead. Don't stretch the lights too far!"},
 palette:{
  light:{"--tt-page":"#f4f8ff","--tt-page2":"#e2eafa","--tt-ink":"#1f2a44","--tt-muted":"#55658a","--tt-panel":"#ffffff","--tt-line":"#1f2a441f",
   "--tt-accent":"#2c5aad","--tt-accent-ink":"#ffffff","--tt-sky-top":"#93b4e6","--tt-sky-mid":"#c8daf4","--tt-sky-low":"#efe4f3",
   "--tt-hill-far":"#bccbe6","--tt-hill-near":"#e6eefa","--tt-ground":"#fbfdff","--tt-roof":"#5d72a0","--tt-window":"#ffe39a","--tt-star":"#ffffff",
   "--tt-blossom":"#d6e4fa","--tt-trunk":"#4a5568","--tt-hot":"#d21f3c","--tt-board-edge":"#1f2a442e","--tt-hook":"#36435f"},
  dark:{"--tt-page":"#0b1020","--tt-page2":"#121a33","--tt-ink":"#eef3ff","--tt-muted":"#aab7d6","--tt-panel":"#18213d","--tt-line":"#ffffff1f",
   "--tt-accent":"#8fb8ff","--tt-accent-ink":"#0b1430","--tt-sky-top":"#050a1a","--tt-sky-mid":"#12224a","--tt-sky-low":"#2a3a6a",
   "--tt-hill-far":"#24345c","--tt-hill-near":"#33456e","--tt-ground":"#46588a","--tt-roof":"#141a30","--tt-window":"#ffd27a","--tt-star":"#ffffff",
   "--tt-blossom":"#c8d8f0","--tt-trunk":"#2a3044","--tt-hot":"#ff5b6e","--tt-board-edge":"#ffffff26","--tt-hook":"#e6ecf8"}
 },
 strand:{idle:{light:"#4f5a72",dark:"#b8c4dc"},lit:["#fff2b3","#ffd166","#ff8fab","#8fd3ff","#c8b6ff"],glow:"#fff8dc",width:2.4,
  gold:{light:"#a8741c",dark:"#f0c060"},idle2:{light:"#2f6aa3",dark:"#8fc0f0"},lit2:["#8fd3ff","#a6f0ff","#c8b6ff","#9fe7d0"]},
 knot:{color:{light:"#c8314f",dark:"#ff8fa8"},svg:'<path d="M0 0L-15-9Q-19 0-15 9ZM0 0L15-9Q19 0 15 9Z"/><path d="M-2 2L-7 15M2 2L7 15" style="stroke:var(--tt-bow)" stroke-width="3" stroke-linecap="round"/><circle r="4.2"/>'},
 lantern:{
  // Glass lantern with a little snow cap.
  body:'<g class="lantern-art"><circle class="lantern-glow" r="22"/><path d="M-9-15H9L6-20H-6Z" fill="#3a4866"/><path d="M-10-20Q0-27 10-20" fill="#ffffff" stroke="#c9d6ee" stroke-width="1"/>'+
   '<rect class="lantern-body" x="-12" y="-15" width="24" height="28" rx="7" fill="currentColor"/><path d="M-12-5H12M-12 4H12M0-15V13" stroke="#ffffff70" stroke-width="1.6"/>'+
   '<rect x="-8" y="-11" width="5" height="18" rx="2" fill="#ffffff66" class="lantern-shine"/><path d="M-9 13H9L6 17H-6Z" fill="#3a4866"/></g>',
  fixed:'<g class="lantern-art"><path d="M0-36V-22" style="stroke:var(--tt-hook)" stroke-width="2.4"/><path d="M-6-37a6 6 0 1 1 12 0" fill="none" style="stroke:var(--tt-hook)" stroke-width="3" stroke-linecap="round"/><circle cy="-43" r="3.2" style="fill:var(--tt-hook)"/>'+
   '<circle class="lantern-glow" r="22"/><path d="M-9-15H9L6-20H-6Z" fill="#3a4866"/><rect class="lantern-body" x="-12" y="-15" width="24" height="28" rx="7" fill="currentColor"/>'+
   '<path d="M-12-5H12M-12 4H12M0-15V13" stroke="#ffffff70" stroke-width="1.6"/><path d="M-9 13H9L6 17H-6Z" fill="#3a4866"/></g>',
  colors:["#ffe39a","#ff9bb8","#9fd8ff","#c8b6ff","#ffc4a0","#a8ecd6"]
 },
 layers:[
  {id:"sky",depth:0,svg:'<rect width="360" height="480" fill="url(#ttSky)"/>'+
   '<g class="tt-stars" style="fill:var(--tt-star)"><circle cx="30" cy="40" r="1.5"/><circle cx="84" cy="18" r="1"/><circle cx="140" cy="60" r="1.2"/><circle cx="206" cy="28" r="1.6"/><circle cx="262" cy="70" r="1"/><circle cx="318" cy="22" r="1.3"/><circle cx="340" cy="96" r="1"/><circle cx="60" cy="110" r="1"/></g>'+
   '<path d="M298 52a20 20 0 1 0 22 26 16 16 0 1 1-22-26Z" style="fill:var(--tt-window)" opacity=".9"/>'},
  {id:"hills",depth:.35,svg:'<path d="M0 346Q70 312 150 334T280 322T360 330V480H0Z" style="fill:var(--tt-hill-far)"/>'+
   '<g transform="translate(232 300)"><path d="M0 40V14L24-4 48 14V40Z" style="fill:var(--tt-roof)"/><path d="M-4 16L24-8 52 16" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/><rect x="10" y="20" width="10" height="10" style="fill:var(--tt-window)"/><rect x="30" y="20" width="10" height="10" style="fill:var(--tt-window)"/><rect x="34" y="-6" width="6" height="12" style="fill:var(--tt-roof)"/></g>'},
  {id:"pines",depth:.7,svg:'<path d="M0 410Q90 386 180 400T360 394V480H0Z" style="fill:var(--tt-hill-near)"/>'+
   '<g transform="translate(30 412)"><path d="M0-56L18-22H8L22 0H-22L-8-22H-18Z" fill="#2f6b5a"/><path d="M0-56L9-39 0-42-9-39Z M-14-22L-6-26 0-22 6-26 14-22" fill="#ffffff"/><rect x="-3" y="0" width="6" height="8" style="fill:var(--tt-trunk)"/></g>'+
   '<g transform="translate(332 408)"><path d="M0-48L15-18H7L19 0H-19L-7-18H-15Z" fill="#2f6b5a"/><path d="M0-48L8-34 0-36-8-34Z" fill="#ffffff"/><rect x="-3" y="0" width="6" height="8" style="fill:var(--tt-trunk)"/></g>'},
  {id:"snow",depth:1,svg:'<path d="M0 446Q180 430 360 446V480H0Z" style="fill:var(--tt-ground)"/>'+
   '<g transform="translate(286 452)"><circle r="9" fill="#ffffff" stroke="#c9d6ee"/><circle cy="-13" r="6" fill="#ffffff" stroke="#c9d6ee"/><path d="M0-13l6 1-6 1z" fill="#f2a03c"/></g>'+
   '<g style="fill:var(--tt-blossom)"><circle cx="70" cy="462" r="2.5"/><circle cx="150" cy="468" r="2"/><circle cx="220" cy="460" r="2.5"/></g>'}
 ],
 obstacles:{
  fountain:'<g><ellipse rx="26" ry="9" fill="#cfe4f7"/><ellipse rx="18" ry="5" fill="#eef7ff"/><path d="M-5 0L-3-20 0-8 3-20 5 0" fill="#e6f3ff" stroke="#a9c8e6" stroke-width="1.2"/></g>',
  tree:'<g><path d="M0-28L17 4H7L21 18H-21L-7 4H-17Z" fill="#2f6b5a"/><path d="M0-28L9-12 0-15-9-12Z M-13 4L-5 0 0 4 5 0 13 4" fill="#ffffff"/></g>',
  gazebo:'<g><path d="M-26 16h52M-22 16V-6M22 16V-6" stroke="#fff" stroke-width="4"/><path d="M-30-6L0-26 30-6z" style="fill:var(--tt-accent)"/><path d="M-31-5Q0-30 31-5" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/></g>'
 },
 particles:{kind:"snow",motion:"fall",count:16,colors:["#ffffff","#eaf2ff","#dbe8ff"],svg:'<circle r="2.6"/>'},
 win:{svg:flake,colors:["#ffffff","#8fd3ff","#ffd166","#c8b6ff"],
  confetti:{colors:["#ffffff","#dbe8ff","#8fd3ff","#ffd166","#ff8fab","#c8b6ff","#a8ecd6"],shapes:["snow","snow","star","circle","rect"],count:240}},
 // A knitted bobble hat, in each pup picture's own units.
 dogs:{
  mack:'<g><path d="M140 78Q140-26 255-30Q370-26 370 78Z" fill="#d9415b" stroke="#7a1f2e" stroke-width="7"/><path d="M200 70V-6M255 72V-22M310 70V-6" stroke="#b8304a" stroke-width="6"/>'+
   '<rect x="126" y="56" width="258" height="40" rx="20" fill="#f4f0ea" stroke="#7a1f2e" stroke-width="7"/><circle cx="255" cy="-44" r="30" fill="#f4f0ea" stroke="#7a1f2e" stroke-width="7"/></g>',
  pooch:'<g><path d="M160 66Q160-28 258-32Q356-28 356 66Z" fill="#3f7fd1" stroke="#1f3f6e" stroke-width="7"/><path d="M210 60V-8M258 62V-24M306 60V-8" stroke="#3168b0" stroke-width="6"/>'+
   '<rect x="146" y="46" width="224" height="38" rx="19" fill="#f4f0ea" stroke="#1f3f6e" stroke-width="7"/><circle cx="258" cy="-44" r="28" fill="#f4f0ea" stroke="#1f3f6e" stroke-width="7"/></g>'
 }
};
})(typeof window==="undefined"?globalThis:window);
