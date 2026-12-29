// 画面の通しテスト。GitHubは模型に置き換える。 使い方: node test/e2e.cjs [layout|flow]（なしなら両方）
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const root = path.join(__dirname, '..'), shots = process.env.SHOTS, over = {};
const N = fs.readdirSync(path.join(root, 'cards')).reduce((n, f) => n + (fs.readFileSync(path.join(root, 'cards', f), 'utf8').match(/^\{ id: '/gm) || []).length, 0);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]).replace(/^\/app\//, '') || 'index.html'; const p = path.join(root, f); if (over[f] === undefined && !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'text/plain', 'cache-control': 'max-age=600' }); r.end(over[f] ?? fs.readFileSync(p)); });
let pass = 0, fail = 0; const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + x)); };
// GitHubの模型
const files = {}, gh = { down: false, conflict: 0, puts: 0 }, sha = s => createHash('sha1').update(s).digest('hex');
const mock = async rt => { const q = rt.request(), u = new URL(q.url()), J = (s, b) => rt.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof b === 'string' ? b : JSON.stringify(b) });
  if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
  if (gh.down) return rt.abort(); if (q.headers().authorization !== 'Bearer good') return J(401, {});
  if (u.pathname === '/repos/k/pub') return J(200, { private: false }); if (u.pathname === '/repos/k/log') return J(200, { private: true });
  const m = u.pathname.match(/^\/repos\/k\/log\/contents\/log(?:\/(.+))?$/); if (!m) return J(404, {});
  if (!m[1]) return Object.keys(files).length ? J(200, Object.entries(files).map(([name, t]) => ({ name, sha: sha(t) }))) : J(404, {});
  const n = decodeURIComponent(m[1]); if (q.method() === 'GET') return n in files ? J(200, files[n]) : J(404, {});
  const b = q.postDataJSON(); if (gh.conflict-- > 0) return J(409, {}); if (n in files && b.sha !== sha(files[n])) return J(409, {});
  files[n] = Buffer.from(b.content, 'base64').toString('utf8'); gh.puts++; return J(200, { content: { sha: sha(files[n]) } }); };
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/app/`, br = await chromium.launch();
  const errs = [], mk = async (o = {}) => { const c = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, ...o }); await c.route('https://api.github.com/**', mock); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|ERR_/.test(m.text()) && errs.push(m.text())); await p.goto(url); await p.waitForSelector('#start'); return [c, p]; };
  const txt = (p, s) => p.locator(s).first().innerText(), click = (p, s) => p.locator(s).first().click();
  const answer = async (p, r) => { await click(p, '#show'); await click(p, `[data-r="${r}"]`); };

  const [c1, p] = await mk();
  ok('最初は全部未着手', (await txt(p, '.key')).includes('未着手 ' + N)); ok('上に枚数を出さない', !/枚/.test(await txt(p, 'header')));
  ok('苦手は押せない', await p.locator('#weak').isDisabled());
  await click(p, '[data-ex="B"]'); ok('科目Bを選ぶと枚数が減る', +(await txt(p, '#all')).match(/(\d+)枚/)[1] < N);
  await click(p, '[data-lv="3"]'); ok('条件に合うものがなければ押せない', await p.locator('#all').isDisabled()); await click(p, '[data-lv="3"]'); await click(p, '[data-ex=""]');

  // 全カード：幅、はみ出し、図の文字
  const part = process.argv[2] || 'all', done = async () => { ok('画面のエラーなし', !errs.length, errs.join('\n')); console.log(`${pass} 合格 / ${fail} 失敗`); await br.close(); srv.closeAllConnections(); srv.close(); process.exit(fail ? 1 : 0); };
  p.setDefaultTimeout(8000);
  const ids = await p.$$eval('[data-c]', e => e.map(x => x.dataset.c)); ok(`${N}枚ある`, ids.length === N && new Set(ids).size === N);
  if (part !== 'flow') {
    // 図は全部を1ページに並べて、文字のはみ出しと重なりを見る。ページは狭い幅で全カードを開いて見る
    const bad = await p.evaluate(async () => { const { CARDS } = await import('./cards/index.js'), { draw } = await import('./draw.js'), d = document.createElement('div'), o = []; d.style.width = '340px'; document.body.append(d);
      for (const c of CARDS) { d.innerHTML = [...c.fig.map(f => f[0]), ...c.scene.map(s => s.svg)].map(draw).join(''); d.querySelectorAll('svg').forEach((s, i) => { const h = s.viewBox.baseVal.height, m = s.getScreenCTM().inverse(), T = [...s.querySelectorAll('text')].map(t => { const r = t.getBoundingClientRect(), a = new DOMPoint(r.left, r.top).matrixTransform(m), b = new DOMPoint(r.right, r.bottom).matrixTransform(m); return { s: t.textContent, x: a.x, y: a.y + 3, X: b.x, Y: b.y - 3 }; });
        T.forEach((a, k) => { if (a.x < 1 || a.X > 339 || a.y < -1 || a.Y > h + 1) o.push(`${c.id}/${i} 図の外「${a.s}」${a.x | 0}-${a.X | 0},${a.Y | 0}/${h}`); T.slice(k + 1).forEach(b => { if (Math.min(a.X, b.X) - Math.max(a.x, b.x) > 1.5 && Math.min(a.Y, b.Y) - Math.max(a.y, b.y) > 1.5) o.push(`${c.id}/${i} 重なり「${a.s}」「${b.s}」`); }); }); }); }
      d.remove(); return o; }); ok('図の文字が全部おさまる', !bad.length, '\n  ' + bad.join('\n  '));
    for (const [w, cs, step] of [[360, 'light', 1], [768, 'dark', 9]]) { await p.setViewportSize({ width: w, height: 800 }); await p.emulateMedia({ colorScheme: cs }); const o = [];
      for (const id of ids.filter((_, i) => i % step === 0)) { o.push(...await p.evaluate(id => { document.querySelector(`[data-c="${id}"]`).click(); document.getElementById('show').click(); const o = []; document.querySelectorAll('[data-s]').forEach((b, i) => { b.click(); if (document.documentElement.scrollWidth > innerWidth) o.push(`${id}/${i} 横はみ出し`); }); if (/undefined|NaN/.test(document.getElementById('card').innerText)) o.push(id + ' undefined'); return o; }, id)); if (shots && w === 360) await p.screenshot({ path: `${shots}/${id}.png`, fullPage: true }); await p.evaluate(() => document.getElementById('bk').click()); }
      ok(`カードを開く ${w}px ${cs}`, !o.length, '\n  ' + o.join('\n  ')); }
  }
  if (part === 'layout') return done();
  await p.setViewportSize({ width: 390, height: 844 }); await p.emulateMedia({ colorScheme: 'light' });

  // 回答、取り消し、忘れたの出直し
  await click(p, '#start'); const q1 = await txt(p, 'h1'); await click(p, '#show'); ok('評価の下に日付を出さない', !/日|中/.test(await txt(p, '.rate')));
  await click(p, '.vs summary'); ok('取り違えやすいカードを解説の中で見る', /使い回さない/.test(await txt(p, '.vs')));
  await click(p, '[data-r="1"]'); ok('答えたらすぐ次の問題', await p.locator('#show').isVisible() && await p.locator('.vs').count() === 0); ok('忘れたカードも列の後ろに回す', /1周目[\s\S]*残り19枚/.test(await txt(p, 'header')), await txt(p, 'header'));
  await click(p, '#undo'); ok('1つ戻す', await txt(p, 'h1') === q1 && /未着手/.test(await txt(p, 'header'))); await click(p, '[data-r="3"]'); for (const r of [4, 2, 3, 3, 3, 4, 3, 3, 3]) await answer(p, r);
  await click(p, '#bk'); await p.waitForSelector('#hm'); ok('終わりの画面', /10回答えました/.test(await txt(p, 'h1')), await txt(p, 'h1')); await click(p, '#hm');
  ok('色ごとの数', new RegExp(`未着手 ${N - 10}[\\s\\S]*忘れた 0[\\s\\S]*あやふや 1[\\s\\S]*思い出せた 7[\\s\\S]*即答できた 2`).test(await txt(p, '.key')), await txt(p, '.key')); ok('正答率90%', /90%/.test(await txt(p, '.stat')));
  // 選んだ定着度だけが出る
  {
    const [cf, q] = await mk(); q.setDefaultTimeout(8000); await click(q, '[data-lv="0"]');
    for (const b of ['#start', '#all']) {
      let bad = 0, k = 0; const see = async () => { k++; if (!/未着手/.test(await txt(q, 'header'))) bad++; };
      await click(q, b); for (let i = 0; i < (b === '#start' ? 8 : 2); i++) { await see(); await answer(q, 1); }
      if (await q.locator('#bk').count()) await click(q, '#bk');
      if (await q.locator('#more').count()) { await click(q, '#more'); await see(); await click(q, '#bk'); } else await click(q, '#hm');
      ok('未着手を選ぶと未着手だけ ' + b, !bad && k > 2 - (b[0] === '['), `${bad}/${k}`);
    }
    await click(q, '[data-lv="0"]'); await click(q, '[data-lv="1"]'); await click(q, '#start'); let bad = 0; for (let i = 0; i < 8; i++) { if (!/忘れた/.test(await txt(q, 'header'))) bad++; await answer(q, i % 2 ? 1 : 3); } ok('忘れたを選ぶと忘れただけ', !bad, bad); await cf.close();
  }
  // Claudeへの質問ページへのリンク
  {
    const [cc, q] = await mk(); q.setDefaultTimeout(8000); const see = async () => { await click(q, '[data-c="web-sqli"]'); await click(q, '#show'); }, home = () => click(q, '#bk'), put = async v => { await click(q, '#toSet'); await q.fill('#ch', v); await q.locator('#ch').blur(); const n = await txt(q, '#note'); await home(); return n; };
    await see(); ok('リンクがなければ質問の欄を出さない', await q.locator('.chat').count() === 0); await home();
    ok('よそのリンクは断る', /claude\.ai の質問ページ/.test(await put('https://example.com/artifact/x'))); await see(); ok('断ったリンクは使わない', await q.locator('.chat').count() === 0); await home();
    await put('https://claude.ai/artifact/Abc123#web-xss'); await see(); ok('解説から、そのカードの質問ページへ', await q.locator('.chat').count() === 2 && await q.locator('.chat').first().getAttribute('href') === 'https://claude.ai/artifact/Abc123#web-sqli');
    await cc.setOffline(true); await click(q, '.chat'); ok('つながらないときは知らせる', /ネットにつながっているとき/.test(await txt(q, '#note')) && cc.pages().length === 1); await cc.close();
  }
  // 周回
  {
    const [cl, q] = await mk(); q.setDefaultTimeout(8000); const head = () => txt(q, 'header'), W = 13, one = [], two = []; await q.selectOption('#ord', 'mix'); await click(q, '[data-g="wifi"]'); ok('ホームに何周目かを出す', /1周目・残り13枚/.test(await txt(q, '#all')), await txt(q, '#all')); await click(q, '#all');
    let bad = 0; for (let i = 0; i < 5; i++) { if (!/1周目/.test(await head())) bad++; one.push(await txt(q, 'h1')); await answer(q, 1); } await click(q, '#bk'); await click(q, '#hm'); await q.reload(); await q.waitForSelector('#start'); await click(q, '[data-g="wifi"]'); ok('途中でやめても続きから', /1周目・残り8枚/.test(await txt(q, '#all')), await txt(q, '#all'));
    await click(q, '#start'); while (await q.locator('#show').count()) { one.push(await txt(q, 'h1')); await answer(q, 1); } ok('全部忘れても、1周目は1回ずつ', !bad && one.length === W && new Set(one).size === W, one.length); ok('1周の終わり', /1周目が終わりました/.test(await txt(q, 'h1')) && /2周目に進む（13枚）/.test(await txt(q, '#more')), await txt(q, 'main'));
    if (shots) await q.screenshot({ path: shots + '/_lap.png' }); await click(q, '#more'); ok('2周目の印', /2周目/.test(await txt(q, '.lap.on'))); if (shots) await q.screenshot({ path: shots + '/_lap2.png' });
    for (let i = 0; i < 4; i++) { two.push(await txt(q, 'h1')); await answer(q, 3); } ok('2周目も近い間隔では出ない', two.every((x, j) => W - one.indexOf(x) + j >= 6)); await click(q, '#bk'); await click(q, '#hm'); ok('2周目の残り', /2周目・残り9枚/.test(await txt(q, '#all')), await txt(q, '#all')); if (shots) await q.screenshot({ path: shots + '/_lap3.png', fullPage: true }); await cl.close();
  }
  // 重要度を選ぶ
  {
    const [ci, q] = await mk(); q.setDefaultTimeout(8000); const num = async () => +(await txt(q, '#all')).match(/(\d+)枚/)[1], P = i => click(q, `[data-p="${i}"]`), want = await q.evaluate(() => import('./cards/index.js').then(m => [1, 2, 3].map(p => m.CARDS.filter(c => c.p === p).length)));
    const got = []; for (const i of [1, 2, 3]) { await P(i); got.push(await num()); await P(i); } ok('重要度ごとの枚数', got.join() === want.join(), got + ' ' + want); await P(2); await P(3); ok('2つ選ぶと足した枚数', await num() === want[1] + want[2]);
    await q.selectOption('#ord', 'imp'); await click(q, '#start'); let bad = 0; for (let i = 0; i < 20; i++) { if (!/重要度 [中低]/.test(await txt(q, 'header'))) bad++; await answer(q, i ? 3 : 2); } while (await q.locator('#show').count()) await answer(q, 3);
    await click(q, '#more'); if (!/重要度 [中低]/.test(await txt(q, 'header'))) bad++; ok('選んだ重要度だけが出る', !bad, bad); await click(q, '#bk'); if (await q.locator('#hm').count()) await click(q, '#hm');
    ok('苦手だけも、選んだ重要度の中から', await q.locator('#weak').isEnabled()); await P(2); await P(3); await P(1); ok('重要度 高には苦手がない', await q.locator('#weak').isDisabled()); await click(q, '[data-g="db"]'); ok('分野と重ねられる', await num() < want[0] && await num() > 0); await ci.close();
  }
  // 分野を複数選ぶ
  {
    const [cg, q] = await mk(); q.setDefaultTimeout(8000); const head = () => txt(q, 'header'), num = async () => +(await txt(q, '#all')).match(/(\d+)枚/)[1];
    await click(q, '[data-g="wifi"]'); const a = await num(); await click(q, '[data-g="wifi"]'); await click(q, '[data-g="db"]'); const b = await num(); await click(q, '[data-g="wifi"]'); ok('2つ選ぶと両方の枚数', await num() === a + b && a > 0 && b > 0, `${a}+${b}=${await num()}`);
    ok('選んだ分野に印が付く', await q.locator('[data-g][aria-pressed="true"]').count() === 2 && /2つ選択中/.test(await txt(q, '#gt')));
    const box = await q.locator('#all').boundingBox(); ok('解くボタンが画面の中にある', box.y >= 0 && box.y + box.height <= 844, JSON.stringify(box));
    await q.selectOption('#ord', 'mix'); await click(q, '#start'); const seen = new Set(); let bad = 0; const see = async () => { const h = await head(); if (/無線LAN/.test(h)) seen.add('wifi'); else if (/データベース/.test(h)) seen.add('db'); else bad++; };
    for (let i = 0; i < 20; i++) { await see(); await answer(q, i < 2 ? 2 : 3); } while (await q.locator('#show').count()) { await see(); await answer(q, 3); }
    await click(q, '#more'); await see(); ok('選んだ2つの分野だけが混ざって出る', !bad && seen.size === 2, `${bad} ${[...seen]}`); await click(q, '#bk'); if (await q.locator('#hm').count()) await click(q, '#hm');
    ok('ホームに戻っても選択が残る', await q.locator('[data-g][aria-pressed="true"]').count() === 2);
    await click(q, '[data-c="web-sqli"]'); await answer(q, 2); await click(q, '#hm'); await click(q, '#gx'); await click(q, '[data-g="mail"]'); ok('苦手だけも、選んだ分野の中から', await q.locator('#weak').isDisabled()); await click(q, '[data-g="web"]'); await click(q, '#weak'); ok('苦手だけは選んだ分野のカード', /Web攻撃/.test(await head()), await head()); await click(q, '#bk'); if (await q.locator('#hm').count()) await click(q, '#hm');
    await click(q, '#gx'); ok('選択を外すと全部', await num() === N && !await q.locator('#gx').count()); await cg.close();
  }
  // 出題の順番
  {
    const [co, q] = await mk(); q.setDefaultTimeout(8000); const head = () => txt(q, 'header'), h1 = () => txt(q, 'h1');
    const run = async (n, r) => { const o = []; for (let i = 0; i < n; i++) { o.push(await h1()); await answer(q, r); } return o; };
    await q.selectOption('#ord', 'imp'); await click(q, '#start'); ok('重要度の高い順', /重要度 高/.test(await head())); const a = await run(20, 3); await click(q, '#more'); const b = await run(20, 3); ok('続けて解くと、前の20枚は出ない', new Set([...a, ...b]).size === 40, new Set([...a, ...b]).size); await click(q, '#hm');
    const cnt = []; for (const r of [1, 1, 3]) { await click(q, '[data-c="web-sqli"]'); cnt.push((await head()).match(/(\d+)回解いた/)?.[1] || 0); await answer(q, r); await click(q, '#hm'); } await click(q, '[data-c="tls-sni"]'); await answer(q, 2); await click(q, '#hm');
    ok('解いた回数を出す', cnt.join() === '0,1,2', cnt.join());
    await q.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('sc.ev.')) localStorage.setItem(k, localStorage.getItem(k).replace(/"t":(\d+)/g, (_, t) => `"t":${t - 2 * 864e5}`)); }); await q.reload(); await q.waitForSelector('#start');
    await q.selectOption('#ord', 'miss'); await click(q, '#all'); ok('間違えた回数が多い順', /間違い2回/.test(await head()), await head()); await answer(q, 3); ok('次に多いカード', /間違い1回/.test(await head()), await head()); await click(q, '#bk'); await click(q, '#hm');
    await q.reload(); await q.waitForSelector('#start'); ok('選んだ順番を覚えている', await q.locator('#ord').inputValue() === 'miss');
    await q.selectOption('#ord', 'genre'); await click(q, '#all'); ok('ジャンル順は認証から', /認証/.test(await head())); await co.close();
  }
 await click(p, '#weak'); ok('苦手だけ', /あやふや/.test(await txt(p, 'header'))); await p.goBack(); ok('戻るボタンでホーム', await p.locator('#start').count() === 1);

  // 並べ替えカード
  await click(p, '[data-c="log-volatility"]'); const n = await p.locator('.ord button').count(); for (let i = 0; i < n; i++) await p.locator('.ord button').nth(i).click(); await click(p, '#show'); ok('並べ替えの答え合わせ', /レジスタ/.test(await p.locator('.ord button').first().innerText()) && await p.locator('.ord .y,.ord .n').count() === n);
  await p.locator('#fd summary').click(); await p.fill('#fn', '図の<b>文字</b>が小さい'); await click(p, '#fy'); await click(p, '#bk'); await click(p, '#toRec'); ok('要確認の一覧', (await p.locator('main').innerText()).includes('図の<b>文字</b>が小さい')); if (shots) await p.screenshot({ path: shots + '/_rec.png', fullPage: true }); await click(p, '#bk');

  // 機内モード
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(300); await p.reload(); await p.waitForSelector('#start'); await new Promise(r => { srv.closeAllConnections(); srv.close(r); }); gh.down = true;
  await p.goto(url + '?x=1'); await p.waitForSelector('#start'); ok('サーバなしで開ける', /思い出せた 7/.test(await txt(p, '.key'))); await click(p, '[data-c="db-deadlock"]'); await answer(p, 4); await p.waitForSelector('#hm'); await click(p, '#hm'); ok('機内モードで回答が残る', /即答できた 3/.test(await txt(p, '.key')));
  const port = +new URL(url).port; await new Promise(r => srv.listen(port, r));

  // 同期
  const setSync = async (p, repo, tk) => { await click(p, '#toSet'); await p.fill('#rp', repo); await p.fill('#tk', tk); await click(p, '#ss'); await p.waitForFunction(() => !document.getElementById('ss')?.disabled); await p.waitForTimeout(150); const n = await p.locator('#note').innerText().catch(() => ''); await click(p, '#bk'); return n; };
  gh.down = false; ok('違うトークン', /トークンが違う/.test(await setSync(p, 'k/log', 'bad'))); ok('公開リポジトリは断る', /公開されています/.test(await setSync(p, 'k/pub', 'good')));
  ok('同期', /同期できました/.test(await setSync(p, 'https://github.com/k/log', 'good')) && Object.keys(files).length === 1); ok('端末の記録に印がない', /同期済み/.test(await txt(p, '#sync')), await txt(p, '#sync'));
  if (shots) await p.screenshot({ path: shots + '/_home.png', fullPage: true });
  const [c2, p2] = await mk(); await setSync(p2, 'k/log', 'good'); ok('2台目に記録が届く', /思い出せた 7/.test(await txt(p2, '.key')) && /即答できた 3/.test(await txt(p2, '.key')), await txt(p2, '.key'));
  await click(p2, '[data-c="dev-sbom"]'); await answer(p2, 3); await click(p2, '#hm'); await click(p, '[data-c="mgmt-cvss"]'); await answer(p, 4); await click(p, '#hm'); gh.conflict = 1;
  const sy = p => p.evaluate(() => { dispatchEvent(new Event('online')); }).then(() => p.waitForTimeout(500)); await sy(p2); await sy(p); await sy(p2);
  const k1 = await txt(p, '.key'), k2 = await txt(p2, '.key'); ok('両方で使っても合う（競合の後も）', k1 === k2 && /思い出せた 8/.test(k1) && /即答できた 4/.test(k1), k1 + '|' + k2);
  ok('トークンを記録に書かない', !Object.values(files).join().includes('good') && Object.values(files).every(t => t.trim().split('\n').every(l => JSON.parse(l).d)));
  await p2.evaluate(() => localStorage.clear()); await p2.reload(); await p2.waitForSelector('#start'); ok('端末を消すと空', (await txt(p2, '.key')).includes('未着手 ' + N)); await setSync(p2, 'k/log', 'good'); ok('消えても戻る', await txt(p2, '.key') === k1);
  // 書き出しと読み込み
  await click(p, '#toSet'); const [dl] = await Promise.all([p.waitForEvent('download'), click(p, '#dl')]); const f = await dl.path(); const [c3, p3] = await mk(); await click(p3, '#toSet'); await p3.setInputFiles('#uf', { name: 'a.jsonl', mimeType: 'text/plain', buffer: fs.readFileSync(f) }); await p3.waitForTimeout(200); await click(p3, '#bk'); ok('書き出して読み込む', await txt(p3, '.key') === k1);
  await p.fill('#ea', '2027-03-02'); await p.locator('#eb').click(); await click(p, '#bk'); await p3.close();
  // 新しい版
  over['style.css'] = fs.readFileSync(path.join(root, 'style.css')) + '\n.v2{}'; over['sw.js'] = fs.readFileSync(path.join(root, 'sw.js'), 'utf8').replace(/v-\w+/, 'v-test2222');
  await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())); await p.waitForFunction(() => /新しい版/.test(document.getElementById('note').innerText) && !document.getElementById('note').hidden); await Promise.all([p.waitForNavigation(), click(p, '#note button')]); await p.waitForSelector('#start');
  ok('新しい版に入れ替わる', (await p.evaluate(() => caches.keys())).join() === 'sc-cards v-test2222' && await txt(p, '.key') === k1);
  await done();
})().catch(e => { console.error(e); process.exit(1); });
