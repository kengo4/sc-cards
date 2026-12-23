// 短い書き方を、画面が使う形に直す
// fig: ['図の文', '説明'] か '図の文'　scene: ['名前', '図の文', '結果の名前', 0|1|2, '結果の文', …]　exam: ['A', '出典', '問い方', '見出し', '答え']
// 出典の略: R4a7 = 令和4年度秋期 午前Ⅱ 問7（h=春期 a=秋期 o=10月）、y = 想定問。ref の中では {R4a7} や {syl} と書く
const DOC = {
  syl: 'IPA 情報処理安全確保支援士試験シラバス追補版（科目A-2）Ver.1.4.0', web: 'IPA「安全なウェブサイトの作り方 改訂第7版」', tls: 'IPA・CRYPTREC「TLS暗号設定ガイドライン」Ver.3.1.1',
  ten: 'IPA「情報セキュリティ10大脅威2026 組織編」', term: 'IPA「情報セキュリティ10大脅威 知っておきたい用語や仕組み」（2025年7月）', wp: 'IPA「情報セキュリティ白書2026」', ins: 'IPA「組織における内部不正防止ガイドライン 第5版」', sme: 'IPA「中小企業の情報セキュリティ対策ガイドライン」', kagi: 'IPA・CRYPTREC「暗号鍵管理ガイダンス Part 1」Ver.1.1', nist: 'NIST SP 800-175B Rev.1（IPA翻訳版）',
};
const WHEN = { h: '春期', a: '秋期', o: '10月' };
export const cite = s => { const m = s.match(/^([HR])(\d+)([hao])(\d+)$/); return m ? `${m[1] === 'H' ? '平成' : '令和'}${m[1] === 'R' && m[2] === '1' ? '元' : m[2]}年度${WHEN[m[3]]} 午前Ⅱ 問${m[4]}` : s === 'y' ? '想定問（過去問題ではありません）' : s; };
const refs = s => s.replace(/\{(\w+)\}/g, (_, k) => { if (DOC[k]) return DOC[k]; const c = cite(k); if (c === k) throw Error('根拠の略号が不明: ' + k); return 'IPA ' + c; });
export const norm = c => ({
  ...c, ref: refs(c.ref),
  fig: c.fig.map(f => Array.isArray(f) ? f : [f, '']),
  scene: c.scene.map(s => Array.isArray(s) ? { n: s[0], svg: s[1], res: Array.from({ length: (s.length - 2) / 3 }, (_, i) => s.slice(2 + i * 3, 5 + i * 3)) } : s),
  exam: c.exam.map(e => Array.isArray(e) ? { k: e[0], src: cite(e[1]), body: e[2], tip: [e[3], e[4]] } : e),
});
