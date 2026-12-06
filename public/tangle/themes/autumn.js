// Twinkle Tangle theme: Autumn, harvest evening at the farm. Same fields as themes/spring.js (the field
// list is at the top of that file). Placeholder vector art.
(function(root){
"use strict";
var themes=root.TangleThemes=root.TangleThemes||{};
var leaf='<path d="M0-7C5-6 8-2 7 3 4 2 2 4 0 8-2 4-4 2-7 3-8-2-5-6 0-7Z"/>';
themes.autumn={
 id:"autumn",name:"Autumn",
 welcome:{title:"Autumn!",text:"Harvest lanterns for the farm. Mind the fountains and trees!"},
 palette:{
  light:{"--tt-page":"#fff4e8","--tt-page2":"#fbe1cb","--tt-ink":"#3a2418","--tt-muted":"#755545","--tt-panel":"#ffffff","--tt-line":"#3a24181f",
   "--tt-accent":"#ac4316","--tt-accent-ink":"#ffffff","--tt-sky-top":"#d98e6a","--tt-sky-mid":"#f3bf8a","--tt-sky-low":"#ffe2b4",
   "--tt-hill-far":"#c08250","--tt-hill-near":"#9c7a3c","--tt-ground":"#7d6530","--tt-roof":"#8c3a26","--tt-window":"#ffe7a3","--tt-star":"#fff8e8",
   "--tt-blossom":"#e8742c","--tt-trunk":"#5a3a28","--tt-hot":"#d41f35","--tt-board-edge":"#3a24182e","--tt-hook":"#4a3020"},
  dark:{"--tt-page":"#1b120f","--tt-page2":"#26160f","--tt-ink":"#fbeee4","--tt-muted":"#d1b6a5","--tt-panel":"#2c1c16","--tt-line":"#ffffff1f",
   "--tt-accent":"#ff9a5c","--tt-accent-ink":"#2a1206","--tt-sky-top":"#140d20","--tt-sky-mid":"#3c2030","--tt-sky-low":"#6a3a28",
   "--tt-hill-far":"#3c2620","--tt-hill-near":"#33301c","--tt-ground":"#272014","--tt-roof":"#4a2018","--tt-window":"#ffc46b","--tt-star":"#fff3d6",
   "--tt-blossom":"#c9652a","--tt-trunk":"#2e1d14","--tt-hot":"#ff5b6e","--tt-board-edge":"#ffffff26","--tt-hook":"#f0dccd"}
 },
 strand:{idle:{light:"#6b5040",dark:"#c9b3a3"},lit:["#ffd166","#ff9a5c","#ffe8a3","#f6b26b","#e8c3ff"],glow:"#fff2b3",width:2.4,
  gold:{light:"#a8741c",dark:"#f0c060"},idle2:{light:"#3f6fa8",dark:"#8fc0f0"},lit2:["#8fd3ff","#a6f0ff","#c8b6ff","#9fe7d0"]},
 knot:{color:{light:"#b8432a",dark:"#ff9a7a"},svg:'<path d="M0 0L-15-9Q-19 0-15 9ZM0 0L15-9Q19 0 15 9Z"/><path d="M-2 2L-7 15M2 2L7 15" style="stroke:var(--tt-bow)" stroke-width="3" stroke-linecap="round"/><circle r="4.2"/>'},
 lantern:{
  // Pumpkin lantern: wide ribs, a curly stem.
  body:'<g class="lantern-art"><circle class="lantern-glow" r="22"/><path d="M0-14Q1-20 5-21" fill="none" stroke="#5a7a2a" stroke-width="3" stroke-linecap="round"/>'+
   '<ellipse class="lantern-body" rx="16" ry="13" fill="currentColor"/><path d="M-6-12Q-11 0-6 12M6-12Q11 0 6 12M0-13V13" fill="none" stroke="#0000002e" stroke-width="1.8"/>'+
   '<ellipse rx="5" ry="7" fill="#ffffff44" class="lantern-shine" transform="translate(-8 -2)"/><path d="M0 13v7" stroke="#5a3a28" stroke-width="2" stroke-linecap="round"/></g>',
  fixed:'<g class="lantern-art"><path d="M0-36V-15" style="stroke:var(--tt-hook)" stroke-width="2.4"/><path d="M-6-37a6 6 0 1 1 12 0" fill="none" style="stroke:var(--tt-hook)" stroke-width="3" stroke-linecap="round"/><circle cy="-43" r="3.2" style="fill:var(--tt-hook)"/>'+
   '<circle class="lantern-glow" r="22"/><ellipse class="lantern-body" rx="16" ry="13" fill="currentColor"/><path d="M-6-12Q-11 0-6 12M6-12Q11 0 6 12M0-13V13" fill="none" stroke="#0000002e" stroke-width="1.8"/></g>',
  colors:["#ff9a3c","#ffc46b","#e8742c","#f2d05a","#d98a5f","#c7a2e8"]
 },
 layers:[
  {id:"sky",depth:0,svg:'<rect width="360" height="480" fill="url(#ttSky)"/>'+
   '<g class="tt-stars" style="fill:var(--tt-star)"><circle cx="34" cy="30" r="1.2"/><circle cx="110" cy="54" r="1"/><circle cx="180" cy="22" r="1.4"/><circle cx="250" cy="48" r="1"/><circle cx="330" cy="30" r="1.2"/></g>'+
   '<circle cx="286" cy="86" r="30" style="fill:var(--tt-window)" opacity=".85"/><circle cx="296" cy="80" r="6" fill="#00000010"/>'},
  {id:"fields",depth:.35,svg:'<path d="M0 352Q80 326 170 344T360 336V480H0Z" style="fill:var(--tt-hill-far)"/>'+
   '<g transform="translate(250 300)"><path d="M0 50V14L26-6 52 14V50Z" style="fill:var(--tt-roof)"/><path d="M-4 16L26-10 56 16" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="3"/><rect x="18" y="26" width="16" height="24" style="fill:var(--tt-window)"/></g>'+
   '<g transform="translate(46 318)" style="fill:var(--tt-trunk)"><rect x="-2" y="0" width="4" height="30"/><path d="M-14 10H14V14H-14Z"/><circle cy="-4" r="7" style="fill:var(--tt-blossom)"/></g>'},
  {id:"orchard",depth:.7,svg:'<path d="M0 408Q90 384 180 400T360 394V480H0Z" style="fill:var(--tt-hill-near)"/>'+
   '<g><path d="M28 420V384" style="stroke:var(--tt-trunk)" stroke-width="5" stroke-linecap="round"/><g style="fill:var(--tt-blossom)"><circle cx="28" cy="376" r="17"/><circle cx="14" cy="388" r="11"/><circle cx="42" cy="388" r="11"/></g></g>'+
   '<g><path d="M334 414V380" style="stroke:var(--tt-trunk)" stroke-width="5" stroke-linecap="round"/><g fill="#d9a33c"><circle cx="334" cy="372" r="15"/><circle cx="321" cy="383" r="10"/><circle cx="347" cy="383" r="10"/></g></g>'},
  {id:"ground",depth:1,svg:'<path d="M0 448Q180 432 360 448V480H0Z" style="fill:var(--tt-ground)"/>'+
   '<g transform="translate(110 458)"><ellipse rx="11" ry="8" fill="#e8742c"/><path d="M0-8V-12" stroke="#5a7a2a" stroke-width="3"/></g><g transform="translate(250 462)"><ellipse rx="8" ry="6" fill="#f2a03c"/></g>'+
   '<g style="fill:var(--tt-blossom)" opacity=".85"><circle cx="60" cy="466" r="2.5"/><circle cx="190" cy="468" r="3"/><circle cx="310" cy="466" r="2.5"/></g>'}
 ],
 obstacles:{
  fountain:'<g><ellipse rx="26" ry="9" fill="#8fb6d0"/><ellipse rx="18" ry="5" fill="#b9d6e8"/><path d="M-4 0V-20M4 0V-20" stroke="#c9e2f0" stroke-width="3"/><path d="M-20 0l6-4 4 4z" fill="#e8742c"/></g>',
  tree:'<g><path d="M0 18V0" style="stroke:var(--tt-trunk)" stroke-width="6"/><circle cy="-8" r="20" fill="#e8742c"/><circle cx="-8" cy="-14" r="8" fill="#f2a03c"/><circle cx="9" cy="-4" r="7" fill="#c9502a"/></g>',
  gazebo:'<g><path d="M-26 16h52M-22 16V-6M22 16V-6" stroke="#fff4e0" stroke-width="4"/><path d="M-30-6L0-26 30-6z" style="fill:var(--tt-roof)"/></g>'
 },
 particles:{kind:"leaf",motion:"fall",count:11,colors:["#e8742c","#f2a03c","#c9502a","#d9a33c"],svg:leaf},
 win:{svg:leaf,colors:["#e8742c","#f2a03c","#ffd166","#ffffff"],
  confetti:{colors:["#e8742c","#f2a03c","#c9502a","#ffd166","#d9a33c","#ffe8c4","#ffffff"],shapes:["leaf","leaf","rect","circle","star"],count:240}},
 // A maple leaf tucked by one ear, in each pup picture's own units.
 dogs:{
  mack:'<g transform="translate(78 98) rotate(-24) scale(4.6)"><path d="M0-9L2-4 6-6 5-1 9 0 4 3 5 7 0 5-5 7-4 3-9 0-5-1-6-6-2-4Z" fill="#e8742c" stroke="#8a3a16" stroke-width=".9" stroke-linejoin="round"/><path d="M0 5V11" stroke="#8a3a16" stroke-width="1.2"/></g>',
  pooch:'<g transform="translate(96 108) rotate(-18) scale(4.4)"><path d="M0-9L2-4 6-6 5-1 9 0 4 3 5 7 0 5-5 7-4 3-9 0-5-1-6-6-2-4Z" fill="#d9a33c" stroke="#7a4a16" stroke-width=".9" stroke-linejoin="round"/><path d="M0 5V11" stroke="#7a4a16" stroke-width="1.2"/></g>'
 }
};
})(typeof window==="undefined"?globalThis:window);
