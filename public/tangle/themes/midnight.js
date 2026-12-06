// Twinkle Tangle theme: the Midnight Knot, the daily puzzle. A quiet town square under a full moon,
// rooftops and a clock tower, fireflies. Same fields as themes/spring.js (the field list is at the top of
// that file). Loaded only when the daily puzzle opens. Placeholder vector art.
(function(root){
"use strict";
var themes=root.TangleThemes=root.TangleThemes||{};
var star='<path d="M0-7L2-2 7-2 3 1 4.5 6.5 0 3.5-4.5 6.5-3 1-7-2-2-2Z"/>';
themes.midnight={
 id:"midnight",name:"Midnight Knot",
 welcome:{title:"Midnight Knot",text:"A new knot every night. Untie it before tomorrow's to keep your streak going!"},
 palette:{
  light:{"--tt-page":"#f1effb","--tt-page2":"#dfdcf4","--tt-ink":"#231d45","--tt-muted":"#58507f","--tt-panel":"#ffffff","--tt-line":"#231d451f",
   "--tt-accent":"#5a3fb0","--tt-accent-ink":"#ffffff","--tt-sky-top":"#3a3a86","--tt-sky-mid":"#6a62b4","--tt-sky-low":"#c9a9d9",
   "--tt-hill-far":"#5b5697","--tt-hill-near":"#403a78","--tt-ground":"#2f2a5c","--tt-roof":"#29234f","--tt-window":"#ffd98a","--tt-star":"#fff8d6",
   "--tt-blossom":"#ffe9a8","--tt-trunk":"#3a2f4a","--tt-hot":"#d0233f","--tt-board-edge":"#231d452e","--tt-hook":"#f1edff"},
  dark:{"--tt-page":"#0c0a1c","--tt-page2":"#16122e","--tt-ink":"#f1edff","--tt-muted":"#b6acdc","--tt-panel":"#1d1838","--tt-line":"#ffffff1f",
   "--tt-accent":"#bba6ff","--tt-accent-ink":"#1a1238","--tt-sky-top":"#04030e","--tt-sky-mid":"#15103a","--tt-sky-low":"#3a2c66",
   "--tt-hill-far":"#211b48","--tt-hill-near":"#191438","--tt-ground":"#120f2a","--tt-roof":"#0d0a20","--tt-window":"#ffcf70","--tt-star":"#fff8d6",
   "--tt-blossom":"#ffe39a","--tt-trunk":"#2a2238","--tt-hot":"#ff5b6e","--tt-board-edge":"#ffffff26","--tt-hook":"#e8e2ff"}
 },
 strand:{idle:{light:"#cfc8f0",dark:"#bdb3e6"},lit:["#fff2b3","#ffd166","#ffb3c8","#a6e3ff","#d6c4ff"],glow:"#fff8dc",width:2.4,
  gold:{light:"#ffcf6e",dark:"#f0c060"},idle2:{light:"#9fd0ff",dark:"#8fc0f0"},lit2:["#8fd3ff","#a6f0ff","#c8b6ff","#9fe7d0"]},
 knot:{color:{light:"#ff8fb0",dark:"#ff8fa8"},svg:'<path d="M0 0L-15-9Q-19 0-15 9ZM0 0L15-9Q19 0 15 9Z"/><path d="M-2 2L-7 15M2 2L7 15" style="stroke:var(--tt-bow)" stroke-width="3" stroke-linecap="round"/><circle r="4.2"/>'},
 lantern:{
  // A round moon lantern with a crescent cut-out.
  body:'<g class="lantern-art"><circle class="lantern-glow" r="22"/><path d="M0-21V-15" stroke="#2a2250" stroke-width="2"/><circle class="lantern-body" r="14" fill="currentColor"/>'+
   '<path d="M-3-8a8 8 0 1 0 9 10 6 6 0 1 1-9-10Z" fill="#ffffff80"/><path d="M-14 0H14" stroke="#00000022" stroke-width="1.4"/><rect x="-5" y="13" width="10" height="4" rx="1.5" fill="#2a2250"/></g>',
  fixed:'<g class="lantern-art"><path d="M0-36V-15" style="stroke:var(--tt-hook)" stroke-width="2.4"/><path d="M-6-37a6 6 0 1 1 12 0" fill="none" style="stroke:var(--tt-hook)" stroke-width="3" stroke-linecap="round"/><circle cy="-43" r="3.2" style="fill:var(--tt-hook)"/>'+
   '<circle class="lantern-glow" r="22"/><circle class="lantern-body" r="14" fill="currentColor"/><path d="M-3-8a8 8 0 1 0 9 10 6 6 0 1 1-9-10Z" fill="#ffffff80"/><rect x="-5" y="13" width="10" height="4" rx="1.5" fill="#2a2250"/></g>',
  colors:["#ffe39a","#ffb3c8","#a6e3ff","#d6c4ff","#ffcf9e","#b8f0dc"]
 },
 layers:[
  {id:"sky",depth:0,svg:'<rect width="360" height="480" fill="url(#ttSky)"/>'+
   '<g class="tt-stars" style="fill:var(--tt-star)"><circle cx="24" cy="30" r="1.4"/><circle cx="70" cy="74" r="1"/><circle cx="118" cy="22" r="1.6"/><circle cx="160" cy="96" r="1"/><circle cx="196" cy="44" r="1.2"/><circle cx="236" cy="120" r="1"/><circle cx="338" cy="140" r="1.4"/><circle cx="40" cy="150" r="1.1"/><circle cx="300" cy="200" r="1"/></g>'+
   '<circle cx="282" cy="74" r="40" style="fill:var(--tt-star)" opacity=".18"/><circle cx="282" cy="74" r="28" style="fill:var(--tt-star)"/><circle cx="272" cy="66" r="5" fill="#00000012"/><circle cx="292" cy="84" r="3.5" fill="#00000012"/>'},
  {id:"roofs",depth:.35,svg:'<path d="M0 360V330H34V312L52 296 70 312V330H96V318H132V340H160V300H176V270L184 254 192 270V300H208V334H246V316L268 300 290 316V336H322V322H360V480H0Z" style="fill:var(--tt-hill-far)"/>'+
   '<circle cx="184" cy="284" r="7" style="fill:var(--tt-window)"/><path d="M184 280V284H187" stroke="#29234f" stroke-width="1.4" fill="none"/>'+
   '<g style="fill:var(--tt-window)" opacity=".85"><rect x="44" y="318" width="6" height="8"/><rect x="104" y="326" width="6" height="8"/><rect x="216" y="342" width="6" height="8"/><rect x="262" y="322" width="6" height="8"/><rect x="334" y="332" width="6" height="8"/></g>'},
  {id:"square",depth:.7,svg:'<path d="M0 404Q90 392 180 400T360 396V480H0Z" style="fill:var(--tt-hill-near)"/>'+
   '<g transform="translate(40 404)"><rect x="-2" y="-46" width="4" height="46" style="fill:var(--tt-trunk)"/><circle cy="-50" r="7" style="fill:var(--tt-window)"/><circle cy="-50" r="14" style="fill:var(--tt-window)" opacity=".2"/></g>'+
   '<g transform="translate(322 400)"><rect x="-2" y="-42" width="4" height="42" style="fill:var(--tt-trunk)"/><circle cy="-46" r="6" style="fill:var(--tt-window)"/><circle cy="-46" r="13" style="fill:var(--tt-window)" opacity=".2"/></g>'},
  {id:"cobbles",depth:1,svg:'<path d="M0 444Q180 432 360 444V480H0Z" style="fill:var(--tt-ground)"/>'+
   '<g style="fill:var(--tt-hill-near)" opacity=".7"><ellipse cx="60" cy="460" rx="9" ry="3"/><ellipse cx="130" cy="466" rx="8" ry="3"/><ellipse cx="210" cy="458" rx="9" ry="3"/><ellipse cx="290" cy="466" rx="8" ry="3"/></g>'}
 ],
 obstacles:{
  fountain:'<g><ellipse rx="26" ry="9" fill="#5b6fb0"/><ellipse rx="18" ry="5" fill="#9fc7f0"/><path d="M-5 0L-3-20 0-8 3-20 5 0" fill="#c9e2ff" stroke="#7fa6d6" stroke-width="1.2"/></g>',
  tree:'<g><rect x="-3" y="2" width="6" height="16" style="fill:var(--tt-trunk)"/><circle r="18" cy="-6" fill="#2f5a4e"/><circle r="10" cx="-8" cy="-12" fill="#3a6e5f"/></g>',
  gazebo:'<g><path d="M-26 16h52M-22 16V-6M22 16V-6" stroke="#d6c4ff" stroke-width="4"/><path d="M-30-6L0-26 30-6z" style="fill:var(--tt-accent)"/></g>'
 },
 particles:{kind:"firefly",motion:"float",count:12,colors:["#fff2a8","#ffe08a","#d6ffb0"],svg:'<circle r="2.2"/><circle r="5" opacity=".25"/>'},
 win:{svg:star,colors:["#fff2b3","#ffd166","#d6c4ff","#a6e3ff"],
  confetti:{colors:["#fff2b3","#ffd166","#d6c4ff","#a6e3ff","#ffb3c8","#ffffff"],shapes:["star","star","circle","rect"],count:220}},
 // A little nightcap with a star on it.
 dogs:{
  mack:'<g><path d="M150 76Q180-10 300-6Q330 8 390-40L380 0Q350 40 362 78Z" fill="#4b3d99" stroke="#231d45" stroke-width="7" stroke-linejoin="round"/><rect x="140" y="58" width="236" height="34" rx="17" fill="#f1edff" stroke="#231d45" stroke-width="7"/>'+
   '<circle cx="394" cy="-44" r="18" fill="#ffe39a" stroke="#231d45" stroke-width="6"/><path d="M250 26l6 13 14 1-11 9 4 14-13-8-12 8 4-14-11-9 14-1z" fill="#ffe39a"/></g>',
  pooch:'<g><path d="M170 62Q196-14 300-12Q328 0 382-44L372-6Q346 30 350 62Z" fill="#4b3d99" stroke="#231d45" stroke-width="7" stroke-linejoin="round"/><rect x="158" y="46" width="206" height="32" rx="16" fill="#f1edff" stroke="#231d45" stroke-width="7"/>'+
   '<circle cx="386" cy="-48" r="17" fill="#ffe39a" stroke="#231d45" stroke-width="6"/><path d="M258 14l6 13 14 1-11 9 4 14-13-8-12 8 4-14-11-9 14-1z" fill="#ffe39a"/></g>'
 }
};
})(typeof window==="undefined"?globalThis:window);
