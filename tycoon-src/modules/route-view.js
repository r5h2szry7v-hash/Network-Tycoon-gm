
// ---------------------------------------------------------------------------------------------
// Route View (prototype): the month is a drive through town. The truck rolls past your
// neighborhoods while the weeks tick, small choices wait in a tray (each has a safe default
// that Mack applies at month's end), big yearly choices are forks in the road, and sparkles
// along the roadside are tools for the tool chest. The engine and saves are unchanged.
const RV_SEG=220,RV_LOT_GAP=175,RV_PREF_KEY='network-tycoon-route-view-v1';
const rvSpeeds={relaxed:{label:'1×',ms:3200},quick:{label:'2×',ms:1500}};
const rvSeasonGround={spring:'#cfe6b4',summer:'#b9dc98',autumn:'#ead2a0',winter:'#e6edf1'};
const rvSeasonTree={spring:['#7fbf6a','#f4b6c8'],summer:['#4f9a4a','#6bb35a'],autumn:['#d9822b','#c9572e'],winter:['#9fb6a8','#ffffff']};
const rvFindKinds=[
 {id:'wrench',icon:'🔧',name:'Construction Wrench',grant:s=>{s.shop.wrenches=(s.shop.wrenches??0)+1;},line:'Speeds up a build. Added to your tool chest.'},
 {id:'marketing',icon:'📣',name:'Marketing Boost',grant:s=>{s.shop.marketingMonths=(s.shop.marketingMonths??0)+1;},line:'One month of extra sign-ups. Added to your tool chest.'},
 {id:'repair',icon:'🧰',name:'Repair Kit',grant:s=>{s.shop.repairKits=(s.shop.repairKits??0)+1;},line:'Makes a repair cheaper. Added to your tool chest.'},
 {id:'wrench',icon:'🔧',name:'Construction Wrench',grant:s=>{s.shop.wrenches=(s.shop.wrenches??0)+1;},line:'Speeds up a build. Added to your tool chest.'},
 {id:'cash',icon:'💵',name:'Lost Wallet Reward',grant:s=>{s.cash=Math.round((s.cash+1000)*100)/100;s.challengeProceedsPending=(s.challengeProceedsPending??0)+1000;},line:'You returned a lost wallet. The owner sent $1,000 as thanks.'},
];
let rvCardOpener=null,rvStill=false,rvActive=false,rvRoot=null,rvCanvas=null,rvCtx=null,rvFrame=0,rvLast=0,rvDist=0,rvPaused=false,rvSpeed='relaxed',rvW=0,rvH=0,rvDpr=1;
let rvLots=new Map(),rvSpot=[],rvFloaters=[],rvFork=null,rvTraySeen=new Map(),rvRibbonTimer=null,rvHintShown=false,rvLastGlintWy=-1e9,rvWeekAnchor=0;
try{const p=JSON.parse(localStorage.getItem(RV_PREF_KEY)||'{}');if(rvSpeeds[p.speed])rvSpeed=p.speed;rvHintShown=!!p.hintSeen;}catch{}
// Analytics: road and Depot events go through the game's sendProgress (adds scenario, mode, stage, month).
function ntEvent(name,extra={}){try{if(game)sendProgress(name,game,extra);}catch{}}
let dpEnteredAt=0;
// Pacing: before the first neighborhood comes online, with crews building and nothing waiting, the
// weeks cruise at a faster pace so a new town reaches opening day in about half a minute.
const RV_CRUISE=0.4;
function rvCruising(){if(!game||game.bankrupt||rvFork)return false;if(game.districts.some(d=>d.status==='active'||d.status==='upgrading'))return false;if(!game.districts.some(d=>d.status==='building'))return false;return !rvTrayItems().some(x=>x.kind!=='story');}
function rvWeekMs(){return rvSpeeds[rvSpeed].ms*(rvCruising()?RV_CRUISE:1);}
function rvSavePref(){try{const p=JSON.parse(localStorage.getItem(RV_PREF_KEY)||'{}')||{};p.speed=rvSpeed;p.hintSeen=rvHintShown;localStorage.setItem(RV_PREF_KEY,JSON.stringify(p));}catch{}}
function rvHash(n){let h=2166136261^(n>>>0);h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return ((h^(h>>>16))>>>0)/4294967296;}
function rvStyle(){
 if($('route-view-style'))return;const st=document.createElement('style');st.id='route-view-style';st.textContent=`
body.route-active{overflow:hidden}body.nt-shell-on #game{display:none!important}body.nt-shell-on .season-arrival{top:calc(env(safe-area-inset-top) + 74px)}
#route-view{position:fixed;inset:0;z-index:35;background:#17323f;color:#173143;font-family:system-ui,-apple-system,sans-serif}
#route-view .rv-frame{position:relative;max-width:520px;height:100%;margin:0 auto;display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:#cfe6b4}
.rv-top{padding:calc(env(safe-area-inset-top) + 8px) 10px 8px;background:#173143;color:#fff;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center}
.rv-depot{border:1px solid #57717e;border-radius:10px;background:#285061;color:#fff;font:800 12px system-ui;padding:8px 10px;cursor:pointer;min-height:44px;white-space:nowrap}
.rv-date{text-align:center;font:800 13px system-ui;letter-spacing:.02em}.rv-date small{display:block;font:600 11px system-ui;color:#a9c7cf;letter-spacing:0;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rv-stats{text-align:right;font:800 13px system-ui;line-height:1.25}.rv-stats small{display:block;font:600 11px system-ui;color:#a9c7cf;white-space:nowrap}
.rv-scene{position:relative;overflow:hidden;touch-action:manipulation}.rv-scene canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.rv-ribbon{position:absolute;left:50%;top:10px;transform:translateX(-50%);max-width:calc(100% - 24px);background:#fff;border:2px solid #86d4b2;border-radius:14px;padding:7px 13px;font:800 13px system-ui;color:#145a4c;box-shadow:0 8px 20px #12322b33;pointer-events:none;transition:opacity .35s;text-align:center}
.rv-ribbon.hide{opacity:0}
.rv-fork{position:absolute;inset:0;pointer-events:none}
.rv-fork-head{position:absolute;left:10px;right:10px;top:10px;background:#fffdf6;border:2px solid #f0c674;border-radius:14px;padding:8px 12px;box-shadow:0 8px 20px #12322b33;text-align:center;pointer-events:auto}
.rv-fork-head strong{display:block;font:800 14px system-ui;color:#5a3d00}.rv-fork-head small{display:block;font:600 11.5px system-ui;color:#5f5e5a;margin-top:2px}
.rv-road-sign{position:absolute;pointer-events:auto;display:grid;justify-items:center;gap:2px;padding:8px 6px 9px;border:2px solid #6b5640;border-radius:12px;background:#fff8e6;color:#173143;cursor:pointer;box-shadow:0 6px 0 #6b5640,0 12px 20px #12322b40;text-align:center;animation:rv-sign-in .5s cubic-bezier(.2,1.4,.4,1) both}
.rv-road-sign:nth-of-type(2){animation-delay:.08s}.rv-road-sign:nth-of-type(3){animation-delay:.16s}
.rv-road-sign span{font-size:24px;line-height:1}.rv-road-sign strong{font:800 12.5px system-ui}.rv-road-sign small{font:600 9.5px/1.25 system-ui;color:#5f5e5a}
.rv-road-sign:active{transform:translateY(3px);box-shadow:0 3px 0 #6b5640}
@keyframes rv-sign-in{from{transform:translateY(-18px) scale(.9);opacity:0}}
.rv-fork-skip{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);pointer-events:auto;border:0;border-radius:10px;background:#ffffffd9;color:#173143;font:700 12px system-ui;padding:8px 12px;cursor:pointer}
.rv-hint{position:absolute;left:12px;right:12px;bottom:12px;background:#fff;border-radius:16px;padding:14px 14px 12px;box-shadow:0 14px 30px #12322b4d;font:600 13px/1.45 system-ui;color:#173143}
.rv-hint h3{margin:0 0 6px;font:800 15px system-ui}.rv-hint ul{margin:0 0 10px;padding-left:18px}.rv-hint button{width:100%;border:0;border-radius:10px;background:#13805e;color:#fff;font:800 14px system-ui;padding:10px;cursor:pointer}
.rv-bottom{background:#fffdf6;border-top:1px solid #e8dfc6;padding:8px 10px calc(env(safe-area-inset-bottom) + 8px)}
.rv-tray{display:flex;gap:6px;overflow-x:auto;min-height:44px;align-items:center;scrollbar-width:none}.rv-tray::-webkit-scrollbar{display:none}
.rv-tray-empty{font:600 12px system-ui;color:#6b6a64;padding:0 4px}
.rv-chip{flex:0 0 auto;display:grid;grid-template-columns:auto auto;gap:0 6px;align-items:center;border:1px solid #d8cfb5;border-radius:12px;background:#fff;padding:6px 10px;cursor:pointer;color:#173143;text-align:left;max-width:250px}
.rv-chip span{grid-row:span 2;font-size:18px}.rv-chip strong{font:800 12px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-chip small{font:600 10.5px system-ui;color:#854f0b;white-space:nowrap}
.rv-chip.new{animation:rv-chip-in .45s cubic-bezier(.2,1.4,.4,1) both}@keyframes rv-chip-in{from{transform:translateY(14px);opacity:0}}
.rv-controls{display:grid;grid-template-columns:auto auto 1fr;gap:8px;align-items:center;margin-top:8px}
.rv-controls button{border:1px solid #cfc6aa;border-radius:10px;background:#fff;color:#173143;font:800 13px system-ui;padding:8px 12px;cursor:pointer;min-width:44px;min-height:44px}
.rv-chest{justify-self:end;font:800 12px system-ui;color:#173143}
.rv-frame[data-screen="road"] .dp-screen,.rv-frame[data-screen="road"] .dp-only,.rv-frame[data-screen="road"] .dp-home,.rv-frame[data-screen="depot"] .rv-scene,.rv-frame[data-screen="depot"] .rv-road-only,.rv-frame[data-screen="depot"] [data-rv-depot]{display:none!important}
#route-view .rv-frame[data-screen="depot"]{background:#f4f1e8}
.dp-home-menu{position:absolute;z-index:6;left:10px;top:calc(env(safe-area-inset-top) + 58px);display:grid;gap:2px;min-width:170px;padding:6px;border-radius:12px;background:#fff;box-shadow:0 12px 28px #102b3a40}
.dp-home-menu.hidden{display:none}.dp-home-menu a,.dp-home-menu button{display:block;text-align:left;padding:10px;border:0;border-radius:8px;background:none;color:#173143;text-decoration:none;font:800 13px system-ui;cursor:pointer}.dp-home-menu a:hover,.dp-home-menu button:hover{background:#edf7f3}
.dp-screen{position:relative;overflow:hidden;min-height:0}
.dp-main{height:100%;overflow-y:auto;isolation:isolate;position:relative;z-index:0;padding:10px 10px 16px;-webkit-overflow-scrolling:touch}
.dp-paused{margin:0 0 8px;font:700 12px system-ui;color:#5f5e5a;text-align:center}
.dp-story:empty{display:none}.dp-story .story-campaign-card{margin:0 0 10px}
.dp-map .map-card{margin:0;padding:8px;border-radius:16px;box-shadow:0 1px 0 #e0d8c2;background:#fff;min-height:0}
.dp-map .map-card>.section-title,.dp-map .map-footer,.dp-map .mobile-map-tools,.dp-map .map-help,.dp-map #headquarters-showcase,.dp-map .nt-map-companion-helper{display:none!important}
.dp-map .map-layer-toolbar{margin:0 0 6px!important;padding:0!important;min-height:0!important}.dp-map .district-map-pages{margin:0 0 6px!important}
.dp-map .map-stage{height:min(44vh,360px)!important;min-height:240px;border-radius:12px;overflow:hidden}
.dp-map #city-map{width:100%;height:100%}
.dp-map-tip{margin:6px 0 12px;font:600 12px system-ui;color:#5f5e5a;text-align:center}
.dp-rooms{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.dp-room{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;gap:2px 10px;align-items:center;text-align:left;min-height:72px;padding:10px 12px;border:1px solid #e0d8c2;border-radius:14px;background:#fff;color:#173143;cursor:pointer}
.dp-room span{grid-row:span 2;font-size:26px}.dp-room strong{font:800 14px system-ui}.dp-room small{font:600 11px/1.3 system-ui;color:#5f5e5a;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dp-room:active,.dp-tile:active,.dp-row:active{transform:scale(.98)}
.dp-sheet{position:absolute;inset:0;z-index:4;overflow-y:auto;background:#f4f1e8;padding:0 10px 16px;animation:dp-in .22s ease-out both}
.dp-sheet.hidden{display:none}.dp-sheet-district{top:12%;border-radius:18px 18px 0 0;box-shadow:0 -10px 30px #12322b40;background:#fffdf6}
@keyframes dp-in{from{transform:translateY(24px);opacity:0}}
.dp-sheet-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:10px;padding:10px 0 8px;background:inherit}
.dp-sheet-head h2{margin:0;font:800 17px system-ui;color:#173143}
.dp-back{border:1px solid #cfc6aa;border-radius:10px;background:#fff;color:#173143;font:800 12px system-ui;padding:8px 10px;cursor:pointer;min-height:44px}
.dp-room-lead{margin:0 0 10px;font:600 13px/1.45 system-ui;color:#3d4a52}
.dp-list{display:grid;gap:6px;margin-bottom:10px}
.dp-row{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;text-align:left;padding:10px 12px;border:1px solid #e0d8c2;border-radius:12px;background:#fff;color:#173143;cursor:pointer;min-height:52px}
.dp-row strong{display:block;font:800 13.5px system-ui}.dp-row small{display:block;font:600 11.5px system-ui;color:#5f5e5a}.dp-row b{font-size:20px;color:#888780}
.dp-dot{width:12px;height:12px;border-radius:50%}.dp-on{background:#13805e}.dp-open{background:#b4b2a9}.dp-work{background:#ef9f27}.dp-bad{background:#e24b4a}
.dp-badge{display:inline-block;padding:2px 8px;border-radius:8px;color:#fff;font:800 11px system-ui;vertical-align:1px}.dp-badge.dp-open{color:#173143}
.dp-tiles{display:grid;gap:8px}
.dp-tile{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center;text-align:left;width:100%;padding:12px;border:1px solid #e0d8c2;border-radius:14px;background:#fff;color:#173143;cursor:pointer;min-height:60px;margin-bottom:8px}
.dp-tiles .dp-tile{margin:0}.dp-tile span{grid-row:span 2;font-size:24px}.dp-tile strong{font:800 14px system-ui}.dp-tile small{font:600 11.5px/1.35 system-ui;color:#5f5e5a}
.dp-tile.off{opacity:.62}.dp-tile:disabled{opacity:.55}
.dp-prices{cursor:default}.dp-seg{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:8px;padding:3px;border-radius:12px;background:#f1ece0}
.dp-seg button{border:0;border-radius:9px;background:none;padding:9px 4px;font:800 12.5px system-ui;color:#173143;cursor:pointer;min-height:44px}.dp-seg button.on{background:#145a4c;color:#fff}
.dp-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 10px}.dp-stats div{padding:8px 6px;border-radius:10px;background:#f1ece0;text-align:center}.dp-stats small{display:block;font:700 10px system-ui;color:#5f5e5a}.dp-stats strong{font:800 15px system-ui;color:#173143}
.dp-note{margin:0 0 10px;font:600 12.5px/1.45 system-ui;color:#3d4a52}
.dp-h{margin:4px 0 6px;font:800 13px system-ui;color:#173143}
.dp-techs{display:grid;gap:6px;margin-bottom:10px}
.dp-tech{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;text-align:left;padding:10px;border:2px solid #e0d8c2;border-radius:12px;background:#fff;color:#173143;cursor:pointer}
.dp-tech.on{border-color:#13805e;background:#e3f6ee;box-shadow:inset 0 0 0 2px #13805e}.dp-tech.on b::before{content:'✓ ';color:#13805e}.dp-tech:active{transform:scale(.98)}html.dark-mode .dp-tech.on{background:#164a3b;border-color:#5fd3a6;box-shadow:inset 0 0 0 2px #5fd3a6}html.dark-mode .dp-tech.on b::before{color:#5fd3a6}html.dark-mode .dp-tech small{color:#b9c9cf}.dp-tech strong{display:block;font:800 13px system-ui}.dp-tech small{font:600 11px system-ui;color:#5f5e5a}.dp-tech b{font:800 13px system-ui}
.dp-acts{display:grid;gap:8px}
.dp-act{width:100%;min-height:46px;border:1px solid #cfc6aa;border-radius:12px;background:#fff;color:#173143;font:800 14px system-ui;cursor:pointer;padding:10px}
.dp-act.primary{background:#13805e;border-color:#13805e;color:#fff}.dp-act:disabled{opacity:.5}
.dp-drive{width:100%;min-height:50px;margin-top:8px;border:0;border-radius:14px;background:#13805e;color:#fff;font:800 16px system-ui;cursor:pointer;box-shadow:0 4px 0 #0b5a45}
.dp-drive:active{transform:translateY(2px);box-shadow:0 2px 0 #0b5a45}
html.dark-mode .rv-frame[data-screen="depot"],html.dark-mode .dp-sheet{background:#15232b}html.dark-mode .dp-room,html.dark-mode .dp-tile,html.dark-mode .dp-row,html.dark-mode .dp-tech,html.dark-mode .dp-act,html.dark-mode .dp-back,html.dark-mode .dp-sheet-district{background:#1f3039;color:#eef4f5;border-color:#34505c}html.dark-mode .dp-room small,html.dark-mode .dp-tile small,html.dark-mode .dp-row small,html.dark-mode .dp-room-lead,html.dark-mode .dp-note,html.dark-mode .dp-paused,html.dark-mode .dp-map-tip{color:#b9c9cf}html.dark-mode .dp-sheet-head h2{color:#eef4f5}html.dark-mode .dp-stats div,html.dark-mode .dp-seg{background:#263a44}html.dark-mode .dp-stats strong,html.dark-mode .dp-seg button{color:#eef4f5}
html.dark-mode #route-view .rv-frame[data-screen="depot"]{background:#15232b}html.dark-mode .dp-kv{color:#b9c9cf;border-color:#2c3f49}html.dark-mode .dp-kv.total{border-color:#3a515c}html.dark-mode .dp-kv.total span{color:#eef4f5}html.dark-mode .dp-kv.good strong{color:#5fd3a6}html.dark-mode .dp-kv.bad strong{color:#ff9a8f}html.dark-mode .dp-plan strong{color:#9fb2b9}html.dark-mode .rv-tray-empty{color:#a6a49c}html.dark-mode .dp-offer b{color:#5fd3a6}
/* Contrast: legacy desks in dark mode keep their light card backgrounds; give them dark cards. */html.dark-mode body.nt-shell-on :is(.insight-tiles>div,.insight-drivers>div,.inventory-list>div,.insight-lead,.region-facts>span,.cabinet-category,.region-personality,.acquisition-overview,.hall-empty,.district-opportunity-section span,.network-care-all-clear,#legacy-cabinet-link){background:#203640!important;background-image:none!important;border-color:#34505c!important;color:#eef4f5!important}html.dark-mode body.nt-shell-on :is(.cabinet-trophy.locked,span.locked){background:#24363f!important;border-color:#34505c!important;color:#b9c9cf!important}html.dark-mode body.nt-shell-on .insight-lead strong{color:#eef4f5}html.dark-mode body.nt-shell-on .rival-intel-card em{color:#ff9a8f}html.dark-mode body.nt-shell-on :is(.rival-guidance,.rival-region-summary,.rival-region-card b,.staffing-lock,.inventory-empty){color:#b9c9cf}html.dark-mode body.nt-shell-on .reputation-readout b{color:#f0c674}html.dark-mode body.nt-shell-on :is(.rival-guidance,.staffing-lock,.inventory-empty,.cabinet-category-head b){background:#24363f!important;background-image:none!important;border-color:#34505c!important}html.dark-mode body.nt-shell-on :is(.cabinet-trophy.earned,.cabinet-trophy.earned *){color:#3a2600!important}html.dark-mode body.nt-shell-on .cabinet-category-head b{color:#5fd3a6}html.dark-mode body.nt-shell-on :is(.primary-button,button.primary){background:#0a7166!important;border-color:#0a7166!important}/* both modes */body.nt-shell-on .rival-war-banner{background:linear-gradient(120deg,#52252b,#7e322e 62%,#8a3f1f)}body.nt-shell-on .shop-action{background:#0b7a6d}.dp-badge.dp-work{color:#3a2600}.dp-bad{background:#c63a3a}
/* Contrast: legacy desk text in light mode, darkened to 4.5:1 on its own background (generated by contrast_sweep.py). */html:not(.dark-mode) body.nt-shell-on #modal .choice-graphic span{color:#975c28}html:not(.dark-mode) body.nt-shell-on #modal .available-capital-label span{color:#576e65}html:not(.dark-mode) body.nt-shell-on #modal .available-capital-label small{color:#626f6c}html:not(.dark-mode) body.nt-shell-on #modal strong.negative{color:#b75044}html:not(.dark-mode) body.nt-shell-on #modal .rival-intel-card.rival-villain.rival-villain-value small{color:#5e6e7a}html:not(.dark-mode) body.nt-shell-on #modal .rival-intel-card.rival-villain.rival-villain-fiber small{color:#5e6e7a}html:not(.dark-mode) body.nt-shell-on #modal .rival-region-copy small{color:#647570}html:not(.dark-mode) body.nt-shell-on #modal .insight-lead p{color:#576c71}html:not(.dark-mode) body.nt-shell-on #modal .insight-tiles small{color:#57726f}html:not(.dark-mode) body.nt-shell-on #modal .insight-drivers span{color:#59726e}html:not(.dark-mode) body.nt-shell-on #modal p.insight-note{color:#65767b!important}html:not(.dark-mode) body.nt-shell-on #modal .network-care-all-clear small{color:#5a736f}html:not(.dark-mode) body.nt-shell-on #modal .acquisition-overview span.eyebrow{color:#0c776d}html:not(.dark-mode) body.nt-shell-on #modal .acquisition-overview p{color:#5c7378}html:not(.dark-mode) body.nt-shell-on #modal .region-personality p{color:#576c71}html:not(.dark-mode) body.nt-shell-on #modal .region-facts small{color:#5c726d}html:not(.dark-mode) body.nt-shell-on #modal div.inventory-empty{color:#5c756c}html:not(.dark-mode) body.nt-shell-on #modal .shop-detail p{color:#4b635e}html:not(.dark-mode) body.nt-shell-on #modal .inventory-list small{color:#5e7069}html:not(.dark-mode) body.nt-shell-on #modal .cabinet-summary p{color:#596f5d}html:not(.dark-mode) body.nt-shell-on #modal #legacy-cabinet-link small{color:#54766f}html:not(.dark-mode) body.nt-shell-on #modal .cabinet-category-head small{color:#5e7169}html:not(.dark-mode) body.nt-shell-on #modal .cabinet-category-head b{color:#487564}html:not(.dark-mode) body.nt-shell-on #modal .cabinet-trophy.locked strong{color:#5e6a65}html:not(.dark-mode) body.nt-shell-on #modal .cabinet-progress-title span{color:#5c746d}html:not(.dark-mode) body.nt-shell-on #modal .reputation-readout small{color:#7d6c49}html:not(.dark-mode) body.nt-shell-on #modal .hall-section-heading small{color:#647880}html:not(.dark-mode) body.nt-shell-on #modal .hall-empty p{color:#617177}html:not(.dark-mode) body.nt-shell-on #modal .legacy-track-badges span.locked{color:#656a6f}html:not(.dark-mode) body.nt-shell-on #modal .legacy-hq-option small{color:#64727c}html:not(.dark-mode) body.nt-shell-on #modal .legacy-hq-option span{color:#277d6b}html:not(.dark-mode) body.nt-shell-on #modal .challenge-card small{color:#187b67}html:not(.dark-mode) body.nt-shell-on #modal .dark-mode-pref small{color:#637570}html:not(.dark-mode) body.nt-shell-on #modal .rival-region-gauge b{color:#5e7570}html:not(.dark-mode) body.nt-shell-on #modal p.rival-guidance{color:#576c71}html:not(.dark-mode) body.nt-shell-on #modal .rival-guidance strong{color:#576c71}html:not(.dark-mode) body.nt-shell-on #modal .rival-alert-race{background:#2f4f8f!important;border-color:#2f4f8f!important;color:#fff!important}
.rv-frame{position:relative}.rv-letter{position:absolute;left:10px;right:10px;bottom:96px;z-index:6;background:#fffaf0;border:2px solid #e8d9b5}.rv-letter .rv-card-head{display:flex;align-items:center;gap:10px}.rv-letter-from{font-size:30px;line-height:1}.rv-letter .rv-card-head strong{display:block}.rv-letter .rv-card-head small{display:block;font:600 12px system-ui;color:#6b5a3a}.rv-letter-text{font:500 15px/1.55 Georgia,'Times New Roman',serif;color:#3a2f1c;margin:10px 2px 12px;quotes:'“' '”'}.rv-letter-text::before{content:open-quote}.rv-letter-text::after{content:close-quote}.rv-card-who{font:700 12.5px system-ui;color:#6b5a3a;margin:-2px 0 8px}.tf-mood{font-style:normal}html.dark-mode .rv-letter{background:#2a2a22;border-color:#6b5a3a}html.dark-mode .rv-card-x{background:#24363f;color:#eef4f5}html.dark-mode .rv-letter-text{color:#f3ead2}html.dark-mode .rv-letter .rv-card-head small,html.dark-mode .rv-card-who{color:#d9c7a0}
.rc-panel{position:absolute;left:10px;right:10px;top:10px;z-index:7;display:flex;flex-direction:column;max-height:72%;padding:12px;border-radius:16px;background:#fffdf6;box-shadow:0 12px 30px #12322b50;color:#173143}.rc-panel:focus{outline:none}.rc-head{display:flex;align-items:center;gap:8px;font:800 15px system-ui}.rc-head span{font-size:18px;color:#13805e}.rc-months{overflow:auto;margin:8px 0;display:grid;gap:8px}.rc-month{display:grid;gap:3px;padding:8px 10px;border-radius:12px;background:#f4f1e8;animation:dp-in .3s ease-out both}.rc-month b{font:800 11px system-ui;letter-spacing:.04em;text-transform:uppercase;color:#5f5e5a}.rc-month span{font:600 13px/1.35 system-ui}.rc-sum{display:grid;gap:4px;padding:10px;border-radius:12px;background:#e3f6ee;animation:dp-in .3s ease-out both}.rc-sum strong{font:800 14px system-ui}.rc-sum p{margin:0;font:600 13px/1.4 system-ui}.rc-sum b{font-weight:800}.rc-acts{display:flex;justify-content:flex-end}.rc-acts button{min-height:44px;min-width:120px;border:1px solid #cfc6aa;border-radius:12px;background:#fff;color:#173143;font:800 14px system-ui;padding:8px 14px;cursor:pointer}.rc-acts button.primary{background:#13805e;border-color:#13805e;color:#fff}html.dark-mode .rc-panel{background:#1f3039;color:#eef4f5}html.dark-mode .rc-month{background:#24363f}html.dark-mode .rc-month b{color:#b9c9cf}html.dark-mode .rc-sum{background:#164a3b}html.dark-mode .rc-acts button{background:#24363f;color:#eef4f5;border-color:#3a515c}html.dark-mode .rc-acts button.primary{background:#0a7166;border-color:#0a7166;color:#fff}
#route-view .map-stage #map-expand-toggle{width:44px;height:44px;min-height:44px;margin-bottom:-44px}.dp-hit{fill:transparent;stroke:none}.rv-alt{position:absolute;left:10px;right:10px;top:10px;z-index:4;display:flex;flex-wrap:wrap;gap:6px;pointer-events:none}.rv-alt button{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}.rv-alt button:focus{position:static;width:auto;height:auto;margin:0;clip:auto;white-space:normal;pointer-events:auto;min-height:44px;padding:8px 12px;border:2px solid #173143;border-radius:12px;background:#fffdf6;color:#173143;font:800 13px system-ui;box-shadow:0 6px 18px #12322b40}html.dark-mode .rv-alt button:focus{background:#1f3039;color:#eef4f5;border-color:#eef4f5}.rv-card:focus,.rv-fork-head:focus,.dp-sheet h2:focus{outline:none}#route-view button:focus-visible,.nt-coach button:focus-visible{outline:3px solid #3b91dd;outline-offset:2px}
body.nt-shell-on .cashflow-readout small{font-size:.62rem;color:#4b6461}html:not(.dark-mode) body.nt-shell-on .modal .positive{color:#0a7166}html:not(.dark-mode) body.nt-shell-on .decision-button small{color:#536a6e}
.rv-frame[data-screen="depot"] .rv-tray{display:none!important}
.dp-sec{margin:14px 2px 8px;font:800 12px system-ui;letter-spacing:.06em;text-transform:uppercase;color:#5f5e5a}
.dp-needs .dp-sec{margin-top:4px}
.dp-need{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;width:100%;text-align:left;margin:0 0 6px;padding:10px 12px;border:1px solid #f0c674;border-left:5px solid #ef9f27;border-radius:12px;background:#fffaf0;color:#173143;cursor:pointer;min-height:52px}
.dp-need span:first-child{font-size:22px}.dp-need strong{display:block;font:800 13.5px system-ui}.dp-need small{display:block;font:600 11.5px system-ui;color:#5f5e5a}.dp-need b{font-size:20px;color:#854f0b}
.dp-allclear{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:#eaf6ef;font:700 13px system-ui;color:#145a4c;text-align:center}
.dp-map .map-layer-toolbar,.dp-map .district-map-pages{display:none!important}
.dp-map .map-stage{height:min(58vh,520px)!important;min-height:300px}
.dp-mapbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 0;touch-action:pan-y}
.dp-layers{flex:1;margin:0!important;max-width:260px}
.dp-seg-sm button{padding:7px 4px;font-size:12px;min-height:44px}
.dp-pager{display:flex;align-items:center;gap:4px}.dp-pager button{width:44px;height:44px;border:1px solid #cfc6aa;border-radius:10px;background:#fff;font:800 18px system-ui;color:#173143;cursor:pointer}.dp-pager button:disabled{opacity:.35}
.dp-pager span{display:grid;justify-items:center;gap:3px;font:800 11px system-ui;color:#173143;white-space:nowrap}.dp-pager i{display:flex;gap:3px}.dp-pager i b{width:6px;height:6px;border-radius:50%;background:#cfc6aa}.dp-pager i b.on{background:#145a4c}
.dp-card{margin:0 0 10px;padding:12px;border:1px solid #e0d8c2;border-radius:14px;background:#fff;color:#173143}
.dp-card h3{margin:0 0 8px;font:800 15px system-ui}.dp-card h4{margin:12px 0 6px;font:800 13px system-ui}
.dp-line{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid #f1ece0}.dp-card h3+.dp-line{border-top:0}
.dp-line strong{display:block;font:800 13px system-ui}.dp-line small{display:block;font:600 11px/1.35 system-ui;color:#5f5e5a}
.dp-step{display:flex;gap:6px;flex:0 0 auto}.dp-step button{width:44px;height:44px;border:1px solid #cfc6aa;border-radius:12px;background:#fff;font:800 20px system-ui;color:#173143;cursor:pointer}.dp-step button:last-child{background:#13805e;border-color:#13805e;color:#fff}.dp-step button:disabled{opacity:.35}
.dp-fine{margin:4px 0 0;font:600 11.5px/1.4 system-ui;color:#5f5e5a}
.dp-region{padding:10px 0;border-top:1px solid #f1ece0}.dp-card h3+.dp-region{border-top:0;padding-top:0}
.dp-region-head strong{display:block;font:800 13px system-ui}.dp-region-head small{display:block;font:600 11px/1.35 system-ui;color:#5f5e5a;margin-bottom:6px}
.dp-toggles{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
.dp-toggle{display:grid;text-align:left;padding:8px 10px;border:1px solid #cfc6aa;border-radius:10px;background:#fff;color:#173143;font:800 12px system-ui;cursor:pointer;min-height:44px}.dp-toggle small{font:600 10.5px system-ui;color:#5f5e5a}
.dp-toggle.on{background:#eefaf5;border-color:#13805e}.dp-locked{opacity:.6;cursor:default}
.dp-offer{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;width:100%;text-align:left;padding:9px 0;border:0;border-top:1px solid #f1ece0;background:none;color:#173143;cursor:pointer}.dp-card h3+.dp-offer{border-top:0}
.dp-offer span:first-child{font-size:20px}.dp-offer strong{display:block;font:800 12.5px system-ui}.dp-offer small{display:block;font:600 11px system-ui;color:#5f5e5a}.dp-offer b{font:800 12px system-ui;color:#13805e;white-space:nowrap}
.dp-plan{margin:0 0 2px;padding:8px 10px;border-radius:12px;background:#f1ece0;font:600 12px/1.4 system-ui;color:#3d4a52}.dp-plan strong{display:block;font:800 11px system-ui;letter-spacing:.04em;text-transform:uppercase;color:#5f5e5a}
.dp-room{min-height:84px}
html.dark-mode .dp-card,html.dark-mode .dp-toggle,html.dark-mode .dp-step button,html.dark-mode .dp-pager button{background:#1f3039;color:#eef4f5;border-color:#34505c}html.dark-mode .dp-need{background:#33291a;color:#f5eedd}html.dark-mode .dp-plan{background:#263a44;color:#d6e2e6}html.dark-mode .dp-line small,html.dark-mode .dp-fine,html.dark-mode .dp-offer small,html.dark-mode .dp-need small,html.dark-mode .dp-sec{color:#b9c9cf}html.dark-mode .dp-offer,html.dark-mode .dp-pager span{color:#eef4f5}
.rv-ribbon.tappable{pointer-events:auto;cursor:pointer}
.rv-card{position:absolute;left:10px;right:10px;bottom:10px;z-index:3;padding:12px;border-radius:16px;background:#fffdf6;box-shadow:0 12px 30px #12322b50;color:#173143;animation:dp-in .2s ease-out both}
.rv-card-head{display:flex;align-items:center;gap:8px}.rv-card-head strong{font:800 16px system-ui}.rv-card-head b{padding:2px 8px;border-radius:8px;background:#f1ece0;font:800 11px system-ui;color:#5f5e5a}
.rv-card-x{margin-left:auto;width:44px;height:44px;margin-top:-6px;margin-right:-6px;border:0;border-radius:10px;background:#f1ece0;font:800 18px system-ui;color:#173143;cursor:pointer}
.rv-card p{margin:4px 0 10px;font:600 12.5px system-ui;color:#3d4a52}
.rv-card-acts{display:grid;gap:6px}.rv-card-acts button{min-height:44px;border:1px solid #cfc6aa;border-radius:12px;background:#fff;color:#173143;font:800 13.5px system-ui;cursor:pointer}.rv-card-acts button.primary{background:#13805e;border-color:#13805e;color:#fff}.rv-card-acts button:disabled{opacity:.5}
html.dark-mode .rv-card{background:#1f3039;color:#eef4f5}html.dark-mode .rv-card p{color:#b9c9cf}html.dark-mode .rv-card-acts button{background:#24363f;color:#eef4f5;border-color:#3a515c}
.rv-stats .neg{color:#ffb3b3}
.tf-face{display:inline-block;vertical-align:middle;border-radius:50%;flex:none}.rv-letter-from .tf-face{width:44px;height:44px}.rv-card-who .tf-face{width:22px;height:22px;margin-right:4px}.dp-line .tf-face{width:26px;height:26px;margin-right:6px}
.garage-cash{font:600 13px system-ui;color:#3d4a52}.garage-list{display:grid;gap:10px}.garage-car{display:flex;gap:12px;align-items:center;padding:10px;border:1px solid #e0d8c2;border-radius:14px;background:#fffdf7}.garage-car.driving{border:2px solid #13805e;background:#f0faf5}.garage-car img{flex:none;border-radius:10px;background:#8a8d95}.garage-car strong{font:800 14px system-ui;color:#173143}.garage-car p{margin:2px 0 8px;font:600 12.5px system-ui;color:#3d4a52}.garage-car.locked img{filter:grayscale(.7) opacity(.75)}.garage-car .shop-action{min-height:40px}
html.dark-mode .garage-cash{color:#c4d3d9}html.dark-mode .garage-car{background:#1f3039;border-color:#3a515c}html.dark-mode .garage-car.driving{background:#173a31;border-color:#5dcaa5}html.dark-mode .garage-car strong{color:#eef4f5}html.dark-mode .garage-car p{color:#c4d3d9}
.dp-kv{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid #f1ece0;font:600 12.5px system-ui;color:#3d4a52}.dp-card h3+.dp-kv{border-top:0}.dp-kv strong{font:800 13px system-ui;color:#173143}.dp-kv.good strong{color:#0f6e56}.dp-kv.bad strong{color:#a32d2d}.dp-kv.total{border-top:2px solid #e0d8c2;margin-top:2px}.dp-kv.total span{font-weight:800;color:#173143}
.dp-bars{display:flex;align-items:flex-end;gap:6px;height:48px;margin:10px 0 0;padding:0 2px;border-bottom:1px solid #e0d8c2}.dp-bars i{flex:1;border-radius:4px 4px 0 0}.dp-bars i.up{background:#13805e}.dp-bars i.down{background:#e24b4a}
.dp-goal{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) auto;gap:8px;align-items:center;padding:4px 0;font:700 12px system-ui;color:#173143}.dp-goal i{height:8px;border-radius:4px;background:#f1ece0;overflow:hidden}.dp-goal i b{display:block;height:100%;background:#13805e}.dp-goal small{font:800 11px system-ui;color:#5f5e5a}
.dp-progress{height:10px;border-radius:5px;background:#f1ece0;overflow:hidden;margin:6px 0 4px}.dp-progress b{display:block;height:100%;background:#ef9f27}
.dp-card-links{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.dp-card-links button{border:1px solid #cfc6aa;border-radius:10px;background:#fff;color:#173143;font:800 12px system-ui;padding:8px 10px;cursor:pointer;min-height:44px}
.dp-step-wide button{width:auto;padding:0 12px;font-size:12.5px}
.nt-coach{position:fixed;z-index:38;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 150px);width:min(500px,calc(100vw - 24px));display:grid;grid-template-columns:56px 1fr;gap:10px;align-items:start;padding:12px;border:2px solid #86d4b2;border-radius:18px;background:#fff;box-shadow:0 14px 34px #12322b55;color:#173143;animation:dp-in .25s ease-out both}
.nt-coach.top{bottom:auto;top:calc(env(safe-area-inset-top) + 64px)}
.nt-coach img{width:56px;height:56px;border-radius:50%;object-fit:cover;background:#eaf6ef}
.nt-coach small{display:block;font:800 11px system-ui;letter-spacing:.05em;text-transform:uppercase;color:#0f6e56}
.nt-coach p{margin:2px 0 8px;font:700 14px/1.4 system-ui}
.nt-coach button{justify-self:start;border:0;border-radius:10px;background:#13805e;color:#fff;font:800 13px system-ui;padding:9px 14px;cursor:pointer;min-height:44px}
.nt-coach-target{outline:3px solid #ef9f27!important;outline-offset:3px;border-radius:12px;animation:nt-pulse 1.2s ease-in-out infinite}
@keyframes nt-pulse{50%{outline-color:#ffd36b}}
html.dark-mode .dp-kv strong,html.dark-mode .dp-goal{color:#eef4f5}html.dark-mode .nt-coach{background:#1f3039;color:#eef4f5}html.dark-mode .dp-card-links button{background:#24363f;color:#eef4f5;border-color:#3a515c}
html.dark-mode .rv-bottom{background:#1d2b33;border-color:#2c3f49}html.dark-mode .rv-chip,html.dark-mode .rv-controls button{background:#24363f;color:#eef4f5;border-color:#3a515c}html.dark-mode .rv-chest{color:#eef4f5}html.dark-mode .rv-chip small{color:#f0c674}`;
 document.head.append(st);
}
function rvBuild(){
 if(rvRoot)return;rvStyle();
 rvRoot=document.createElement('div');rvRoot.id='route-view';rvRoot.className='hidden';rvRoot.setAttribute('aria-label','Route view');
 rvRoot.innerHTML=`<div class="rv-frame" data-screen="road"><header class="rv-top"><button type="button" class="rv-depot" data-rv-depot>🏠 Depot</button><button type="button" class="rv-depot dp-home" data-dp-home aria-haspopup="menu">⌂ Home</button><div class="rv-date"><span data-rv-date>Month 1</span><small data-rv-beat>On the road</small></div><div class="rv-stats"><span data-rv-cash>$0</span><small data-rv-subs>0 customers</small></div></header><div class="dp-home-menu hidden" data-dp-home-menu role="menu"><button type="button" role="menuitem" data-dp-go="tycoon">Tycoon home</button><a role="menuitem" href="/">All games</a><button type="button" role="menuitem" data-dp-go="recap">↺ Recap the last months</button><button type="button" role="menuitem" data-dp-go="settings">⚙ Settings</button></div><div class="rv-scene" data-rv-scene><canvas role="img" aria-label="Your service truck driving past your neighborhoods"></canvas><div class="rv-alt" data-rv-alt role="group" aria-label="On the road now"></div><div class="rv-ribbon hide" data-rv-ribbon role="status"></div></div><main class="dp-screen" data-dp-screen aria-label="Depot"></main><footer class="rv-bottom"><div class="rv-tray" data-rv-tray aria-label="Waiting choices"></div><div class="rv-controls rv-road-only"><button type="button" data-rv-play aria-label="Pause">❚❚</button><button type="button" data-rv-speed>1×</button><span class="rv-chest" data-rv-chest>🧰 0 found</span></div><div class="dp-plan dp-only" data-dp-plan aria-live="polite"></div><button type="button" class="dp-drive dp-only" data-dp-drive>🚚 Back on the road</button></footer></div>`;
 document.body.append(rvRoot);rvCanvas=rvRoot.querySelector('canvas');rvCtx=rvCanvas.getContext('2d');
 rvRoot.querySelector('[data-rv-depot]').addEventListener('click',()=>ntShow('depot'));
 rvRoot.querySelector('[data-dp-drive]').addEventListener('click',()=>ntShow('road'));
 const homeMenu=rvRoot.querySelector('[data-dp-home-menu]');rvRoot.querySelector('[data-dp-home]').addEventListener('click',e=>{e.stopPropagation();homeMenu.classList.toggle('hidden');});document.addEventListener('click',e=>{if(!e.target.closest('[data-dp-home-menu]'))homeMenu.classList.add('hidden');});
 homeMenu.addEventListener('click',e=>{const go=e.target.closest('[data-dp-go]')?.dataset.dpGo;if(!go)return;homeMenu.classList.add('hidden');if(go==='tycoon')showHome();else if(go==='settings')showSettings();else if(go==='recap'){ntShow('road');rcStart(true);}});
 rvRoot.querySelector('[data-dp-screen]').addEventListener('click',dpClick);
 rvRoot.querySelector('[data-rv-ribbon]').addEventListener('click',e=>{const id=e.currentTarget.dataset.id;if(id)rvActionCard(id);});
 rvRoot.querySelector('[data-rv-play]').addEventListener('click',()=>{rvPaused=!rvPaused;rvRenderControls();});
 rvRoot.querySelector('[data-rv-speed]').addEventListener('click',()=>{rvSpeed=rvSpeed==='relaxed'?'quick':'relaxed';rvSavePref();rvRenderControls();});
 rvRoot.querySelector('[data-rv-alt]').addEventListener('click',e=>{const b=e.target.closest('button');if(b){rvCardOpener=b;rvAltItems[Number(b.dataset.i)]?.run();}});
 rvRoot.querySelector('[data-rv-tray]').addEventListener('click',e=>{const b=e.target.closest('[data-rv-item]');if(b)rvOpenItem(b.dataset.rvItem);});
 rvCanvas.addEventListener('pointerup',rvTap);
 window.addEventListener('resize',()=>{if(rvActive)rvResize();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&rvActive){rvPaused=true;rvRenderControls();}if(document.hidden&&ntShellOn())rcTouch();});
 window.addEventListener('pagehide',()=>{if(ntShellOn())rcTouch();});
}
function rvResize(){const r=rvCanvas.getBoundingClientRect();rvDpr=Math.min(2,window.devicePixelRatio||1);rvW=r.width;rvH=r.height;rvCanvas.width=Math.round(rvW*rvDpr);rvCanvas.height=Math.round(rvH*rvDpr);}
let ntScreen=null;
function ntShellOn(){return document.body.classList.contains('nt-shell-on');}
function ntOpen(){if(!game)return;tfState();rvBuild();document.body.classList.add('nt-shell-on','route-active');rvRoot.classList.remove('hidden');dpMountMap();ntShow('road');rcMaybeStart();}
function ntClose(){ntCoachHide();rvActive=false;cancelAnimationFrame(rvFrame);rvRoot?.classList.add('hidden');document.body.classList.remove('nt-shell-on','route-active');ntScreen=null;}
function ntShow(screen){
 if(!game||!rvRoot)return;if(rcActive)rcEnd();const frame=rvRoot.querySelector('.rv-frame');
 ntCoachHide();
 if(screen==='road'){const plan=ntScreen==='depot'?dpPlanLines().filter(l=>!/^(Spent|Added) /.test(l)):[];if(ntScreen==='depot'&&dpEnteredAt)ntEvent('depot_visit',{seconds:Math.round((Date.now()-dpEnteredAt)/1000),changes:plan.length});dpEnteredAt=0;dpCloseSheet();frame.dataset.screen='road';ntScreen='road';rvEnter();if(plan.length)rvRibbon(`📋 Plan locked in: ${plan.slice(0,3).join(' · ')}`);ntCoachCheck();}
 else{if(ntScreen!=='depot')dpEnteredAt=Date.now();rvCloseCard();rvActive=false;cancelAnimationFrame(rvFrame);rvRoot.querySelector('.rv-fork')?.remove();rvRoot.querySelector('.rv-hint')?.remove();frame.dataset.screen='depot';ntScreen='depot';dpPlanBase=dpSnapshot();dpCloseSheet();stopTime();renderWeek();render();save();dpRender();rvRenderHud();rvRenderTray();ntCoachCheck();}
}
function rvEnter(){
 if(!game)return;rvCloseCard();stopTime();rvActive=true;rvPaused=false;
 rvWeekAnchor=game.month*WEEKS_PER_MONTH+weekIndex;rvDist=rvWeekAnchor*RV_SEG;rvLots=new Map();rvFloaters=[];rvFork=null;rvSpot=[];
 if(yearReviewDue())rvMakeFork();
 const sel=game.districts.find(d=>d.id===selected&&d.status!=='unserved');if(sel)rvSpot.push({id:sel.id});
 for(const d of game.districts)if((d.status==='building'||d.status==='upgrading')&&d.id!==sel?.id){rvSpot.push({id:d.id});break;}
 rvResize();rvRenderHud();rvRenderTray();rvRenderControls();
 if(!rvHintShown&&!ntStoryOn())rvShowHint();
 cancelAnimationFrame(rvFrame);rvLast=performance.now();rvFrame=requestAnimationFrame(rvLoop);
}

function rvShowHint(){
 const scene=rvRoot.querySelector('[data-rv-scene]');rvPaused=true;rvRenderControls();
 const card=document.createElement('div');card.className='rv-hint';
 card.innerHTML=`<h3>🚚 Welcome to the road!</h3><ul><li>Each month is a drive through town. Sit back and watch your neighborhoods grow.</li><li>Small choices wait in the tray at the bottom. Skip one, and Mack picks the safe option at the end of the month.</li><li>Once a year, the road splits. Pick your road for the year ahead.</li><li>Tap ✨ sparkles to find tools for your tool chest.</li><li>Tap any neighborhood, badge or rival van to act on it right here.</li><li>Tap <b>🏠 Depot</b> to stop and plan. Time waits while you’re there.</li></ul><button type="button">Let’s roll</button>`;
 card.querySelector('button').addEventListener('click',()=>{card.remove();rvHintShown=true;rvSavePref();rvPaused=false;rvRenderControls();ntCoachCheck();});
 scene.append(card);card.querySelector('button').focus({preventScroll:true});
}
function rvRenderControls(){if(!rvRoot)return;const play=rvRoot.querySelector('[data-rv-play]');play.textContent=rvPaused?'▶':'❚❚';play.setAttribute('aria-label',rvPaused?'Drive':'Pause');rvRoot.querySelector('[data-rv-speed]').textContent=rvSpeeds[rvSpeed].label;rvRoot.querySelector('[data-rv-speed]').setAttribute('aria-label',`Driving speed ${rvSpeeds[rvSpeed].label}. Tap to change.`);const found=game?.routeFinds?.count??0;rvRoot.querySelector('[data-rv-chest]').textContent=`🧰 ${found} found`;}
function rvWeekNumbers(){const subs0=game.districts.reduce((t,d)=>t+d.subscribers,0),p=weekIndex>0?previewMonth():null;if(!p)return {cash:game.cash,subs:subs0,adds:0};const f=weekIndex/WEEKS_PER_MONTH;return {cash:game.cash+(p.cash-game.cash)*f,subs:Math.round(subs0+(p.subscribers-subs0)*f),adds:[...p.adds.values()].reduce((n,a)=>n+weekShare(a,weekIndex),0)};}
function rvBeat(){if(game.bankrupt)return 'The company is in trouble';if(game.pendingDecision)return 'A choice is waiting for you';const n=rvWeekNumbers(),builds=game.districts.filter(d=>d.status==='building'||d.status==='upgrading').length;if(!weekIndex)return ntScreen==='depot'?`Planning at the depot in ${game.cityName}`:rvCruising()?'⏩ Cruising to opening day':`Driving through ${game.cityName}`;return n.adds>0?`Week ${weekIndex}: +${n.adds.toLocaleString()} neighbor${n.adds===1?'':'s'} joined`:builds?(rvCruising()?`Week ${weekIndex}: ⏩ cruising to opening day`:`Week ${weekIndex}: crews at work in ${builds} neighborhood${builds===1?'':'s'}`):`Week ${weekIndex} in ${game.cityName}`;}
function rvRenderHud(){
 if(!rvRoot||!game)return;const n=game.month+1,year=Math.floor((n-1)/12)+1,ofYear=((n-1)%12)+1,season=seasonForMonth(game.month),nums=rvWeekNumbers();
 rvRoot.querySelector('[data-rv-date]').textContent=`${season.icon} Year ${year} · Month ${ofYear}${weekIndex?` · Week ${weekIndex}`:''}`;
 rvRoot.querySelector('[data-rv-cash]').textContent=money(nums.cash);rvRoot.querySelector('[data-rv-cash]').classList.toggle('neg',nums.cash<0);
 rvRoot.querySelector('[data-rv-subs]').textContent=`${nums.subs.toLocaleString()} customers`;
 rvRoot.querySelector('[data-rv-beat]').textContent=rvBeat();
}
let ntRefreshFrame=0;
function ntRefreshSoon(){if(ntRefreshFrame||!rvRoot)return;ntRefreshFrame=requestAnimationFrame(()=>{ntRefreshFrame=0;if(!game||!ntShellOn())return;if(ntScreen==='depot')dpRender();rvRenderHud();rvRenderTray();ntCoachCheck();});}
function ntLeanRender(){
 document.body.classList.remove(...appearanceOptions.palette.map(p=>`palette-${p}`));document.body.classList.add(`palette-${game.uiPalette??'harbor'}`);
 $('game').classList.remove('theme-classic','theme-tropical','theme-mountain');$('game').classList.add(`theme-${game.shop.theme}`);
 renderStoryCampaign();drawMap();dpBadgeHits();
 if(game.pendingPeopleMoodNotices?.length){clearTimeout(townMoodPopupTimer);townMoodPopupTimer=setTimeout(()=>{townMoodPopupTimer=null;presentPeopleMoodNotice();},0);}
 ntRefreshSoon();
}

let rvRibbonQueue=[];
function rvRibbon(text,id=null){if(!rvRoot)return;if(rvRibbonQueue.at(-1)?.text!==text)rvRibbonQueue.push({text,id});if(rvRibbonQueue.length>4)rvRibbonQueue.splice(1,rvRibbonQueue.length-4);if(!rvRibbonTimer)rvNextRibbon();}
function rvNextRibbon(){const el=rvRoot?.querySelector('[data-rv-ribbon]');if(!el)return;const item=rvRibbonQueue.shift();if(!item){el.classList.add('hide');rvRibbonTimer=null;el.dataset.id='';return;}el.textContent=item.text+(item.id?' ›':'');el.dataset.id=item.id??'';el.classList.toggle('tappable',Boolean(item.id));el.classList.remove('hide');rvRibbonTimer=setTimeout(()=>{el.classList.add('hide');rvRibbonTimer=setTimeout(rvNextRibbon,380);},3200);}
// ----- Tray: small choices that never stop the truck --------------------------------------
const rvDecisionLabels={storm:['⚡','Storm damage'],failure:['⚡','Outage'],competitor:['⚔️','Rival moving in'],opportunity:['🤝','Partnership offer'],housing:['🏘️','New homes bid'],contract:['📝','Contract offer'],labor:['👷','Crew shortage'],downturn:['📉','Slow economy'],grant:['🏛️','Grant chance'],crisis:['🚨','Big incident']};
// ----- The Rival Returns: billboards on the road -----------------------------------------------
function rrActive(){return game?.rivalReturn?.active??null;}
function rrBoards(){return rrActive()?.billboards??[];}
function rrRival(){return game?rivalReturnRival(game):null;}
function rrColor(){return rrRival()?.id==='fiber'?'#534ab7':'#d1495b';}
function rrAnswer(id){
 try{const cost=billboardAnswerCost(game,id);game=answerBillboard(game,id);save();render();ntEvent('rival_campaign',{kind:'answer'});
  const left=rrBoards().length;rvRibbon(`🪧 Billboard down in ${byId(id)?.name}! Neighbor deal: ${money(cost)}.${left?` ${left} more to go.`:''}`);
  rvRenderTray();rvRenderHud();if(ntScreen==='depot'){dpRender();}}catch(err){toast(err.message);}
}
function rrNotice(){
 const n=game?.rivalReturnNotice;if(!n||n.month!==game.month)return null;const rival=(game.rivals??[]).find(r=>r.id===n.rivalId),name=rival?.name??'A rival';
 ntEvent('rival_campaign',{kind:n.type});
 if(n.type==='herald')return {t:`🪧 Rumor: ${name} is planning a comeback. Happy neighborhoods keep rivals out!`};
 if(n.type==='start')return {t:`🪧 ${name} is back! Billboards are going up. Tap one to answer it.`,id:n.districtId};
 if(n.type==='spread')return {t:`🪧 ${name} billboards spread to ${byId(n.districtId)?.name}.`,id:n.districtId};
 if(n.type==='end')return {t:n.standing?`🪧 ${name} packed up its billboards.`:`🎉 You answered every billboard. ${name} gave up!`};
 return null;
}
function rvTrayItems(){
 if(!game)return [];const items=[],e=game.pendingDecision;
 if(e){const [icon,label]=rvDecisionLabels[e.type]??['❗','Decision'],place=e.districtId?byId(e.districtId)?.name:'';items.push({key:`decision-${e.type}-${e.districtId??''}-${e.id??''}`,kind:'decision',icon,label:place?`${label} · ${place}`:label,deadline:e.type!=='crisis'});}
 if(game.pendingRecruitmentOffer)items.push({key:'recruit',kind:'recruit',icon:'🧑‍💼',label:'Hiring offer',deadline:true});
 if(game.pendingInfrastructureUpgradeOffer)items.push({key:'infra',kind:'infra',icon:'🛠️',label:'Upgrade idea',deadline:true});
 if(game.pendingSpeedWave)items.push({key:`speed-${game.pendingSpeedWave.count}`,kind:'speed',icon:'📶',label:'Speed Wave',deadline:true});
 {const n=tfUnread();if(n.length)items.push({key:`letters-${n.map(l=>l.id).join('-')}`,kind:'letter',icon:'✉️',label:n.length===1?`Letter from ${tfPerson(n[0].who).name}`:`${n.length} letters from neighbors`,deadline:false});}
 if(rrBoards().length)items.push({key:`billboards-${game.rivalReturn.count}`,kind:'billboard',icon:'🪧',label:`${rrRival()?.name??'Rival'} billboards · ${rrBoards().length}`,deadline:false});
 if(game.pendingRecoveryNotices?.length)items.push({key:'recovery',kind:'recovery',icon:'✅',label:'Service restored',deadline:false});
 if(game.pendingAcquisitionReveal)items.push({key:'acq',kind:'acq',icon:'🏢',label:'Company for sale',deadline:false});
 if(game.facilityNotices?.length)items.push({key:'facility',kind:'facility',icon:'🏗️',label:'New place to visit',deadline:false});
 if(document.querySelector('#story-campaign-card [data-story-continue],#story-campaign-card [data-story-next]'))items.push({key:`story-${game.storyCampaign?.chapter??0}`,kind:'story',icon:'📖',label:'Chapter goal reached!',deadline:false});
 if(game.cash<15000&&!game.bankrupt)items.push({key:'cash',kind:'cash',icon:'💵',label:'Cash is low',deadline:false});
 for(const it of items){if(!rvTraySeen.has(it.key))rvTraySeen.set(it.key,{month:game.month,fresh:true});}
 return items;
}
function rvWeeksLeft(it){const seen=rvTraySeen.get(it.key);if(!seen)return WEEKS_PER_MONTH;return Math.max(0,(seen.month+1)*WEEKS_PER_MONTH-(game.month*WEEKS_PER_MONTH+weekIndex));}
function rvRenderTray(){
 if(!rvRoot)return;const tray=rvRoot.querySelector('[data-rv-tray]'),items=rvTrayItems();
 if(!items.length){tray.innerHTML=`<span class="rv-tray-empty">${ntScreen==='depot'?'Nothing waiting. Plan away.':'Nothing waiting. Enjoy the drive.'}</span>`;return;}
 tray.innerHTML=items.map(it=>{const seen=rvTraySeen.get(it.key),left=rvWeeksLeft(it),note=it.kind==='story'?(ntScreen==='depot'?'Next chapter is at the top':'Start the next chapter at the depot'):it.kind==='cash'?(ntScreen==='depot'?'Open Money':'Tap to visit the depot'):it.kind==='billboard'?'Neighbors are being tempted away':it.kind==='letter'?'Tap to read':it.deadline?(left>1?`Mack decides in ${left} weeks`:left===1?'Mack decides this week':'Mack decides now'):it.kind==='decision'?'Needs you this month':'Tap when ready';return `<button type="button" class="rv-chip${seen?.fresh?' new':''}" data-rv-item="${escapeHtml(it.key)}"><span aria-hidden="true">${it.icon}</span><strong>${escapeHtml(it.label)}</strong><small>${escapeHtml(note)}</small></button>`;}).join('');
 for(const it of items){const s=rvTraySeen.get(it.key);if(s)s.fresh=false;}
}
function rvOpenItem(key){
 const it=rvTrayItems().find(x=>x.key===key);if(!it)return;
 if(it.kind!=='story'&&it.kind!=='cash')ntEvent('road_choice',{kind:it.kind==='decision'?(game.pendingDecision?.type??'decision'):it.kind,how:'player'});
 if(it.kind==='decision')showDecision();
 else if(it.kind==='recruit')presentPendingRecruitmentOffer();
 else if(it.kind==='infra')presentPendingInfrastructureUpgradeOffer();
 else if(it.kind==='speed')presentSpeedWave();
 else if(it.kind==='recovery')showNextRecoveryNotice();
 else if(it.kind==='acq')presentPendingAcquisitionNotice();
 else if(it.kind==='facility')presentNextFacilityNotice();
 else if(it.kind==='letter'){tfShowLetter(tfUnread()[0]);}
 else if(it.kind==='billboard'){const id=rrBoards()[0];if(!id)return;if(ntScreen==='depot')dpOpenDistrict(id);else rvActionCard(id,'billboard');}
 else if(it.kind==='cash'){ntShow('depot');dpOpenRoom('money');}
 else if(it.kind==='story'){ntShow('depot');rvRoot.querySelector('.dp-main').scrollTop=0;}
}
// Safe defaults: the cheapest choice that keeps the network running.
function rvApplyDefaults(){
 if(!game)return [];const notes=[],due=key=>{const s=rvTraySeen.get(key);return !s||s.month<game.month||weekIndex>=WEEKS_PER_MONTH-1;};
 const e=game.pendingDecision;
 if(e&&e.type!=='crisis'&&due(rvTrayItems().find(x=>x.kind==='decision')?.key)){ntEvent('road_choice',{kind:'id' in e?'offer':e.type,how:'mack'});
  const place=e.districtId?byId(e.districtId)?.name??'town':'town';
  if('id' in e){game.pendingDecision=null;notes.push('📋 Mack left that offer on your desk at the depot.');}
  else try{
   if(e.type==='storm'||e.type==='failure'){try{game=resolveDecision(game,'temporary');notes.push(`🩹 Mack set up a temporary fix in ${place}.`);}catch{game=resolveDecision(game,'ignore');notes.push(`⚠️ Mack put off the repair in ${place}. Service is spotty there.`);}}
   else if(e.type==='competitor'||e.type==='opportunity'){game=resolveStrategicDecision(game,'hold');notes.push(e.type==='competitor'?`⚔️ Mack held steady against the rival in ${place}.`:`🤝 Mack passed on the partnership in ${place}.`);}
   else{const act={housing:'pass',contract:'pass',grant:'pass',labor:'delay',downturn:'steady'}[e.type];if(act){const r=resolveWorldEvent(game,act);game=r.state;notes.push(`🐾 Mack took the safe choice on the ${(rvDecisionLabels[e.type]?.[1]??'event').toLowerCase()}.`);}}
  }catch(err){console.warn('Route default failed',err);}
  if(game.pendingDecision===e)game.pendingDecision=null;
 }
 if(game.pendingRecruitmentOffer&&due('recruit')){ntEvent('road_choice',{kind:'recruit',how:'mack'});try{const r=resolveRecruitmentOffer(game,false);game=r.state;notes.push('🧑‍💼 Mack said “maybe later” to the hiring offer.');}catch{game.pendingRecruitmentOffer=null;}}
 if(game.pendingInfrastructureUpgradeOffer&&due('infra')){ntEvent('road_choice',{kind:'infra',how:'mack'});try{const r=resolveInfrastructureUpgradeOffer(game,null);game=r.state;notes.push('🛠️ Mack saved the upgrade idea for another day.');}catch{game.pendingInfrastructureUpgradeOffer=null;}}
 if(game.pendingSpeedWave&&due(`speed-${game.pendingSpeedWave.count}`)){ntEvent('road_choice',{kind:'speed',how:'mack'});game.pendingSpeedWave=null;notes.push('📶 Mack waited out the Speed Wave. Some neighbors are grumbling.');}
 return notes;
}
// ----- Month end hook, called from stepMonth instead of the pop-up chain ------------------
function rvAfterMonth({completed,highlights,metricNotice}){
 for(const c of completed){rvSpot.push({id:c.district.id,fx:'online'});}
 const msgs=[];if(completed.length)msgs.push(completed.length===1?{t:`🎉 ${byId(completed[0].district.id)?.name} is online! Look for it up the road.`,id:completed[0].district.id}:{t:`🎉 ${completed.length} neighborhoods came online!`});
 for(const h of highlights.slice(0,1))msgs.push({t:`🏆 ${h}`});if(metricNotice&&!highlights.length)msgs.push({t:'🏆 Company milestone reached!'});if(game.pendingDecision?.districtId)msgs.push({t:`❗ ${game.pendingDecision.title} Tap to decide.`,id:game.pendingDecision.districtId});
 if(game.pendingDecision?.districtId)rvSpot.push({id:game.pendingDecision.districtId,fx:'alert'});
 const rr=rrNotice();if(rr){msgs.unshift(rr);if(rr.id)rvSpot.push({id:rr.id,fx:'alert'});}
 const tf=tfMonth();if(tf)msgs.push(tf);
 if(yearReviewDue())rvMakeFork();
 for(const m of msgs.slice(0,2))rvRibbon(m.t,m.id??null);
 rvRenderTray();rvRenderHud();
}
// ----- Forks: the yearly plan becomes a choice of road -------------------------------------
function rvMakeFork(){if(rvFork||!game?.yearReviewPending)return;rvFork={year:game.yearReviewPending,wy:rvDist+RV_SEG*1.6,choice:null,chosenAt:null};}
function rvShowForkPanel(){
 if(!rvFork||rvRoot.querySelector('.rv-fork'))return;const year=rvFork.year,st=yearStats(year),scene=rvRoot.querySelector('[data-rv-scene]');
 const panel=document.createElement('div');panel.className='rv-fork';panel.setAttribute('role','dialog');panel.setAttribute('aria-label',`Year ${year} is done. Pick a road.`);
 panel.innerHTML=`<div class="rv-fork-head"><strong>🗓️ Year ${year} is done! Pick a road.</strong><small>${st.grew>=0?'+':'−'}${Math.abs(st.grew).toLocaleString()} customers this year · ${st.neighborhoods} neighborhoods online</small></div>${Object.values(yearPlans).map((p,i)=>`<button type="button" class="rv-road-sign" data-rv-road="${p.id}" data-rv-lane="${i}"><span aria-hidden="true">${p.icon}</span><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.detail)}</small></button>`).join('')}<button type="button" class="rv-fork-skip" data-rv-road="">Keep driving with no plan</button>`;
 panel.querySelectorAll('[data-rv-road]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.rvRoad||null;finishYearReview(id);rvFork.choice=id?Number(b.dataset.rvLane):1;rvFork.chosenAt=rvDist;panel.remove();rvRenderHud();rvRenderTray();if(id)rvRibbon(`${yearPlans[id].icon} Year ${year+1}: ${yearPlans[id].name}. Off we go!`);}));
 scene.append(panel);rvPlaceForkSigns();const head=panel.querySelector('.rv-fork-head');head.tabIndex=-1;head.focus({preventScroll:true});
}
function rvPlaceForkSigns(){
 const panel=rvRoot?.querySelector('.rv-fork');if(!panel||!rvFork)return;const split=rvFork.wy,end=split+RV_SEG*1.4,u=.55,wy=split+(end-split)*u,y=rvScreenY(wy),cw=Math.min(118,rvW*0.26-6);
 panel.querySelectorAll('.rv-road-sign').forEach(b=>{const lane=Number(b.dataset.rvLane),x=rvRoadX(wy)+Math.sin(u*Math.PI)*(lane-1)*rvW*0.26;b.style.left=`${Math.max(4,Math.min(rvW-cw-4,x-cw/2))}px`;b.style.top=`${Math.max(64,y-60)}px`;b.style.width=`${cw}px`;});
}
// ----- Lots: which neighborhood sits beside each stretch of road ---------------------------
function rvLotAt(k){
 if(rvLots.has(k))return rvLots.get(k);const ds=game.districts;if(!ds.length)return null;
 let spot=null;const wy=k*RV_LOT_GAP;if(wy>rvDist+rvH*0.4&&rvSpot.length)spot=rvSpot.shift();
 let id=spot?.id;if(!id&&rrBoards().length&&((k%3)+3)%3===0){const near=new Set([1,2,3,4,5].map(j=>rvLots.get(k-j)?.id).filter(Boolean));id=rrBoards().find(b=>!near.has(b));}
 if(!id){const near=new Set([1,2,3].map(j=>rvLots.get(k-j)?.id).filter(Boolean));for(let j=0;j<ds.length;j++){const cand=ds[(((k+j)%ds.length)+ds.length)%ds.length].id;if(!near.has(cand)){id=cand;break;}}id??=ds[((k%ds.length)+ds.length)%ds.length].id;}
 let glint=null;const r=rvHash(k*7919+(game.seed??1));if(!spot&&r<0.2&&wy-rvLastGlintWy>RV_SEG*3&&wy>rvDist){glint={kind:rvFindKinds[Math.floor(rvHash(k*31+5)*rvFindKinds.length)],taken:false,dx:rvHash(k*13)*40-20};rvLastGlintWy=wy;}
 const lot={k,id,wy,side:k%2?1:-1,fx:spot?.fx??null,glint,born:performance.now()};rvLots.set(k,lot);return lot;
}
// ----- Drawing --------------------------------------------------------------------------------
function rvRoadX(wy){return rvW/2+Math.sin(wy/420)*rvW*0.09+Math.sin(wy/170)*rvW*0.025;}
function rvScreenY(wy){return rvH*0.74-(wy-rvDist);}
function rvRect(x,y,w,h,r,fill){const c=rvCtx;c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);c.fillStyle=fill;c.fill();}
function rvText(t,x,y,size,color,align='center',weight=800){const c=rvCtx;c.font=`${weight} ${size}px system-ui,-apple-system,sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(t,x,y);}
function rvWindow(x,y,w,h,lit,dark){const c=rvCtx;if(lit){c.fillStyle='#ffd36b44';c.beginPath();c.arc(x+w/2,y+h/2,Math.max(w,h)*1.1,0,Math.PI*2);c.fill();}c.fillStyle=lit?'#ffd36b':dark?'#77736b':'#a9bccb';c.fillRect(x,y,w,h);}
function rvDrawHome(x,y,w,h,roof,litShare,seed,dark,season){
 const c=rvCtx,wall=dark?'#c9c5bb':rvWalls[Math.floor(rvHash(seed)*rvWalls.length)];
 c.fillStyle='#00000024';c.fillRect(x+3,y+4,w,h);c.fillStyle=wall;c.fillRect(x,y,w,h);
 c.fillStyle=dark?'#8d8a84':roof;c.beginPath();c.moveTo(x-4,y+2);c.lineTo(x+w/2,y-h*.62);c.lineTo(x+w+4,y+2);c.closePath();c.fill();
 if(season==='winter'){c.fillStyle='#ffffffd0';c.beginPath();c.moveTo(x-4,y+2);c.lineTo(x+w/2,y-h*.62);c.lineTo(x+w/2,y-h*.42);c.lineTo(x+2,y+2);c.fill();}
 c.fillStyle=dark?'#8d8a84':'#7a4b35';c.fillRect(x+w*.7,y-h*.5,4,8);
 c.fillStyle=dark?'#8d8a84':'#7a4b35';c.fillRect(x+w/2-3,y+h-9,6,9);
 rvWindow(x+3,y+4,w*.28,h*.3,rvHash(seed*3)<litShare,dark);rvWindow(x+w-3-w*.28,y+4,w*.28,h*.3,rvHash(seed*5)<litShare,dark);
}
function rvDrawTower(x,y,w,h,roof,litShare,seed,dark){
 const c=rvCtx;c.fillStyle='#00000024';c.fillRect(x+3,y+4,w,h);c.fillStyle=dark?'#bdb9b0':'#e8e2d6';c.fillRect(x,y,w,h);c.fillStyle=dark?'#8d8a84':roof;c.fillRect(x-2,y-4,w+4,6);
 let i=0;for(let r=0;r<4;r++)for(let q=0;q<3;q++){rvWindow(x+4+q*(w-8)/3,y+6+r*(h-10)/4,(w-8)/3-3,(h-10)/4-4,rvHash(seed*31+i++)<litShare,dark);}
 c.fillStyle=dark?'#8d8a84':'#5f6f86';c.fillRect(x+w/2-4,y+h-8,8,8);
}
function rvDrawShop(x,y,w,h,roof,litShare,seed,dark){
 const c=rvCtx;c.fillStyle='#00000024';c.fillRect(x+3,y+4,w,h);c.fillStyle=dark?'#c9c5bb':'#f3ead8';c.fillRect(x,y,w,h);
 for(let i=0;i<6;i++){c.fillStyle=dark?(i%2?'#a8a49c':'#d6d2c9'):(i%2?'#ffffff':roof);c.fillRect(x-2+i*(w+4)/6,y+h*.32,(w+4)/6,7);}
 rvWindow(x+4,y+h*.32+10,w-8,h*.4,rvHash(seed)<litShare*1.4,dark);c.fillStyle=dark?'#8d8a84':roof;c.fillRect(x,y,w,h*.22);
}
function rvDrawFarm(x,y,w,h,litShare,seed,dark,season){
 const c=rvCtx;c.fillStyle=season==='winter'?'#f4f6f7':season==='autumn'?'#d9b46a':'#9bc46b';c.fillRect(x+w*.45,y-6,w*.6,h+8);c.strokeStyle='#00000018';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.moveTo(x+w*.45,y-2+i*(h/4));c.lineTo(x+w*1.05,y-2+i*(h/4));c.stroke();}
 c.fillStyle='#00000024';c.fillRect(x+3,y+4,w*.4,h);c.fillStyle=dark?'#a0857a':'#b8442f';c.fillRect(x,y,w*.4,h);c.fillStyle=dark?'#8d8a84':'#7a2a1b';c.beginPath();c.moveTo(x-3,y+2);c.lineTo(x+w*.2,y-h*.45);c.lineTo(x+w*.4+3,y+2);c.fill();
 c.strokeStyle='#ffffffcc';c.lineWidth=1.5;c.strokeRect(x+w*.1,y+h*.45,w*.2,h*.5);c.beginPath();c.moveTo(x+w*.1,y+h*.45);c.lineTo(x+w*.3,y+h*.95);c.moveTo(x+w*.3,y+h*.45);c.lineTo(x+w*.1,y+h*.95);c.stroke();
 rvWindow(x+w*.15,y+h*.12,w*.1,h*.2,rvHash(seed)<litShare,dark);
}
function rvCloud(x,y,s,col){const c=rvCtx;c.fillStyle='#00000018';c.beginPath();c.ellipse(x+2,y+9*s,24*s,6*s,0,0,Math.PI*2);c.fill();c.fillStyle=col;c.beginPath();c.arc(x-12*s,y+2*s,9*s,0,Math.PI*2);c.arc(x,y-4*s,12*s,0,Math.PI*2);c.arc(x+13*s,y+2*s,9*s,0,Math.PI*2);c.rect(x-12*s,y+2*s,25*s,9*s);c.fill();}
function rvPill(x,y,text,bg,fg,size=9.5){const c=rvCtx;c.font=`800 ${size}px system-ui,-apple-system,sans-serif`;const w=c.measureText(text).width+14;rvRect(x-w/2,y-9,w,18,9,bg);rvText(text,x,y,size,fg);return w;}
function rvLotBox(lot){const sy=rvScreenY(lot.wy),roadX=rvRoadX(lot.wy),x0=lot.side>0?roadX+40:6,x1=lot.side>0?rvW-6:roadX-40;return {x:x0,y:sy-66,w:Math.max(80,x1-x0),h:118,sy,roadX};}
function rvDrawLot(lot,season,t,pass='all'){
 const d=game.districts.find(x=>x.id===lot.id),tp=byId(lot.id);if(!d||!tp)return;
 const box=rvLotBox(lot),{x,y,w,h,sy,roadX}=box;if(pass!=='labels'){lot.hit=null;lot.van=null;}if(sy<-170||sy>rvH+170)return;const side=lot.side,c=rvCtx;lot.hit={x:x-4,y:y-26,w:w+8,h:h+30};
 const served=d.status==='active'||d.status==='upgrading',building=d.status==='building'||d.status==='upgrading',outage=(d.outageMonths??0)>0;
 if(pass!=='labels'){const sp=artLotSprite(lot,box,d,tp,season);c.drawImage(sp.cv,x-sp.ox,y-sp.oy,sp.cv.width/rvDpr,sp.cv.height/rvDpr);for(const[lx,ly,lr]of sp.lights)rvLights.push([x-sp.ox+lx,y-sp.oy+ly,lr]);if(pass==='art')return;}
 // sign at the lot's road corner
 const label=tp.name,sub=served?`${d.subscribers.toLocaleString()} of ${tp.premises.toLocaleString()} homes`:building?'Crews at work':'No service yet';c.font='800 10.5px system-ui';const lw=Math.max(c.measureText(label).width,c.measureText(sub).width*.88)+16,bx=side>0?x+6:x+w-6-lw,by=y+h-34;
 rvRect(bx+2,by+2,lw,28,7,'#00000025');rvRect(bx,by,lw,28,7,served?'#145a4c':building?'#854f0b':'#5f5e5a');rvText(label,bx+lw/2,by+9,10.5,'#fff');rvText(sub,bx+lw/2,by+20.5,8.5,'#e8f4ef',undefined,700);
 if(served&&tp.premises){const pct=Math.min(1,d.subscribers/tp.premises);rvRect(bx+6,by+27,lw-12,3,2,'#ffffff40');rvRect(bx+6,by+27,(lw-12)*pct,3,2,'#ffd36b');}
 const who=tfPeople.find(p=>p.home===lot.id);if(who){const unread=tfUnread().some(l=>l.who===who.id),txt=`${who.short} ${unread?'✉️':tfMoodFor(who)}`;c.font='800 8.5px system-ui,-apple-system,sans-serif';const pw=c.measureText(txt).width+30,px=bx+lw/2-pw/2,py=by-12;rvRect(px,py-10,pw,20,10,'#fffaf0');const im=artFaceImg(who.id);if(im.complete&&im.naturalWidth)c.drawImage(im,px+2,py-8,16,16);else rvText(who.icon,px+10,py,9,'#000');rvText(txt,px+19+(pw-21)/2,py,8.5,'#5f4a1f');}
 // status flags along the top edge
 let fx=x+w/2;const fy=y+6;
 if(building){rvPill(fx,fy,`🚧 ${d.monthsRemaining} mo to go`,'#fff3d6','#854f0b');for(let i=0;i<3;i++){const cx=x+w/2-18+i*18,cy=y+h-6;c.fillStyle='#f08a24';c.beginPath();c.moveTo(cx-5,cy);c.lineTo(cx,cy-11);c.lineTo(cx+5,cy);c.fill();c.fillStyle='#fff';c.fillRect(cx-2.5,cy-6,5,2);}}
 else if(outage)rvPill(fx,fy,'⚡ Outage','#e24b4a','#fff');
 else if(served&&(d.satisfaction??75)<45)rvPill(fx,fy,'😟 Grumpy · may leave','#fff','#a32d2d');
 else{const mood=speedMood(d);if(served&&mood==='sad')rvPill(fx,fy,'😟 Wants more speed','#fff','#a32d2d');else if(served&&mood==='meh')rvPill(fx,fy,'😐 Wants more speed','#fff','#854f0b');}
 lot.board=null;
 if(rrBoards().includes(lot.id)){const fiber=rrRival()?.id==='fiber';c.font='800 9px system-ui';const bw=Math.max(c.measureText(fiber?'GO FIBER!':'SWITCH & SAVE!').width,c.measureText(rrRival()?.name??'Rival').width*.85)+18,bh=34,bx=side>0?x+w-bw-8:x+8,by=y-40;
  c.fillStyle='#6b5640';c.fillRect(bx+12,by+bh,3,22);c.fillRect(bx+bw-15,by+bh,3,22);
  rvRect(bx+2,by+2,bw,bh,6,'#00000030');rvRect(bx,by,bw,bh,6,'#ffffff');rvRect(bx+2,by+2,bw-4,bh-4,5,rrColor());
  rvText(fiber?'GO FIBER!':'SWITCH & SAVE!',bx+bw/2,by+12,9,'#fff');rvText(rrRival()?.name??'Rival',bx+bw/2,by+24,7.5,'#ffe7ea',undefined,700);
  rvPill(bx+bw/2,by-8,'🪧 Tap to answer','#fff','#a32d2d',8.5);lot.board={x:bx-6,y:by-18,w:bw+12,h:bh+42};}
 // Speed Wave weather: a cloud over neighborhoods that want more speed; a storm with rain when they are unhappy
 const wmood=served&&d.status==='active'?speedMood(d):null;
 if(wmood==='meh'||wmood==='sad'){const sad=wmood==='sad',sc=lot.board?.85:1,cx=lot.board?(side>0?x+8:x+w-8):x+w*(side>0?.35:.65),cy=lot.board?y-26:y-10;rvCloud(cx,cy,(sad?1.15:1)*sc,sad?'#5d6b78':'#9aa8b3');
  if(sad){c.strokeStyle='#7fb0d8';c.lineWidth=1.6;const off=rvStill?0:(t/70)%12;for(let i=0;i<5;i++){const rx=cx-18+i*9,ry=cy+10+((off+i*5)%12);c.beginPath();c.moveTo(rx,ry);c.lineTo(rx-3,ry+8);c.stroke();}}}
 const rivals=rivalsInDistrict(game,lot.id);if(!rivals.length&&lot.board){const vx=side>0?roadX+22:roadX-22-34,vy=sy-30;rvRect(vx+2,vy+2,34,16,4,'#00000030');rvRect(vx,vy,34,16,4,rrColor());rvRect(vx+(side>0?24:2),vy+3,8,10,2,'#cfe3f0');rvText('Rival',vx+(side>0?12:21),vy+8,7.5,'#fff');}
 if(rivals.length){const fiber=rivals[0].rival.id==='fiber',vx=side>0?roadX+22:roadX-22-34,vy=sy-30;lot.van={x:vx-8,y:vy-10,w:50,h:36};rvRect(vx+2,vy+2,34,16,4,'#00000030');rvRect(vx,vy,34,16,4,fiber?'#534ab7':'#d1495b');rvRect(vx+(side>0?24:2),vy+3,8,10,2,'#cfe3f0');rvText('Rival',vx+(side>0?12:21),vy+8,7.5,'#fff');}
 if(lot.fx==='online'){const age=(t-lot.born)/1000;for(let i=0;i<14;i++){const a=i/14*Math.PI*2+age*1.4,r=26+((age*26+i*3)%34);c.fillStyle=['#ffd36b','#5dcaa5','#f4b6c8','#85b7eb'][i%4];c.beginPath();c.arc(x+w/2+Math.cos(a)*r*1.4,y+40+Math.sin(a)*r*.7,3.2,0,Math.PI*2);c.fill();}rvPill(x+w/2,y-12,'🎉 Now online!','#1d9e75','#fff',10.5);}
 if(lot.fx==='alert'&&game.pendingDecision?.districtId===lot.id){const bob=Math.sin(t/250)*3;rvPill(x+w/2,y-12+bob,'❗ Needs a choice','#e24b4a','#fff',10);}
 if(lot.glint&&!lot.glint.taken){const gx=side>0?x-14:x+w+14,gy=y+h-20+lot.glint.dx*.4,pulse=rvStill?1:1+Math.sin(t/180)*.25;lot.glint.sx=gx;lot.glint.sy=gy;c.save();c.translate(gx,gy);c.scale(pulse,pulse);c.fillStyle='#fff7c2';c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?4:13;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();c.restore();rvText('✨',gx,gy,15,'#000');}
}
function rvDrawTruck(t,x,y){
 const c=rvCtx,bob=rvPaused||rvStill?0:Math.sin(t/90)*0.6;c.save();c.translate(x,y+bob);rvTruckLights=artVehicle(c,game.shop?.vehicle??'bucket',t,{logo:game.companyLogo??'⚡',night:rvPhase?.dark??0});c.restore();rvTruckAt=[x,y+bob];
}
let rvLights=[],rvPhase=null,rvTruckLights=null,rvTruckAt=null;const rvPatterns={};
function rvGroundPattern(season){const k='g'+season;if(k in rvPatterns)return rvPatterns[k];let p=null;try{const cv=document.createElement('canvas');cv.width=cv.height=96;const c=cv.getContext('2d'),r=artRng(season.length*17);
 c.strokeStyle=season==='winter'?'rgba(150,170,185,.16)':season==='autumn'?'rgba(150,110,50,.16)':'rgba(70,120,50,.16)';c.lineWidth=.8;c.beginPath();for(let i=0;i<14;i++){const x=r()*96,y=r()*96;c.moveTo(x-1.5,y);c.lineTo(x-.5,y-2.4);c.moveTo(x+.5,y);c.lineTo(x+1.5,y-2.4);}c.stroke();
 c.fillStyle=season==='winter'?'rgba(255,255,255,.7)':'rgba(255,255,255,.22)';for(let i=0;i<18;i++){c.beginPath();c.arc(r()*96,r()*96,.9+r(),0,7);c.fill();}
 if(season==='spring'||season==='summer'){for(let i=0;i<5;i++){c.fillStyle=['#f6a5bf','#fff3a6','#ffffff'][i%3];c.beginPath();c.arc(r()*96,r()*96,1.3,0,7);c.fill();}}
 p=rvCtx.createPattern(cv,'repeat');}catch{}return rvPatterns[k]=p;}
function rvAsphaltPattern(){if('a' in rvPatterns)return rvPatterns.a;let p=null;try{const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),r=artRng(5);for(let i=0;i<90;i++){c.fillStyle=r()>.5?'rgba(255,255,255,.10)':'rgba(0,0,0,.12)';c.fillRect(r()*64,r()*64,1.2,1.2);}p=rvCtx.createPattern(cv,'repeat');}catch{}return rvPatterns.a=p;}
function rvDraw(t){
 rvStill=shouldReduceMotion();
 const c=rvCtx;c.setTransform(rvDpr,0,0,rvDpr,0,0);const season=seasonForMonth(game.month).id,theme=game.shop?.theme??'classic';rvLights=[];rvPhase=artDayPhase();
 let ground=rvSeasonGround[season]??'#cfe6b4';if(theme==='tropical'&&season!=='winter')ground=artMix(ground,'#f1dfa8',.3);c.fillStyle=ground;c.fillRect(0,0,rvW,rvH);
 const pat=rvGroundPattern(season);if(pat){pat.setTransform?.(new DOMMatrix([1,0,0,1,0,rvDist%96]));c.fillStyle=pat;c.fillRect(0,0,rvW,rvH);}
 const top=rvDist+rvH*0.74+40,bottom=rvDist-rvH*0.3-40,treeKind=theme==='tropical'?'palm':theme==='mountain'?'pine':null;
 // trees, bushes, rocks and the odd pond between the neighborhoods
 for(let wy=Math.floor(bottom/46)*46;wy<top;wy+=46){const b=Math.floor(wy/46),sy=rvScreenY(wy),rx=rvRoadX(wy);for(const side of [-1,1]){const r=rvHash(b*3+(side>0?1:2)),r2=rvHash(b*7+(side>0?4:9));const edge=side>0?rx+38:rx-38,far=side>0?rvW:0,x=edge+(far-edge)*(.15+.8*r2);
   if(r<.5)artTree(c,x,sy,11+r2*8,season,b*2+side,treeKind??(r<.16?'pine':'round'));else if(r<.72)artBush(c,x,sy,5+r2*3,season,b+side);else if(r<.8){artBlob(c,x,sy,4+r2*3,3+r2*2,'#b9b2a6',{lw:.9});}else if(r>.97&&season!=='winter'){artBlob(c,x,sy,24,11,'#8cc6e0',{lw:1.1});c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=1;c.beginPath();c.moveTo(x-10,sy-2);c.lineTo(x-2,sy-2);c.moveTo(x+4,sy+3);c.lineTo(x+12,sy+3);c.stroke();}}}
 // road
 c.lineCap='round';c.lineJoin='round';const path=(w,col)=>{c.beginPath();for(let wy=bottom;wy<=top;wy+=10){const x=rvRoadX(wy),y=rvScreenY(wy);wy===bottom?c.moveTo(x,y):c.lineTo(x,y);}c.strokeStyle=col;c.lineWidth=w;c.stroke();};
 if(rvFork){const fy=rvFork.wy,split=fy,end=fy+RV_SEG*1.4;for(let lane=0;lane<3;lane++){const off=(lane-1)*rvW*0.26,chosen=rvFork.choice===lane,faded=rvFork.choice!==null&&!chosen;c.beginPath();for(let wy=split;wy<=end;wy+=8){const u=(wy-split)/(end-split),bend=Math.sin(u*Math.PI)*off,x=rvRoadX(wy)+bend,y=rvScreenY(wy);wy===split?c.moveTo(x,y):c.lineTo(x,y);}c.strokeStyle=faded?'#c8c2b0':'#8c8f96';c.lineWidth=faded?20:34;c.setLineDash(faded?[6,8]:[]);c.stroke();c.setLineDash([]);
}}
 path(61,'#4b3a2f');path(58,season==='winter'?'#eceae4':'#e6dfcd');path(49,'#c9c1ae');path(44,'#4b3a2f');path(42,'#6f727a');path(34,'#7b7e86');
 const ap=rvAsphaltPattern();if(ap){ap.setTransform?.(new DOMMatrix([1,0,0,1,0,rvDist%64]));path(40,ap);}
 c.lineDashOffset=-(((bottom%26)+26)%26);c.setLineDash([12,14]);path(2.6,'#f3e7b5');c.setLineDash([]);c.lineDashOffset=0;
 if(season==='winter'){c.setLineDash([3,9]);path(52,'rgba(255,255,255,.55)');c.setLineDash([]);}
 // poles with street lamps and the cable between them
 const poles=[];for(let wy=Math.floor(bottom/110)*110;wy<top;wy+=110)poles.push([rvRoadX(wy)+34,rvScreenY(wy)]);
 c.strokeStyle='rgba(47,42,39,.7)';c.lineWidth=1;c.beginPath();poles.forEach(([x,y],i)=>{if(!i)return;const[px,py]=poles[i-1];c.moveTo(px,py-20);c.quadraticCurveTo((px+x)/2+2,(py+y)/2-12,x,y-20);});c.stroke();
 for(const[x,y]of poles){c.fillStyle='rgba(60,50,40,.18)';c.beginPath();c.ellipse(x+3,y+1,4,1.6,0,0,7);c.fill();artPoly(c,[[x-1.6,y],[x+1.6,y],[x+1.3,y-24],[x-1.3,y-24]],'#8a6a45',{lw:.9});artLine(c,[[x-6,y-20],[x+6,y-20]],'#6b5640',1.8);artLine(c,[[x,y-16],[x-9,y-18]],'#5a5a5a',1.4);artPoly(c,[[x-12,y-18.5],[x-7,y-18.5],[x-8,y-16],[x-11,y-16]],'#e8e2cf',{lw:.8});rvLights.push([x-9.5,y-15,0,'lamp']);}
 // lots, then the truck
 const k0=Math.floor(bottom/RV_LOT_GAP),k1=Math.ceil(top/RV_LOT_GAP),shown=[];for(let k=k0;k<=k1;k++){const lot=rvLotAt(k);if(!lot)continue;if(rvFork&&lot.wy>rvFork.wy-RV_SEG*.2&&lot.wy<rvFork.wy+RV_SEG*1.5){lot.hit=null;continue;}rvDrawLot(lot,season,t,'art');shown.push(lot);}
 for(const k of [...rvLots.keys()])if(k<k0-2)rvLots.delete(k);
 let tx=rvRoadX(rvDist);if(rvFork&&rvFork.choice!==null){const split=rvFork.wy,end=split+RV_SEG*1.4;if(rvDist>=split&&rvDist<=end){const u=(rvDist-split)/(end-split);tx+=Math.sin(u*Math.PI)*(rvFork.choice-1)*rvW*0.26;}}
 rvDrawTruck(t,tx,rvScreenY(rvDist));
 // day and night: darken the scene, then let windows, lamps and headlights glow
 artNightOverlay(c,rvPhase);const night=rvPhase.dark/.72;
 if(night>.05){c.globalCompositeOperation='screen';for(const[x,y,r,kind]of rvLights){if(kind==='lamp'){artGlow(c,x,y+10,26,'rgba(255,214,140,A)',.55*night);artGlow(c,x,y,5,'rgba(255,250,220,A)',.95*night);}else{artGlow(c,x,y,r*2.4,'rgba(255,205,110,A)',.6*night);artGlow(c,x,y,r*.7,'rgba(255,240,190,A)',.9*night);}}c.globalCompositeOperation='source-over';
  if(rvTruckAt)artVehicleLights(c,rvTruckLights??{head:[],tail:[]},rvTruckAt[0],rvTruckAt[1],night);}
 // week posts and month gates
 for(let k=Math.floor(bottom/RV_SEG);k*RV_SEG<top;k++){const wy=k*RV_SEG,y=rvScreenY(wy),x=rvRoadX(wy),w=((k%WEEKS_PER_MONTH)+WEEKS_PER_MONTH)%WEEKS_PER_MONTH;
  if(w===0){const m=k/WEEKS_PER_MONTH+1,ofYear=((m-1)%12)+1;artPoly(c,[[x-31,y+2],[x-28,y+2],[x-28,y-22],[x-31,y-22]],'#8a6a45',{lw:.8});artPoly(c,[[x+27,y+2],[x+30,y+2],[x+30,y-22],[x+27,y-22]],'#8a6a45',{lw:.8});rvRect(x-34,y-34,68,16,6,'#173143');c.strokeStyle='#4b3a2f';c.lineWidth=1;c.beginPath();c.roundRect(x-34,y-34,68,16,6);c.stroke();rvText(`Month ${ofYear}`,x,y-26,9,'#fff');}
  else{rvRect(x-26,y-6,9,12,2,'#fff');rvText(String(w),x-21.5,y,8,'#5f5e5a');}}
 if(rvFork&&rvFork.choice===null){const split=rvFork.wy,end=split+RV_SEG*1.4;Object.values(yearPlans).forEach((p,lane)=>{const off=(lane-1)*rvW*0.26,u=.42,wy=split+(end-split)*u,x=rvRoadX(wy)+Math.sin(u*Math.PI)*off,y=rvScreenY(wy);c.fillStyle='#6b5640';c.fillRect(x-1.5,y-8,3,16);rvRect(x-21,y-34,42,26,7,'#fff8e6');rvText(p.icon,x,y-21,15,'#000');});}
 for(const lot of shown)rvDrawLot(lot,season,t,'labels');
 // sky: clouds gather while a Speed Wave is on its way; a grey front hangs over town while one is under way
 const waveDue=game.speedWaves?.heralded,waveOn=Boolean(game.pendingSpeedWave)||game.districts.some(d=>d.status==='active'&&speedMood(d)==='sad');
 if(waveOn){const g=c.createLinearGradient(0,0,0,150);g.addColorStop(0,'rgba(60,76,92,.30)');g.addColorStop(1,'rgba(60,76,92,0)');c.fillStyle=g;c.fillRect(0,0,rvW,150);}
 if(waveDue||waveOn){const drift=rvStill?0:t*.012;for(let i=0;i<5;i++){const x=((i*rvW/4+drift+i*37)%(rvW+120))-60,y=18+(i%2)*14;rvCloud(x,y,waveOn?1.25:1,waveOn?'#8795a1':'#c8d2d9');}}
 // floaters
 rvFloaters=rvFloaters.filter(f=>t-f.t0<1600);for(const f of rvFloaters){const a=(t-f.t0)/1600,rise=rvStill?0:a*30;c.globalAlpha=rvStill?1:1-a;rvRect(f.x-26,f.y-rise-10,52,20,10,f.bg??'#ffffffe0');rvText(f.text,f.x,f.y-rise,10.5,f.col??'#145a4c');c.globalAlpha=1;}
 if(rvPaused&&!rvRoot.querySelector('.rv-hint')&&!rvRoot.querySelector('.rv-fork')){rvRect(rvW/2-46,rvH*0.5-15,92,30,15,'#173143cc');rvText('Paused',rvW/2,rvH*0.5,12,'#fff');}
}

// ----- Road action cards: tap a neighborhood, badge, rival van or pop-up to act on it ---------
let rvCardId=null;
function rvCardActions(id,focus){
 const d=game.districts.find(x=>x.id===id),tp=byId(id);if(!d||!tp)return null;const acts=[],served=d.status==='active'||d.status==='upgrading';
 const goDepot=()=>{ntShow('depot');dpOpenDistrict(id);};
 if(rrBoards().includes(id)){const cost=billboardAnswerCost(game,id);acts.push({key:'billboard',label:`🪧 Answer the billboard · ${money(cost)}`,primary:true,disabled:!canFundPurchase(cost),run:()=>rrAnswer(id)});}
 if(game.pendingDecision?.districtId===id)acts.push({key:'decide',label:'❗ Decide now',primary:!acts.length,run:()=>showDecision()});
 if(d.deferredRepair)acts.push({key:'fix',label:'🛠 Fix it',primary:!acts.length,run:()=>showRepairOptions(id)});
 const rush=rvRushCost(id);if(rush!==null)acts.push({key:'rush',label:`⚡ Rush the repair · ${money(rush)}`,primary:!acts.length,disabled:game.bankrupt||game.cash<rush,run:()=>rvRushOutage(id)});
 const mood=served?speedMood(d):null;if(mood&&mood!=='happy'){let cost=null;try{cost=tuneUpCost(game,id);}catch{}if(cost!==null)acts.push({key:'tuneup',label:`📶 Tune-Up · ${money(cost)}`,primary:!acts.length,disabled:!canFundPurchase(cost),run:()=>doTuneUp(id)});}
 if((d.status==='building'||d.status==='upgrading')&&(game.shop?.wrenches??0)>0&&d.monthsRemaining>1)acts.push({key:'wrench',label:`🔧 Use a wrench (${game.shop.wrenches} left)`,primary:!acts.length,run:()=>{try{game=useWrench(game,id);save();render();toast(`🔧 Crews sped up! ${game.districts.find(x=>x.id===id).monthsRemaining} months to go.`);}catch(e){toast(e.message);}}});
 const rivals=rivalsInDistrict(game,id);if(rivals.length&&(focus==='rival'||served))acts.push({key:'rival',label:`⚔️ ${focus==='rival'?'See what the rival is doing':'Rival nearby'}`,primary:focus==='rival'&&!acts.length,run:()=>showRivalPressure()});
 if(d.status==='unserved')acts.push({key:'build',label:`🏗️ Plan a build · from ${money(projectCost(game,id,'wireless'))}`,primary:!acts.length,run:goDepot});
 else if(served&&d.capacity>0&&d.subscribers/d.capacity>=.88&&d.capacity<tp.premises)acts.push({key:'room',label:'📦 Add room for more neighbors',primary:!acts.length,run:goDepot});
 if(focus==='rival'){const i=acts.findIndex(a=>a.label.startsWith('⚔️'));if(i>0){const [r]=acts.splice(i,1);acts.forEach(a=>a.primary=false);r.primary=true;acts.unshift(r);}}
 const who=tfPeople.find(p=>p.home===id);if(who){const l=tfUnread().find(x=>x.who===who.id);if(l)acts.splice(acts.findIndex(a=>!a.primary)<0?acts.length:acts.findIndex(a=>!a.primary),0,{key:'letter',label:`✉️ Read ${who.short}’s letter`,run:()=>tfShowLetter(l)});}
 acts.push({key:'depot',label:'🏠 More options at the depot',run:goDepot});
 const st=dpStatusWord(d),line=served?`${d.subscribers.toLocaleString()} of ${tp.premises.toLocaleString()} homes · ${Math.round(d.satisfaction)}/100 happy${rvOutageText(d)}${rrBoards().includes(id)?` · 🪧 ${rrRival()?.name} is tempting neighbors away`:''}`:d.status==='building'?`Crews at work · ${d.monthsRemaining} months to go`:`${tp.premises.toLocaleString()} homes waiting for service`;
 const whoLine=who&&tfState().people[who.id].stage!=='none'?`${who.name} lives here · ${tfStatus(who)} ${tfMoodFor(who)}`:who?`${who.name} lives here`:null;
 return {title:`${tp.name}`,badge:st,line,acts,whoLine,who};
}
function rvActionCard(id,focus){
 const info=rvCardActions(id,focus);if(!info)return;const opener=rvCardOpener;rvCloseCard();rvCardOpener=opener;rvCardId=id;
 const scene=rvRoot.querySelector('[data-rv-scene]'),card=document.createElement('div');card.className='rv-card';card.setAttribute('role','dialog');card.setAttribute('aria-label',info.title);card.tabIndex=-1;card.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();rvCloseCard();}});
 card.innerHTML=`<div class="rv-card-head"><strong>${escapeHtml(info.title)}</strong><b>${escapeHtml(info.badge)}</b><button type="button" class="rv-card-x" data-rv-card-close aria-label="Close">×</button></div><p>${escapeHtml(info.line)}</p>${info.whoLine?`<p class="rv-card-who">${info.who?tfFace(info.who,22):''}${escapeHtml(info.whoLine)}</p>`:''}<div class="rv-card-acts">${info.acts.map((a,i)=>`<button type="button" class="${a.primary?'primary':''}" data-rv-act="${i}"${a.disabled?' disabled':''}>${escapeHtml(a.label)}</button>`).join('')}</div>`;
 card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.hasAttribute('data-rv-card-close')){rvCloseCard();return;}const a=info.acts[Number(b.dataset.rvAct)];rvCloseCard();if(a)ntEvent('road_action',{kind:a.key});try{a?.run();}catch(err){toast(err.message);}});
 scene.append(card);card.focus({preventScroll:true});
}
function rvCloseCard(){const card=rvRoot?.querySelector('.rv-card'),hadFocus=card?.contains(document.activeElement);card?.remove();rvCardId=null;if(hadFocus&&rvCardOpener?.isConnected&&ntScreen==='road')rvCardOpener.focus({preventScroll:true});rvCardOpener=null;}

// ----- Story guide: Mack & Pooch point the way on the road and at the depot (Story mode only) ---
const ntPups={Mack:'/images/dog-dark.webp',Pooch:'/images/dog-tan.webp'};
let ntCoachShowing=null;
function ntStoryOn(){return game?.experience==='story'&&game.storyCampaign&&!game.storyCampaign.complete;}
function ntSeenTip(id){return (game.storyCampaign?.roadTips??[]).includes(id);}
function ntTips(){
 const ds=game.districts,built=ds.some(d=>d.status!=='unserved'),building=ds.some(d=>d.status==='building'),online=ds.some(d=>d.status==='active'||d.status==='upgrading');
 const chapterReady=Boolean(document.querySelector('#story-campaign-card [data-story-continue],#story-campaign-card [data-story-next]'));
 const sheet=dpSheet?.kind==='district'?ds.find(d=>d.id===dpSheet.id):null;
 return [
  {id:`chapter-road-${game.storyCampaign?.chapter??0}`,when:()=>ntScreen==='road'&&chapterReady,pup:'Pooch',line:'Chapter goal reached! Stop at the depot to start the next chapter.',target:'[data-rv-depot]'},
  {id:`chapter-depot-${game.storyCampaign?.chapter??0}`,when:()=>ntScreen==='depot'&&chapterReady&&!dpSheet,pup:'Pooch',line:'Here’s your story card. Tap Continue on it to begin the next chapter.',target:'.dp-story'},
  {id:'road-welcome',when:()=>ntScreen==='road'&&!built,pup:'Mack',line:`Welcome to ${game.cityName}! Every month is a drive through town. Let’s stop at the depot and plan our first neighborhood.`,target:'[data-rv-depot]'},
  {id:'depot-map',when:()=>ntScreen==='depot'&&!built&&!dpSheet,pup:'Pooch',line:'This is our town map. Tap a neighborhood to see what it takes to connect it.',target:'.dp-map',top:true},
  {id:'sheet-tech',when:()=>ntScreen==='depot'&&sheet&&sheet.status==='unserved'&&!built,pup:'Mack',line:'Pick a network, then tap Plan. Classic Coax is a solid start: plenty of room at a fair price.',target:'.dp-techs',top:true},
  {id:'after-build',when:()=>ntScreen==='depot'&&building&&!dpSheet,pup:'Pooch',line:'Crews are on it! Head back on the road and watch them work. Time only moves while you drive.',target:'[data-dp-drive]',top:true},
  {id:'road-tap',when:()=>ntScreen==='road'&&built,pup:'Mack',line:'Tap any neighborhood, badge or rival van to act on it right here on the road.',target:'[data-rv-scene]',top:true},
  {id:'road-tray',when:()=>ntScreen==='road'&&rvTrayItems().some(x=>x.kind!=='story'&&x.kind!=='cash'),pup:'Pooch',line:'Choices wait down here. Skip one and Mack picks the safe option at the end of the month.',target:'[data-rv-tray]',top:true},
  {id:'road-letter',when:()=>ntScreen==='road'&&tfUnread().length>0,pup:'Pooch',line:'A neighbor wrote to you! Letters show how people’s lives change with your network. Tap the letter to read it.',target:'[data-rv-tray]',top:true},
  {id:'road-online',when:()=>ntScreen==='road'&&online,pup:'Mack',line:'Our first neighbors are online! Watch the windows light up as more homes join each week.',target:null,top:true},
  {id:'depot-needs',when:()=>ntScreen==='depot'&&!dpSheet&&dpNeeds.length>0&&built,pup:'Pooch',line:'“Needs you” shows the most useful things to do right now. Start there when you’re not sure.',target:'.dp-needs',top:true},
  {id:'depot-rooms',when:()=>ntScreen==='depot'&&!dpSheet&&online,pup:'Mack',line:'Rooms hold everything else: building, money, people and your company. Time stays paused while you look around.',target:'.dp-rooms',top:true},
 ];
}
function ntCoachCheck(){
 if(!rvRoot||!ntStoryOn()||!$('modal').classList.contains('hidden')||rvRoot.querySelector('.rv-hint'))return;
 if(tfLetterOpen||rcActive){ntCoachHide();return;}
 const tips=ntTips(),tip=tips.find(t=>!ntSeenTip(t.id)&&t.when());
 if(ntCoachShowing&&ntCoachShowing===tip?.id)return;ntCoachHide();
 if(!tip)return;
 ntCoachShowing=tip.id;const el=document.createElement('div');el.className='nt-coach';el.setAttribute('role','status');
 el.innerHTML=`<img src="${ntPups[tip.pup]}" alt="" loading="lazy"><div><small>${tip.pup} says</small><p>${escapeHtml(tip.line)}</p><button type="button">Got it</button></div>`;
 el.querySelector('button').addEventListener('click',()=>{game.storyCampaign.roadTips??=[];if(!ntSeenTip(tip.id)){game.storyCampaign.roadTips.push(tip.id);ntEvent('story_tip',{kind:tip.id.replace(/-\d+$/,'')});}ntCoachDismissed=tip.id;save();ntCoachHide();ntCoachCheck();});
 document.body.append(el);
 const t=tip.target?(rvRoot.querySelector(tip.target)??document.querySelector(tip.target)):null;
 if(t){t.classList.add('nt-coach-target');if(ntScreen==='depot'&&!t.closest('.rv-bottom'))t.scrollIntoView?.({block:'nearest'});}
 // keep the bubble on the opposite half of the screen from what it points at
 const r=t?.getBoundingClientRect(),mid=r?(r.top+r.bottom)/2:innerHeight;if(r&&mid>innerHeight*.5)el.classList.add('top');
}
let ntCoachDismissed=null;
function ntCoachHide(){document.querySelector('.nt-coach')?.remove();document.querySelectorAll('.nt-coach-target').forEach(e=>e.classList.remove('nt-coach-target'));ntCoachShowing=null;}
// ----- Time ------------------------------------------------------------------------------------
function rvWeekStep(){
 rcTouch();
 const preview=previewMonth();
 if(weekIndex>=WEEKS_PER_MONTH-1){
  const notes=rvApplyDefaults();rvTraySeen=new Map([...rvTraySeen].filter(([k])=>rvTrayItems().some(x=>x.key===k)));
  if(notes.length){save();rvRibbon(notes[0]);if(notes.length>1)setTimeout(()=>toast(notes.slice(1).join(' ')),900);}
  const before=game.month;stepMonth(false);
  if(game.month===before&&$('modal').classList.contains('hidden')&&!game.bankrupt){rvPaused=true;rvRibbon('⚠️ This month couldn’t close. The drive is paused so it won’t repeat. Try the depot, then drive again.');}
  rvRenderTray();rvRenderHud();rvRenderControls();ntCoachCheck();return;
 }
 weekIndex++;showWeek(weekIndex);rvRenderHud();rvRenderTray();
 if(preview){for(const lot of rvLots.values()){const sy=rvScreenY(lot.wy);if(sy<0||sy>rvH)continue;const add=weekShare(preview.adds.get(lot.id)??0,weekIndex);if(add>0)rvFloaters.push({x:rvRoadX(lot.wy)+lot.side*(46+Math.min(150,rvW*.36)/2),y:sy-70,text:`🏠 +${add}`,t0:performance.now(),lot});}}
}
function rvLoop(now){
 if(!rvActive)return;const dt=Math.min(80,now-rvLast);rvLast=now;
 if(timeMode!=='paused')stopTime();
 if(rcActive){rcStep(now);rvDraw(now);rvPlaceForkSigns();rvFrame=requestAnimationFrame(rvLoop);return;}
 const modalOpen=!$('modal').classList.contains('hidden'),blocked=modalOpen||game.bankrupt||rvRoot.querySelector('.rv-hint')||rvCardId||(ntCoachShowing&&ntScreen==='road')||rvRoot.querySelector('[data-rv-alt]').contains(document.activeElement)||tfLetterOpen;
 if(rvFork&&rvFork.choice===null&&rvDist>=rvFork.wy-RV_SEG*.35){rvShowForkPanel();}
 else if(!rvPaused&&!blocked){
  const target=(game.month*WEEKS_PER_MONTH+weekIndex+1)*RV_SEG,reduce=shouldReduceMotion(),weekMs=rvWeekMs(),rate=RV_SEG/weekMs;
  rvDist=Math.min(target,rvDist+dt*rate*(reduce?0:1));if(reduce){rvWeekAnchor+=dt;if(rvWeekAnchor>=weekMs){rvWeekAnchor=0;rvDist=target;}}
  if(rvDist>=target-0.01){rvDist=target;rvWeekStep();}
 }
 if(rvFork&&rvFork.choice!==null&&rvDist>rvFork.wy+RV_SEG*1.6)rvFork=null;
 if(!rvFork&&yearReviewDue())rvMakeFork();
 rvDraw(now);rvPlaceForkSigns();rvAltSync();rvFrame=requestAnimationFrame(rvLoop);
}
function rvCollect(lot){const g=lot.glint;if(!g||g.taken)return;g.taken=true;const kind=g.kind;try{kind.grant(game);}catch{}game.routeFinds??={count:0,byKind:{}};game.routeFinds.count++;game.routeFinds.byKind[kind.id]=(game.routeFinds.byKind[kind.id]??0)+1;save();ntEvent('road_find',{kind:kind.id});rvFloaters.push({x:g.sx,y:g.sy-10,text:`${kind.icon} Found!`,t0:performance.now(),bg:'#fff7c2',col:'#854f0b'});rvRibbon(`${kind.icon} ${kind.name}! ${kind.line}`);rvRenderControls();rvRenderHud();}
function rvAltSync(){
 const host=rvRoot?.querySelector('[data-rv-alt]');if(!host)return;
 const items=[];for(const lot of [...rvLots.values()].sort((a,b)=>b.wy-a.wy)){if(!lot.hit||lot.hit.y<0||lot.hit.y+lot.hit.h>rvH)continue;const d=game.districts.find(x=>x.id===lot.id),tp=byId(lot.id);if(!d||!tp)continue;
  const st=dpStatusWord(d),extra=game.pendingDecision?.districtId===lot.id?', a choice is waiting':d.deferredRepair?', needs a repair':'';
  const who=tfPeople.find(p=>p.home===lot.id);items.push({key:`d:${lot.id}`,label:`${tp.name}: ${st}${d.subscribers?`, ${d.subscribers.toLocaleString()} customers`:''}${extra}${who?`, home of ${who.name}`:''}`,run:()=>rvActionCard(lot.id)});
  if(lot.board)items.push({key:`b:${lot.id}`,label:`Rival billboard in ${tp.name}: answer it`,run:()=>rvActionCard(lot.id,'billboard')});
  if(lot.van)items.push({key:`v:${lot.id}`,label:`Rival van near ${tp.name}`,run:()=>rvActionCard(lot.id,'rival')});
  if(lot.glint&&!lot.glint.taken&&lot.glint.sx!==undefined)items.push({key:`g:${lot.id}`,label:`Pick up the sparkle near ${tp.name}`,run:()=>{rvCollect(lot);rvAltSync();}});}
 const sig=items.map(x=>x.key+x.label).join('|');if(sig===host.dataset.sig)return;host.dataset.sig=sig;
 const had=host.contains(document.activeElement)?document.activeElement.dataset.key:null;rvAltItems=items;
 host.innerHTML=items.map((x,i)=>`<button type="button" data-key="${escapeHtml(x.key)}" data-i="${i}">${escapeHtml(x.label)}</button>`).join('');
 if(had)(host.querySelector(`[data-key="${CSS.escape(had)}"]`)??host.querySelector('button'))?.focus();
}
let rvAltItems=[];
function rvTap(e){
 if(!rvActive||rcActive)return;const r=rvCanvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 for(const lot of rvLots.values()){const g=lot.glint;if(!g||g.taken||g.sx===undefined)continue;if(Math.hypot(g.sx-x,g.sy-y)<30){rvCollect(lot);return;}}
 const inside=(r)=>r&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
 for(const lot of rvLots.values())if(inside(lot.board)){rvActionCard(lot.id,'billboard');return;}
 for(const lot of rvLots.values())if(inside(lot.van)){rvActionCard(lot.id,'rival');return;}
 const now=performance.now();for(const f of rvFloaters){const a=(now-f.t0)/1600,fy=f.y-(rvStill?0:a*30);if(f.lot&&Math.abs(x-f.x)<34&&Math.abs(y-fy)<18){rvActionCard(f.lot.id);return;}}
 for(const lot of rvLots.values())if(inside(lot.hit)){rvActionCard(lot.id);return;}
}

// ---------------------------------------------------------------------------------------------
// Depot: a paused planning stop. The town map, the story card, and six rooms that group every
// planning desk. Rooms and the neighborhood sheet call the same game functions the old screen
// used (the old screen stays in the page, hidden, so its working buttons can be reused).
let dpSheet=null,dpTilesCache=[],dpNeeds=[],dpPlanBase=null;

function dpRivalStatus(){const attacks=(game.boardAlerts??[]).filter(e=>e.type==='competitor').length,contested=game.districts.filter(d=>d.competitorBonus>.04||rivalsInDistrict(game,d.id).length).length;return attacks?`${attacks} under attack`:contested?`${contested} contested`:'Quiet';}
function dpCareerName(){return careerStages[game.career?.stage??0]?.name??'Startup';}
function dpTrophies(){return `${cabinetCount()} / ${Object.values(metricTargets).reduce((n,t)=>n+t.length,0)} trophies`;}
function dpPayroll(){return Math.round((game.staff??0)*2400*modes[game.mode].operatingMultiplier+specialistPayroll(game)+Object.keys(game.regionManagers??{}).filter(k=>game.regionManagers[k]).length*regionManagerSalary);}
function dpBid(){const done=game.expansion>=20,cool=Math.max(0,(game.greenfieldRetryMonth??0)-game.month),min=done?0:greenfieldBidCost(game.expansion,2),max=done?0:greenfieldBidCost(game.expansion,6);return {done,cool,min,max,ok:!done&&!game.bankrupt&&!cool&&game.cash>=max,sub:done?'All 20 territory bids are complete':cool?`Try again in ${cool} month${cool===1?'':'s'}`:game.cash>=max?`Play a bid game to win 2–6 neighborhoods · ${money(min)}–${money(max)}`:`Opens at ${money(max)} cash`};}
const dpPriceNames={value:'Value',standard:'Standard',premium:'Premium'};
// Outages from a big incident count down on their own (no repair bill). These keep the card, sheet and
// road pill telling the same story and offer a paid rush.
function rvRushCost(id){try{return outageRushCost(game,id);}catch{return null;}}
function rvOutageText(d){const m=d.outageMonths??0;if(!(m>0))return '';return d.deferredRepair?' · ⚡ outage, needs a repair':` · ⚡ outage, ${m} month${m===1?'':'s'} to fix`;}
function rvRushOutage(id){
 const name=byId(id)?.name??'This neighborhood';
 try{const cost=outageRushCost(game,id);game=rushOutageRepair(game,id);save();render();rvRibbon(`⚡ ${name} is back online! Rushed repairs: ${money(cost)}.`);}catch(err){toast(err.message);return;}
 rvRenderTray();rvRenderHud();if(ntScreen==='depot')dpRender();
}
function dpStatusWord(d){return d.status==='active'?((d.outageMonths??0)>0?'Outage':'Online'):d.status==='upgrading'?'Upgrading':d.status==='building'?'Building':'Open to build';}
function dpCounts(){const ds=game.districts;return {online:ds.filter(d=>d.status==='active'||d.status==='upgrading').length,building:ds.filter(d=>d.status==='building').length,open:ds.filter(d=>d.status==='unserved').length};}
function dpItemCount(){try{return inventoryItems().reduce((n,x)=>n+x.quantity,0);}catch{return 0;}}
function dpFlow(){const l=game.history.at(-1);return l?`${l.operatingCashFlow>=0?'+':'−'}${money(Math.abs(l.operatingCashFlow))} last month`:'No months yet';}
function dpRegionCount(){return Math.ceil(game.districts.length/regionSize);}
function dpRegionDistricts(r){return game.districts.slice(r*regionSize,(r+1)*regionSize);}
function dpRegionLive(r){return dpRegionDistricts(r).some(d=>d.status==='active'||d.status==='upgrading');}
// ----- Rooms ---------------------------------------------------------------------------------
const dpRooms=[
 {id:'build',icon:'🏗️',name:'Build',sub:()=>{const c=dpCounts();return `${c.online} online · ${c.building} building · ${c.open} open`;}},
 {id:'money',icon:'💰',name:'Money',sub:()=>`${money(game.cash)} · ${dpFlow()}`},
 {id:'people',icon:'👥',name:'People',sub:()=>{const need=staffNeeded(game),alerts=(game.boardAlerts??[]).length;return `${game.staff??0} on the team${game.staff<need?' · needs '+(need-game.staff):''} · rivals ${dpRivalStatus().toLowerCase()}${alerts?` · ${alerts} offer${alerts===1?'':'s'}`:''}`;}},
 {id:'company',icon:'🏢',name:'Company',sub:()=>`${dpCareerName()} · 🧰 ${dpItemCount()} items`},
];
const T=(icon,name,sub,act,opts={})=>({icon,name,sub,act,...opts});
function dpTiles(room){
 if(room==='build')return [
  T('🗺️','Territory opportunities','New places to grow',()=>showTerritoryOpportunities()),
 ];
 if(room==='money')return [
  T('💵','Full cash flow details','Every cost, payment and project',()=>showCashFlowDesk()),
  T('🏦','Borrow money',`${activeLoanCount(game)} of 3 loans in use`,()=>showFinancing()),
 ];
 if(room==='people')return [
  T('⚔️','Full rival details','Region by region',()=>showRivalPressure()),
  T('😊','Townspeople','How neighbors feel about you',()=>showTownspeopleInsights()),
  T('📰','Town Hall','Invitations and community stories',()=>showCommunityStories()),
  T('🛠️','Network care','Keep neighborhoods running smoothly',()=>showNetworkCareDesk()),
  T('🛡️','Ready Crew Center','Protection plans for storms and trouble',()=>showReadyCrewCenter(),{off:!readyCrewCenterUnlocked(game),offNote:'Opens as your network grows'}),
  T('🔬','Discovery Center','Research lasting company upgrades',()=>showDiscoveryCenter(),{off:!discoveryCenterUnlocked(game),offNote:'Opens as your network grows'}),
  T('🏢','Companies for sale','Buy a smaller network',()=>showAcquisitionDesk(),{off:!canScoutAcquisitions(game),offNote:'Opens as your network grows'}),
  T('📋','Full team details','Every role, cost and effect',()=>showCrewCosts()),
  T('🗺️','Full region details','Every regional setting',()=>showRegionalManagement()),
 ];
 if(room==='company')return [
  T('🎒','Tool chest',`${dpItemCount()} items · ${game.routeFinds?.count??0} road finds`,()=>showInventory()),
  T('🚚','Garage',`Driving the ${artVehicleName(game.shop?.vehicle)} · ${(game.shop?.vehicles??['bucket']).length} of ${vehicleCatalog.length}`,()=>showGarage()),
  T('🛍️','Tycoon Shop','Wrenches, repair kits and boosts',()=>showShop()),
  T('🧺','Territory Supply Shop','One-use supplies for your neighborhoods',()=>openTerritorySupplyShop(),{off:!(game.mapDiscoveries??[]).includes('territory-supply-shop'),offNote:'Find it on the town map first'}),
  T('✨','Road finds',`${game.routeFinds?.count??0} found on the road so far`,()=>{const k=game.routeFinds?.byKind??{};openModal('✨ Road finds',`<p>Sparkles you tapped while driving.</p><div class="inventory-list">${rvFindKinds.filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i).map(x=>`<div><span>${x.icon} ${escapeHtml(x.name)}</span><strong>×${k[x.id]??0}</strong><small>${escapeHtml(x.line)}</small></div>`).join('')}</div>`);}),
  T('🏅','Achievements',dpTrophies(),()=>showAchievementCabinet()),
  T('⭐','Reputation',`${Math.round(game.reputation??0)} / 100 town trust`,()=>showReputationDesk()),
  T('🏛️','Headquarters & legacy','Your company home and story so far',()=>showLegacyCollection()),
  T('🎮','Challenges','Quick mini-games for prizes',()=>showArcadeHub()),
  T('🧠','CEO insights','Tips on what to do next',()=>showCEOInsights()),
  T('⚙️','Settings','Sound, motion, text size and more',()=>showSettings()),
  T('↻','Start a new company','Replaces this saved game',()=>$('new-game').click()),
 ];
 return [];
}
function dpTileHtml(x,i){return `<button type="button" class="dp-tile${x.off?' off':''}" data-dp-tile="${i}"${x.off?' aria-disabled="true"':''}><span>${x.off?'🔒':x.icon}</span><strong>${escapeHtml(x.name)}</strong><small>${escapeHtml(x.off?x.offNote:x.sub)}</small></button>`;}

function dpCashCard(){
 const h=game.history,l=h.at(-1);if(!l)return `<section class="dp-card"><h3>💵 Cash flow</h3><p class="dp-fine">Your first month’s numbers show up here after one drive.</p></section>`;
 const last6=h.slice(-6),max=Math.max(1,...last6.map(x=>Math.abs(x.operatingCashFlow)));
 const row=(k,v,cls='')=>`<div class="dp-kv${cls}"><span>${k}</span><strong>${v}</strong></div>`;
 return `<section class="dp-card"><h3>💵 Last month</h3>${row('Money in from customers',money(l.revenue))}${row('Running costs',money(-l.operatingExpenses))}${(l.networkUpkeep??0)?row('Network upkeep',money(-l.networkUpkeep)):''}${row('Cash from operations',money(l.operatingCashFlow),l.operatingCashFlow>=0?' good':' bad')}${(l.interest+l.principal)?row('Loan payments',money(-(l.interest+l.principal))):''}${l.capitalSpending?row('Building and upgrades',money(-l.capitalSpending)):''}${(l.loanProceeds??0)?row('Borrowed',money(l.loanProceeds)):''}${row('Cash at month end',money(l.closingCash),' total')}
 <div class="dp-bars" role="img" aria-label="Cash from operations, last ${last6.length} months">${last6.map(x=>`<i class="${x.operatingCashFlow>=0?'up':'down'}" style="height:${Math.max(6,Math.round(Math.abs(x.operatingCashFlow)/max*44))}px" title="Month ${x.month}: ${money(x.operatingCashFlow)}"></i>`).join('')}</div><p class="dp-fine">Cash from operations, last ${last6.length} month${last6.length===1?'':'s'} · ${l.subscriberAdds.toLocaleString()} joined, ${l.churn.toLocaleString()} left</p></section>`;
}
function dpRivalCard(){
 const rows=(game.rivals??[]).map(r=>{const spots=[...new Set(r.projects.map(p=>byId(p.districtId)?.name).filter(Boolean))];return `<div class="dp-line"><span><strong>${r.id==='fiber'?'🟣':'🔴'} ${escapeHtml(r.name)}</strong><small>${r.style==='price'?'Wins neighbors with low prices':'Wins neighbors with fast fiber'} · ${spots.length?`in ${spots.slice(0,3).map(escapeHtml).join(', ')}${spots.length>3?` +${spots.length-3}`:''}`:'not in your town yet'}</small></span></div>`;}).join('');
 const rr=rrActive(),camp=rr?`<div class="dp-line dp-campaign"><span><strong>🪧 ${escapeHtml(rrRival()?.name??'A rival')} is back</strong><small>${rr.billboards.length?`Billboards in ${rr.billboards.map(i=>escapeHtml(byId(i)?.name??'')).join(', ')} · answer them on the road or in each neighborhood`:'Every billboard answered so far'} · ends in ${Math.max(1,rr.endMonth-game.month+1)} month${rr.endMonth-game.month+1===1?'':'s'}</small></span></div>`:'';
 return `<section class="dp-card"><h3>⚔️ Rivals · ${dpRivalStatus()}</h3>${camp}${rows}<p class="dp-fine">Happy neighbors, fair prices and fast networks keep rivals out. Attacks show up under Offers & challenges.</p></section>`;
}
function dpSpeedCard(){
 const wants=speedWishDistricts(game).filter(d=>d.status==='active'&&['meh','sad'].includes(speedMood(d))).sort((a,b)=>(b.speedWish??0)-(a.speedWish??0));
 const next=game.speedWaves?.nextMonth;
 return `<section class="dp-card"><h3>📶 Speed wishes</h3>${wants.length?wants.map(d=>{let cost=null;try{cost=tuneUpCost(game,d.id);}catch{}return `<div class="dp-line"><span><strong>${speedMood(d)==='sad'?'😟':'😐'} ${escapeHtml(byId(d.id)?.name??'')}</strong><small>${escapeHtml(technologies[d.technology]?.name??'')} · ${speedMood(d)==='sad'?'losing customers':'wants more speed'}</small></span><span class="dp-step dp-step-wide"><button type="button" data-dp-tune="${d.id}"${cost===null||!canFundPurchase(cost)?' disabled':''}>Tune-Up${cost!==null?` · ${money(cost)}`:''}</button></span></div>`;}).join(''):`<p class="dp-fine">😊 Every neighborhood is happy with its speed.${next&&next>game.month?` The next Speed Wave is due around month ${next}.`:''}</p>`}</section>`;
}
function dpCareerCard(){
 const stage=game.career?.stage??0,cur=careerStages[stage],next=careerStages[stage+1],online=game.districts.filter(d=>d.status==='active'||d.status==='upgrading').length,subs=game.districts.reduce((n,d)=>n+d.subscribers,0);
 const pct=next?Math.round(Math.min(1,Math.min(online/next.districts,subs/next.subscribers))*100):100;
 let goals='';try{goals=victoryProgress(game).map(v=>`<div class="dp-goal"><span>${v.icon} ${escapeHtml(v.name)}</span><i><b style="width:${Math.round(v.progress*100)}%"></b></i><small>${v.earnedMonth!==undefined?'Won!':`${Math.round(v.progress*100)}%`}</small></div>`).join('');}catch{}
 return `<section class="dp-card"><h3>🏆 ${escapeHtml(cur?.name??'Startup')}</h3>${next?`<p class="dp-fine">Next: <b>${escapeHtml(next.name)}</b> at ${next.districts} neighborhoods and ${next.subscribers.toLocaleString()} customers (you have ${online} and ${subs.toLocaleString()}). Reward: ${escapeHtml(next.reward)}</p><div class="dp-progress"><b style="width:${pct}%"></b></div>`:'<p class="dp-fine">Top rank reached!</p>'}<h4>Big goals</h4>${goals}<div class="dp-card-links"><button type="button" data-dp-fn="career">Career and CEO challenges ›</button><button type="button" data-dp-fn="goals">How goals work ›</button></div></section>`;
}
// ----- Simple cards: team, regions, offers ---------------------------------------------------
function dpTeamCard(){
 const need=staffNeeded(game),staff=game.staff??0,pay=Math.round(2400*modes[game.mode].operatingMultiplier);
 const agency=staffingAgencyUnlocked(game)&&(game.mapDiscoveries??[]).includes('staffing-agency');
 const roles=Object.entries(specialistRoles).filter(([id])=>id!=='recruiter'||recruiterUnlocked(game));
 return `<section class="dp-card"><h3>👷 Team · ${money(dpPayroll())}/mo</h3><div class="dp-line"><span><strong>Field engineers: ${staff}</strong><small>${staff<need?`You need ${need}. Short-handed teams slow everything down.`:staff>need?`You need ${need}. Extra hands cost ${money(pay)}/mo each.`:`Just right for your network (${need} needed).`}</small></span><span class="dp-step"><button type="button" data-dp-staff="release" aria-label="Let one engineer go"${staff<=need?' disabled':''}>−</button><button type="button" data-dp-staff="hire" aria-label="Hire an engineer">+</button></span></div><p class="dp-fine">Hiring costs ${money(3000)} up front, then ${money(pay)}/mo.</p>
 ${agency?`<h4>Specialists</h4>${roles.map(([id,r])=>{const n=specialistHeadcount(game,id);return `<div class="dp-line"><span><strong>${r.icon} ${escapeHtml(r.title)}: ${n} of ${r.max}</strong><small>${escapeHtml(r.effect)} · ${money(r.hireCost)} + ${money(r.monthlySalary*modes[game.mode].operatingMultiplier)}/mo</small></span><span class="dp-step"><button type="button" data-dp-spec="${id}:release" aria-label="Fewer ${escapeHtml(r.title)}"${n<=0?' disabled':''}>−</button><button type="button" data-dp-spec="${id}:hire" aria-label="More ${escapeHtml(r.title)}"${n>=r.max?' disabled':''}>+</button></span></div>`;}).join('')}`:`<p class="dp-fine">🔒 Specialists join once you serve 3 regions and find the staffing agency on the map.</p>`}</section>`;
}
function dpRegionsCard(){
 const n=dpRegionCount(),live=[...Array(n).keys()].filter(dpRegionLive);
 if(!live.length)return `<section class="dp-card"><h3>🗺️ Regions</h3><p class="dp-fine">Your first region gets its settings once a neighborhood is online.</p></section>`;
 const crews=staffingAgencyUnlocked(game);
 return `<section class="dp-card"><h3>🗺️ Regions</h3>${live.map(r=>{const p=regionPersonality(game,r),mgr=Boolean(game.regionManagers?.[r]),crew=Boolean(game.regionMaintenanceCrews?.[r]),price=game.regionPrices?.[r]??game.priceTier,online=dpRegionDistricts(r).filter(d=>d.status==='active'||d.status==='upgrading').length;
  return `<div class="dp-region"><div class="dp-region-head"><strong>Region ${r+1} · ${p.icon} ${escapeHtml(p.name)}</strong><small>${online} neighborhood${online===1?'':'s'} online · ${escapeHtml(p.tip??'')}</small></div>
  <div class="dp-seg dp-seg-sm" role="group" aria-label="Region ${r+1} prices">${['value','standard','premium'].map(t=>`<button type="button" data-dp-rprice="${r}:${t}" class="${price===t?'on':''}" aria-pressed="${price===t}">${dpPriceNames[t]}</button>`).join('')}</div>
  <div class="dp-toggles"><button type="button" class="dp-toggle${mgr?' on':''}" data-dp-mgr="${r}" aria-pressed="${mgr}">🧑‍💼 Manager ${mgr?'on':'off'}<small>${mgr?`${money(regionManagerSalary)}/mo`:`${money(regionManagerOnboarding)} to appoint`}</small></button>${crews?`<button type="button" class="dp-toggle${crew?' on':''}" data-dp-crew="${r}" aria-pressed="${crew}">🛠️ Service crew ${crew?'on':'off'}<small>${money(regionalMaintenanceCrewMonthlyQuote(game,r))}/mo</small></button>`:`<span class="dp-toggle dp-locked">🔒 Service crews<small>At 3 regions</small></span>`}</div></div>`;}).join('')}</section>`;
}
const dpAlertIcons={competitor:'⚔️',opportunity:'🤝',housing:'🏘️',contract:'📝',labor:'👷',downturn:'📉',grant:'🏛️',storm:'⚡',failure:'⚡'};
function dpOffersCard(){
 const alerts=[...(game.boardAlerts??[])].sort((a,b)=>a.createdMonth-b.createdMonth);
 return `<section class="dp-card"><h3>⚑ Offers & challenges</h3>${alerts.length?alerts.map(a=>{const left=Math.max(0,6-Math.max(0,game.month-(a.createdMonth??game.month)));return `<button type="button" class="dp-offer" data-dp-alert="${a.id}"><span aria-hidden="true">${dpAlertIcons[a.type]??'⚑'}</span><span><strong>${escapeHtml(a.title)}</strong><small>${escapeHtml(byId(a.districtId)?.name??'')}${left<=1?' · ⏳ last month to decide':` · ${left} months to decide`}</small></span><b>Decide ›</b></button>`;}).join(''):'<p class="dp-fine">All clear. New offers and rival moves show up here.</p>'}</section>`;
}
// ----- Needs you: the top things worth doing right now ----------------------------------------
function dpComputeNeeds(){
 const out=[],push=x=>out.push(x),ds=game.districts;
 const tray=rvTrayItems().filter(x=>x.kind!=='cash'&&x.kind!=='letter');
 for(const it of tray)push({icon:it.icon,title:it.label,detail:it.kind==='story'?'Start the next chapter':it.kind==='billboard'?'Answer them with a neighbor deal':'Waiting for your choice',go:()=>it.kind==='story'?rvRoot.querySelector('.dp-main').scrollTo({top:0,behavior:'smooth'}):rvOpenItem(it.key)});
 const broken=ds.find(d=>d.deferredRepair||((d.outageMonths??0)>0&&d.status==='active'));if(broken)push({icon:'🔧',title:`Fix ${byId(broken.id)?.name}`,detail:'Service is spotty and neighbors are leaving',go:()=>dpOpenDistrict(broken.id)});
 if(game.cash<15000&&!game.bankrupt)push({icon:'💵',title:'Cash is low',detail:`${money(game.cash)} left · check prices or borrow`,go:()=>dpOpenRoom('money')});
 const need=staffNeeded(game);if((game.staff??0)<need)push({icon:'👷',title:`Hire ${need-game.staff} engineer${need-game.staff===1?'':'s'}`,detail:'Your team is stretched thin',go:()=>dpOpenRoom('people')});
 const sad=speedWishDistricts(game).filter(d=>d.status==='active'&&speedMood(d)==='sad');if(sad.length)push({icon:'📶',title:`${sad.length} neighborhood${sad.length===1?' wants':'s want'} more speed`,detail:'They’re losing customers · a Tune-Up fixes it',go:()=>showSpeedDesk()});
 const urgent=(game.boardAlerts??[]).find(a=>game.month-(a.createdMonth??game.month)>=5);if(urgent)push({icon:dpAlertIcons[urgent.type]??'⚑',title:urgent.title,detail:'Last month to decide',go:()=>openBoardAlert(urgent.id)});
 const full=ds.find(d=>d.status==='active'&&d.capacity>0&&d.subscribers/d.capacity>=.88&&d.capacity<(byId(d.id)?.premises??0));if(full)push({icon:'📦',title:`${byId(full.id)?.name} is almost full`,detail:'Add room so more neighbors can join',go:()=>dpOpenDistrict(full.id)});
 const busy=ds.some(d=>d.status==='building');if(!busy){const cands=ds.filter(d=>d.status==='unserved').map(d=>({d,cost:projectCost(game,d.id,'wireless')})).filter(x=>x.cost<=game.cash*.8).sort((a,b)=>a.cost-b.cost);if(cands.length){const pick=cands[0].d;push({icon:'🏗️',title:`Ready to build: ${byId(pick.id)?.name}`,detail:`From ${money(cands[0].cost)} · no crews are busy right now`,go:()=>dpOpenDistrict(pick.id)});}}
 const story=(game.communityStories??[]).find(x=>x.status==='pending');if(story)push({icon:'🏘️',title:'Town Hall invitation',detail:`${story.resident??'A neighbor'} would like a word`,go:()=>showCommunityStories()});
 if(out.length<3&&tfUnread().length){const n=tfUnread();out.push({icon:'✉️',title:n.length===1?`Letter from ${tfPerson(n[0].who).name}`:`${n.length} letters from neighbors`,detail:'From the people you serve',go:()=>tfShowLetter(n[0])});}
 return out.slice(0,3);
}
function dpRenderNeeds(){
 dpNeeds=dpComputeNeeds();const host=rvRoot.querySelector('[data-dp-needs]');
 host.innerHTML=dpNeeds.length?`<h2 class="dp-sec">Needs you</h2>${dpNeeds.map((n,i)=>`<button type="button" class="dp-need" data-dp-need="${i}"><span aria-hidden="true">${n.icon}</span><span><strong>${escapeHtml(n.title)}</strong><small>${escapeHtml(n.detail)}</small></span><b>›</b></button>`).join('')}`:`<p class="dp-allclear">😊 Nothing needs you right now. Plan ahead or hit the road.</p>`;
}
// ----- Map bar: views and regions under the map -----------------------------------------------
function dpRenderMapBar(){
 const bar=rvRoot.querySelector('[data-dp-mapbar]');if(!bar)return;
 const layers=[...document.querySelectorAll('#map-layer-toolbar [data-map-layer]')],pages=$('district-map-pages'),prev=pages?.querySelector('[data-map-page]:first-of-type'),next=pages?.querySelectorAll('[data-map-page]')[1];
 const label=pages?.querySelector('span')?.textContent??'',m=/R(\d+)\/(\d+)/.exec(label),cur=m?Number(m[1]):1,total=m?Number(m[2]):1;
 bar.innerHTML=`<div class="dp-seg dp-seg-sm dp-layers" role="group" aria-label="Map view">${layers.map(b=>`<button type="button" data-dp-layer="${b.dataset.mapLayer}" class="${b.getAttribute('aria-pressed')==='true'?'on':''}" aria-pressed="${b.getAttribute('aria-pressed')}">${escapeHtml(b.textContent)}</button>`).join('')}</div>${total>1?`<div class="dp-pager"><button type="button" data-dp-page="prev" aria-label="Previous region"${prev?.disabled?' disabled':''}>‹</button><span>Region ${cur} of ${total}<i>${[...Array(total)].map((_,i)=>`<b class="${i+1===cur?'on':''}"></b>`).join('')}</i></span><button type="button" data-dp-page="next" aria-label="Next region"${next?.disabled?' disabled':''}>›</button></div>`:''}`;
}
function dpBadgeHits(){document.querySelectorAll('#route-view .district-map-badge.interactive').forEach(g=>{if(g.querySelector('.dp-hit'))return;const c=g.querySelector('circle');if(!c)return;const h=document.createElementNS('http://www.w3.org/2000/svg','circle');h.setAttribute('class','dp-hit');h.setAttribute('cx',c.getAttribute('cx'));h.setAttribute('cy',c.getAttribute('cy'));h.setAttribute('r','18');g.prepend(h);});}
function dpPage(dir){const pages=$('district-map-pages'),btns=pages?.querySelectorAll('[data-map-page]');const b=dir==='prev'?btns?.[0]:btns?.[1];if(b&&!b.disabled){b.click();setTimeout(()=>{dpRenderMapBar();dpBadgeHits();},30);}}
// ----- Plan for this month ----------------------------------------------------------------------
function dpSnapshot(){return {cash:game.cash,price:game.priceTier,status:Object.fromEntries(game.districts.map(d=>[d.id,{s:d.status,c:d.capacity,t:d.technology}])),staff:game.staff??0,spec:JSON.stringify(game.specialists??{}),loans:activeLoanCount(game),mgr:JSON.stringify(game.regionManagers??{}),crews:JSON.stringify(game.regionMaintenanceCrews??{}),rprice:JSON.stringify(game.regionPrices??{})};}
function dpPlanLines(){
 const base=dpPlanBase;if(!base)return [];const out=[];
 for(const d of game.districts){const b=base.status[d.id];if(!b)continue;const name=byId(d.id)?.name??d.id;
  if(b.s==='unserved'&&d.status==='building')out.push(`🏗️ Building ${name} (${technologies[d.technology]?.name??''})`);
  else if(d.status==='upgrading'&&b.s!=='upgrading')out.push(`✦ Moving ${name} to Fast Fiber`);
  else if(d.capacity>b.c&&d.status===b.s)out.push(`📦 More room in ${name}`);}
 if(game.priceTier!==base.price)out.push(`🏷️ ${dpPriceNames[game.priceTier]} prices`);
 if(JSON.stringify(game.regionPrices??{})!==base.rprice)out.push('🗺️ New regional prices');
 const ds=(game.staff??0)-base.staff;if(ds)out.push(ds>0?`👷 Hired ${ds} engineer${ds===1?'':'s'}`:`👷 ${-ds} fewer engineer${ds===-1?'':'s'}`);
 if(JSON.stringify(game.specialists??{})!==base.spec)out.push('🧑‍🔧 Changed specialists');
 if(JSON.stringify(game.regionManagers??{})!==base.mgr)out.push('🧑‍💼 Changed managers');
 if(JSON.stringify(game.regionMaintenanceCrews??{})!==base.crews)out.push('🛠️ Changed service crews');
 if(activeLoanCount(game)>base.loans)out.push('🏦 New loan');
 const dc=Math.round(game.cash-base.cash);if(dc)out.push(`${dc<0?'Spent':'Added'} ${money(Math.abs(dc))}`);
 return out;
}
function dpRenderPlan(){
 const el=rvRoot.querySelector('[data-dp-plan]');if(!el)return;const lines=dpPlanLines();
 el.innerHTML=lines.length?`<strong>This month’s plan</strong><span>${lines.slice(0,3).map(escapeHtml).join(' · ')}${lines.length>3?` · and ${lines.length-3} more`:''}</span>`:`<strong>This month’s plan</strong><span>No changes yet. Tap a neighborhood to build, or just drive on.</span>`;
}
// ----- Depot screen ------------------------------------------------------------------------------
function dpMountMap(){
 const screen=rvRoot.querySelector('[data-dp-screen]');
 if(!screen.querySelector('.dp-main')){screen.innerHTML=`<div class="dp-main"><p class="dp-paused">⏸ Time waits while you’re at the depot.</p><div class="dp-story" data-dp-story></div><div class="dp-needs" data-dp-needs></div><section class="dp-map" data-dp-map aria-label="Town map"></section><div class="dp-mapbar" data-dp-mapbar></div><h2 class="dp-sec">Rooms</h2><div class="dp-rooms" data-dp-rooms></div></div><div class="dp-sheet hidden" data-dp-sheet></div>`;
  const bar=screen.querySelector('[data-dp-mapbar]');let sx=null,sy=null;bar.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});bar.addEventListener('touchend',e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)dpPage(dx<0?'next':'prev');},{passive:true});}
 const host=screen.querySelector('[data-dp-map]'),card=document.querySelector('.map-card');if(card&&card.parentElement!==host)host.append(card);
 const story=$('story-campaign-card'),storyHost=screen.querySelector('[data-dp-story]');if(story&&story.parentElement!==storyHost)storyHost.append(story);
 if(!storyHost.dataset.wired){storyHost.dataset.wired='1';storyHost.addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(()=>{rvRenderTray();dpRender();rvRenderHud();ntCoachCheck();},60);});}
}
function dpRender(){
 if(!rvRoot||ntScreen!=='depot')return;dpMountMap();
 rvRoot.querySelector('[data-dp-rooms]').innerHTML=dpRooms.map(r=>`<button type="button" class="dp-room" data-dp-room="${r.id}"><span aria-hidden="true">${r.icon}</span><strong>${r.name}</strong><small>${escapeHtml(r.sub())}</small></button>`).join('');
 dpRenderNeeds();dpRenderMapBar();dpRenderPlan();
 if(dpSheet?.kind==='room')dpOpenRoom(dpSheet.id,true);else if(dpSheet?.kind==='district')dpOpenDistrict(dpSheet.id,true);
}
let dpSheetOpener=null;
function dpShowSheet(html,kind,id){const el=rvRoot.querySelector('[data-dp-sheet]');const same=dpSheet&&dpSheet.kind===kind&&dpSheet.id===id,keep=same?el.scrollTop:0,refocus=same&&el.contains(document.activeElement)?document.activeElement.outerHTML:null;if(!dpSheet&&!el.contains(document.activeElement))dpSheetOpener=document.activeElement;el.innerHTML=html;el.className=`dp-sheet dp-sheet-${kind}`;el.setAttribute('role','region');el.setAttribute('aria-label',el.querySelector('h2')?.textContent??'Details');el.scrollTop=keep;dpSheet={kind,id};if(!same){const h=el.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}else if(refocus){const m=[...el.querySelectorAll('button')].find(b=>b.outerHTML===refocus);m?.focus({preventScroll:true});}setTimeout(ntCoachCheck,0);}
function dpCloseSheet(){const el=rvRoot?.querySelector('[data-dp-sheet]'),hadFocus=el?.contains(document.activeElement);if(el)el.className='dp-sheet hidden';dpSheet=null;if(hadFocus&&ntScreen==='depot'){const key=dpSheetOpener?.dataset?.dpRoom;setTimeout(()=>{(key?rvRoot.querySelector(`[data-dp-room="${key}"]`):null)?.focus({preventScroll:true});},0);}dpSheetOpener=null;setTimeout(ntCoachCheck,0);}
function dpOpenRoom(id,refresh=false){
 const room=dpRooms.find(r=>r.id===id);if(!room)return;dpMountMap();if(!refresh)ntEvent('depot_room',{kind:id});
 const tiles=dpTiles(id);dpTilesCache=tiles;let body='';
 if(id==='build'){
  const c=dpCounts(),bidInfo=dpBid();
  const groups=[['Online',d=>d.status==='active'||d.status==='upgrading'],['Under way',d=>d.status==='building'],['Open to build',d=>d.status==='unserved']];
  const speedFirst=speedWishDistricts(game).some(d=>d.status==='active'&&['meh','sad'].includes(speedMood(d)));
  body=`<p class="dp-room-lead">${c.online} online · ${c.building} building · ${c.open} open. Tap a neighborhood to plan.</p>${speedFirst?dpSpeedCard():''}${groups.map(([label,f])=>{const list=game.districts.filter(f);if(!list.length)return '';return `<h3 class="dp-h">${label}</h3><div class="dp-list">${list.map(d=>{const tp=byId(d.id);if(!tp)return '';const st=dpStatusWord(d);return `<button type="button" class="dp-row" data-dp-district="${d.id}"><span class="dp-dot dp-${st==='Online'?'on':st==='Open to build'?'open':st==='Outage'?'bad':'work'}"></span><span><strong>${escapeHtml(tp.name)}</strong><small>${st}${d.status!=='unserved'?` · ${d.subscribers.toLocaleString()} of ${tp.premises.toLocaleString()} homes`:` · ${tp.premises.toLocaleString()} homes · from ${money(projectCost(game,d.id,'wireless'))}`}${d.status==='building'||d.status==='upgrading'?` · ${d.monthsRemaining} mo to go`:''}</small></span><b>›</b></button>`;}).join('')}</div>`;}).join('')}<h3 class="dp-h">Grow</h3><button type="button" class="dp-tile${bidInfo.ok?'':' off'}" data-dp-fn="bid"><span>${bidInfo.done?'🏁':'🎯'}</span><strong>Bid for new neighborhoods</strong><small>${escapeHtml(bidInfo.sub)}</small></button><div class="dp-tiles">${tiles.map(dpTileHtml).join('')}</div>${speedFirst?'':dpSpeedCard()}`;
 }else if(id==='money'){
  body=`${dpCashCard()}<section class="dp-card"><h3>🏷️ Prices</h3><p class="dp-fine">Company-wide. Lower prices win more neighbors; higher prices earn more from each one.${Object.keys(game.regionPrices??{}).length?' Some regions set their own prices in People.':''}</p><div class="dp-seg" role="group" aria-label="Company prices">${['value','standard','premium'].map(p=>`<button type="button" data-dp-price="${p}" class="${game.priceTier===p?'on':''}" aria-pressed="${game.priceTier===p}">${dpPriceNames[p]}</button>`).join('')}</div></section><div class="dp-tiles">${tiles.map(dpTileHtml).join('')}</div>`;
 }else if(id==='people'){
  body=`${dpTeamCard()}${tfNeighborsCard()}${dpOffersCard()}${dpRivalCard()}${dpRegionsCard()}<h3 class="dp-h">More</h3><div class="dp-tiles">${tiles.map(dpTileHtml).join('')}</div>`;
 }else body=`${dpCareerCard()}<div class="dp-tiles">${tiles.map(dpTileHtml).join('')}</div>`;
 dpShowSheet(`<header class="dp-sheet-head"><button type="button" class="dp-back" data-dp-close>← Depot</button><h2>${room.icon} ${room.name}</h2></header>${body}`,'room',id);
}
let dpActs=[];
function dpDistrictActs(id){
 const d=game.districts.find(x=>x.id===id),t=byId(id),acts=[],bk=game.bankrupt;
 if(rrBoards().includes(id)){const cost=billboardAnswerCost(game,id);acts.push({label:`🪧 Answer ${rrRival()?.name??'the rival'}'s billboard · ${money(cost)}`,primary:true,disabled:bk||!canFundPurchase(cost),run:()=>rrAnswer(id)});}
 if(d.deferredRepair)acts.push({label:`🔧 Fix it · ${money(d.deferredRepair.cost)} outstanding`,primary:!acts.length,disabled:bk,run:()=>showRepairOptions(id)});
 const rush=rvRushCost(id);if(rush!==null)acts.push({label:`⚡ Rush the repair · ${money(rush)}`,primary:!acts.length,disabled:bk||game.cash<rush,run:()=>rvRushOutage(id)});
 if(d.status==='unserved'){const can=canBuild(game,id),cost=projectCost(game,id,tech);acts.push({label:`Plan ${technologies[tech].name} · from ${money(cost)}`,primary:true,disabled:bk||!can||!canFundPurchase(cost),run:()=>{selected=id;showConstructionPlanner(id,tech,false);}});}
 if(d.status==='building'||d.status==='upgrading'){const w=game.shop?.wrenches??0;acts.push({label:`🔧 Use a wrench · ${w} left · −1 month${(d.wrenchesUsed??0)>=2?' (limit reached)':''}`,disabled:bk||w<1||d.monthsRemaining<=1||(d.wrenchesUsed??0)>=2,run:()=>{game=useWrench(game,id);save();render();toast(`🔧 Crews sped up! ${game.districts.find(x=>x.id===id).monthsRemaining} months to go.`);}});}
 if(d.status==='active'){
  const mood=speedMood(d);if(mood&&mood!=='happy'){let c=null;try{c=tuneUpCost(game,id);}catch{}if(c!==null)acts.push({label:`📶 Tune-Up · ${money(c)}`,primary:!acts.length,disabled:bk||!canFundPurchase(c),run:()=>doTuneUp(id)});}
  const up=Math.round(projectCost(game,id,d.technology)*.45);acts.push({label:d.capacity>=t.premises?'📦 Room for every home already':`📦 Add room for more customers · ${money(up)}`,disabled:bk||d.capacity>=t.premises||!canFundPurchase(up),run:()=>{selected=id;$('upgrade-btn').click();}});
  if(d.technology!=='fiber'){const f=Math.round(projectCost(game,id,'fiber')*.7);acts.push({label:`✦ Switch to Fast Fiber · from ${money(f)}`,disabled:bk||!canFundPurchase(f),run:()=>{selected=id;showConstructionPlanner(id,'fiber',true);}});}
 }
 return acts;
}
function dpDistrictNote(id){
 const d=game.districts.find(x=>x.id===id),t=byId(id);
 if(d.deferredRepair)return `⚠ ${d.deferredRepair.title} Not fixed for ${d.deferredRepair.monthsDeferred} month${d.deferredRepair.monthsDeferred===1?'':'s'}. ${d.deferredRepair.temporaryMonths?`A temporary fix lasts ${d.deferredRepair.temporaryMonths} more months.`:'Neighbors keep leaving until it’s fixed.'}`;
 if(rvRushCost(id)!==null){const m=d.outageMonths;return `⚡ Outage. Crews are bringing service back: ${m} month${m===1?'':'s'} to go. Neighbors may leave until then, or rush the repair to fix it now.`;}
 if(d.status==='building')return `Crews at work. ${d.monthsRemaining} month${d.monthsRemaining===1?'':'s'} to go.`;
 if(d.status==='upgrading')return `Switching to Fast Fiber: ${d.monthsRemaining} month${d.monthsRemaining===1?'':'s'} to go. Current customers stay online.`;
 if(d.status==='active')return `${technologies[d.technology].name} connected · ${d.subscribers.toLocaleString()} customers.${d.communityProjects?` 🏘 ${d.communityProjects} community project${d.communityProjects===1?'':'s'} supported.`:''}`;
 if(!canBuild(game,id))return 'Connect a neighborhood next door first, then you can build here.';
 if(projectCost(game,id,tech)>game.cash)return 'Not enough cash for this network. Pick a cheaper one or borrow money.';
 return 'Pick a network, then plan the build.';
}
function dpOpenDistrict(id,refresh=false){
 const d=game.districts.find(x=>x.id===id),tp=byId(id);if(!d||!tp)return;
 if(!refresh||selected!==id){selected=id;render();}
 dpMountMap();dpActs=dpDistrictActs(id);
 const st=dpStatusWord(d),techName=d.technology?technologies[d.technology]?.name:null,mood=d.status!=='unserved'?speedMood(d):null;
 const techHtml=d.status==='unserved'?`<h3 class="dp-h">Pick a network</h3><div class="dp-techs">${Object.entries(technologies).map(([k,v])=>{const months=quoteConstruction(game,id,k,false).months;return `<button type="button" class="dp-tech${tech===k?' on':''}" data-dp-tech="${k}" aria-pressed="${tech===k}"><span class="tech-icon ${k}">${glyph[k]}</span><span><strong>${escapeHtml(v.name)}</strong><small>${Math.round(v.capacityRatio*100)}% room · ${months} month${months>1?'s':''} to build</small></span><b>${money(projectCost(game,id,k))}</b></button>`;}).join('')}</div>`:'';
 const finds=availableMapFinds(id).filter(f=>!(game.mapDiscoveries??[]).includes(f.id)||isRepeatableMapFind(f));
 dpShowSheet(`<header class="dp-sheet-head"><button type="button" class="dp-back" data-dp-close>← Depot</button><h2>${escapeHtml(tp.name)}</h2></header>
  <p class="dp-room-lead">${escapeHtml(descriptions[tp.type]??'')} <b class="dp-badge dp-${st==='Online'?'on':st==='Open to build'?'open':st==='Outage'?'bad':'work'}">${st}</b></p>
  <div class="dp-stats"><div><small>Homes</small><strong>${tp.premises.toLocaleString()}</strong></div><div><small>Customers</small><strong>${d.subscribers.toLocaleString()}</strong></div><div><small>Room for</small><strong>${(d.capacity??0).toLocaleString()}</strong></div><div><small>Happiness</small><strong>${Math.round(d.satisfaction??0)}</strong></div></div>
  ${techName&&(mood&&mood!=='happy'||rivalsInDistrict(game,id).length)?`<p class="dp-note">${mood&&mood!=='happy'?(mood==='sad'?'😟 Unhappy with its speed. ':'😐 Wants more speed. '):''}${rivalsInDistrict(game,id).length?'⚔️ A rival is working here.':''}</p>`:''}
  ${techHtml}<p class="dp-note">${escapeHtml(dpDistrictNote(id))}</p><div class="dp-acts">${dpActs.map((x,i)=>`<button type="button" class="dp-act${x.primary?' primary':''}" data-dp-dact="${i}"${x.disabled?' disabled':''}>${escapeHtml(x.label)}</button>`).join('')}${finds.length?`<button type="button" class="dp-act" data-dp-finds="${id}">🔍 Explore ${finds.length===1?'a local find':`${finds.length} local finds`}</button>`:''}</div>`,'district',id);
}
function dpAfterChange(msg){save();render();if(msg)toast(msg);dpRender();}
function dpClick(e){
 const t=e.target.closest('button');if(!t||t.disabled)return;const ds=t.dataset;
 if(ds.dpRoom){dpOpenRoom(ds.dpRoom);return;}
 if(t.hasAttribute('data-tf-read')){tfShowLetter(tfUnread()[0]);return;}
 if(t.hasAttribute('data-dp-close')){dpCloseSheet();dpRender();return;}
 if(ds.dpNeed!==undefined){dpNeeds[Number(ds.dpNeed)]?.go();return;}
 if(ds.dpDistrict){dpOpenDistrict(ds.dpDistrict);return;}
 if(ds.dpTech){tech=ds.dpTech;if(dpSheet?.kind==='district')dpOpenDistrict(dpSheet.id,true);return;}
 if(ds.dpDact!==undefined){const x=dpActs[Number(ds.dpDact)];if(x){try{x.run();}catch(err){toast(err.message);}setTimeout(()=>{if(dpSheet?.kind==='district')dpOpenDistrict(dpSheet.id,true);dpRenderPlan();},60);}return;}
 if(ds.dpTune){doTuneUp(ds.dpTune);setTimeout(dpRender,60);return;}
 if(ds.dpFn==='bid'){const b=dpBid();if(!b.ok){toast(`🎯 ${b.sub}.`);return;}startGreenfieldBid();return;}
 if(ds.dpFn==='career'){showCareer();return;}
 if(ds.dpFn==='goals'){showVictoryFramework();return;}
 if(ds.dpPrice){try{game=setPrice(game,ds.dpPrice);save();render();toast(`Prices changed to ${dpPriceNames[ds.dpPrice]} across town`);}catch(err){toast(err.message);}dpRender();return;}
 if(ds.dpLayer){document.querySelector(`#map-layer-toolbar [data-map-layer="${ds.dpLayer}"]`)?.click();setTimeout(dpRenderMapBar,30);return;}
 if(ds.dpPage){dpPage(ds.dpPage);return;}
 if(ds.dpFinds){const tp=byId(ds.dpFinds);showMapFinds(ds.dpFinds,tp?.name??'');return;}
 if(ds.dpAlert){openBoardAlert(Number(ds.dpAlert));return;}
 try{
  if(ds.dpStaff){game=ds.dpStaff==='hire'?hire(game):releaseFieldEngineer(game);dpAfterChange(ds.dpStaff==='hire'?'👷 Engineer hired':'Engineer released. Payroll updated.');return;}
  if(ds.dpSpec){const [role,act]=ds.dpSpec.split(':');game=act==='hire'?hireSpecialist(game,role):releaseSpecialist(game,role);dpAfterChange(`${specialistRoles[role].icon} ${specialistRoles[role].title} updated`);return;}
  if(ds.dpRprice){const [r,tier]=ds.dpRprice.split(':');game=setRegionalPrice(game,Number(r),tier);dpAfterChange(`Region ${Number(r)+1}: ${dpPriceNames[tier]} prices`);return;}
  if(ds.dpMgr!==undefined){const r=Number(ds.dpMgr),on=!game.regionManagers?.[r];game=setRegionManager(game,r,on);dpAfterChange(on?`🧑‍💼 Region ${r+1} has a manager`:`Region ${r+1} manager released`);return;}
  if(ds.dpCrew!==undefined){const r=Number(ds.dpCrew),on=!game.regionMaintenanceCrews?.[r];game=setRegionalMaintenanceCrew(game,r,on);dpAfterChange(on?`🛠️ Service crew sent to Region ${r+1}`:`Region ${r+1} service crew recalled`);return;}
 }catch(err){toast(err.message);return;}
 if(ds.dpTile!==undefined){const x=dpTilesCache[Number(ds.dpTile)];if(!x)return;if(x.off){toast(`🔒 ${x.name}: ${x.offNote}.`);return;}try{x.act();}catch(err){toast(err.message);}return;}
}
// The shell follows the game screen: when the game is shown we go on the road; home and setup hide it.
(()=>{
 const gameEl=$('game'),modalEl=$('modal');if(!gameEl)return;let wasHidden=gameEl.classList.contains('hidden');
 new MutationObserver(()=>{const hidden=gameEl.classList.contains('hidden');if(hidden===wasHidden)return;wasHidden=hidden;if(hidden)ntClose();else setTimeout(()=>{if(!gameEl.classList.contains('hidden'))ntOpen();},0);}).observe(gameEl,{attributes:true,attributeFilter:['class']});
 if(modalEl)new MutationObserver(()=>{if(modalEl.classList.contains('hidden')){if(ntScreen==='depot'){dpRender();rvRenderHud();rvRenderTray();}setTimeout(ntCoachCheck,50);}else ntCoachHide();}).observe(modalEl,{attributes:true,attributeFilter:['class']});
 if(game&&!gameEl.classList.contains('hidden'))setTimeout(ntOpen,0);
})();
window.__routeView={card:(id,f)=>rvActionCard(id,f),lots:()=>[...rvLots.values()].filter(l=>l.hit&&l.hit.y>0&&l.hit.y+l.hit.h<rvH).map(l=>({id:l.id,x:l.hit.x+l.hit.w/2,y:l.hit.y+l.hit.h/2,van:l.van?{x:l.van.x+l.van.w/2,y:l.van.y+l.van.h/2}:null})),glints:()=>[...rvLots.values()].filter(l=>l.glint&&!l.glint.taken&&l.glint.sx!==undefined&&l.glint.sy>40&&l.glint.sy<rvH-20).map(l=>({x:l.glint.sx,y:l.glint.sy,kind:l.glint.kind.id}))};
