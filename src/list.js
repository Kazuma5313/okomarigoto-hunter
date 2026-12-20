{
  const { RANKS, TYPES, TYPE_RE, FAM, drawCard } = window.HUNT, $ = i => document.getElementById(i);
  const words = re => re.source.replace(/\\/g, '').split('|').join('、'), reOf = Object.fromEntries(TYPE_RE);
  $('ranks').innerHTML = RANKS.map((r, i) => `<article class="rk" style="--c:${r.acc}"><img id="bk${i}" alt="${r.name}の手帳"><div><h3>${r.name}</h3><p class="m">${r.mat}</p>${r.need ? `<div class="need"><div><b>${r.need}</b>必要な実績</div><div><b>${r.need}件</b>解決だけのとき</div><div><b>${Math.ceil(r.need / 2)}件</b>全部やってみたとき</div></div>` : '<p>最初に持っている手帳</p>'}<ul>${r.look.map(l => `<li>${l}</li>`).join('')}</ul></div></article>`).join('');
  $('mCount').textContent = Object.keys(TYPES).length + '種類';
  $('mons').innerHTML = Object.entries(TYPES).map(([k, t]) => `<article class="mo" style="--c:${t.col}"><img id="mo-${k}" alt="${t.label}のモンスター"><h3>${t.label}</h3><p>${t.note}</p><dl><dt>名前</dt><dd>${t.names.join('、')}</dd><dt>反応する言葉</dt><dd>${reOf[k] ? words(reOf[k]) : 'ほかのどれにも当てはまらないとき'}</dd></dl></article>`).join('');
  $('fams').innerHTML = Object.entries(FAM).map(([k, f]) => `<article class="fa"><h3>${f.n}</h3><p>${f.e}</p><dl><dt>使いどころ</dt><dd>${f.u}</dd><dt>反応する言葉</dt><dd>${k === 'ippo' ? 'ほかのどれにも当てはまらないとき' : words(f.re)}</dd></dl></article>`).join('');
  const S = [['wasure', 1, 0, 'seiri', '朝、忘れ物をして家に戻る'], ['hito', 2, 0, 'tsutaeru', '友だちに言いたいことが伝わらない'], ['tabe', 2, 1, 'shikumi', '家族の献立が毎日決まらない'], ['machi', 3, 1, 'nakama', '駅の階段でベビーカーの人が困っていた']];
  $('cards').innerHTML = S.map((_, i) => `<img id="cd${i}" alt="カード見本${i + 1}">`).join('');
  const next = () => new Promise(r => setTimeout(r, 0));
  async function run() {
    Stage.pause(true); for (let i = 0; i < RANKS.length; i++) { $('bk' + i).src = Stage.bookShot(i); await next(); }
    for (const [n, k] of Object.keys(TYPES).entries()) { $('mo-' + k).src = Stage.portrait({ type: k, seed: 11 + n * 99, scope: 1 }); await next(); }
    for (const [n, [type, scope, tried, fam, text]] of S.entries()) { const f = FAM[fam], i = { type, scope, tried, text, seed: 500 + n * 37, ab: { fam, name: f.n, effect: f.e, use: f.u } }, m = new Image(); m.src = Stage.portrait(i); await m.decode(); const c = document.createElement('canvas'); c.width = 760; c.height = 1064; drawCard(c.getContext('2d'), i, m, 1); $('cd' + n).src = c.toDataURL('image/jpeg', .9); await next(); }
    document.body.dataset.done = 1;
  }
  // ゲームの隠しコマンドから来たときは、そのままひらく。直接ひらいたときは魔法の言葉をきく
  const KEY = 'okomarigoto-hunter-list', open = () => { $('gate').hidden = true; $('all').hidden = false; try { sessionStorage.setItem(KEY, 1); } catch { } if (window.Stage) run(); else addEventListener('stage', run); };
  let seen = location.hash === '#open' || window.HUNT_OPEN; try { seen ||= sessionStorage.getItem(KEY); } catch { }
  if (seen) open(); else $('gate').onsubmit = e => { e.preventDefault(); if (window.HUNT.magic($('word').value)) open(); else $('gateMsg').textContent = 'ちがう言葉のようです'; };
}
