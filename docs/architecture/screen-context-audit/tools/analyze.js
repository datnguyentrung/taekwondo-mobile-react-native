// Static analyzer: reads Expo Router files under src/app and traces to feature screens.
// Output: data/analysis.json (AS-IS facts with file:line evidence). No source is modified.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../../');
const SRC = path.join(ROOT, 'src');
const rel = p => path.relative(ROOT, p).split(path.sep).join('/');
const walk = (d, f = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p, f) : f.push(p); } return f; };
const read = p => fs.readFileSync(p, 'utf8');
const appFiles = walk(path.join(SRC, 'app')).filter(f => /\.tsx?$/.test(f));
const featFiles = walk(path.join(SRC, 'features')).filter(f => /\.tsx?$/.test(f) && !/\.test\./.test(f));
const lineOf = (txt, idx) => txt.slice(0, idx).split('\n').length;

function routeOf(f) {
  let r = rel(f).replace(/^src\/app\//, '').replace(/\.tsx?$/, '');
  const segs = r.split('/').filter(s => !/^\(.*\)$/.test(s));
  if (segs[segs.length - 1] === 'index') segs.pop();
  if (segs[segs.length - 1] === '_layout') return null;
  return '/' + segs.join('/');
}
const compIndex = {};
for (const f of featFiles) {
  const t = read(f);
  for (const m of t.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+([A-Z]\w+)/g)) (compIndex[m[1]] ||= []).push(f);
}
const screens = [];
for (const f of appFiles) {
  const base = path.basename(f);
  if (base === '_layout.tsx') continue;
  const t = read(f);
  const route = routeOf(f) ?? '/';
  const params = [...(t.match(/useLocalSearchParams<\{([\s\S]*?)\}>/)?.[1] ?? '').matchAll(/(\w+)\??:/g)].map(m => m[1]);
  const perms = [...t.matchAll(/permission=\{?\s*(?:[^}]*?)Permission\.(\w+)/g)].map(m => m[1]);
  const allPerm = [...t.matchAll(/Permission\.(\w+)/g)].map(m => m[1]);
  let comp = null;
  const m1 = t.match(/export\s*\{\s*(\w+)\s+as\s+default\s*\}\s*from\s*['"]([^'"]+)['"]/) ;
  const m2 = t.match(/export\s*\{\s*default\s*\}\s*from\s*['"]([^'"]+)['"]/);
  let target = null;
  if (m1) { comp = m1[1]; target = m1[2]; }
  else if (m2) { target = m2[1]; comp = path.basename(m2[1]); }
  else { const m3 = t.match(/<([A-Z]\w+Screen\w*)\b/); if (m3) comp = m3[1]; }
  let file = null;
  if (comp && compIndex[comp]) {
    const cands = compIndex[comp];
    file = cands.find(c => /screens/.test(c)) ?? cands[0];
  }
  if (!file && target && target.startsWith('@/')) {
    const p = path.join(SRC, target.slice(2));
    for (const ext of ['.tsx', '.ts', '/index.tsx', '/index.ts']) if (fs.existsSync(p + ext)) { file = path.join(SRC, target.slice(2) + ext); break; }
  }
  screens.push({ routeFile: rel(f), route, comp, componentFile: file ? rel(file) : null, params, routeGuardPermissions: [...new Set(perms)], routePermissionsAll: [...new Set(allPerm)], group: rel(f).split('/')[3] });
}
const allRoutes = screens.map(s => s.route);
const normalize = s => s.replace(/\$\{[^}]*\}/g, '[x]').replace(/\?.*$/, '').replace(/\/+$/, '').replace(/^\/\(app\)(\/\(tabs\))?/, '').replace(/^\/\(tabs\)/, '') || '/';
function matchRoute(p) {
  p = normalize(p);
  for (const r of allRoutes) {
    const rr = r.replace(/\[[^\]]+\]/g, '[x]');
    if (rr === p) return r;
  }
  for (const r of allRoutes) { // dynamic segment wildcard
    const re = new RegExp('^' + r.replace(/\[[^\]]+\]/g, '[^/]+').replace(/\//g, '\\/') + '$');
    if (re.test(p.replace(/\[x\]/g, 'ID'))) return r;
  }
  return null;
}
const analyses = {};
for (const s of screens) {
  if (!s.componentFile) continue;
  const f = path.join(ROOT, s.componentFile);
  const t = read(f);
  const a = { perms: [...new Set([...t.matchAll(/Permission\.(\w+)/g)].map(m => m[1]))], roleChecks: [...t.matchAll(/(SYSTEM_ADMIN|SUPER_ADMIN)/g)].map(m => lineOf(t, m.index)).slice(0, 3),
    nav: [], overlays: [], actions: [], hooks: [], apis: [] };
  // navigation
  for (const m of t.matchAll(/(?:router\.(?:push|replace|navigate)|asHref|href=|<Redirect href=)\(?\s*[{(]?\s*([`'"])((?:\/|\.\.)[^`'"]*)\1/g)) {
    const mr = matchRoute(m[2]); a.nav.push({ raw: m[2], to: mr, line: lineOf(t, m.index) });
  }
  for (const m of t.matchAll(/pathname:\s*([`'"])([^`'"]+)\1/g)) { const mr = matchRoute(m[2].replace(/\[(\w+)\]/g, '[x]')); a.nav.push({ raw: m[2], to: mr, line: lineOf(t, m.index) }); }
  // overlays
  for (const m of t.matchAll(/<(BottomSheetWindow|ConfirmationDialog|SideDrawerWindow|Modal|[A-Z]\w*Sheet|[A-Z]\w*Dialog)\b[\s\S]{0,200}?(?:title=(?:"([^"]*)"|\{([^}]*)\}))?/g)) a.overlays.push({ kind: m[1], title: m[2] ?? m[3] ?? null, line: lineOf(t, m.index) });
  // actions
  for (const m of t.matchAll(/(?:label|accessibilityLabel|title):\s*["'`]([^"'`]{2,60})["'`]/g)) a.actions.push({ label: m[1], line: lineOf(t, m.index) });
  for (const m of t.matchAll(/<(?:HeaderActionButton|AdminActionButton|ActionButton|Button|AppButton)[^>]*?(?:label|title|accessibilityLabel)=["']([^"']+)["']/g)) a.actions.push({ label: m[1], line: lineOf(t, m.index) });
  for (const m of t.matchAll(/accessibilityLabel=["']([^"']{2,60})["']/g)) a.actions.push({ label: m[1], line: lineOf(t, m.index) });
  for (const m of t.matchAll(/\b(use[A-Z]\w*(?:Query|Detail|List|Mutation|Mutations|Branches?|Courses?|Students?|Coach\w*|Session\w*)\w*)\(/g)) a.hooks.push(m[1]);
  a.hooks = [...new Set(a.hooks)];
  a.actions = a.actions.filter((x, i, arr) => arr.findIndex(y => y.label === x.label) === i);
  a.lines = t.split('\n').length;
  analyses[s.route + '|' + s.routeFile] = a;
}
const TMP = path.join(require('os').tmpdir(), 'tkd-audit'); fs.mkdirSync(TMP, { recursive: true });
fs.writeFileSync(path.join(TMP, 'analysis.json'), JSON.stringify({ screens: screens.map(s => ({ ...s, analysis: analyses[s.route + '|' + s.routeFile] ?? null })) }, null, 1));
console.log('routes', screens.length, 'withComponent', screens.filter(s => s.componentFile).length);
console.log(screens.filter(s => !s.componentFile).map(s => s.route + ' ' + s.comp));
