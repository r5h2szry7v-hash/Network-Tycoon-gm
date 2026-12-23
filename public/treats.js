// Treats (shown to players as biscuits since Dec 2026): the one reward every game pays out, and the one currency (design/portfolio-engagement-roadmap.md, Phase 3).
// Each game keeps its own coins; Treats sit on top and are what Mack and Pooch's closet (public/closet.js) spends.
// analytics.js announces wins as a window "nt:progress" event (even with analytics off); this module turns them into
// Treats, saves the wallet in localStorage "nt-treats" and announces each payout as a window "nt:treats" event.
export const TREATS_KEY = "nt-treats";
export const FIRST_CLEAR = 10, REPEAT_WIN = 3, REPEAT_DAILY_CAP = 30, PACK_SOLVE = 10, PACK_GOLD = 5, PACK_COMPLETE = 25, TYCOON_GOAL = 20, STAR_BONUS = 2, ATLAS_REGION = 30, STARLIGHT_CHAPTER = 30, STARLIGHT_NIGHT = 15, RESCUE_WORLD = 30, TOWN_WISH = 5, TOWN_DONE = 30, TOWN_WEEK = 15;

// A clean wallet, or a stored one repaired so a bad save never breaks a game.
export function normalizeWallet(value) {const v=value&&typeof value==="object"?value:{};const total=Math.max(0,Math.floor(Number(v.total)||0));const cleared=v.cleared&&typeof v.cleared==="object"&&!Array.isArray(v.cleared)?Object.fromEntries(Object.entries(v.cleared).filter(([k,x])=>/^[a-z][a-z0-9]*:\d{1,4}$/.test(k)&&x===1)):{};const day=v.day&&typeof v.day==="object"&&/^\d{4}-\d{2}-\d{2}$/.test(v.day.date)?{date:v.day.date,repeat:Math.max(0,Math.floor(Number(v.day.repeat)||0)),gift:Math.max(0,Math.floor(Number(v.day.gift)||0)),...(v.day.night===1?{night:1}:{})}:{date:"",repeat:0,gift:0};const spent=Math.min(total,Math.max(0,Math.floor(Number(v.spent)||0)));const imported=Object.fromEntries(Object.keys(v.imported&&typeof v.imported==="object"?v.imported:{}).filter(k=>/^[a-z]+$/.test(k)&&v.imported[k]===1).map(k=>[k,1]));return {v:1,total,spent,cleared,day,imported};}

// One-time welcome gift when the closet opens: Twinkle Tangle's own banked treats are added to the shared Treats once
// (Tangle keeps its own for its wardrobe until that folds into the closet). Pure; capped so a damaged save can't flood it.
export const IMPORT_CAP = 2000;
export function importOnce(wallet,source,amount,cap=IMPORT_CAP){const w=normalizeWallet(wallet);if(w.imported[source])return {amount:0,wallet:w};const n=Math.min(cap,Math.max(0,Math.floor(Number(amount)||0)));w.imported[source]=1;w.total+=n;return {amount:n,wallet:w};}

// Treats a player can still spend: everything earned ("total") less what the closet took ("spent").
export function balance(wallet){const w=normalizeWallet(wallet);return w.total-w.spent;}
// Takes `n` Treats from the wallet for a closet buy; refused (ok false, wallet unchanged) when the balance is short.
export function spend(wallet,n){const w=normalizeWallet(wallet);n=Math.floor(Number(n));if(!(n>0)||w.total-w.spent<n)return {ok:false,wallet:w};w.spent+=n;return {ok:true,wallet:w};}

// How many Treats one reported event pays, and the wallet after it. Pure: the browser part below does storage.
// First clear of a numbered level pays FIRST_CLEAR; any other win pays REPEAT_WIN until REPEAT_DAILY_CAP a day.
// A new best star grade adds STAR_BONUS per new star.
// Daily Pack wins are scored by the pack itself (solve, gold medal, whole pack), so their level_complete pays the
// repeat rate and never marks a campaign level as cleared.
export function payout(wallet, {event, game, params = {}, date, daily = false}) {
  const w=normalizeWallet(wallet);let amount=0;
  if(w.day.date!==date)w.day={date,repeat:0};
  const repeat=()=>{const n=Math.min(REPEAT_WIN,Math.max(0,REPEAT_DAILY_CAP-w.day.repeat));w.day.repeat+=n;return n;};
  if(event==="level_complete"){const level=Math.floor(Number(params.level));const key=game+":"+level;
    if(!daily&&/^[a-z][a-z0-9]*$/.test(game)&&level>0&&level<10000&&!w.cleared[key]&&params.kind!=="replay"){w.cleared[key]=1;amount=FIRST_CLEAR;}else amount=repeat();
    // Games with star grades (Starlight) report newStars: stars above the level's best so far, each paying STAR_BONUS once.
    if(!daily)amount+=STAR_BONUS*Math.max(0,Math.min(3,Math.floor(Number(params.newStars))||0));}
  if(event==="level_complete"&&game==="tycoon2"&&!daily)for(const [k,n,pay] of [["wish",params.wish&&params.level,TOWN_WISH],["town",params.town,TOWN_DONE],["week",params.week,TOWN_WEEK]]){const key="tycoon2"+k+":"+n;if(/:[1-9]\d{0,3}$/.test(key)&&!w.cleared[key]){w.cleared[key]=1;amount+=pay;}} // Network Tycoon 2: a wish granted, a whole town lit, five daily towns in a week; each paid once, in the win's own total
  if(event==="level_complete");
  else if(event==="daily_pack"&&params.kind==="solve")amount=PACK_SOLVE+(params.how==="gold"?PACK_GOLD:0);
  else if(event==="daily_pack"&&params.kind==="complete")amount=PACK_COMPLETE;
  else if(event==="goal_reached"&&game==="tycoon"){amount=TYCOON_GOAL;const m=/^chapter_(\d{1,3})$/.exec(String(params.goal));if(m&&+m[1]>0)w.cleared["tycoon:"+m[1]]=1;} // a Story chapter counts as a cleared level for the home road
  else if(event==="goal_reached"&&game==="starlight"&&/^atlas-[1-9]$/.test(String(params.goal)))amount=ATLAS_REGION; // a finished Sky Atlas region (sent once)
  else if(event==="goal_reached"&&game==="starlight"&&params.goal==="wild-night"){if(!w.day.night){w.day.night=1;amount=STARLIGHT_NIGHT;}} // a Wild Sky night (3 Wild Sky puzzles in a day): paid once a day
  else if(event==="goal_reached"&&game==="starlight"){const m=/^chapter-([1-9])$/.exec(String(params.goal));if(m&&!w.cleared["starlightch:"+m[1]]){w.cleared["starlightch:"+m[1]]=1;amount=STARLIGHT_CHAPTER;}} // a Starlight chapter's finale solved: its reward, paid once
  else if(event==="goal_reached"&&game==="rescue"){const m=/^world-([1-8])$/.exec(String(params.goal));if(m&&!w.cleared["rescueworld:"+m[1]]){w.cleared["rescueworld:"+m[1]]=1;amount=RESCUE_WORLD;}} // every trail of a Critter Rescue world cleared: paid once
  w.total+=amount;return {amount,wallet:w};
}

// The local calendar day, matching how the Daily Pack counts days for the player.
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
export function readWallet(){try{return normalizeWallet(JSON.parse(localStorage.getItem(TREATS_KEY)||"null"));}catch{return normalizeWallet(null);}}
// The pill, the win strip and the Welcome back card all show what can still be spent.
export function treatsTotal(){return balance(readWallet());}
// Saves the wallet and tells every listener (the top bar pill) the new balance.
export function writeWallet(w){try{localStorage.setItem(TREATS_KEY,JSON.stringify(w));}catch{}if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("nt:wallet",{detail:{total:balance(w)}}));}

// Biscuits (the player-facing name of the Treats wallet since Dec 2026: one currency for every game) buy extra hints and
// helpers. Games call window.NTBiscuits.spend(n, what) when a helper is used: it takes n from the wallet and returns true,
// or returns false and announces "nt:short" (the top bar shows a "you need N more" note) when the balance is short. balance() reads what can be spent.
export function spendNow(n,what=""){const w=readWallet(),r=spend(w,n);if(r.ok){writeWallet(r.wallet);return true;}const need=Math.max(0,Math.floor(Number(n))-balance(w));if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("nt:short",{detail:{need,what}}));return false;}
// A small find outside a level (a biscuit picked up on Network Tycoon's road): adds n, at most GIFT_DAILY_CAP a day so
// driving never outpays playing. Pure; returns how many were added.
export const GIFT_DAILY_CAP = 20;
export function gift(wallet,n,date){const w=normalizeWallet(wallet);if(w.day.date!==date)w.day={date,repeat:0,gift:0};const add=Math.min(Math.max(0,Math.floor(Number(n)||0)),GIFT_DAILY_CAP-w.day.gift);w.day.gift+=add;w.total+=add;return {amount:add,wallet:w};}
function giftNow(n,note=""){const r=gift(readWallet(),n,today());try{localStorage.setItem(TREATS_KEY,JSON.stringify(r.wallet));}catch{}if(r.amount)window.dispatchEvent(new CustomEvent("nt:treats",{detail:{amount:r.amount,total:balance(r.wallet),note}}));return r.amount;}
if(typeof window!=="undefined"&&!window.NTBiscuits)window.NTBiscuits={balance:()=>balance(readWallet()),can:n=>balance(readWallet())>=n,spend:spendNow,gift:giftNow};

// Mack and Pooch's closet (public/closet.js) is open to every player (Gary, Dec 10: launch with the stand-in pieces).
// Set this to false to hide it again; ?closet=1 then still shows it on one device (?closet=0 forgets that).
export const CLOSET_LIVE = true;
// True when the closet is open to this player; also reads and remembers ?closet=1 or 0.
export function closetLive(){if(CLOSET_LIVE)return true;try{const q=new URLSearchParams(location.search).get("closet");if(q==="1")localStorage.setItem("nt-closet-preview","1");else if(q==="0")localStorage.removeItem("nt-closet-preview");return localStorage.getItem("nt-closet-preview")==="1";}catch{return false;}}

// Brings Twinkle Tangle's banked treats over once, the first time any page loads with the closet open.
function importTangle(){if(!closetLive())return;const w=readWallet();if(w.imported.tangle)return;let banked=0;try{banked=Number(JSON.parse(localStorage.getItem("twinkleTangle")||"null")?.treats)||0;}catch{}const r=importOnce(w,"tangle",banked);writeWallet(r.wallet);if(r.amount)window.dispatchEvent(new CustomEvent("nt:treats",{detail:{amount:r.amount,total:balance(r.wallet),note:"from Twinkle Tangle"}}));}

// Biscuits became the one currency (Dec 2026): each game's old coins come over once, at a rate that matches what a
// level pays now, capped so a long-time player starts rich but not done. [source, save key, field, divide by].
export const LEGACY = [["flow","greatFlowExpedition","coins",50],["paws","pawprintPursuit","biscuits",2],["tinker","tinkerFactory","bolts",2]], LEGACY_CAP = 300;
// Pure: the wallet after bringing over every old balance not yet imported, and how many biscuits that added.
export function importLegacy(wallet,saves){let w=normalizeWallet(wallet),total=0;for(const [source,key,field,div] of LEGACY){const r=importOnce(w,source,Math.floor((Number(saves?.[key]?.[field])||0)/div),LEGACY_CAP);w=r.wallet;total+=r.amount;}return {amount:total,wallet:w};}
function importOldCoins(){const w=readWallet();if(LEGACY.every(([s])=>w.imported[s]))return;const saves={};for(const [,key] of LEGACY){try{saves[key]=JSON.parse(localStorage.getItem(key)||"null");}catch{}}const r=importLegacy(w,saves);writeWallet(r.wallet);if(r.amount)window.dispatchEvent(new CustomEvent("nt:treats",{detail:{amount:r.amount,total:balance(r.wallet),note:"from your old game coins"}}));}

// Starlight Tracer was rebuilt as one-line star puzzles (Dec 2026): anyone who traced shapes in the old game gets a
// one-time thank-you gift (the game shows its own note with it). Same test as rules.js tracedBefore().
export const STARLIGHT_THANKS = 50;
export function tracedStarlight(s){s=s&&typeof s==="object"?s:{};const stars=s.stars&&typeof s.stars==="object"?Object.keys(s.stars).length:0;return Number(s.highestLevel)>1||Number(s.level)>1||stars>0;}
function starlightThanks(){if(!location.pathname.startsWith("/starlight"))return;const w=readWallet();if(w.imported.starlightthanks)return;let s=null;try{s=JSON.parse(localStorage.getItem("starlightTracer")||"null");}catch{}if(!tracedStarlight(s))return;const r=importOnce(w,"starlightthanks",STARLIGHT_THANKS);writeWallet(r.wallet);if(r.amount)window.dispatchEvent(new CustomEvent("nt:treats",{detail:{amount:r.amount,total:balance(r.wallet),note:"thanks for tracing with us"}}));}
// Tinker Factory was rebuilt (Dec 2026): anyone who played the first one gets a one-time thank-you gift on the new page.
export const TINKER_THANKS = 50;
function tinkerThanks(){if(!location.pathname.startsWith("/tinker2"))return;const w=readWallet();if(w.imported.tinkerthanks||!localStorage.getItem("tinkerFactory"))return;const r=importOnce(w,"tinkerthanks",TINKER_THANKS);writeWallet(r.wallet);if(r.amount)window.dispatchEvent(new CustomEvent("nt:treats",{detail:{amount:r.amount,total:balance(r.wallet),note:"thanks for playing the first Tinker Factory"}}));}

// Network Tycoon Story chapters finished before its page loaded this module (it did not until Dec 2026) still count for
// the home road: each finished chapter missing from the wallet pays and clears once, as a live chapter goal does.
function syncTycoonChapters(){if(!location.pathname.startsWith("/tycoon"))return;let st=null;try{st=JSON.parse(localStorage.getItem("network-tycoon-prototype-v2")||"null")?.storyCampaign;}catch{}if(!st)return;
  const done=new Set((st.goalsTracked||[]).map(Number)),upto=st.complete?18:Math.max(0,(Number(st.chapter)||1)-1);for(let n=1;n<=upto;n++)done.add(n);
  let w=readWallet(),total=0;for(const n of [...done].filter(n=>n>0&&n<1000).sort((a,b)=>a-b)){if(w.cleared["tycoon:"+n])continue;const r=payout(w,{event:"goal_reached",game:"tycoon",params:{goal:"chapter_"+n},date:today()});w=r.wallet;total+=r.amount;}
  if(!total)return;try{localStorage.setItem(TREATS_KEY,JSON.stringify(w));}catch{}window.dispatchEvent(new CustomEvent("nt:treats",{detail:{amount:total,total:balance(w),event:"goal_reached",daily:false,game:"tycoon"}}));}
// Listens once per page; a module imported twice still pays each win once.
if(typeof window!=="undefined"&&!window.__ntTreats){window.__ntTreats=true;const later=()=>setTimeout(()=>{importTangle();importOldCoins();syncTycoonChapters();tinkerThanks();starlightThanks();},600);if(document.readyState==="complete")later();else addEventListener("load",later,{once:true});
  window.addEventListener("nt:progress",e=>{const d=e.detail||{};const daily=!!window.NTDaily;
    const {amount,wallet}=payout(readWallet(),{event:d.event,game:d.game,params:d.params,date:today(),daily});if(!amount)return;
    try{localStorage.setItem(TREATS_KEY,JSON.stringify(wallet));}catch{}
    window.dispatchEvent(new CustomEvent("nt:treats",{detail:{amount,total:balance(wallet),event:d.event,level:d.params?.level,daily,game:d.game}}));});
}
