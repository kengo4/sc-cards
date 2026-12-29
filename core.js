// 覚え度・出題順・統計の計算。画面にも通信にも触らない。
// 記録は「できごと」の列。 {k:'r',c:カードID,r:1-4,t:時刻,d:端末} 回答 / {k:'x',o:取り消す回答のkey} / {k:'f',c,v:要確認の有無,n:メモ} / {k:'s',n:設定名,v:値}
export const LV = ['未着手', '忘れた', 'あやふや', '思い出せた', '即答できた'];
export const LADDER = { 3: [3, 7, 14, 30, 60], 4: [7, 21, 45, 90] };
export const DEFAULTS = { examA: '2027-03-01', examB: '2027-03-28', chunk: 20 };

const HOUR = 36e5;
// 1日は朝4時に切り替わる。日付を通し番号で返す
export const dayOf = t => { const d = new Date(t - 4 * HOUR); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
export const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
export const dayDate = n => new Date(n * 864e5); // UTCとして読む
export const keyOf = e => e.d + ':' + e.t;
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// 1回答ぶん進める。prev = {lv,int,due,last,n}
export function step(prev, r, day) {
  const p = prev || { lv: 0, int: 0, due: null, last: null, n: 0 };
  const out = { lv: r, n: p.n + 1, last: day };
  if (r === 1) return { ...out, int: 0, due: day };
  if (r === 2) return { ...out, int: 1, due: day + 1 };
  // 予定より早い復習で「思い出せた」以上なら、間隔は伸ばさない
  if (p.due !== null && day < p.due) return { ...out, int: p.int, due: p.due };
  const int = LADDER[r].find(x => x > p.int) ?? LADDER[r].at(-1);
  return { ...out, int, due: day + int };
}

export function replay(events) {
  const seen = new Set(), undone = new Set(), list = [];
  for (const e of events) { const k = keyOf(e); if (seen.has(k)) continue; seen.add(k); if (e.k === 'x') undone.add(e.o); else list.push(e); }
  list.sort((a, b) => a.t - b.t || (a.d < b.d ? -1 : 1));
  const cards = {}, flags = {}, settings = { ...DEFAULTS }, answers = [], first = {}, laps = {};
  for (const e of list) {
    if (e.k === 'r' && !undone.has(keyOf(e))) {
      const day = dayOf(e.t);
      if (!cards[e.c]) first[e.c] = day;
      cards[e.c] = step(cards[e.c], e.r, day);
      answers.push({ ...e, day });
    } else if (e.k === 'f') { if (e.v) flags[e.c] = { note: e.n || '', t: e.t }; else delete flags[e.c]; }
    else if (e.k === 's') settings[e.n] = e.v;
    else if (e.k === 'l') laps[e.n] = { n: e.v, t: e.t };
  }
  return { cards, flags, settings, answers, first, laps };
}

// 次の試験日。科目Aが終わったら科目Bへ
export const examFor = (card, s, today) => {
  const a = dayNum(s.examA), b = dayNum(s.examB);
  if (card.ex.includes('A') && today <= a) return a;
  if (card.ex.includes('B') && today <= b) return b;
  return null;
};
// 試験日より後に回るカードは、試験前の1週間へ前倒しする
export function dueOf(card, st, s, today) {
  if (!st) return null;
  const ex = examFor(card, s, today);
  if (ex === null || st.due < ex) return st.due;
  const target = ex - 7 + hash(card.id) % 7;
  return target > st.last ? target : st.due;
}

// 「はじめる」の順番。日ごとの上限はなく、いつでも全カードが並ぶ。
// 忘れかけのカード2枚につき未着手を1枚はさみ、まだ覚えていそうなカードは最後に回す
export function queue(cards, state, today) {
  const due = [], fresh = [], later = [];
  for (const c of cards) {
    const st = state.cards[c.id];
    if (!st) fresh.push(c); else { const d = dueOf(c, st, state.settings, today); (d <= today ? due : later).push([c, st, d]); }
  }
  // 忘れかけの順：覚え度が低いもの、間隔に対して遅れが大きいもの、優先度が高いもの
  due.sort((x, y) => x[1].lv - y[1].lv || (today - y[2]) / (y[1].int + 1) - (today - x[2]) / (x[1].int + 1) || x[0].p - y[0].p);
  fresh.sort((a, b) => a.p - b.p);
  later.sort((x, y) => x[1].lv - y[1].lv || x[1].last - y[1].last);
  const out = [], a = due.map(x => x[0]);
  while (a.length || fresh.length) out.push(...a.splice(0, 2), ...fresh.splice(0, 1));
  return out.concat(later.map(x => x[0]));
}

// 選べる出題順
export const ORDERS = [['auto', 'おまかせ（忘れかけを優先）'], ['mix', 'シャッフル'], ['imp', '重要度の高い順'], ['miss', '間違えた回数が多い順'], ['old', 'しばらく解いていない順'], ['genre', '分野順']];
// 間違えた回数。「忘れた」と「あやふや」を数える
export const misses = state => { const m = {}; for (const a of state.answers) if (a.r <= 2) m[a.c] = (m[a.c] || 0) + 1; return m; };
export const mix = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 同じ順位のカードは、解いていないもの、前に解いたのが古いものの順。それも同じなら毎回ばらばらにする
export function arrange(cards, state, today, order = 'auto', rnd) {
  if (order === 'genre') { const gs = [...new Set(cards.map(c => c.g))]; return gs.flatMap(g => cards.filter(c => c.g === g)); }
  const l = mix(cards, rnd), last = {}, m = misses(state), t = c => last[c.id] ?? 0;
  for (const a of state.answers) last[a.c] = a.t;
  if (order === 'mix') return l;
  if (order === 'imp') return l.sort((a, b) => a.p - b.p || t(a) - t(b));
  if (order === 'miss') return l.sort((a, b) => (m[b.id] || 0) - (m[a.id] || 0) || t(a) - t(b));
  if (order === 'old') return l.sort((a, b) => (t(a) || Infinity) === (t(b) || Infinity) ? 0 : (t(a) || Infinity) - (t(b) || Infinity));
  return queue(cards, state, today);
}

// 周回。解いたカードは列の後ろに回り、条件に合う全部を1回ずつ解くまで、同じカードは出ない
// 1周目は「一度でも解いたか」、2周目からは「その周を始めてから解いたか」で見る。周の始まりは条件ごとに k:'l' の記録で残す
const lapKey = ({ ex = '', lv = [], g = [], p = [] } = {}) => [ex, [...lv].sort().join(), [...g].sort().join(), [...p].sort().join()].join('|');
// 「間違えた回数」と「しばらく解いていない」は解いたカードを見直す順番なので、別に数え、始めたときから1周とする
export const isReview = order => order === 'miss' || order === 'old';
const keyFor = (f, order) => lapKey(f) + (isReview(order) ? '|見直し' : '');
const lastAt = state => { const m = {}; for (const a of state.answers) m[a.c] = a.t; return m; };
export function lap(cards, state, f, order) {
  const at = lastAt(state), key = keyFor(f, order), l = state.laps[key] || (isReview(order) ? { n: 0, t: Infinity } : { n: 1, t: 0 }), left = l.n ? cards.filter(c => !(at[c.id] > l.t)) : [];
  return left.length || !cards.length ? { key, n: l.n || 1, left, start: false } : { key, n: l.n + 1, left: [...cards], start: true };
}
// 周の中の並べ方。今日解いたカードは後ろに置き、さらに古い半分と新しい半分に分けて並べるので、続けて次の周に入っても近い間隔では出ない
export function line(left, state, today, order = 'auto', rnd) {
  const at = lastAt(state), near = c => state.cards[c.id]?.last === today, b = left.filter(near).sort((x, y) => at[x.id] - at[y.id]), h = Math.ceil(b.length / 2), a = arrange(left.filter(c => !near(c)), state, today, order, rnd);
  return order === 'auto' ? [...a, ...b] : [...a, ...arrange(b.slice(0, h), state, today, order, rnd), ...arrange(b.slice(h), state, today, order, rnd)];
}

// g は分野の配列。どれか1つに当てはまればよく、空なら全分野。r8 は分野をまたぐ印
export function pick(cards, state, { ex = '', lv = [], g = [], p = [] } = {}) {
  return cards.filter(c => (!ex || c.ex.includes(ex)) && (!g.length || g.includes(c.g) || (!!c.r8 && g.includes('r8'))) && (!p.length || p.includes(c.p)) && (!lv.length || lv.includes(state.cards[c.id]?.lv ?? 0)));
}

export function counts(cards, state) { const a = [0, 0, 0, 0, 0]; for (const c of cards) a[state.cards[c.id]?.lv ?? 0]++; return a; }

// 連続日数。6日続けた後の1日の休みは切れ目にしない（週1日まで休める）
export function streak(answers, today) {
  const days = new Set(answers.map(a => a.day));
  let d = days.has(today) ? today : today - 1, n = 0, lastGap = Infinity;
  for (;; d--) {
    if (days.has(d)) { n++; continue; }
    if (n === 0 && d === today - 1) { lastGap = d; if (!days.has(d - 1)) return 0; continue; }
    if (days.has(d - 1) && lastGap - d >= 7) { lastGap = d; continue; }
    return n;
  }
}

const rate = l => l.length ? Math.round(l.filter(a => a.r >= 3).length / l.length * 100) : null;
export function stats(cards, state, today) {
  const { answers } = state, seen = cards.filter(c => state.cards[c.id]).length;
  const days = []; for (let d = today - 27; d <= today; d++) { const l = answers.filter(a => a.day === d); days.push({ d, n: l.length, rate: rate(l) }); }
  const weeks = []; for (let w = 7; w >= 0; w--) { const e = today - w * 7, l = answers.filter(a => a.day > e - 7 && a.day <= e); weeks.push({ d: e, n: l.length, rate: rate(l) }); }
  const starts = Object.entries(state.first).filter(([c]) => cards.some(x => x.id === c)).map(x => x[1]).sort((a, b) => a - b);
  const marks = [10, 30, 100, 200, 300, 400, 500].filter(m => m < cards.length).concat(cards.length).map(m => ({ m, d: starts[m - 1] ?? null }));
  return { total: answers.length, rate: rate(answers), today: answers.filter(a => a.day === today).length, streak: streak(answers, today), days, weeks, marks, seen };
}
