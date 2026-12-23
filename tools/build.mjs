// カードの形を確かめて、sw.js（オフライン用のファイル一覧と版）を作る。 使い方: node tools/build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CARDS, GENRES } from '../cards/index.js';
const root = new URL('../', import.meta.url), bad = [], ids = new Set(), gs = new Set(GENRES.map(g => g[0]));
for (const c of CARDS) {
  const e = m => bad.push(`${c.id}: ${m}`);
  if (ids.has(c.id)) e('idが重複'); ids.add(c.id);
  if (!gs.has(c.g)) e('ジャンルが不明 ' + c.g);
  if (!['A', 'B', 'AB'].includes(c.ex)) e('ex');
  for (const k of ['q', 'why', 'figt', 'scent', 'hook', 'hookwhy', 'ref', 'type']) if (!c[k]) e(k + ' がない');
  for (const k of ['a', 'fig', 'scene', 'terms', 'exam']) if (!c[k]?.length) e(k + ' がない');
  if (c.pair && !CARDS.some(x => x.id === c.pair)) e('pair が見つからない');
  if (c.cmp) for (const r of c.cmp.rows) if (r.length !== c.cmp.head.length) e('比較表の列数 ' + r[0]);
  for (const s of c.scene) for (const r of s.res) if (r.length !== 3 || ![0, 1, 2].includes(r[1])) e('場面の結果 ' + s.n);
  for (const x of c.exam) { if (!'AB'.includes(x.k) || x.tip.length !== 2) e('exam'); if (/(令和5年度秋期|令和[678]年度).*午後/.test(x.src + x.body + x.tip.join())) e('まだ解いていない年度の科目Bを引用している'); }
  if (/(令和5年度秋期|令和[678]年度[春秋]期) 午後/.test(c.ref)) e('根拠に、まだ解いていない年度の科目Bがある');
  const txt = JSON.stringify(c, (k, v) => ['fig', 'svg'].includes(k) ? undefined : v);
  if (/<(?!\/?(b|br)>)/.test(txt)) e('使えないタグか、&lt; に直していない <');
  if (/undefined|NaN/.test(JSON.stringify(c))) e('undefined');
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const files = ['index.html', 'style.css', 'app.js', 'core.js', 'sync.js', 'art.js', 'manifest.webmanifest', ...readdirSync(new URL('cards/', root)).filter(f => f.endsWith('.js')).map(f => 'cards/' + f), ...readdirSync(new URL('icons/', root)).filter(f => f.endsWith('.png')).map(f => 'icons/' + f)];
const h = createHash('sha256'); for (const f of files) h.update(f).update(readFileSync(new URL(f, root)));
const tpl = readFileSync(new URL('tools/sw.tpl.js', root), 'utf8'); h.update(tpl);
writeFileSync(new URL('sw.js', root), tpl.replace('__VER__', h.digest('hex').slice(0, 8)).replace('__FILES__', JSON.stringify(files)));
console.log(`カード${CARDS.length}枚、ファイル${files.length}個。問題なし`);
