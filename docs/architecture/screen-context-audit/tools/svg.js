// Minimal deterministic SVG renderers (no external deps). Real layouts from the same data as the .mmd files.
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
exports.esc = esc;
const FONT = "font-family=\"Roboto, Segoe UI, Arial, sans-serif\"";
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
exports.trunc = trunc;

const STYLES = {
  gray: { fill: '#F3F4F6', stroke: '#9CA3AF', text: '#111827' },
  p1: { fill: '#FEE2E2', stroke: '#DC2626', text: '#7F1D1D' },
  p2: { fill: '#FFEDD5', stroke: '#EA580C', text: '#7C2D12' },
  p3: { fill: '#DBEAFE', stroke: '#2563EB', text: '#1E3A8A' },
  none: { fill: '#FFFFFF', stroke: '#D1D5DB', text: '#6B7280' },
  head: { fill: '#A21D22', stroke: '#A21D22', text: '#FFFFFF' },
  api: { fill: '#ECFDF5', stroke: '#059669', text: '#064E3B' },
  tobe: { fill: '#FFFBEB', stroke: '#D97706', text: '#78350F' },
};
exports.STYLES = STYLES;

function nodeSvg(n, x, y, w, h) {
  const st = STYLES[n.style || 'gray'];
  const dash = n.dashed ? ' stroke-dasharray="6 4"' : '';
  const warn = n.warn ? `<text x="${x + w - 14}" y="${y + 14}" font-size="13" fill="#B45309">⚠</text>` : '';
  const attrs = [n.id ? `data-screen="${esc(n.id)}"` : '', n.module ? `data-module="${esc(n.module)}"` : '', n.prio ? `data-prio="${esc(n.prio)}"` : '', n.targets ? `data-targets="${esc(n.targets)}"` : '', n.entities ? `data-entities="${esc(n.entities)}"` : '', n.roles ? `data-roles="${esc(n.roles)}"` : '', n.search ? `data-search="${esc(n.search.toLowerCase())}"` : ''].filter(Boolean).join(' ');
  const oppRect = n.oppStyle ? `<rect class="opp-layer" x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${STYLES[n.oppStyle].fill}" stroke="${STYLES[n.oppStyle].stroke}" stroke-width="2"${n.oppDashed ? ' stroke-dasharray="6 4"' : ''}/>` : '';
  return `<g class="node" ${attrs}><title>${esc(n.title || n.label)}</title><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${st.fill}" stroke="${st.stroke}" stroke-width="1.4"${dash}/>${oppRect}` +
    `<text x="${x + 8}" y="${y + 15}" ${FONT} font-size="11.5" font-weight="600" fill="${st.text}">${esc(trunc(n.label, Math.floor(w / 6.3)))}</text>` +
    (n.sub ? `<text x="${x + 8}" y="${y + 29}" ${FONT} font-size="9.5" fill="#6B7280">${esc(trunc(n.sub, Math.floor(w / 5.2)))}</text>` : '') + (n.opp ? `<text class="opp-layer" x="${x + w - 8}" y="${y + h - 6}" text-anchor="end" ${FONT} font-size="10" font-weight="700" fill="${STYLES[n.oppStyle || 'p3'].stroke}">${esc(n.opp)}</text>` : '') + warn + '</g>';
}

// lanes: [{label, nodes:[{id,label,sub,style,...}]}], edges: [{from,to,label,dashed,color}]
exports.renderLanes = function ({ title, subtitle, lanes, edges = [], legend = [], laneW = 250, nodeW = 218, nodeH = 36, gap = 10 }) {
  const pos = {};
  let maxY = 0;
  const top = 78;
  lanes.forEach((ln, i) => {
    let y = top + 30;
    ln.nodes.forEach(n => { const h = n.h || nodeH; pos[n.id] = { x: 20 + i * laneW + (laneW - nodeW) / 2 - 6, y, w: nodeW, h, n }; y += h + gap; });
    maxY = Math.max(maxY, y);
  });
  const W = 40 + lanes.length * laneW, H = maxY + 60 + (legend.length ? 30 : 0);
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" ${FONT}>`;
  out += `<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#6B7280"/></marker><marker id="arp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#D97706"/></marker></defs>`;
  out += `<rect width="${W}" height="${H}" fill="#FAFAFC"/><text x="20" y="30" font-size="18" font-weight="700" fill="#111827">${esc(title)}</text><text x="20" y="50" font-size="11.5" fill="#6B7280">${esc(subtitle || '')}</text>`;
  lanes.forEach((ln, i) => { out += `<rect x="${20 + i * laneW - 4}" y="${top}" width="${laneW - 8}" height="${maxY - top}" rx="8" fill="#FFFFFF" stroke="#E5E7EB"/><text x="${20 + i * laneW + 6}" y="${top + 19}" font-size="12" font-weight="700" fill="#A21D22">${esc(trunc(ln.label, 38))}</text>`; });
  let edgeSvg = '';
  edges.forEach(e => {
    const a = pos[e.from], b = pos[e.to]; if (!a || !b) return;
    const same = Math.abs(a.x - b.x) < 5;
    const col = e.dashed ? '#D97706' : (e.color || '#9CA3AF');
    let d;
    if (same) { const ax = a.x + a.w, ay = a.y + a.h / 2, by = b.y + b.h / 2; const k = 26 + Math.min(60, Math.abs(ay - by) / 4); d = `M${ax} ${ay} C${ax + k} ${ay} ${ax + k} ${by} ${ax} ${by}`; }
    else if (a.x < b.x) { const ax = a.x + a.w, ay = a.y + a.h / 2, bx = b.x, by = b.y + b.h / 2, m = (bx - ax) / 2; d = `M${ax} ${ay} C${ax + m} ${ay} ${bx - m} ${by} ${bx} ${by}`; }
    else { const ax = a.x, ay = a.y + a.h / 2, bx = b.x + b.w, by = b.y + b.h / 2, m = (ax - bx) / 2; d = `M${ax} ${ay} C${ax - m} ${ay} ${bx + m} ${by} ${bx} ${by}`; }
    edgeSvg += `<path class="edge${e.dashed ? ' tobe' : ''}" data-from="${esc(e.from)}" data-to="${esc(e.to)}" d="${d}" fill="none" stroke="${col}" stroke-width="1.2" opacity="0.75"${e.dashed ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#${e.dashed ? 'arp' : 'ar'})"><title>${esc(e.label || '')}</title></path>`;
  });
  out += edgeSvg;
  lanes.forEach(ln => ln.nodes.forEach(n => { const p = pos[n.id]; out += nodeSvg(n, p.x, p.y, p.w, p.h); }));
  let lx = 20; const ly = H - 22;
  legend.forEach(l => { const st = STYLES[l.style]; out += `<rect x="${lx}" y="${ly - 10}" width="16" height="12" rx="3" fill="${st.fill}" stroke="${st.stroke}" stroke-width="1.5"${l.dashed ? ' stroke-dasharray="4 3"' : ''}/><text x="${lx + 22}" y="${ly}" font-size="11" fill="#374151">${esc(l.label)}</text>`; lx += 34 + l.label.length * 6; });
  return out + '</svg>';
};

// Horizontal tree: node {id,label,sub,style,children:[]}
exports.renderTree = function ({ title, subtitle, root, colW = 270, rowH = 26, nodeW = 246 }) {
  const rows = []; let r = 0;
  (function lay(n, d) { n._d = d; if (!n.children || !n.children.length) { n._y = r++; } else { n.children.forEach(c => lay(c, d + 1)); n._y = (n.children[0]._y + n.children[n.children.length - 1]._y) / 2; } rows.push(n); })(root, 0);
  const maxD = Math.max(...rows.map(n => n._d));
  const W = 40 + (maxD + 1) * colW, H = 90 + r * rowH + 30;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" ${FONT}><rect width="${W}" height="${H}" fill="#FAFAFC"/><text x="20" y="30" font-size="18" font-weight="700" fill="#111827">${esc(title)}</text><text x="20" y="50" font-size="11.5" fill="#6B7280">${esc(subtitle || '')}</text>`;
  const X = n => 20 + n._d * colW, Y = n => 70 + n._y * rowH;
  let edges = '', nodes = '';
  rows.forEach(n => { (n.children || []).forEach(c => { const ax = X(n) + nodeW, ay = Y(n) + 11, bx = X(c), by = Y(c) + 11, m = (bx - ax) / 2; edges += `<path d="M${ax} ${ay} C${ax + m} ${ay} ${bx - m} ${by} ${bx} ${by}" fill="none" stroke="#C7CCD3" stroke-width="1.1"/>`; }); });
  rows.forEach(n => { nodes += nodeSvg({ ...n, sub: undefined, label: (n.id && !n.container ? n.id.replace(/^S-/, '') + ' · ' : '') + n.label }, X(n), Y(n), nodeW, 22); });
  return out + edges + nodes + '</svg>';
};
