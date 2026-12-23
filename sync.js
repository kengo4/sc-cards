// 記録の保存と同期。端末ごと・月ごとに1ファイルなので、2台で同時に使っても上書きし合わない
const API = 'https://api.github.com';
const ls = localStorage, get = (k, d) => { try { return JSON.parse(ls.getItem(k)) ?? d; } catch { return d; } };
const monthOf = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const parse = s => s.split('\n').flatMap(l => { try { const e = JSON.parse(l); return e && e.t && e.d && e.k ? [e] : []; } catch { return []; } });
const union = (a, b) => [...new Set([...a.split('\n'), ...b.split('\n')].filter(Boolean))].join('\n') + '\n';

export const dev = ls.getItem('sc.dev') || (() => { const d = [...crypto.getRandomValues(new Uint8Array(4))].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 6); ls.setItem('sc.dev', d); return d; })();
export const cfg = () => get('sc.cfg', {});
export const setCfg = c => ls.setItem('sc.cfg', JSON.stringify(c));

const months = () => Object.keys(ls).filter(k => k.startsWith('sc.ev.')).map(k => k.slice(6));
const own = m => ls.getItem('sc.ev.' + m) || '';

// できごとを1つ記録する。保存できなければ例外を投げる（画面側で知らせる）
export function add(e) {
  const t = Math.max(Date.now(), (+ls.getItem('sc.last') || 0) + 1), ev = { ...e, t, d: dev }, m = monthOf(t);
  ls.setItem('sc.ev.' + m, own(m) + JSON.stringify(ev) + '\n');
  ls.setItem('sc.last', t);
  ls.setItem('sc.dirty', JSON.stringify([...new Set([...get('sc.dirty', []), m])]));
  return ev;
}
export const all = () => [...months().flatMap(m => parse(own(m))), ...Object.values(get('sc.remote', {})).flatMap(f => parse(f.text || ''))];
export const pending = () => get('sc.dirty', []).length > 0;

export const dump = () => all().map(e => JSON.stringify(e)).join('\n');
export function load(text) {
  const evs = parse(text), by = {};
  for (const e of evs) (by[monthOf(e.t)] ||= []).push(JSON.stringify(e));
  for (const [m, l] of Object.entries(by)) ls.setItem('sc.ev.' + m, union(own(m), l.join('\n')));
  ls.setItem('sc.dirty', JSON.stringify([...new Set([...get('sc.dirty', []), ...Object.keys(by)])]));
  return evs.length;
}

// 記録の置き場を変えたとき、全部を送り直す
export const resend = () => { const r = get('sc.remote', {}); load(Object.values(r).map(f => f.text).join('\n')); ls.removeItem('sc.remote'); ls.setItem('sc.dirty', JSON.stringify(months())); };

const b64 = s => { let r = ''; for (const b of new TextEncoder().encode(s)) r += String.fromCharCode(b); return btoa(r); };
async function api(path, opt = {}, raw) {
  const { token } = cfg();
  const r = await fetch(API + path, { ...opt, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status });
  return raw ? r.text() : r.json();
}
export const why = e => e.status === 401 ? 'トークンが違うか、期限が切れています。設定で貼り直してください' : e.status === 403 ? 'トークンに書き込みの権限がないか、回数の上限に達しました' : e.status === 404 ? '記録用リポジトリが見つかりません。名前と、トークンの対象リポジトリを確かめてください' : e.status ? `GitHubがエラーを返しました（${e.status}）` : 'つながりません。端末に保存してあり、つながったら送ります';

export async function check() { const r = await api('/repos/' + cfg().repo); if (!r.private) throw Object.assign(new Error('public'), { status: 'public' }); }

let busy = null, again = false;
export function sync() {
  if (!cfg().token || !cfg().repo) return Promise.resolve(false);
  if (busy) { again = true; return busy; }
  return busy = run().finally(() => { busy = null; if (again) { again = false; sync().catch(() => {}); } });
}
async function run() {
  const base = `/repos/${cfg().repo}/contents/log`, remote = get('sc.remote', {});
  let list;
  try { list = await api(base); } catch (e) { if (e.status !== 404) throw e; await check(); list = []; }
  let changed = false;
  const shas = Object.fromEntries(list.filter(f => f.name.endsWith('.jsonl')).map(f => [f.name, f.sha]));
  for (const [name, sha] of Object.entries(shas)) {
    if (remote[name]?.sha === sha) continue;
    remote[name] = { sha, text: await api(`${base}/${encodeURIComponent(name)}`, {}, true) };
    ls.setItem('sc.remote', JSON.stringify(remote)); changed = true;
  }
  for (const m of get('sc.dirty', [])) {
    const name = `${dev}-${m}.jsonl`, before = own(m);
    const put = async () => { const text = union(remote[name]?.text || '', before);
      const r = await api(`${base}/${name}`, { method: 'PUT', body: JSON.stringify({ message: `${m} の記録`, content: b64(text), ...(remote[name] ? { sha: remote[name].sha } : {}) }) });
      remote[name] = { sha: r.content.sha, text }; };
    try { await put(); } catch (e) {
      if (e.status !== 409 && e.status !== 422) throw e;
      const f = (await api(base)).find(f => f.name === name);
      if (f) remote[name] = { sha: f.sha, text: await api(`${base}/${name}`, {}, true) }; else delete remote[name];
      await put();
    }
    ls.setItem('sc.remote', JSON.stringify(remote));
    // 送っている間に増えていなければ、送信済みにする
    if (own(m) === before) ls.setItem('sc.dirty', JSON.stringify(get('sc.dirty', []).filter(x => x !== m)));
    else again = true;
  }
  ls.setItem('sc.synced', Date.now());
  return changed;
}
