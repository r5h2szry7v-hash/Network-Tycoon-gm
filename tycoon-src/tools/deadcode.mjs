// Dead-code removal for Network Tycoon's app modules (modules.json app_parts: one module scope).
// 1. render(): drop the unreachable statements after `ntLeanRender();return;`.
// 2. Drop expression statements rooted at $('<id>') for ids the slim page removed ($removedIds).
// 3. Repeatedly drop top-level functions / function-valued consts and import specifiers that nothing references.
// usage: node deadcode.mjs <modules dir> [--dry]
import fs from 'fs';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import MagicString from 'magic-string';

const dir = process.argv[2], dry = process.argv.includes('--dry');
const files = JSON.parse(fs.readFileSync(`${dir}/../modules.json`, 'utf8')).app_parts;
let texts = files.map(f => fs.readFileSync(`${dir}/${f}`, 'utf8'));
const parse = code => acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
const log = { renderTail: 0, removedIdStatements: 0, functions: [], imports: [] };

function apply(ranges) {
  // ranges are on the concatenated text; split them per file
  const ms = texts.map(t => new MagicString(t));
  let base = 0;
  texts.forEach((t, i) => {
    for (const [s, e] of ranges) if (s >= base && e <= base + t.length) ms[i].remove(s - base, e - base);
    base += t.length;
  });
  texts = ms.map(m => m.toString());
}
// Extend a statement range over trailing whitespace/newline so lines don't pile up.
const extend = (code, s, e) => { while (code[e] === ';') e++; return [s, e]; };

// identifiers that are real references (not property names)
function referenceCounts(ast) {
  const refs = [];
  walk.fullAncestor(ast, (node, _st, anc) => {
    if (node.type !== 'Identifier') return;
    const p = anc[anc.length - 2];
    if (p) {
      if (p.type === 'MemberExpression' && p.property === node && !p.computed) return;
      if ((p.type === 'Property' || p.type === 'MethodDefinition' || p.type === 'PropertyDefinition') && p.key === node && !p.computed && !p.shorthand) return;
      if (p.type === 'LabeledStatement' || p.type === 'BreakStatement' || p.type === 'ContinueStatement') return;
    }
    refs.push(node);
  });
  return refs;
}

// ---- 1. unreachable render tail
{
  const code = texts.join(''), ast = parse(code), ranges = [];
  for (const n of ast.body) {
    if (n.type === 'FunctionDeclaration' && n.id.name === 'render') {
      const b = n.body.body, i = b.findIndex(s => s.type === 'ReturnStatement');
      const prev = b[i - 1];
      if (i > 0 && prev.type === 'ExpressionStatement' && prev.expression.callee?.name === 'ntLeanRender' && i < b.length - 1) {
        ranges.push([b[i + 1].start, b[b.length - 1].end]); log.renderTail = b.length - 1 - i;
      }
    }
  }
  apply(ranges);
}

// ---- 2. statements on removed elements
{
  const code = texts.join(''), ast = parse(code);
  const m = /\$removedIds=new Set\((\[[^\]]*\])\)/.exec(code);
  const removed = new Set(m ? JSON.parse(m[1]) : []);
  const rootOf = e => {
    for (;;) {
      if (e.type === 'ChainExpression') e = e.expression;
      else if (e.type === 'AssignmentExpression') e = e.left;
      else if (e.type === 'UpdateExpression') e = e.argument;
      else if (e.type === 'MemberExpression') e = e.object;
      else if (e.type === 'CallExpression' && e.callee.type !== 'Identifier') e = e.callee;
      else return e;
    }
  };
  // stand-ins the live code still clicks: keep the listeners registered on them
  const clicked = new Set([...code.matchAll(/(?:\$|getElementById)\('([\w-]+)'\)\??\.(?:click|dispatchEvent)\(/g)].map(m => m[1]));
  const isRegistration = e => (e.type === 'CallExpression' && e.callee.type === 'MemberExpression' && e.callee.property.name === 'addEventListener') ||
    (e.type === 'AssignmentExpression' && e.left.type === 'MemberExpression' && /^on/.test(e.left.property.name ?? ''));
  log.keptClickedListeners = [...clicked].filter(id => removed.has(id));
  const ranges = [];
  walk.fullAncestor(ast, (node, _st, anc) => {
    if (node.type !== 'ExpressionStatement') return;
    const r = rootOf(node.expression);
    if (r.type === 'CallExpression' && r.callee.type === 'Identifier' && r.callee.name === '$' && r.arguments[0]?.type === 'Literal' && removed.has(r.arguments[0].value)) {
      if (r === node.expression) return; // bare $('x') call
      const ex = node.expression.type === 'ChainExpression' ? node.expression.expression : node.expression;
      if (clicked.has(r.arguments[0].value) && isRegistration(ex)) return;
      // a call that drives a stand-in (click, dispatchEvent, focus) is live behavior, never dead
      if (ex.type === 'CallExpression' && ex.callee.type === 'MemberExpression' && ['click', 'dispatchEvent', 'focus'].includes(ex.callee.property.name)) return;
      const p = anc[anc.length - 2];
      // only statements in a statement list (not `if(x) $('y').z=1;` single bodies)
      if (!p || !['Program', 'BlockStatement', 'StaticBlock'].includes(p.type) && !(p.type === 'SwitchCase')) return;
      ranges.push(extend(code, node.start, node.end));
    }
  });
  // drop nested duplicates
  ranges.sort((a, b) => a[0] - b[0]);
  const flat = ranges.filter((r, i) => !ranges.some((q, j) => j !== i && q[0] <= r[0] && q[1] >= r[1] && (q[0] !== r[0] || q[1] !== r[1])));
  log.removedIdStatements = flat.length;
  apply(flat);
}

// ---- 3. unreferenced top-level functions and imports, until stable
for (let round = 0; round < 40; round++) {
  const code = texts.join(''), ast = parse(code), refs = referenceCounts(ast), ranges = [];
  const usedOutside = (name, s, e) => refs.some(r => r.name === name && (r.start < s || r.start >= e));
  for (const n of ast.body) {
    if (n.type === 'FunctionDeclaration' && !usedOutside(n.id.name, n.start, n.end)) { ranges.push([n.start, n.end]); log.functions.push(n.id.name); }
    if (n.type === 'VariableDeclaration' && n.kind === 'const' && n.declarations.length === 1) {
      const d = n.declarations[0];
      if (d.id.type === 'Identifier' && d.init && ['ArrowFunctionExpression', 'FunctionExpression'].includes(d.init.type) && !usedOutside(d.id.name, n.start, n.end)) {
        ranges.push(extend(code, n.start, n.end)); log.functions.push(d.id.name);
      }
    }
    if (n.type === 'ImportDeclaration') {
      const keep = n.specifiers.filter(s => usedOutside(s.local.name, n.start, n.end));
      if (keep.length < n.specifiers.length && n.specifiers.every(s => s.type === 'ImportSpecifier')) {
        log.imports.push(...n.specifiers.filter(s => !keep.includes(s)).map(s => s.local.name));
        const src = code.slice(n.source.start, n.source.end);
        // replace the whole declaration text
        ranges.push([n.start, n.end, keep.length ? `import { ${keep.map(s => s.imported.name === s.local.name ? s.local.name : `${s.imported.name} as ${s.local.name}`).join(', ')} } from ${src};` : `import ${src};`]);
      }
    }
  }
  if (!ranges.length) break;
  const ms = texts.map(t => new MagicString(t));
  let base = 0;
  texts.forEach((t, i) => {
    for (const [s, e, rep] of ranges) if (s >= base && e <= base + t.length) { if (rep !== undefined) ms[i].overwrite(s - base, e - base, rep); else ms[i].remove(s - base, e - base); }
    base += t.length;
  });
  texts = ms.map(m => m.toString());
}
// tidy blank lines left behind
texts = texts.map(t => t.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n'));
parse(texts.join(''));
const before = files.map(f => fs.statSync(`${dir}/${f}`).size);
if (!dry) files.forEach((f, i) => fs.writeFileSync(`${dir}/${f}`, texts[i]));
console.log(JSON.stringify({ keptListenersOn: log.keptClickedListeners, renderTailStatements: log.renderTail, removedElementStatements: log.removedIdStatements, functionsRemoved: log.functions.length, importsRemoved: log.imports.length,
  bytes: files.map((f, i) => `${f} ${before[i]} -> ${Buffer.byteLength(texts[i])}`) }));
fs.writeFileSync('/tmp/deadcode-removed.json', JSON.stringify(log, null, 1));
