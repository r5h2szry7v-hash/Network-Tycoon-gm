// Summarize tycoon_operator.mjs runs: node tycoon_summary.mjs <before|after> (reads <p>-<mode>-<style>.json)
import fs from 'fs';
const med = a => { a = a.filter(x => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : null; };
const P = process.argv[2] || 'after';
const files = { 'balanced·careful': P + '-balanced-competent.json', 'balanced·bold': P + '-balanced-eager.json', 'casual·careful': P + '-casual-competent.json', 'casual·bold': P + '-casual-eager.json' };
const out = {};
for (const [k, f] of Object.entries(files)) {
  const runs = JSON.parse(fs.readFileSync(f)); out[k] = {};
  for (const sc of ['chapters', 'classic', 'boomtown', 'stronghold', 'bootstrap']) {
    const r = runs.filter(x => x.scenario === sc);
    const cashCurve = Array.from({ length: 60 }, (_, i) => med(r.map(x => { const l = x.log.find(l => l.month === i + 1); return l ? l.cash : (x.bankruptMonth ? 0 : null); })));
    const activeCurve = [12, 24, 36, 48, 60, 84, 120].map(m => med(r.map(x => x.log.find(l => l.month === m)?.active ?? null)));
    out[k][sc] = { n: r.length, bankrupt: r.filter(x => x.bankruptMonth).length, bankruptMonths: r.map(x => x.bankruptMonth).filter(Boolean).sort((a, b) => a - b), stages: [1, 2, 3, 4].map(s => ({ median: med(r.map(x => x.stageMonth[s])), reached: r.filter(x => x.stageMonth[s] != null).length })), chapters: Array.from({ length: 18 }, (_, c) => ({ median: med(r.map(x => x.chapterMonth[c])), reached: r.filter(x => x.chapterMonth[c] != null).length })), cashCurve, activeCurve, minCash: med(r.map(x => x.minCash)), distress: med(r.map(x => x.distressMonths)), victory: med(r.map(x => Object.keys(x.victory).length)), cash120: med(r.map(x => x.log.at(-1)?.cash)) };
  }
}
fs.writeFileSync(P + '-summary.json', JSON.stringify(out));
for (const [k, v] of Object.entries(out)) { console.log('==', k); for (const [sc, o] of Object.entries(v)) console.log(sc.padEnd(10), 'bankrupt', o.bankrupt + '/' + o.n, o.bankruptMonths.join(','), '| stages', o.stages.map(s => (s.median ?? '-') + '(' + s.reached + ')').join(' '), '| active@12..120', o.activeCurve.join(','), '| cash120', o.cash120, '| victory', o.victory, '| chapters', o.chapters.map(c => c.median ?? '-').join(',')); }
