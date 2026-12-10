// Treats: the one reward every game pays out (design/portfolio-engagement-roadmap.md, Phase 3).
// Each game keeps its own coins for now; Treats sit on top and are what the shared Mack and Pooch closet will spend.
// analytics.js announces wins as a window "nt:progress" event (even with analytics off); this module turns them into
// Treats, saves the wallet in localStorage "nt-treats" and announces each payout as a window "nt:treats" event.
export const TREATS_KEY = "nt-treats";
export const FIRST_CLEAR = 10, REPEAT_WIN = 3, REPEAT_DAILY_CAP = 30, PACK_SOLVE = 10, PACK_GOLD = 5, PACK_COMPLETE = 25, TYCOON_GOAL = 20;

// A clean wallet, or a stored one repaired so a bad save never breaks a game.
export function normalizeWallet(value) {const v=value&&typeof value==="object"?value:{};const total=Math.max(0,Math.floor(Number(v.total)||0));const cleared=v.cleared&&typeof v.cleared==="object"&&!Array.isArray(v.cleared)?Object.fromEntries(Object.entries(v.cleared).filter(([k,x])=>/^[a-z]+:\d{1,4}$/.test(k)&&x===1)):{};const day=v.day&&typeof v.day==="object"&&/^\d{4}-\d{2}-\d{2}$/.test(v.day.date)?{date:v.day.date,repeat:Math.max(0,Math.floor(Number(v.day.repeat)||0))}:{date:"",repeat:0};return {v:1,total,cleared,day};}

// How many Treats one reported event pays, and the wallet after it. Pure: the browser part below does storage.
// First clear of a numbered level pays FIRST_CLEAR; any other win pays REPEAT_WIN until REPEAT_DAILY_CAP a day.
// Daily Pack wins are scored by the pack itself (solve, gold medal, whole pack), so their level_complete pays the
// repeat rate and never marks a campaign level as cleared.
export function payout(wallet, {event, game, params = {}, date, daily = false}) {
  const w=normalizeWallet(wallet);let amount=0;
  if(w.day.date!==date)w.day={date,repeat:0};
  const repeat=()=>{const n=Math.min(REPEAT_WIN,Math.max(0,REPEAT_DAILY_CAP-w.day.repeat));w.day.repeat+=n;return n;};
  if(event==="level_complete"){const level=Math.floor(Number(params.level));const key=game+":"+level;
    if(!daily&&/^[a-z]+$/.test(game)&&level>0&&level<10000&&!w.cleared[key]&&params.kind!=="replay"){w.cleared[key]=1;amount=FIRST_CLEAR;}else amount=repeat();}
  else if(event==="daily_pack"&&params.kind==="solve")amount=PACK_SOLVE+(params.how==="gold"?PACK_GOLD:0);
  else if(event==="daily_pack"&&params.kind==="complete")amount=PACK_COMPLETE;
  else if(event==="goal_reached"&&game==="tycoon")amount=TYCOON_GOAL;
  w.total+=amount;return {amount,wallet:w};
}

// The local calendar day, matching how the Daily Pack counts days for the player.
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
export function readWallet(){try{return normalizeWallet(JSON.parse(localStorage.getItem(TREATS_KEY)||"null"));}catch{return normalizeWallet(null);}}
export function treatsTotal(){return readWallet().total;}

// Listens once per page; a module imported twice still pays each win once.
if(typeof window!=="undefined"&&!window.__ntTreats){window.__ntTreats=true;
  window.addEventListener("nt:progress",e=>{const d=e.detail||{};const daily=!!window.NTDaily;
    const {amount,wallet}=payout(readWallet(),{event:d.event,game:d.game,params:d.params,date:today(),daily});if(!amount)return;
    try{localStorage.setItem(TREATS_KEY,JSON.stringify(wallet));}catch{}
    window.dispatchEvent(new CustomEvent("nt:treats",{detail:{amount,total:wallet.total}}));});
}
