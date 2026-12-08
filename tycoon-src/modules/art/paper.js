// ---------------------------------------------------------------------------------------------
// Storybook paper: the art pack's skin for the cards. Warm paper with a faint grain and a soft
// lifted shadow, ribbon tabs on card headings, Journal postcards with a stamp and a wavy edge,
// recap months as ticket stubs. One <style> added when the pack loads; until then (or if it fails)
// the cards keep their plain look. Only colors, shadows and pseudo-elements change, never sizes,
// so nothing moves when it arrives. Light and dark versions. See the art direction doc, section 15.
// ---------------------------------------------------------------------------------------------
// The grain: a tiny noise tile, drawn by the browser from an inline SVG.
const GRAIN=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .32 0 0 0 0 .12 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E")`;
// The wavy postcard edge: a row of half circles cut from the card's left side.
const WAVE='radial-gradient(circle at 0 6px,transparent 4px,#000 4.5px) 0 0/100% 12px';
// Light and dark palettes: paper, edge, shadow tint, ribbon, ribbon ink, desk, stub, choice button.
const PAL={light:['#fffaf0','#ead9b3','92,64,24','#f6dfa6','#6b4a12','#efe6d1','#f4e7cb','#fffdf7'],dark:['#24322f','#3d5049','0,0,0','#4a3a17','#ffe2a6','#16241f','#2b3b37','#2e3f3b']};
// The style sheet for one palette, scoped under html.dark-mode or html:not(.dark-mode).
function paperCss(m,[pp,ed,sh,rb,ink,desk,stub,btn]){const R=`html${m==='dark'?'.dark-mode':':not(.dark-mode)'} #route-view `,card=`0 2px 0 ${ed},0 8px 18px rgba(${sh},.${m==='dark'?3:12})`,pop=`0 2px 0 ${ed},0 14px 34px rgba(${sh},.${m==='dark'?45:28})`;return `
${R}:is(.dp-card,.jd-scene,.rv-card,.rc-panel){background-color:${pp};background-image:${GRAIN};border-color:${ed}}
${R}.dp-card{box-shadow:${card}}${R}:is(.jd-scene,.rv-card,.rc-panel){box-shadow:${pop}}
${R}.jn{background-color:${desk};background-image:${GRAIN}}${R}.jn-head{border-color:${ed}}
${R}.jn-sec>h3{position:relative;display:table;margin-left:-14px;padding:3px 14px 3px 13px;border-radius:0 9px 9px 0;background:${rb};color:${ink};box-shadow:0 2px 3px rgba(${sh},.15)}
${R}.jn-sec>h3::before{content:"";position:absolute;left:0;top:100%;border:0 solid transparent;border-width:0 5px 5px 0;border-right-color:color-mix(in srgb,${rb} 55%,#000)}
${R}.jd-choices button{background:${btn};border-color:${ed};box-shadow:0 2px 0 ${ed}}${R}.jd-choices button:not(:disabled):hover{transform:translateY(-1px);box-shadow:0 3px 0 ${ed},0 6px 12px rgba(${sh},.12)}
${R}.jd-drive{background:${stub};border-color:${ed}}
${R}.jn-cards .dp-line{position:relative;margin:10px 4px 4px 2px;padding:9px 52px 9px 16px;border:0;border-radius:4px;background:${stub};-webkit-mask:${WAVE};mask:${WAVE};box-shadow:none}
${R}.jn-cards .dp-line:nth-of-type(odd){rotate:-.8deg}${R}.jn-cards .dp-line:nth-of-type(even){rotate:.7deg}
${R}.jn-cards .dp-line::before{content:"";position:absolute;inset:4px 4px 4px 9px;border:1px dashed ${ed};border-radius:3px;pointer-events:none}
${R}.jn-cards .dp-line::after{content:"🐾";position:absolute;right:9px;top:8px;width:30px;height:34px;display:grid;place-items:center;font-size:15px;background:${rb};outline:2px dotted ${pp};outline-offset:-3px;border-radius:2px;rotate:6deg}
${R}.rc-month{position:relative;background:${stub};border-left:3px dashed ${ed};border-radius:4px 12px 12px 4px}
${R}.rc-head{color:${ink}}
`;}
// Adds the style sheet once, when the art pack installs.
export function paperArt(){if(document.getElementById('art-paper'))return;const s=document.createElement('style');s.id='art-paper';s.textContent=paperCss('light',PAL.light)+paperCss('dark',PAL.dark)+'@media (prefers-reduced-motion:reduce){#route-view .jd-choices button:hover{transform:none!important}}html[data-portfolio-motion=reduce] #route-view .jd-choices button:hover{transform:none!important}';document.head.appendChild(s);}
