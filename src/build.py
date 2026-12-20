"""src/ の部品から ../index.html（1枚で動くHTML）を作る。 使い方: python3 src/build.py"""
from pathlib import Path
d = Path(__file__).parent; r = lambda n: (d / n).read_text(encoding='utf-8')
html = f'''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8">
<title>お困りごとハンター</title>
<meta name="claude:search" content="お困りごとハンター。身のまわりの困りごとを書くと3Dモンスターになり、ハンター手帳に記録されるゲーム。だれが・なぜ・どう解決するかに答えて倒すと、身についた能力がカードになる。実績がたまると5級から特級までライセンスが上がり、手帳の見た目が進化する。暗い青緑の画面に派手な光の演出。アントレプレナーシップ教育、課題発見、トレカ、problem hunter game。">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Reggae+One&family=Yusei+Magic&family=Chakra+Petch:wght@700&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap">
<style>
{r('style.css')}</style>
<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}}}</script>
</head><body>
{r('body.html')}
<script>
{r('data.js')}
{r('card.js')}</script>
<script>
{r('game.js')}</script>
<script type="module">
{r('stage.js').replace('/*EXTRA*/', r('monsters.js'))}</script>
</body></html>
'''
(d.parent / 'index.html').write_text(html, encoding='utf-8'); 
def swap(h, a, b, new):
    i = h.index(a) + len(a); return h[:i] + new + h[h.index(b, i):]
# 確認用の一覧。級やモンスターの設定はゲームと同じ data.js から読む
li = swap(html, '<title>', '</title>', 'お困りごとハンター 一覧')
li = swap(li, 'name="claude:search" content="', '"', 'お困りごとハンターの確認用一覧。7つの級と手帳の見た目、必要な実績、32種類のモンスター、9つの能力、カードのレア度を絵つきで並べた設定資料。')
li = swap(li, '<style>\n', '</style>', r('list.css')); li = swap(li, '</head><body>\n', '<script>', r('list.html'))
li = li.replace(r('game.js'), r('list.js')); (d.parent / 'list.html').write_text(li, encoding='utf-8')
# 手元で確認する用（合言葉なしでひらく。GitHubには上げない）
(d.parent / '一覧.html').write_text(li.replace('</head><body>', '</head><body><script>window.HUNT_OPEN = 1</script>', 1), encoding='utf-8')
print(len(html.encode()) // 1024, 'KB')
