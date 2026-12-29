import { CARDS, GENRES } from './cards/index.js';
import { LV, dayOf, dayNum, dayDate, keyOf, replay, lap, line, misses, mix, ORDERS, pick, counts, stats } from './core.js';
import * as S from './sync.js';
import { draw as pic } from './draw.js';

const $ = i => document.getElementById(i), app = $('app'), byId = Object.fromEntries(CARDS.map(c => [c.id, c])), gname = Object.fromEntries(GENRES);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const col = i => i ? `var(--s${i})` : 'var(--g0)';
const today = () => dayOf(Date.now());
const md = n => { const d = dayDate(n); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const IMP = ['高', '中', '低'];
const kindOf = c => c.ex === 'AB' ? '科目A・B' : '科目' + c.ex;
// 質問ページのリンク。公開リポジトリには書かず、記録と一緒に端末へ届ける
const chatUrl = () => /^https:\/\/claude\.ai\/(code\/)?artifact\/[\w-]+$/.test(state.settings.chat || '') ? state.settings.chat : '';
const chatHtml = c => chatUrl() ? `<a class="chat" href="${chatUrl()}#${c.id}" target="_blank" rel="noopener"><b>Claudeに質問する</b>自分の言葉で説明して、合っているかも確かめられます</a>` : '';
let state, view = 'home', ses = null, ex = '', lv = new Set(), gs = new Set(), ps = new Set(), flash = '', ord = localStorage.getItem('sc.ord') || 'auto';
if (!ORDERS.some(o => o[0] === ord)) ord = 'auto';
const refresh = () => { state = replay(S.all()); };
refresh();

// 上に出す知らせ。押すボタンを1つ付けられる
let noteT;
function note(text, btn, fn, keep) {
  clearTimeout(noteT); const n = $('note'); n.hidden = false; n.innerHTML = `<span>${esc(text)}</span><button>${esc(btn || '閉じる')}</button>`;
  n.querySelector('button').onclick = () => { n.hidden = true; fn?.(); };
  if (!keep) noteT = setTimeout(() => { n.hidden = true; }, 5000);
}
function save(e) {
  try { const ev = S.add(e); refresh(); later(); return ev; } catch { note('端末の空き容量が足りず、記録を保存できませんでした。', '設定を開く', () => go('set'), 1); return null; }
}

// 同期。答えるたびに送らず、少し待ってまとめる
let syncT, syncMsg = '';
const later = () => { clearTimeout(syncT); syncT = setTimeout(doSync, 15000); };
async function doSync() {
  clearTimeout(syncT); if (!S.cfg().token) return;
  try { const ch = await S.sync(); syncMsg = ''; if (ch) { refresh(); if (view === 'home' || view === 'rec') draw(); } } catch (e) { syncMsg = S.why(e); }
  const el = $('sync'); if (el) el.innerHTML = syncText();
}
const syncText = () => {
  if (!S.cfg().token) return `記録はこの端末に${S.pending() ? '保存しています' : '保存します'}。ほかの端末と合わせるには、設定で同期を入れてください。`;
  const at = +localStorage.getItem('sc.synced');
  return (syncMsg ? esc(syncMsg) + '。' : '') + (S.pending() ? 'まだ送っていない記録があります。' : '記録は同期済みです。') + (at ? `最後の同期：${new Date(at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : '');
};

function go(v) { view = v; if (v !== 'home') { if (location.hash !== '#' + v) history.pushState(null, '', '#' + v); } else if (location.hash) history.replaceState(null, '', location.pathname); draw(); scrollTo(0, 0); }
addEventListener('popstate', () => { view = 'home'; draw(); scrollTo(0, 0); doSync(); });
const top = t => `<header><div class="in"><div class="top"><button id="bk">＜ ホーム</button><span>${t}</span><span></span></div></div></header>`;
const bindTop = () => { $('bk').onclick = () => go('home'); };

function draw() { app.innerHTML = `<div id="${view}"></div>`; ({ home, card, end, rec, set })[view](); }

function home() {
  const t = today(), st = stats(CARDS, state, t), s = state.settings;
  const [nm, d] = t <= dayNum(s.examA) ? ['科目A', dayNum(s.examA)] : ['科目B', dayNum(s.examB)];
  const wf = { ex, lv: [1, 2], g: [...gs], p: [...ps] }, weak = pick(CARDS, state, wf).length, sum = counts(CARDS, state);
  const f = { ex, lv: [...lv], g: [...gs], p: [...ps] }, hit = pick(CARDS, state, f), L = lap(hit, state, f, ord);
  $('home').innerHTML = `<header><div class="in"><div class="top"><h1>${d >= t ? `${nm}（${md(d)}）まで${d - t}日` : '試験おつかれさまでした'}</h1><span><button id="toRec">記録</button><button id="toSet">設定</button></span></div>
<div class="go"><button id="start" ${hit.length ? '' : 'disabled'}>はじめる</button><button id="weak" ${weak ? '' : 'disabled'}>苦手だけ5分</button></div></div></header>
<main class="in"><div class="stat">${[[st.streak + '日', '連続'], [st.total.toLocaleString(), '総回答'], [st.rate === null ? 'なし' : st.rate + '%', '正答率'], [st.today, '今日']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
<h2>${CARDS.length}枚の定着度</h2><div class="map" style="--n:${CARDS.length <= 60 ? 10 : 25}">${GENRES.flatMap(([g]) => CARDS.filter(c => c.g === g)).map(c => { const l = state.cards[c.id]?.lv ?? 0; return `<button data-c="${c.id}" style="background:${col(l)}" aria-label="${esc(c.q)}（${LV[l]}${l ? `、${state.cards[c.id].n}回` : ''}）"></button>`; }).join('')}</div>
<div class="key">${LV.map((x, i) => `<span><i style="background:${col(i)}"></i>${x} ${sum[i]}</span>`).join('')}</div>
<section><h2>選んで解く</h2><p>選んだ条件に合うカードだけが、選んだ順番で出ます。「はじめる」にも効きます。定着度、重要度、分野は複数選べます。</p>
<div class="seg">${[['', 'すべて'], ['A', '科目A'], ['B', '科目B']].map(([k, x]) => `<button data-ex="${k}" aria-pressed="${ex === k}">${x}</button>`).join('')}</div>
<div class="lv">${LV.map((x, i) => `<button data-lv="${i}" aria-pressed="${lv.has(i)}"><i style="background:${col(i)}"></i>${x}</button>`).join('')}</div>
<div class="imp" role="group" aria-labelledby="pt"><b id="pt">重要度</b>${IMP.map((x, i) => `<button data-p="${i + 1}" aria-pressed="${ps.has(i + 1)}">${x}</button>`).join('')}</div>
<label for="ord">出題の順番</label><select id="ord">${ORDERS.map(([k, x]) => `<option value="${k}" ${k === ord ? 'selected' : ''}>${x}</option>`).join('')}</select>
<div class="gh"><b id="gt">分野${gs.size ? `（${gs.size}つ選択中）` : '（選ばなければ全部）'}</b>${gs.size ? '<button id="gx">選択を外す</button>' : ''}</div><div role="group" aria-labelledby="gt">
${[['r8', '令和8年度後期で出そう（予想）'], ...GENRES].map(([g, name]) => { const on = gs.has(g), cs = pick(CARDS, state, { ex, g: [g], p: [...ps] }); if (!cs.length && !on) return ''; const a = counts(cs, state), h = pick(CARDS, state, { ...f, g: [g] }).length; return `<button class="gen sel" data-g="${g}" aria-pressed="${on}"><i class="ck"></i><div>${name}<span>${lv.size ? `${h}枚` : `${cs.length - a[0]} / ${cs.length}枚`}</span></div><div class="bar">${[4, 3, 2, 1].map(i => `<i style="width:${a[i] / (cs.length || 1) * 100}%;background:${col(i)}"></i>`).join('')}</div></button>`; }).join('')}</div>
<div class="stick"><button class="main" id="all" ${hit.length ? '' : 'disabled'}>${hit.length ? `この条件で解く（${hit.length}枚）<small>${L.start && L.n > 1 ? `ここから${L.n}周目` : `${L.n}周目・残り${L.left.length}枚`}</small>` : '当てはまるカードがありません'}</button></div></section>
<p class="sync" id="sync">${syncText()}</p></main>`;
  $('start').onclick = () => begin(f, 'day');
  $('weak').onclick = () => begin(wf, 'weak');
  $('toRec').onclick = () => go('rec'); $('toSet').onclick = () => go('set');
  $('all').onclick = () => begin(f, 'pick');
  $('ord').onchange = () => { ord = $('ord').value; localStorage.setItem('sc.ord', ord); flash = '#ord'; const y = scrollY; draw(); scrollTo(0, y); };
  const keep = (sel, fn) => app.querySelectorAll(sel).forEach(b => b.onclick = () => { fn(b); const y = scrollY; draw(); scrollTo(0, y); });
  keep('[data-ex]', b => { ex = b.dataset.ex; flash = `[data-ex="${ex}"]`; });
  keep('[data-lv]', b => { const i = +b.dataset.lv; lv.has(i) ? lv.delete(i) : lv.add(i); flash = `[data-lv="${i}"]`; });
  keep('[data-p]', b => { const i = +b.dataset.p; ps.has(i) ? ps.delete(i) : ps.add(i); flash = `[data-p="${i}"]`; });
  keep('[data-g]', b => { const g = b.dataset.g; gs.has(g) ? gs.delete(g) : gs.add(g); flash = `[data-g="${g}"]`; });
  keep('#gx', () => { gs.clear(); flash = '[data-g]'; });
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => start([byId[b.dataset.c]], 'pick'));
  if (flash) { app.querySelector(flash)?.focus({ preventScroll: true }); flash = ''; }
}

// f は選んだ条件。出題の途中も、続けて解くときも、この条件に合うカードだけを出す
function begin(f, mode) {
  const L = lap(pick(CARDS, state, f), state, f, ord), l = line(L.left, state, today(), ord);
  if (L.start && !save({ k: 'l', n: L.key, v: L.n })) return;
  start(mode === 'day' ? l.slice(0, state.settings.chunk) : l, mode, f, L.n);
}
function start(cards, mode, f, lap) { ses = { lap, list: cards.map(c => c.id), mode, f, t0: Date.now(), n: 0, up: 0, open: false, hist: [] }; go('card'); }

const ansHtml = c => `<div class="ans">${c.a.map(([k, v]) => `<div><b>${k}</b>${v}</div>`).join('')}</div>`;
function card() {
  const c = byId[ses?.list[0]]; if (!c) return go(ses ? 'end' : 'home');
  const st = state.cards[c.id], l = st?.lv ?? 0, t = today(), root = $('card');
  root.style.setProperty('--st', `var(--s${l})`); root.style.setProperty('--stx', l === 2 ? '#1b2150' : '#fff');
  root.innerHTML = `<header><div class="in"><div class="top"><button id="bk">＜ ホーム</button><span>${gname[c.g]}・<nobr>${kindOf(c)}</nobr></span>${ses.hist.length ? '<button id="undo">1つ戻す</button>' : `<span>残り${ses.list.length}枚</span>`}</div>
<p style="margin:10px 0 0;font-size:14px;font-weight:700">${ses.lap ? `<span class="lap${ses.lap > 1 ? ' on' : ''}">${ses.lap}周目</span>` : ''}${LV[l]}${st ? `・${st.n}回解いた` : ''}${ses.hist.length ? `・残り${ses.list.length}枚` : ''}${ses.f && ord === 'miss' ? `・間違い${misses(state)[c.id] || 0}回` : ses.f && ord === 'imp' ? `・重要度 ${IMP[c.p - 1]}` : ''}</p><h1>${c.q}</h1></div></header>
<main class="in">${c.order ? '<ol class="ord" id="ord"></ol>' : ''}<button class="main" id="show">答えを見る</button><div class="back" id="back" hidden></div></main>`;
  $('bk').onclick = () => ses.n ? go('end') : go('home');
  if ($('undo')) $('undo').onclick = undo;
  if (c.order) order(c);
  $('show').onclick = () => reveal(c, st, t);
  if (ses.open) { ses.open = false; reveal(c, st, t, 1); }
}
// 並べ替え。押した順に番号を付け、答えを見ると正しい順と比べる
function order(c) {
  const items = mix(c.order), sel = [];
  const put = () => {
    $('ord').innerHTML = items.map((s, i) => `<li><button data-i="${i}"><b>${sel.indexOf(s) + 1 || '・'}</b><span>${s}</span></button></li>`).join('');
    $('ord').querySelectorAll('button').forEach(b => b.onclick = () => { const s = items[b.dataset.i], k = sel.indexOf(s); k < 0 ? sel.push(s) : sel.splice(k); put(); });
  };
  put();
  c.done = () => { $('ord').innerHTML = c.order.map((s, i) => { const n = sel.indexOf(s) + 1; return `<li><button disabled class="${sel.length ? n === i + 1 ? 'y' : 'n' : ''}"><b>${i + 1}</b><span>${s}${sel.length && n !== i + 1 ? `（${n ? `あなたは${n}番目` : '選んでいません'}）` : ''}</span></button></li>`; }).join(''); };
}

const table = m => `<div class="tbl"><table><thead><tr>${m.head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${m.rows.map(r => `<tr>${r.map((x, i) => i ? `<td>${x}</td>` : `<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function reveal(c, st, t, quiet) {
  $('show').hidden = true; if (c.order) c.done();
  const b = $('back'), fl = state.flags[c.id]; b.hidden = false;
  b.innerHTML = `${ansHtml(c)}<p class="why"><b>なぜ：</b>${c.why}</p>${chatHtml(c)}
<h2>${c.figt}</h2><div class="figs">${c.fig.map(([s, cap]) => `<figure>${pic(s)}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`).join('')}</div>
<h2>ことばの意味</h2><dl>${c.terms.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
<h2>具体例：${c.scent}</h2>${c.scent2 ? `<p>${c.scent2}</p>` : ''}<p>場面を選ぶと、結果が変わります。</p><div class="cases">${c.scene.map((s, i) => `<button data-s="${i}">${s.n}</button>`).join('')}</div><div id="sc" aria-live="polite"></div>
${c.cmp ? `<h2>違いを並べる</h2>${table(c.cmp)}` : ''}
${byId[c.pair] ? `<details class="vs"><summary>取り違えやすいカードも見る</summary><p><b>${byId[c.pair].q}</b></p>${ansHtml(byId[c.pair])}</details>` : ''}
${c.r8 ? `<h2>令和8年度後期で出そうな理由（予想）</h2><p>${c.r8}</p><p class="src">予想はこのアプリを作ったClaudeによるものです。IPAの発表ではありません。</p>` : ''}
<h2>試験ではこう問われる</h2>${c.exam.map(e => `<div class="q"><small>科目${e.k}　${e.src}</small><p>${e.body}</p><details><summary>${e.tip[0]}</summary><p>${e.tip[1]}</p></details></div>`).join('')}
<h2>覚え方</h2><p class="hook">${c.hook}</p><p>${c.hookwhy}</p>${chatHtml(c)}
<p class="src">根拠：${c.ref}</p>
<details id="fd"><summary class="${fl ? 'flagged' : ''}">${fl ? '要確認の印が付いています' : 'このカードにおかしい所がある'}</summary><label for="fn">気になった所（書かなくてもよい）</label><textarea id="fn">${esc(fl?.note || '')}</textarea><div class="row"><button id="fy">${fl ? '書き直す' : '要確認の印を付ける'}</button>${fl ? '<button id="fx">印を外す</button>' : ''}</div></details>`;
  b.querySelectorAll('.chat').forEach(a => a.onclick = e => { if (!navigator.onLine) { e.preventDefault(); note('質問は、ネットにつながっているときに使えます。'); } });
  const scene = i => { const s = c.scene[i]; b.querySelectorAll('[data-s]').forEach((x, j) => x.setAttribute('aria-pressed', i === j)); $('sc').innerHTML = `<div class="scene">${pic(s.svg)}</div><div class="res">${s.res.map(([n, o, x]) => `<div class="${['n', 'y', 'm'][o]}"><b>${['×', '○', '・'][o]} ${n}</b>${x}</div>`).join('')}</div>`; };
  b.querySelectorAll('[data-s]').forEach((x, i) => x.onclick = () => scene(i)); scene(0);
  $('fy').onclick = () => { if (save({ k: 'f', c: c.id, v: 1, n: $('fn').value.trim() })) { $('fd').open = false; note('要確認の印を付けました。記録の画面で一覧を見られます。'); } };
  if ($('fx')) $('fx').onclick = () => { if (save({ k: 'f', c: c.id, v: 0 })) { $('fd').open = false; note('印を外しました。'); } };
  const bar = document.createElement('div'); bar.className = 'rate';
  bar.innerHTML = `<div class="in">${[1, 2, 3, 4].map(r => `<button data-r="${r}" style="border-color:${col(r)}">${LV[r]}</button>`).join('')}</div>`;
  $('card').append(bar); bar.querySelectorAll('button').forEach(x => x.onclick = () => rate(c, +x.dataset.r));
  if (!quiet) b.querySelector('.ans').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
function rate(c, r) {
  const old = state.cards[c.id]?.lv ?? 0, ev = save({ k: 'r', c: c.id, r }); if (!ev) return;
  ses.hist.push({ c: c.id, key: keyOf(ev), list: [...ses.list], up: r > old && r > 1 ? 1 : 0 }); ses.n++; if (r > old && r > 1) ses.up++;
  ses.list.shift();
  // 答えて定着度が変わり、選んだ条件から外れたカードは、もう出さない
  if (ses.f) ses.list = ses.list.filter(i => byId[i] && pick([byId[i]], state, ses.f).length);
  if (ses.mode === 'weak' && Date.now() - ses.t0 >= 3e5) ses.list = [];
  next();
}
const go2 = v => { view = v; draw(); scrollTo(0, 0); };
const next = () => ses.list.length ? go2('card') : (doSync(), go2('end'));
function undo() { const h = ses.hist.pop(); if (!h || !save({ k: 'x', o: h.key })) return; ses.list = h.list; ses.n--; ses.up -= h.up; ses.open = true; go2('card'); note('1つ前の回答を取り消しました。'); }
function end() {
  if (!ses) return go('home');
  const t = today(), st = stats(CARDS, state, t), pool = ses.f ? pick(CARDS, state, ses.f) : [], left = pool.length, L = lap(pool, state, ses.f, ord), over = left && L.start, bad = [...new Set(ses.hist.map(h => h.c))].filter(i => state.cards[i]?.lv <= 2);
  $('end').innerHTML = `<header><div class="in"><h1>${over ? `${L.n - 1}周目が終わりました` : `${ses.n}回答えました`}</h1><p style="margin:10px 0 0">${over ? `${ses.n}回答えました。` : ''}${ses.up ? `${ses.up}回、定着度が上がりました。` : ''}${st.streak > 1 ? `${st.streak}日続いています。` : ''}</p></div></header>
<main class="in">${left ? `<button class="main" id="more" style="margin-top:24px">${over ? `${L.n}周目に進む（${left}枚）` : '続けて解く'}</button>` : ''}${bad.length ? `<h2>もう一度見たいカード</h2>${bad.map(i => `<button class="gen" data-c="${i}"><div>${byId[i].q}<span>${state.cards[i].n}回</span></div></button>`).join('')}` : ''}
<div class="row" style="margin-top:28px"><button id="hm">ホームに戻る</button></div></main>`;
  if (left) $('more').onclick = () => begin(ses.f, ses.mode);
  $('hm').onclick = () => { ses = null; go('home'); };
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => start([byId[b.dataset.c]], 'pick'));
}

function rec() {
  const t = today(), st = stats(CARDS, state, t), max = Math.max(10, ...st.days.map(d => d.n)), fl = Object.entries(state.flags).filter(([i]) => byId[i]);
  const bars = `<svg viewBox="0 0 340 130" role="img" aria-label="直近28日の回答数"><path d="M24 104h312" stroke="var(--line)"/><text x="20" y="16" text-anchor="end">${max}</text><text x="20" y="108" text-anchor="end">0</text>${st.days.map((d, i) => d.n ? `<rect x="${26 + i * 11}" y="${104 - d.n / max * 94}" width="8" height="${d.n / max * 94}" rx="2" fill="var(--s3)"/>` : '').join('')}${[0, 9, 18, 27].map(i => `<text x="${30 + i * 11}" y="122" text-anchor="${i === 27 ? 'end' : 'middle'}">${i === 27 ? '今日' : md(st.days[i].d)}</text>`).join('')}</svg>`;
  const W = st.weeks.map((w, i) => ({ ...w, x: 40 + i * 41, y: 104 - (w.rate ?? 0) * .9 })), seen = W.filter(w => w.n);
  const line = `<svg viewBox="0 0 340 130" role="img" aria-label="週ごとの正答率"><path d="M30 104h306M30 14h306" stroke="var(--line)"/><text x="26" y="18" text-anchor="end">100</text><text x="26" y="108" text-anchor="end">0</text><path d="M${seen.map(w => w.x + ' ' + w.y).join('L')}" fill="none" stroke="var(--s4)" stroke-width="3"/>${seen.map(w => `<circle cx="${w.x}" cy="${w.y}" r="4" fill="var(--s4)"/><text x="${w.x}" y="${w.y < 30 ? w.y + 20 : w.y - 9}" text-anchor="middle">${w.rate}%</text>`).join('')}${W.map((w, i) => i % 2 ? `<text x="${w.x}" y="122" text-anchor="middle">${i === 7 ? '今週' : '〜' + md(w.d)}</text>` : '').join('')}</svg>`;
  $('rec').innerHTML = `${top('記録')}<main class="in"><div class="stat">${[[st.streak + '日', '連続'], [st.today, '今日'], [st.total.toLocaleString(), '総回答'], [st.rate === null ? 'なし' : st.rate + '%', '正答率']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
<p>正答率は「思い出せた」と「即答できた」の割合です。連続日数は、週に1日まで休んでも途切れません。</p>
<h2>毎日の回答数</h2><div class="chart">${bars}</div><h2>正答率の動き</h2><div class="chart">${seen.length ? line : '<p>1問答えると、ここに表示します。</p>'}</div>
<h2>節目</h2><div class="mark">${st.marks.map(m => `<b>${m.m}枚</b><span>${m.d ? md(m.d) + 'に到達' : `あと${m.m - st.seen}枚`}</span>`).join('')}</div>
<h2>要確認のカード</h2>${fl.length ? fl.map(([i, f]) => `<button class="gen" data-c="${i}"><div>${byId[i].q}</div>${f.note ? `<p style="margin:4px 0 0;font-weight:500">${esc(f.note)}</p>` : ''}</button>`).join('') : '<p>印を付けたカードはありません。</p>'}</main>`;
  bindTop(); app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => start([byId[b.dataset.c]], 'pick'));
}

function set() {
  const s = state.settings, c = S.cfg(), th = localStorage.getItem('sc.theme') || '';
  $('set').innerHTML = `${top('設定')}<main class="in"><h2>試験日</h2>
<label for="ea">科目Aの日</label><input type="date" id="ea" value="${esc(s.examA)}"><label for="eb">科目Bの日</label><input type="date" id="eb" value="${esc(s.examB)}">
<h2>画面の明るさ</h2><div class="seg">${[['', '端末に合わせる'], ['light', '明るい'], ['dark', '暗い']].map(([k, x]) => `<button data-th="${k}" aria-pressed="${th === k}">${x}</button>`).join('')}</div>
<h2>記録の同期</h2><p id="sync">${syncText()}</p>
<label for="rp">記録用リポジトリ（非公開）</label><input id="rp" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="ユーザー名/sc-cards-log" value="${esc(c.repo || '')}">
<label for="tk">トークン</label><input id="tk" type="password" autocomplete="off" placeholder="${c.token ? '保存済み（変えるときだけ貼る）' : 'github_pat_ で始まる文字列'}">
<p class="src">トークンはこの端末の中だけに保存し、GitHub以外には送りません。</p>
<div class="row"><button id="ss">保存して同期する</button>${c.token ? '<button id="so">この端末のトークンを消す</button>' : ''}</div>
<h2>Claudeへの質問</h2><p>${chatUrl() ? '解説の画面から、そのカードについて質問できます。' : '同期を入れると、質問ページのリンクが自動で届きます。同期を使わないときは、リンクをここに貼ってください。'}</p>
<label for="ch">質問ページのリンク</label><input id="ch" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://claude.ai/artifact/…" value="${esc(chatUrl())}">
<h2>記録の書き出しと読み込み</h2><p>同期を使わないときの控えです。</p><div class="row"><button id="dl">書き出す</button><button id="ul">読み込む</button></div><input type="file" id="uf" accept=".jsonl,.txt,.json" hidden>
<p class="src" style="margin-top:30px">カード${CARDS.length}枚<span id="ver"></span></p></main>`;
  bindTop();
  const sv = (id, n) => $(id).onchange = () => { const v = $(id).value; if (!v) return; if (save({ k: 's', n, v })) note('保存しました。'); };
  sv('ea', 'examA'); sv('eb', 'examB');
  $('ch').onchange = () => { const v = $('ch').value.trim().replace(/[?#].*$/, ''), old = state.settings.chat || ''; if (v === old) return; if (!save({ k: 's', n: 'chat', v })) return; if (v && !chatUrl()) { save({ k: 's', n: 'chat', v: old }); return note('claude.ai の質問ページのリンクを貼ってください。'); } note(v ? '保存しました。解説の画面から質問できます。' : 'リンクを消しました。'); };
  app.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { localStorage.setItem('sc.theme', b.dataset.th); theme(); draw(); });
  $('ss').onclick = async () => {
    const repo = $('rp').value.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, ''), token = $('tk').value.trim() || c.token;
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return note('リポジトリは「ユーザー名/リポジトリ名」の形で入れてください。'); if (!token) return note('トークンを貼ってください。');
    const old = S.cfg(); S.setCfg({ repo, token }); $('ss').disabled = true;
    try { await S.check(); if (old.repo !== repo) S.resend(); await S.sync(); syncMsg = ''; refresh(); note('同期できました。'); }
    catch (e) { if (e.status === 'public') { S.setCfg(old); note('そのリポジトリは公開されています。非公開のものを指定してください。'); } else { syncMsg = S.why(e); note(syncMsg + '。'); } }
    if (view === 'set') draw();
  };
  if ($('so')) $('so').onclick = () => { S.setCfg({ repo: c.repo }); draw(); note('この端末のトークンを消しました。記録は残っています。'); };
  $('dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.dump()], { type: 'text/plain' })); a.download = `sc-cards-${new Date().toISOString().slice(0, 10)}.jsonl`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
  $('ul').onclick = () => $('uf').click();
  $('uf').onchange = async () => { const f = $('uf').files[0]; if (!f) return; try { const n = S.load(await f.text()); refresh(); later(); note(n ? `${n}件の記録を読み込みました。` : '読み込める記録がありませんでした。'); } catch { note('読み込めませんでした。'); } };
  caches?.keys().then(k => { if ($('ver')) $('ver').textContent = k.length ? `・${k.at(-1)}` : ''; }).catch(() => {});
}

const theme = () => { const t = localStorage.getItem('sc.theme'); t ? document.documentElement.dataset.theme = t : delete document.documentElement.dataset.theme; };
addEventListener('keydown', e => {
  if (view !== 'card' || /INPUT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[1-4]$/.test(e.key)) document.querySelector(`[data-r="${e.key}"]`)?.click();
  else if ((e.key === ' ' || e.key === 'Enter') && e.target === document.body && !$('show')?.hidden) { e.preventDefault(); $('show').click(); }
});
addEventListener('online', doSync);
document.addEventListener('visibilitychange', () => { doSync(); if (!document.hidden) { sw?.update().catch(() => {}); if (view === 'home') draw(); } });
addEventListener('storage', e => { if (e.key?.startsWith('sc.ev.') || e.key === 'sc.remote') { refresh(); if (view === 'home' || view === 'rec') draw(); } });

theme(); history.replaceState(null, '', location.pathname); draw(); doSync();
navigator.storage?.persist?.().catch(() => {});
let sw;
if ('serviceWorker' in navigator) {
  let re = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (re) { re = false; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    sw = r; const ask = w => note('新しい版があります。', '更新する', () => { re = true; w.postMessage('go'); }, 1);
    if (r.waiting && navigator.serviceWorker.controller) ask(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
  }).catch(() => {});
}
