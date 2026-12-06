// Twinkle Tangle theme: Summer, the fair at the seaside (a sunny day in light mode, a warm night in dark). Same fields as themes/spring.js
// (the field list is at the top of that file). Placeholder vector art.
(function(root){
"use strict";
var themes=root.TangleThemes=root.TangleThemes||{};
themes.summer={
 id:"summer",name:"Summer",
 welcome:{title:"Summer!",text:"The fair moves to the seaside. Gold and blue lights shine side by side tonight."},
 palette:{
  light:{"--tt-page":"#fff8e6","--tt-page2":"#e3f4fb","--tt-ink":"#213046","--tt-muted":"#55657a","--tt-panel":"#ffffff","--tt-line":"#2130461f",
   "--tt-accent":"#b3401a","--tt-accent-ink":"#ffffff","--tt-sky-top":"#7cc4ec","--tt-sky-mid":"#b8e2f4","--tt-sky-low":"#ffe2a6",
   "--tt-hill-far":"#5aa7c9","--tt-hill-near":"#ead39a","--tt-ground":"#e2c17d","--tt-roof":"#e07a5f","--tt-window":"#fff3b0","--tt-star":"#ffffff",
   "--tt-blossom":"#ff9f80","--tt-trunk":"#8a5a3c","--tt-hot":"#d61f3c","--tt-board-edge":"#2130462e","--tt-hook":"#4a3a30"},
  dark:{"--tt-page":"#0f1d2e","--tt-page2":"#13283d","--tt-ink":"#eef6ff","--tt-muted":"#a9bdd2","--tt-panel":"#1a2d44","--tt-line":"#ffffff1f",
   "--tt-accent":"#ffb067","--tt-accent-ink":"#2a1405","--tt-sky-top":"#08162a","--tt-sky-mid":"#15365c","--tt-sky-low":"#3c4f6e",
   "--tt-hill-far":"#1b3d55","--tt-hill-near":"#4a4636","--tt-ground":"#38331f","--tt-roof":"#3a2b3a","--tt-window":"#ffd27a","--tt-star":"#fff8dc",
   "--tt-blossom":"#d9826a","--tt-trunk":"#3b2a22","--tt-hot":"#ff5b6e","--tt-board-edge":"#ffffff26","--tt-hook":"#e6eef8"}
 },
 strand:{idle:{light:"#6a5a50",dark:"#c2b5a6"},lit:["#ffd166","#ff9f80","#ffe8a3","#ffb3c6","#c6f08f"],glow:"#fff2b3",width:2.4,
  gold:{light:"#a8741c",dark:"#f0c060"},idle2:{light:"#2f6aa3",dark:"#8fc0f0"},lit2:["#8fd3ff","#a6f0ff","#c8b6ff","#9fe7d0"]},
 knot:{color:{light:"#d9483b",dark:"#ff8a7a"},svg:'<path d="M0 0L-15-9Q-19 0-15 9ZM0 0L15-9Q19 0 15 9Z"/><path d="M-2 2L-7 15M2 2L7 15" style="stroke:var(--tt-bow)" stroke-width="3" stroke-linecap="round"/><circle r="4.2"/>'},
 lantern:{
  // Striped round paper lantern with a red cap.
  body:'<g class="lantern-art"><circle class="lantern-glow" r="22"/><rect x="-7" y="-18" width="14" height="5" rx="2" fill="#a33a2a"/>'+
   '<circle class="lantern-body" r="14.5" fill="currentColor"/><path d="M-14-4H14M-13 5H13" stroke="#ffffff80" stroke-width="2.4"/><path d="M-12-11H12M-11 11H11" stroke="#0000001f" stroke-width="1.4"/>'+
   '<ellipse rx="5" ry="7" fill="#ffffff55" class="lantern-shine" transform="translate(-5 -3)"/><rect x="-7" y="13" width="14" height="4" rx="2" fill="#a33a2a"/>'+
   '<path d="M0 17v6" stroke="#a33a2a" stroke-width="2" stroke-linecap="round"/></g>',
  fixed:'<g class="lantern-art"><path d="M0-36V-18" style="stroke:var(--tt-hook)" stroke-width="2.4"/><path d="M-6-37a6 6 0 1 1 12 0" fill="none" style="stroke:var(--tt-hook)" stroke-width="3" stroke-linecap="round"/><circle cy="-43" r="3.2" style="fill:var(--tt-hook)"/>'+
   '<circle class="lantern-glow" r="22"/><rect x="-7" y="-18" width="14" height="5" rx="2" fill="#a33a2a"/><circle class="lantern-body" r="14.5" fill="currentColor"/>'+
   '<path d="M-14-4H14M-13 5H13" stroke="#ffffff80" stroke-width="2.4"/><rect x="-7" y="13" width="14" height="4" rx="2" fill="#a33a2a"/></g>',
  colors:["#ffd166","#ff9f80","#7fd1c7","#ff8fab","#9fd8ff","#c6f08f"]
 },
 layers:[
  {id:"sky",depth:0,svg:'<rect width="360" height="480" fill="url(#ttSky)"/>'+
   '<g class="tt-stars" style="fill:var(--tt-star)"><circle cx="40" cy="36" r="1.2"/><circle cx="120" cy="20" r="1"/><circle cx="196" cy="52" r="1.3"/><circle cx="260" cy="24" r="1"/><circle cx="330" cy="58" r="1.2"/></g>'+
   '<circle cx="72" cy="78" r="24" style="fill:var(--tt-window)" opacity=".9"/>'+
   '<g fill="#ffffff" opacity=".55"><ellipse cx="250" cy="96" rx="34" ry="10"/><ellipse cx="276" cy="88" rx="20" ry="9"/><ellipse cx="150" cy="130" rx="26" ry="7"/></g>'},
  {id:"sea",depth:.3,svg:'<path d="M0 336H360V480H0Z" style="fill:var(--tt-hill-far)"/>'+
   '<path d="M0 346Q30 342 60 346T120 346T180 346T240 346T300 346T360 346" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="2"/>'+
   '<g transform="translate(276 312)"><path d="M0 22H34L28 30H6Z" style="fill:var(--tt-roof)"/><path d="M16 20V-10L34 18Z" fill="#ffffff"/><path d="M14 20V-4L2 18Z" fill="#fff3d6"/></g>'+
   '<g transform="translate(40 300)"><rect x="-6" y="0" width="12" height="40" fill="#ffffff"/><path d="M-6 0L0-14 6 0Z" style="fill:var(--tt-roof)"/><rect x="-3" y="6" width="6" height="7" style="fill:var(--tt-window)"/><rect x="-6" y="16" width="12" height="5" style="fill:var(--tt-roof)"/></g>'},
  {id:"dunes",depth:.65,svg:'<path d="M0 402Q90 376 190 392T360 386V480H0Z" style="fill:var(--tt-hill-near)"/>'+
   '<g transform="translate(316 360)"><path d="M0 44V-2" style="stroke:var(--tt-trunk)" stroke-width="3"/><path d="M-30 4Q0-26 30 4Z" style="fill:var(--tt-blossom)"/><path d="M-10 4Q0-26 10 4" style="fill:var(--tt-star)" opacity=".8"/></g>'},
  {id:"sand",depth:1,svg:'<path d="M0 446Q180 430 360 446V480H0Z" style="fill:var(--tt-ground)"/>'+
   '<g style="fill:var(--tt-blossom)" opacity=".9"><path d="M64 462l5-6 5 6z"/><circle cx="140" cy="466" r="3"/><path d="M220 460q4-6 8 0z"/><circle cx="300" cy="468" r="2.5"/></g>'}
 ],
 obstacles:{
  fountain:'<g><ellipse rx="26" ry="9" fill="#7fc4e8"/><ellipse rx="18" ry="5" fill="#bfe5f7"/><path d="M-4 0V-22M4 0V-22" stroke="#d6f0fb" stroke-width="3"/></g>',
  tree:'<g><path d="M0 20Q-3 0 2-16" style="stroke:var(--tt-trunk)" stroke-width="5" fill="none"/><path d="M2-16Q-18-24-24-8M2-16Q-4-32-18-30M2-16Q20-28 26-12M2-16Q14-32 22-30" stroke="#3f9a5b" stroke-width="6" fill="none" stroke-linecap="round"/></g>',
  gazebo:'<g><path d="M-26 16h52M-22 16V-6M22 16V-6" stroke="#fff" stroke-width="4"/><path d="M-30-6L0-26 30-6z" style="fill:var(--tt-accent)"/><path d="M-30-6L-15-6 0-26Z" fill="#ffffff66"/></g>'
 },
 // Fireflies: they float and glow instead of falling.
 particles:{kind:"firefly",motion:"float",count:12,colors:["#fff3a3","#ffe066","#d8ff9a"],svg:'<circle r="2.4"/><circle r="5" opacity=".25"/>'},
 win:{svg:'<circle r="5"/>',colors:["#ffd166","#ff9f80","#7fd1c7","#ffffff"],
  confetti:{colors:["#ffd166","#ff9f80","#7fd1c7","#ff8fab","#9fd8ff","#c6f08f","#ffffff"],shapes:["rect","rect","circle","star","circle"],count:240}},
 // A straw sun hat. Drawn in each pup picture's own units (Mack 480 x 599, Pooch 480 x 587).
 dogs:{
  mack:'<g><path d="M150 50Q152-38 255-42Q358-38 362 50Z" fill="#f2d27a" stroke="#9a6a24" stroke-width="7"/><path d="M152 30Q255 14 360 30L362 50Q255 34 150 50Z" fill="#e85d4f"/>'+
   '<ellipse cx="255" cy="56" rx="182" ry="26" fill="#f6dc8c" stroke="#9a6a24" stroke-width="7"/><circle cx="340" cy="30" r="14" fill="#ffd166" stroke="#9a6a24" stroke-width="4"/></g>',
  pooch:'<g><path d="M165 42Q168-38 258-42Q348-38 352 42Z" fill="#f2d27a" stroke="#9a6a24" stroke-width="7"/><path d="M167 24Q258 8 350 24L352 42Q258 28 165 42Z" fill="#3f9fd1"/>'+
   '<ellipse cx="258" cy="48" rx="160" ry="24" fill="#f6dc8c" stroke="#9a6a24" stroke-width="7"/></g>'
 }
};
})(typeof window==="undefined"?globalThis:window);
