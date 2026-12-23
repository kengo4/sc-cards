// 図を短い文から描く。README「図の書き方」に文法がある。<svg で始まる文字列は、そのまま返す
import { svg, t, g, box, ar, man, user, evil, srv, pc, phone, db, key, lock, doc, env, wall, ap, ng } from './art.js';
const FS = 13, BAD = '#d92b16', OKC = '#0d7d5b', plain = s => String(s).replace(/&lt;/g, '<').replace(/&amp;/g, '&');
export const wide = s => [...plain(s)].reduce((n, c) => n + (/[\u0000-\u00ff]/.test(c) ? /[A-Z@%&+=<>mw]/.test(c) ? .74 : /[ .,:;'|il()]/.test(c) ? .38 : .6 : 1), 0) * FS;
// 幅に合わせて折り返す。英数字の途中と、行頭の「、。）」では切らない
export function wrap(s, w) {
  const a = fit(s, w); if (a.length < 2) return a;
  // 行数を変えずに幅を狭めて、最後の行だけ短くなるのを防ぐ
  let b = a; for (let k = w - 6; k > w * .55; k -= 6) { const c = fit(s, k); if (c.length > a.length || c.some(x => wide(x) > w)) break; b = c; }
  return b;
}
function fit(s, w) {
  const out = []; let line = '';
  for (const k of plain(s).match(/[\x21-\x7e]+ ?|サーバ|クライアント|サイト|[\s\S]/gu) || []) {
    if (line && wide(line + k.trimEnd()) > w && !/^[、。）」ー？！：っゃゅょッャュョ・]/.test(k)) { out.push(line.trimEnd()); line = k.trimStart(); } else line += k;
  }
  if (line.trim()) out.push(line.trimEnd());
  return out;
}
const lines = (x, y, ls, o) => ls.map((s, i) => t(x, y + i * 16, s, o)).join('');
const cloud = (x, y) => g(x, y, '<path d="M12 40a12 12 0 01-1-23 15 15 0 0129-3 12 12 0 016 26z" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.500"/>');
const bug = (x, y) => g(x, y, `<ellipse cx="22" cy="26" rx="12" ry="15" fill="${BAD}"/><circle cx="22" cy="10" r="7" fill="${BAD}"/><path d="M10 20L2 14M10 28H1M11 35l-8 6M34 20l8-6M34 28h9M33 35l8 6" stroke="${BAD}" stroke-width="3"/><path d="M22 14v26" stroke="#fff" stroke-width="2"/>`);
const clock = (x, y) => g(x, y, '<circle cx="22" cy="24" r="19" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><path d="M22 12v12l9 6" fill="none" stroke="var(--ink)" stroke-width="3"/>');
const web = (x, y) => g(x, y, '<rect width="54" height="42" rx="4" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><path d="M0 11h54" stroke="var(--ink)" stroke-width="2"/><circle cx="7" cy="6" r="2" fill="#d92b16"/><path d="M8 20h38M8 28h38M8 36h22" stroke="var(--line)" stroke-width="3"/>');
const usb = (x, y) => g(x, y, '<rect x="12" y="2" width="20" height="14" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><rect x="8" y="16" width="28" height="32" rx="4" fill="var(--ink)"/>');
const card = (x, y) => g(x, y, '<rect y="6" width="54" height="36" rx="4" fill="#1f6fc4"/><path d="M0 15h54" stroke="#1b2150" stroke-width="6"/><rect x="7" y="27" width="14" height="8" rx="2" fill="#f2b01e"/>');
const cam = (x, y) => g(x, y, '<rect x="0" y="10" width="38" height="24" rx="4" fill="var(--ink)"/><circle cx="38" cy="22" r="9" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><path d="M14 34v12M4 46h20" stroke="var(--ink)" stroke-width="4"/>');
const bld = (x, y) => g(x, y, '<rect x="4" y="2" width="42" height="48" fill="var(--ink)"/><path d="M11 12h8M23 12h8M35 12h5M11 22h8M23 22h8M35 22h5M11 32h8M23 32h8M35 32h5" stroke="#f2b01e" stroke-width="5"/>');
const ai = (x, y) => g(x, y, '<rect x="6" y="8" width="38" height="36" rx="6" fill="var(--ink)"/><path d="M14 2v6M25 2v6M36 2v6M14 44v6M25 44v6M36 44v6M0 16h6M0 26h6M0 36h6M44 16h6M44 26h6M44 36h6" stroke="var(--ink)" stroke-width="3"/>' + t(25, 32, 'AI', 'bmw'));
const M = k => (x, y) => man(x, y - 4, '', k);
// 名前: [幅, 描く関数]。!を付けると赤くなる
const ICON = {
  user: [28, (x, y) => user(x, y - 2, '', .63)], man: [28, M(.63)], evil: [28, (x, y) => evil(x, y - 2, '', .63)],
  srv: [46, (x, y, b) => srv(x, y, '', b)], pc: [54, (x, y, b) => pc(x, y + 3, '', b)], phone: [30, (x, y) => phone(x, y)], db: [48, (x, y) => db(x, y - 1)],
  keyr: [48, (x, y) => key(x, y + 14, BAD)], keyg: [48, (x, y) => key(x, y + 14, OKC)], keyb: [48, (x, y) => key(x, y + 14, '#1f6fc4')],
  lock: [28, (x, y) => lock(x, y + 8)], open: [28, (x, y) => lock(x, y + 8, 1)], doc: [42, (x, y, b) => doc(x, y, '', b ? BAD : '')], env: [58, (x, y, b) => env(x, y + 5, b)],
  wall: [24, (x, y) => wall(x, y - 2, 54)], ap: [50, (x, y) => ap(x, y + 2)], cloud: [54, cloud], bug: [44, bug], clock: [44, clock], web: [54, web], usb: [44, usb], card: [54, card], cam: [48, cam], bld: [50, bld], ai: [50, ai],
};
const mark = s => s[0] === '!' ? ['r', s.slice(1)] : s[0] === '+' ? ['g', s.slice(1)] : ['', s];
const col = m => m === 'r' ? BAD : m === 'g' ? OKC : 'var(--ink)';
const chip = (x, y, w, h, m) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="var(--paper)" stroke="${col(m)}" stroke-width="${m ? 3 : 2}"/>`;

// 横の流れ： user 利用者 >:要求 srv サーバ >r:盗む evil 攻撃者
function flow(s, y0) {
  const p = s.trim().split(/\s+([<>][rgx-]*(?::\S*)?|\+)\s+/), nodes = [], arrows = [];
  p.forEach((x, i) => i % 2 ? arrows.push(x) : nodes.push(x));
  const n = nodes.length, W = 332 / n, al = arrows.map(a => wrap(a.split(':')[1] || '', Math.min(W + 6, 150))), top = Math.max(0, ...al.map(a => a.length));
  const y = y0 + 6 + top * 16, N = nodes.map((x, i) => {
    const cx = 4 + W * (i + .5), b = x.match(/^\[(.+)\]$/);
    if (b) { const [m, tx] = mark(b[1]), w = Math.min(W - 24, 150), ls = wrap(tx, w - 8), h = Math.max(30, ls.length * 16 + 12); return { cx, w, h, H: h, d: yy => chip(cx - w / 2, yy, w, h, m) + lines(cx, yy + h / 2 - ls.length * 8 + 13, ls, 'm' + m) }; }
    const [, k, lab] = x.match(/^(\S+)\s*(.*)$/), bad = k.endsWith('!'), ic = ICON[k.replace('!', '')]; if (!ic) throw Error(`図の部品がない: ${k}`);
    const ls = wrap(lab, W - 4); return { cx, w: ic[0], h: 52, H: 52 + ls.length * 16 + (ls.length ? 3 : 0), d: yy => ic[1](cx - ic[0] / 2, yy, bad ? 1 : 0) + lines(cx, yy + 67, ls, 'm' + (bad || k === 'evil' || k === 'bug' ? 'r' : '')) };
  });
  const mh = Math.max(...N.map(k => k.h)), H = Math.max(...N.map(k => (mh - k.h) / 2 + k.H)), out = N.map(k => k.d(y + (mh - k.h) / 2));
  arrows.forEach((a, i) => {
    if (a === '+') return; const m = y + mh / 2, x1 = N[i].cx + N[i].w / 2 + 5, x2 = N[i + 1].cx - N[i + 1].w / 2 - 5, o = a.split(':')[0], c = o.includes('r') || o.includes('x') ? 'r' : o.includes('g') ? 'g' : '';
    out.push(o[0] === '>' ? ar(x1, m, x2, m, c + (o.includes('-') ? '-' : '')) : ar(x2, m, x1, m, c + (o.includes('-') ? '-' : '')), o.includes('x') ? ng((x1 + x2) / 2 - 11, m - 11) : '', lines((x1 + x2) / 2, y - 5 - (al[i].length - 1) * 16, al[i], 'm' + c));
  });
  return [out.join(''), y + H + 4];
}
// 順番のやり取り： user 利用者, srv サーバ ; 1>2 要求 ; 2>1r だめ ; @ 帯の文
function seq(s) {
  const [a, ...ms] = s.split(' ; '), act = a.split(', '), W = 332 / act.length, xs = act.map((_, i) => 4 + W * (i + .5)); let y = 72, out = [];
  const labs = act.map(x => { const [, k, l] = x.trim().match(/^(\S+)\s*(.*)$/); return [k, wrap(l, W - 3)]; }), L = Math.max(...labs.map(l => l[1].length)); y = 62 + L * 16;
  const body = [];
  for (const m of ms) {
    if (m[0] === '@') { const ls = wrap(m.slice(1).trim(), 312); body.push(box(6, y, 328, ls.length * 16 + 8) + lines(170, y + 16, ls, 'm')); y += ls.length * 16 + 18; continue; }
    const q = m.trim().match(/^(\d)>(\d)([rgx-]*)\s+(.+)$/); if (!q) throw Error('順番の図: ' + m); const i = q[1] - 1, j = q[2] - 1, c = /[rx]/.test(q[3]) ? 'r' : q[3].includes('g') ? 'g' : '', mid = (xs[i] + xs[j]) / 2, sp = Math.abs(xs[i] - xs[j]), ls = wrap(q[4], Math.max(sp + 20, 2 * Math.min(mid, 340 - mid) - 8, 120));
    y += ls.length * 16; body.push(`<g class="pl">${lines(Math.min(Math.max(mid, 4 + Math.max(...ls.map(wide)) / 2), 336 - Math.max(...ls.map(wide)) / 2), y - (ls.length - 1) * 16 - 3, ls, 'm' + c)}</g>` + ar(xs[i] + (j > i ? 2 : -2), y + 6, xs[j] + (j > i ? -2 : 2), y + 6, c + (q[3].includes('-') ? '-' : '')) + (q[3].includes('x') ? ng(mid - 11, y - 5) : '')); y += 18;
  }
  xs.forEach((x, i) => { const ic = ICON[labs[i][0].replace('!', '')]; if (!ic) throw Error('図の部品がない: ' + labs[i][0]); out.push(ic[1](x - ic[0] / 2, 6, labs[i][0].endsWith('!') ? 1 : 0), lines(x, 72, labs[i][1], 'm' + (/evil|!/.test(labs[i][0]) ? 'r' : '')), `<path d="M${x} ${60 + L * 16}V${y}" stroke="var(--line)" stroke-width="2"/>`); });
  return [out.join('') + body.join(''), y + 4];
}
const list = (s, f) => { let y = 6; const o = s.split(' ; ').map((x, i, a) => { const [k, h] = f(x, y, i, a.length); y += h; return k; }); return [o.join(''), y + 2]; };
// 縦の手順： 集める ; !調べる ; +直す
const step = (s, no) => list(s, (x, y, i, n) => { const [m, tx] = mark(x), ls = wrap(tx, no ? 312 : 282), h = ls.length * 16 + 14, l = i === n - 1; return [chip(6, y, 328, h, m) + (no ? lines(170, y + 20, ls, 'm' + m) : `<circle cx="24" cy="${y + h / 2}" r="11" fill="${col(m) === 'var(--ink)' ? 'var(--ink)' : col(m)}"/>` + t(24, y + h / 2 + 5, String(i + 1), 'm' + (m ? 'W' : 'w')) + lines(42, y + 20, ls, m)) + (l ? '' : `<path d="M162 ${y + h + 3}h16l-8 9z" fill="var(--ink)"/>`), h + (l ? 4 : 15)]; });
// 見出しと説明の積み重ね： 見出し = 説明 ; !見出し = 説明
const stack = s => { const hw = Math.min(150, Math.max(...s.split(' ; ').map(x => wide(mark(x.split(' = ')[0])[1]))) + 16); return list(s, (x, y) => { const [a, b = ''] = x.split(' = '), [m, h] = mark(a), hl = wrap(h, hw - 10), ls = wrap(b, 318 - hw), H = Math.max(hl.length, ls.length) * 16 + 14; return [`<rect x="6" y="${y}" width="${hw}" height="${H}" rx="5" fill="${col(m)}"/>` + chip(6 + hw - 4, y, 332 - hw, H, m) + `<rect x="6" y="${y}" width="${hw}" height="${H}" rx="5" fill="${col(m)}"/>` + lines(6 + hw / 2, y + H / 2 - hl.length * 8 + 13, hl, 'm' + (m ? 'W' : 'w')) + lines(12 + hw, y + H / 2 - ls.length * 8 + 13, ls, m), H + 6]; }); };
// 左右に並べる： 題 = 行 / 行 ; 題 = 行 / 行
function vs(s) {
  const c = s.split(' ; ').map(x => { const [a, b = ''] = x.split(' = '), [m, h] = mark(a); return { m, h, b: b.split(' / ') }; }), W = 332 / c.length, B = c.map(k => ({ ...k, hl: wrap(k.h, W - 14), ls: k.b.map(r => { const [m, x] = mark(r); return [m, wrap(x, W - 18)]; }) })), hh = Math.max(...B.map(k => k.hl.length)) * 16 + 10, bh = Math.max(...B.map(k => k.ls.reduce((n, r) => n + r[1].length * 16 + 6, 0))) + 10;
  return [B.map((k, i) => { const x = 4 + W * i + 3; let y = 6 + hh + 18; return chip(x, 6, W - 6, hh + bh, k.m) + `<rect x="${x}" y="6" width="${W - 6}" height="${hh}" rx="5" fill="${col(k.m)}"/>` + lines(x + (W - 6) / 2, 6 + hh / 2 - k.hl.length * 8 + 13, k.hl, 'm' + (k.m ? 'W' : 'w')) + k.ls.map(([m, r]) => { const o = lines(x + 6, y, r, m); y += r.length * 16 + 6; return o; }).join(''); }).join(''), hh + bh + 12];
}
// 1本の帯を区切る： 名前 = 部分/幅 ; !部分/幅 || 次の帯
function cells(s) {
  let y = 6; const o = s.split(' || ').map(r => { const [a, b] = r.includes(' = ') ? r.split(' = ') : ['', r], q = b.split(' ; ').map(x => { const [n, w = 1] = x.split(/\/(?=[\d.]+$)/); return { ...{ m: mark(n)[0], n: mark(n)[1] }, w: +w }; }), sum = q.reduce((n, k) => n + k.w, 0); let x = 4, out = ''; if (a) { out += t(6, y + 13, a, 'b'); y += 19; }
    const ls = q.map(k => wrap(k.n, k.w / sum * 332 - 8)), h = Math.max(...ls.map(l => l.length)) * 16 + 14;
    q.forEach((k, i) => { const w = k.w / sum * 332; out += chip(x + 1, y, w - 2, h, k.m) + lines(x + w / 2, y + h / 2 - ls[i].length * 8 + 13, ls[i], 'm' + k.m); x += w; }); y += h + 10; return out; }); return [o.join(''), y];
}
// 親から子へ： 親 ; 子 ; 子
function tree(s) {
  const [p, ...c] = s.split(' ; ').map(mark), W = 332 / c.length, pl = wrap(p[1], 300), ph = pl.length * 16 + 12, pw = Math.max(...pl.map(wide)) + 24, cl = c.map(k => wrap(k[1], W - 16)), ch = Math.max(...cl.map(l => l.length)) * 16 + 12, y = ph + 34;
  return [chip(170 - pw / 2, 6, pw, ph, p[0]) + lines(170, 25, pl, 'm' + p[0]) + c.map((k, i) => { const cx = 4 + W * (i + .5); return ar(170, ph + 8, cx, y - 2) + chip(cx - W / 2 + 4, y, W - 8, ch, k[0]) + lines(cx, y + 19 + (ch - 12 - cl[i].length * 16) / 2, cl[i], 'm' + k[0]); }).join(''), y + ch + 6];
}
// 表： 見出し, 見出し ; 行, 行
function tbl(s) {
  const R = s.split(' ; ').map(r => r.split(', ')), n = R[0].length, need = R[0].map((_, i) => Math.max(...R.map(r => wide((r[i] || '').replace(/^[!+]/, ''))))), sum = need.reduce((a, b) => a + b, 0), W = need.map(k => 328 * (.35 / n + .65 * k / sum)); let y = 6, out = '';
  R.forEach((r, j) => { const c = r.map((x, i) => { const [m, k] = mark(x); return [m, wrap(k, W[i] - 8)]; }), h = Math.max(...c.map(k => k[1].length)) * 16 + 9; out += `<rect x="6" y="${y}" width="328" height="${h}" fill="${j ? 'var(--paper)' : 'var(--ink)'}" stroke="var(--ink)"/>`; let x = 6; c.forEach(([m, l], i) => { out += lines(x + 5, y + 17, l, j ? m : 'w'); x += W[i]; }); y += h; });
  return [out, y + 6];
}
const KIND = { seq, step, down: s => step(s, 1), stack, vs, cells, tree, tbl };
const memo = new Map();
export function draw(spec) {
  if (spec.startsWith('<svg')) return spec; if (memo.has(spec)) return memo.get(spec);
  const [body, note] = spec.split(' | '), k = body.match(/^(\w+): ([\s\S]+)$/); let out, y;
  if (k && KIND[k[1]]) [out, y] = KIND[k[1]](k[2]);
  else { out = ''; y = 0; for (const r of body.split(' || ')) { const [o, h] = flow(r, y); out += o; y = h + 6; } }
  if (note) { const ls = wrap(note, 326); out += lines(170, y + 14, ls, 'm'); y += ls.length * 16 + 4; }
  const label = spec.replace(/^\w+: /, '').replace(/\b(user|man|evil|srv|pc|phone|db|key[rgb]|lock|open|doc|env|wall|ap|cloud|bug|clock|web|usb|card|cam|bld|ai)!? /g, '').replace(/ \|+ | ; /g, '。').replace(/[<>][rgx-]*:?/g, 'から').replace(/["[\]!+]/g, ' ').replace(/</g, '');
  const r = svg(Math.ceil(y + 4), label.replace(/&(?!lt;|amp;)/g, '&amp;'), out); memo.set(spec, r); return r;
}
