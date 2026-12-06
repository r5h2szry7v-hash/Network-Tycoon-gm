// Twinkle Tangle theme: Spring. A season is only a theme file plus its art; the board, rules and page
// code never change for a new world. Every theme registers one object with the same fields:
//
//   id, name                  theme id (matches the level table's `season`) and the name players see
//   welcome                   title and line for the card that opens the season (not shown for Spring)
//   palette.light / .dark     page and board colours for each colour mode (CSS custom properties)
//   strand                    idle cord colour per mode, bulb colours when lit, glow, thickness; idle2 and
//                             lit2 for the second (blue) strands of two-colour levels
//   knot                      the bow on two tied strands: colour per mode and SVG markup around 0,0
//   lantern                   SVG markup for a lantern and its "fixed" (hung on a hook) variant, drawn
//                             around 0,0 at about 15 units across; colours come from the palette
//   layers                    background painting, back to front: SVG markup on the 360 x 480 board,
//                             `depth` 0 (far) to 1 (near) for parallax
//   obstacles                 SVG markup for each obstacle kind (fountain, tree, gazebo), drawn at 0,0
//   particles                 ambient drifting bits: kind, motion ("fall" from the top, or "float" in
//                             place, like fireflies), how many, colours, SVG markup for one
//   win                       the burst shown when the lights come on: SVG markup for one piece, its
//                             colours, and the full-screen confetti (colours; shapes rect, circle, petal,
//                             star, leaf, snow; how many pieces)
//   dogs                      what Mack and Pooch wear this season: SVG markup in each pup picture's own
//                             units (Mack 480 x 599, Pooch 480 x 587, origin top left), or null
//
// The art here is clean placeholder vector art, meant to be swapped for finished art later.
(function(root){
"use strict";
var themes=root.TangleThemes=root.TangleThemes||{};
function crown(spots){
 return'<g>'+'<path d="M'+spots.map(function(p){return p.join(" ")}).join("L")+'" fill="none" stroke="#5f9a4a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'+
  spots.map(function(p,i){var c=["#ffffff","#ffc2d6","#fff1a8"][i%3];return'<g transform="translate('+p[0]+" "+p[1]+')"><circle cx="-11" r="11" fill="'+c+'"/><circle cx="11" r="11" fill="'+c+'"/><circle cy="-11" r="11" fill="'+c+'"/><circle cy="11" r="11" fill="'+c+'"/><circle r="8" fill="#f3a63b"/></g>'}).join("")+"</g>";
}
themes.spring={
 id:"spring",name:"Spring",
 welcome:{title:"Spring!",text:"Blossoms are out and the festival lights are in a knot. Let's untangle them!"},
 palette:{
  light:{"--tt-page":"#fff6ec","--tt-page2":"#fde7f0","--tt-ink":"#3b2a3f","--tt-muted":"#7a6479","--tt-panel":"#ffffff","--tt-line":"#3b2a3f1f",
   "--tt-accent":"#c23a66","--tt-accent-ink":"#ffffff","--tt-sky-top":"#b9a4e8","--tt-sky-mid":"#f2b6c9","--tt-sky-low":"#ffd9b0",
   "--tt-hill-far":"#a98fcf","--tt-hill-near":"#8fbf8a","--tt-ground":"#79ad74","--tt-roof":"#7f6aa8","--tt-window":"#ffe7a3","--tt-star":"#ffffff",
   "--tt-blossom":"#ffc2d6","--tt-trunk":"#6d4c5a","--tt-hot":"#e0263f","--tt-board-edge":"#3b2a3f2e","--tt-hook":"#5c4350"},
  dark:{"--tt-page":"#141630","--tt-page2":"#1d1840","--tt-ink":"#f6eefc","--tt-muted":"#bdb1d6","--tt-panel":"#221f45","--tt-line":"#ffffff1f",
   "--tt-accent":"#ff8fb1","--tt-accent-ink":"#26122a","--tt-sky-top":"#0d1030","--tt-sky-mid":"#271c52","--tt-sky-low":"#4a2a5e",
   "--tt-hill-far":"#2b2457","--tt-hill-near":"#1f3a35","--tt-ground":"#1b3230","--tt-roof":"#1a1838","--tt-window":"#ffd27a","--tt-star":"#fff8dc",
   "--tt-blossom":"#d98aa8","--tt-trunk":"#3b2836","--tt-hot":"#ff5b6e","--tt-board-edge":"#ffffff26","--tt-hook":"#e6d8f2"}
 },
 strand:{idle:{light:"#6f5a62",dark:"#b6a6c4"},lit:["#ffd166","#ff8fab","#8fd3ff","#b8f2a6","#d7a6ff"],glow:"#fff2b3",width:2.4,
  // Two-colour levels (Summer): a gold cord, and a blue one with cool lights.
  gold:{light:"#a8741c",dark:"#f0c060"},idle2:{light:"#3f6fa8",dark:"#8fc0f0"},lit2:["#8fd3ff","#a6f0ff","#c8b6ff","#9fe7d0"]},
 // The bow tied around two strands (Winter): its colour per mode and its art, drawn around 0,0.
 knot:{color:{light:"#e0507f",dark:"#ff8fb1"},svg:'<path d="M0 0L-15-9Q-19 0-15 9ZM0 0L15-9Q19 0 15 9Z"/><path d="M-2 2L-7 15M2 2L7 15" style="stroke:var(--tt-bow)" stroke-width="3" stroke-linecap="round"/><circle r="4.2"/>'},
 lantern:{
  // Paper lantern: cap, ribbed body, tassel. currentColor is the lantern's own colour.
  body:'<g class="lantern-art"><circle class="lantern-glow" r="22"/><rect x="-6" y="-19" width="12" height="5" rx="1.5" fill="#5c4350"/>'+
   '<ellipse class="lantern-body" rx="15" ry="14" fill="currentColor"/><path d="M-9-11Q-13 0-9 11M0-14V14M9-11Q13 0 9 11" fill="none" stroke="#00000026" stroke-width="1.6"/>'+
   '<ellipse rx="6" ry="9" fill="#ffffff55" class="lantern-shine" transform="translate(-4 -2)"/><rect x="-6" y="13" width="12" height="4" rx="1.5" fill="#5c4350"/>'+
   '<path d="M0 17v6" stroke="#5c4350" stroke-width="2" stroke-linecap="round"/></g>',
  fixed:'<g class="lantern-art"><path d="M0-36V-19" style="stroke:var(--tt-hook)" stroke-width="2.4"/><path d="M-6-37a6 6 0 1 1 12 0" fill="none" style="stroke:var(--tt-hook)" stroke-width="3" stroke-linecap="round"/><circle cy="-43" r="3.2" style="fill:var(--tt-hook)"/>'+
   '<circle class="lantern-glow" r="22"/><rect x="-6" y="-19" width="12" height="5" rx="1.5" fill="#5c4350"/><ellipse class="lantern-body" rx="15" ry="14" fill="currentColor"/>'+
   '<path d="M-9-11Q-13 0-9 11M0-14V14M9-11Q13 0 9 11" fill="none" stroke="#00000026" stroke-width="1.6"/><rect x="-6" y="13" width="12" height="4" rx="1.5" fill="#5c4350"/></g>',
  colors:["#ff9bb8","#ffc46b","#9fd8ff","#b9ec9e","#d4b2ff","#ffb08a"]
 },
 layers:[
  {id:"sky",depth:0,svg:'<rect width="360" height="480" fill="url(#ttSky)"/>'+
   '<g class="tt-stars" style="fill:var(--tt-star)"><circle cx="38" cy="40" r="1.4"/><circle cx="92" cy="22" r="1"/><circle cx="150" cy="58" r="1.2"/><circle cx="214" cy="30" r="1.5"/><circle cx="276" cy="64" r="1"/><circle cx="330" cy="26" r="1.3"/><circle cx="300" cy="110" r="1"/><circle cx="60" cy="102" r="1"/></g>'+
   '<circle cx="292" cy="70" r="20" style="fill:var(--tt-window)" opacity=".85"/>'},
  {id:"hills",depth:.35,svg:'<path d="M0 360Q60 318 130 340T260 330T360 338V480H0Z" style="fill:var(--tt-hill-far)"/>'+
   '<g style="fill:var(--tt-roof)"><path d="M24 352h40v-26l-20-16-20 16z"/><path d="M250 344h46v-30l-23-18-23 18z"/><path d="M300 350h34v-22l-17-13-17 13z"/></g>'+
   '<g style="fill:var(--tt-window)"><rect x="38" y="330" width="8" height="8" rx="1"/><rect x="266" y="322" width="8" height="8" rx="1"/><rect x="312" y="332" width="7" height="7" rx="1"/></g>'},
  {id:"garden",depth:.7,svg:'<path d="M0 410Q90 380 180 398T360 392V480H0Z" style="fill:var(--tt-hill-near)"/>'+
   '<g><path d="M30 420V384" style="stroke:var(--tt-trunk)" stroke-width="5" stroke-linecap="round"/><g style="fill:var(--tt-blossom)"><circle cx="30" cy="378" r="16"/><circle cx="16" cy="388" r="11"/><circle cx="44" cy="388" r="11"/></g></g>'+
   '<g><path d="M334 414V378" style="stroke:var(--tt-trunk)" stroke-width="5" stroke-linecap="round"/><g style="fill:var(--tt-blossom)"><circle cx="334" cy="372" r="15"/><circle cx="321" cy="382" r="10"/><circle cx="347" cy="382" r="10"/></g></g>'},
  {id:"ground",depth:1,svg:'<path d="M0 448Q180 432 360 448V480H0Z" style="fill:var(--tt-ground)"/>'+
   '<g style="fill:var(--tt-blossom)" opacity=".9"><circle cx="70" cy="458" r="3"/><circle cx="120" cy="466" r="2.5"/><circle cx="210" cy="460" r="3"/><circle cx="288" cy="468" r="2.5"/></g>'}
 ],
 obstacles:{
  fountain:'<g><ellipse rx="26" ry="9" fill="#9fc7e8"/><path d="M-4 0V-22M4 0V-22" stroke="#b9dcf5" stroke-width="3"/></g>',
  tree:'<g><path d="M0 18V0" style="stroke:var(--tt-trunk)" stroke-width="6"/><circle cy="-8" r="20" style="fill:var(--tt-blossom)"/></g>',
  gazebo:'<g><path d="M-26 16h52M-22 16V-6M22 16V-6" stroke="#fff" stroke-width="4"/><path d="M-30-6L0-26 30-6z" style="fill:var(--tt-accent)"/></g>'
 },
 particles:{kind:"blossom",motion:"fall",count:10,colors:["#ffc2d6","#ffe1ea","#ffd6a5"],svg:'<path d="M0-4C2-4 4-2 4 0S2 4 0 4-4 2-4 0-2-4 0-4Z"/>'},
 win:{svg:'<path d="M0-6C3-6 6-3 6 0S3 6 0 6-6 3-6 0-3-6 0-6Z"/>',colors:["#ff8fab","#ffd166","#ffc2d6","#ffffff"],
  confetti:{colors:["#ff8fab","#ffd166","#8fd3ff","#b8f2a6","#d7a6ff","#ffc2d6","#ffffff"],shapes:["rect","rect","petal","circle","star"],count:240}},
 // A daisy crown, drawn in each pup picture's own units (Mack 480 x 599, Pooch 480 x 587).
 dogs:{mack:crown([[140,78],[192,50],[255,40],[318,50],[372,76]]),pooch:crown([[166,62],[212,40],[258,32],[304,40],[350,62]])}
};
})(typeof window==="undefined"?globalThis:window);
