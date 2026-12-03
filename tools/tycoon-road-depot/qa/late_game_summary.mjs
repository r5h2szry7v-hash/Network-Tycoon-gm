// Late-game targets from late_game_op.mjs runs.
// usage: node late_game_summary.mjs file.json [file.json …]   (prints one block per file)
// Targets: after year 4, a decision at least every 6 months; careful Casual players never go bankrupt but end with
// noticeably less than $2–3M at month 120; ignoring Speed Waves and the rival visibly costs customers.
import fs from 'fs';
const med = a => { const v = a.filter(x => x != null).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
const pct = (a, p) => { const v = a.filter(x => x != null).sort((x, y) => x - y); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * p))] : null; };
const k = n => n == null ? '-' : Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : Math.round(n / 1000) + 'k';
for (const f of process.argv.slice(2)) {
  const runs = JSON.parse(fs.readFileSync(f));
  const rows = runs.map(r => {
    const late = r.log.filter(l => l.month > 48);
    const months = late.filter(l => (l.decided ?? []).length).map(l => l.month);
    let gap = 0, prev = 48; for (const m of months) { gap = Math.max(gap, m - prev); prev = m; }
    gap = Math.max(gap, (late.at(-1)?.month ?? 48) - prev);
    const end = r.log.at(-1) ?? {};
    return { sc: r.scenario, bankrupt: r.bankruptMonth, cash: end.cash, subs: end.subs, gap, perYear: months.length / Math.max(1, late.length / 12), campaigns: end.campaigns ?? 0, answers: r.answers ?? 0, spend: r.answerSpend ?? 0, tune: r.tuneUps ?? 0 };
  });
  console.log(`== ${f}  (${rows.length} runs)`);
  console.log(`   bankrupt ${rows.filter(r => r.bankrupt).length} | cash@120 median ${k(med(rows.map(r => r.cash)))} (p25 ${k(pct(rows.map(r => r.cash), .25))}, p75 ${k(pct(rows.map(r => r.cash), .75))}) | customers@120 median ${med(rows.map(r => r.subs))}`);
  console.log(`   after year 4: longest gap between decisions median ${med(rows.map(r => r.gap))} mo, worst ${Math.max(...rows.map(r => r.gap))} mo | decision months a year ${med(rows.map(r => +r.perYear.toFixed(1)))}`);
  console.log(`   rival campaigns ${med(rows.map(r => r.campaigns))} | billboards answered ${med(rows.map(r => r.answers))} for ${k(med(rows.map(r => r.spend)))} | tune-ups ${med(rows.map(r => r.tune))}`);
  for (const sc of [...new Set(rows.map(r => r.sc))]) { const r = rows.filter(x => x.sc === sc); console.log(`   ${sc.padEnd(10)} cash ${k(med(r.map(x => x.cash)))} customers ${med(r.map(x => x.subs))} bankrupt ${r.filter(x => x.bankrupt).length}`); }
}
