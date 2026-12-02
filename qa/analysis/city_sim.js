// Explore the City: run the game's own module headless (page stubbed out) and play every plan for each level —
// every allowed network, every rival/service/storm choice, route choice, crew placement, bandwidth split —
// to find what a player can achieve: passing plans, best end cash, earliest finishing month, and stars.
// Usage: node city_sim.js <rebuild/index.html> [level ids…]
const fs = require('fs'), vm = require('vm');
const [file, ...only] = process.argv.slice(2);
const html = fs.readFileSync(file, 'utf8');
const at = html.indexOf('const LEVELS=');
const open = html.lastIndexOf('<script type="module">', at), close = html.indexOf('</script>', at);
let code = html.slice(open + '<script type="module">'.length, close);
const imported = [];
code = code.replace(/^\s*import\s*\{([^}]*)\}\s*from\s*["'][^"']+["'];?/gm, (_, names) => { imported.push(...names.split(',').map(n => n.trim().split(/\s+as\s+/).pop()).filter(Boolean)); return ''; });
const stub = () => new Proxy(function () {}, {
  get(t, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (k === Symbol.iterator) return function* () {}; return stub(); },
  apply() { return stub(); }, construct() { return stub(); }, set() { return true; },
});
const store = {};
const ctx = vm.createContext({
  console, Math, JSON, Date, Number, String, Array, Object, Set, Map, Promise, Proxy, Error, isFinite, parseFloat, parseInt, Intl,
  document: stub(), window: stub(), navigator: stub(), location: stub(), history: stub(), CustomEvent: function () {}, Event: function () {},
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  sessionStorage: { getItem: () => null, setItem() {} }, matchMedia: () => ({ matches: false, addEventListener() {} }),
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  ResizeObserver: function () { return { observe() {}, disconnect() {} }; }, IntersectionObserver: function () { return { observe() {}, disconnect() {} }; },
  performance: { now: () => 0 }, fetch: () => new Promise(() => {}), getComputedStyle: () => stub(), addEventListener() {}, innerWidth: 390, innerHeight: 844,
});
code = code.replace(/\bawait\s+/g, ''); // top-level await on the stubbed shell; animations are skipped
for (const name of imported) ctx[name] = () => stub();
vm.runInContext(code, ctx, { filename: 'rebuild-module.js' });
const run = js => vm.runInContext(js, ctx);
// Drawing and guide speech only touch the page; the simulator needs the game state alone.
run('render=renderMap=renderResult=updateFinancialPanel=updateMapStatus=updateActionTray=openActionTray=pulseMonth=guide=save=function(){}');
const LEVELS = run('LEVELS');

function play(id, plan) {
  run(`setupLevel(${id},true);begin();monthAnimating=false;`);
  const lv = LEVELS.find(l => l.id === id);
  const st = js => run(js);
  if (plan.choice) st(`chooseRival(${JSON.stringify(plan.choice)})`);
  if (lv.type === 'relay') st(`state.relayIndex=level().relayRoute.length`);
  if (lv.type === 'reroute') { st(`state.relayIndex=level().rerouteSteps.length;state.routeChoice=${JSON.stringify(plan.route)}`); if (plan.route === 'market-square') st('state.cash-=10000'); }
  if (lv.type === 'landmark') st(`state.landmarkClues=LANDMARKS.map(x=>x.id);state.relayIndex=level().landmarkRouteSteps.length`);
  if (lv.type === 'scavenger') st(`state.collectedObjects=SCAVENGER_ITEMS.map(x=>x.id)`);
  if (lv.type === 'detour') st(`state.detourSolved=true`);
  if (lv.serviceRoute) st(`state.serviceRouteSolved=true`);
  if (lv.type === 'traffic') st(`{const c=EDGE_CACHES[${JSON.stringify(plan.cache)}];state.cash-=c.cost;state.capacity+=c.capacity;state.cacheDistrict=${JSON.stringify(plan.cache)};state.waitingCustomers=Math.max(0,state.customers-state.capacity)}`);
  if (lv.type === 'allocation') plan.tokens.forEach((site, i) => st(`placeBandwidth(${JSON.stringify(site)},${i})`));
  if (lv.type === 'storm-shelf') plan.crews.forEach(site => st(`toggleStormCrew(${JSON.stringify(site)})`));
  if (lv.type === 'rival-signal') st(`RIVAL_BLOCKS.forEach(b=>captureRivalBlock(b.id))`);
  st(`chooseTech(${JSON.stringify(plan.tech)});startBuild();`);
  if (!run('!!state.project')) return { ok: false, why: 'could not start build' };
  for (let m = 0; m < 8 && run('state.phase') === 'active'; m++) {
    st('monthAnimating=false;advanceMonth();');
    if (plan.second && run('state.phase') === 'active' && !run('!!state.project')) st(`chooseTech(${JSON.stringify(plan.second)});startBuild();`); // chained second build (no-dig)
  }
  const s = run('({phase:state.phase,cash:state.cash,month:state.month,customers:state.customers,capacity:state.capacity,stars:(state.results[' + id + ']||{}).stars||0})');
  return { ok: s.phase === 'passed', ...s };
}

const out = [];
for (const lv of LEVELS) {
  if (only.length && !only.includes(String(lv.id))) continue;
  const techs = lv.allowedTech || ['fiber', 'coax', 'wireless'];
  const choices = ['rival', 'service', 'storm'].includes(lv.type) ? ['match', 'hold'] : [null];
  const routes = lv.type === 'reroute' ? ['market-square', 'willow-gardens'] : [null];
  const crews = lv.type === 'storm-shelf' ? [['market-square', 'willow-gardens'], ['pinebrook', 'market-square'], ['pinebrook', 'willow-gardens']] : [null];
  const caches = lv.type === 'traffic' ? Object.keys(run('EDGE_CACHES')) : [null];
  const seconds = lv.type === 'no-dig' ? [null, ...techs] : [null];
  const tokenSets = lv.type === 'allocation' ? (() => { const ids = ['pinebrook', 'market-square', 'willow-gardens'], all = []; for (let a = 0; a < 81; a++) all.push([0, 1, 2, 3].map(k => ids[Math.floor(a / 3 ** k) % 3])); return all; })() : [null];
  const results = [];
  for (const tech of techs) for (const choice of choices) for (const route of routes) for (const crew of crews) for (const tokens of tokenSets) for (const cache of caches) for (const second of seconds) {
    const r = play(lv.id, { tech, choice, route, crews: crew, tokens, cache, second });
    results.push({ plan: [tech, second && 'then ' + second, choice, route, cache && 'cache ' + cache, crew && crew.join('+'), tokens && tokens.join('+')].filter(Boolean).join(' / '), ...r });
  }
  const passing = results.filter(r => r.ok);
  if (process.env.VERBOSE) for (const r of results) console.log('   ', lv.id, r.plan, JSON.stringify({phase:r.phase,cash:r.cash,month:r.month,customers:r.customers,capacity:r.capacity,stars:r.stars}));
  const bestCash = passing.length ? Math.max(...passing.map(r => r.cash)) : null, bestMonth = passing.length ? Math.min(...passing.map(r => r.month)) : null;
  const plans = [...new Set(passing.map(r => r.plan.split(' / ')[0]))];
  out.push({ id: lv.id, type: lv.type, title: lv.title, deadline: lv.deadline, startCash: lv.startCash, starCash: lv.starCash ?? null, starMonth: lv.starMonth ?? null, tried: results.length, passing: passing.length, networks: plans, bestCash, bestMonth, threeStars: passing.filter(r => r.stars === 3).length, maxStars: passing.length ? Math.max(...passing.map(r => r.stars)) : 0 });
}
for (const o of out) console.log(`${String(o.id).padStart(2)} ${o.type.padEnd(12)} pass ${o.passing}/${o.tried} via ${o.networks.join(',') || '-'} | best cash ${o.bestCash} month ${o.bestMonth} (deadline ${o.deadline}) | stars set ${o.starCash}/${o.starMonth} -> max ${o.maxStars}★ (${o.threeStars} plans)`);
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out));
