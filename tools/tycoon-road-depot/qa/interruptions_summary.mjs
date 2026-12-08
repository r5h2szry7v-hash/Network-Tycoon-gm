// Interruptions per 12 months from late_game_op.mjs runs (the road model in road_model.mjs). Journey plan, Phase 0.
// usage: node interruptions_summary.mjs [--json out.json] [--years] file.json [file.json …]
//   one line per file: averages per 12 months over every month played (bankrupt runs stop counting when they end),
//   plus customers and cash at month 120 and bankruptcies, so a later build can be compared "at the same customers
//   and cash". --years adds a line per year, --json writes the numbers for a later comparison.
// Counters: pop-ups that stop the drive, new tray items, ribbons, Needs you items (seen once a month at the Depot) —
// together "interruptions" —
// decisions by the player and by Mack, and months in which the player decided nothing.
import fs from 'fs';
const args = process.argv.slice(2), files = [], out = {};
let jsonOut = null, years = false;
for (let i = 0; i < args.length; i++) { if (args[i] === '--json') jsonOut = args[++i]; else if (args[i] === '--years') years = true; else files.push(args[i]); }
const med = a => { const v = a.filter(x => x != null).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
const k = n => n == null ? '-' : Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : Math.round(n / 1000) + 'k';
const KEYS = ['pop', 'tray', 'ribbons', 'needs', 'player', 'mack', 'quiet'];
const tally = months => {
  const t = Object.fromEntries(KEYS.map(x => [x, 0])), kinds = {};
  for (const l of months) {
    const r = l.road; if (!r) continue;
    for (const x of ['pop', 'tray', 'ribbons', 'needs', 'player', 'mack']) { t[x] += r[x].length; for (const kk of r[x]) kinds[`${x}:${kk}`] = (kinds[`${x}:${kk}`] ?? 0) + 1; }
    if (!r.player.length) t.quiet++;
  }
  const per = months.length / 12 || 1;
  return { months: months.length, ...Object.fromEntries(KEYS.map(x => [x, +(t[x] / per).toFixed(1)])), kinds: Object.fromEntries(Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([kk, v]) => [kk, +(v / per).toFixed(2)])) };
};
for (const f of files) {
  const runs = JSON.parse(fs.readFileSync(f)), all = runs.flatMap(r => r.log.filter(l => l.road));
  const end = runs.map(r => r.log.at(-1) ?? {}), s = tally(all);
  const maxPop = Math.max(0, ...all.map(l => l.road.pop.length));
  const res = { runs: runs.length, mode: runs[0]?.mode, style: runs[0]?.style, bankrupt: runs.filter(r => r.bankruptMonth).length, cash120: med(runs.filter(r => !r.bankruptMonth).map(r => r.log.at(-1)?.cash)), subs120: med(runs.filter(r => !r.bankruptMonth).map(r => r.log.at(-1)?.subs)), maxPopInMonth: maxPop, perYear: s, byYear: {}, byScenario: {} };
  res.afterYear2 = tally(all.filter(l => l.month > 24));
  for (let y = 1; y <= 10; y++) res.byYear[y] = tally(all.filter(l => Math.ceil(l.month / 12) === y));
  for (const sc of [...new Set(runs.map(r => r.scenario))]) res.byScenario[sc] = tally(runs.filter(r => r.scenario === sc).flatMap(r => r.log.filter(l => l.road)));
  out[f] = res;
  console.log(`== ${f}  (${runs.length} runs, ${res.mode}, ${res.style}) bankrupt ${res.bankrupt} | survivors at 120: ${res.subs120} customers, ${k(res.cash120)} cash | end ${med(end.map(e => e.month))}`);
  console.log(`   per 12 months: interruptions ${+(s.pop + s.tray + s.ribbons + s.needs).toFixed(1)} = pop-ups ${s.pop} · tray items ${s.tray} · ribbons ${s.ribbons} · Needs you ${s.needs} · player decisions ${s.player} · Mack decisions ${s.mack} · months with no player decision ${s.quiet} | most pop-ups in one month ${maxPop}`);
  { const v = res.afterYear2; console.log(`   years 3–10: ${KEYS.map(x => `${x} ${v[x]}`).join(' · ')}`); }
  if (all.some(l => 'spacing' in l.road)) { const sp = all.reduce((a, l) => a + (l.road.spacing ?? 0), 0), st = all.reduce((a, l) => a + (l.road.stuck ?? 0), 0); console.log(`   journey checks: spacing breaks ${sp} · stops stuck past their time ${st}${sp || st ? '  WRONG' : ''}`); }
  console.log(`   top kinds: ${Object.entries(s.kinds).slice(0, 14).map(([kk, v]) => `${kk} ${v}`).join(' · ')}`);
  if (years) for (let y = 1; y <= 10; y++) { const v = res.byYear[y]; if (v.months) console.log(`   year ${String(y).padStart(2)}: ${KEYS.map(x => `${x} ${v[x]}`).join(' · ')}`); }
}
// Journey runs next to the same player on the current road: interruptions, customers and cash at month 120.
const pc = (a, b) => a ? `${b >= a ? '+' : '−'}${Math.abs(Math.round((b - a) / a * 100))}%` : '-';
for (const [f, j] of Object.entries(out)) {
  const c = out[f.replace('-journey.json', '.json')]; if (!f.endsWith('-journey.json') || !c) continue;
  const ti = r => +(r.perYear.pop + r.perYear.tray + r.perYear.ribbons + r.perYear.needs).toFixed(1);
  console.log(`>> Journey vs current road, ${j.mode} ${j.style}: interruptions ${ti(c)} → ${ti(j)} (${pc(ti(c), ti(j))}) · customers ${c.subs120} → ${j.subs120} (${pc(c.subs120, j.subs120)}) · cash ${k(c.cash120)} → ${k(j.cash120)} (${pc(c.cash120, j.cash120)}) · bankrupt ${c.bankrupt} → ${j.bankrupt} · player decisions ${c.perYear.player} → ${j.perYear.player} · Mack ${c.perYear.mack} → ${j.perYear.mack}`);
}
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
