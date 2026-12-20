// 能力カードの絵（ゲームと一覧ページで共用）
{
  const { TYPES, FAM, RAR } = window.HUNT;
  const rarity = i => Math.min(3, (i.scope || 1) - 1 + (i.tried ? 1 : 0));
  function wrap(g, t, x, y, w, lh, max) { const cut = w => { const L = []; let l = ''; for (const ch of t) { if (g.measureText(l + ch).width > w && !'、。」！？ー'.includes(ch)) { L.push(l); l = ch; } else l += ch; } L.push(l); return L; }; let L = cut(w); if (L.length > 1 && L.at(-1).length < 6) { const M = cut(w * .84); if (M.length === L.length) L = M; } if (L.length > max) { L.length = max; L[max - 1] = L[max - 1].slice(0, -1) + '…'; } L.forEach((s, i) => g.fillText(s, x, y + i * lh)); return y + L.length * lh; }
  function drawCard(g, i, im, lv) {
    const W = 760, H = 1064, r = rarity(i), T = TYPES[i.type], F = [['#9fd6ea', '#3f7f9a', '#d9f4ff'], ['#f4f8fa', '#8fa3ad', '#ffffff'], ['#ffe08a', '#b97f12', '#fff6cf'], ['#ff9be4', '#59c8ff', '#fff2a8']][r];
    const fr = g.createLinearGradient(0, 0, W, H); fr.addColorStop(0, F[0]); fr.addColorStop(.3, F[1]); fr.addColorStop(.5, F[2]); fr.addColorStop(.72, F[1]); fr.addColorStop(1, F[0]); g.fillStyle = fr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#06171c'; g.beginPath(); g.roundRect(26, 26, W - 52, H - 52, 26); g.fill(); g.save(); g.beginPath(); g.roundRect(34, 34, W - 68, H - 68, 20); g.clip();
    const b = g.createRadialGradient(380, 390, 30, 380, 390, 560); b.addColorStop(0, '#ffffff'); b.addColorStop(.16, T.col); b.addColorStop(.75, '#06222a'); b.addColorStop(1, '#03161b'); g.fillStyle = b; g.fillRect(0, 0, W, H);
    g.save(); g.translate(380, 390); g.globalCompositeOperation = 'lighter'; for (let n = 0; n < 34; n++) { const a = n / 34 * 6.283, w = .03 + (i.seed >> (n % 24) & 3) * .018; g.fillStyle = `rgba(255,255,255,${r > 1 ? .13 : .07})`; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 900, a - w, a + w); g.fill(); } g.restore();
    if (r > 1) { g.globalCompositeOperation = 'lighter'; for (let n = 0; n < 90; n++) { const s = Math.imul(i.seed + n * 7919, 2654435761) >>> 0, x = s % 760, y = (s >>> 8) % 700, z = 2 + (s >>> 20) % 9; g.fillStyle = `rgba(255,245,200,${.2 + (s % 60) / 100})`; g.beginPath(); g.moveTo(x, y - z * 2); g.lineTo(x + z * .4, y); g.lineTo(x, y + z * 2); g.lineTo(x - z * .4, y); g.fill(); g.beginPath(); g.moveTo(x - z * 2, y); g.lineTo(x, y + z * .4); g.lineTo(x + z * 2, y); g.lineTo(x, y - z * .4); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    if (im) g.drawImage(im, 30, 10, 700, 700);
    const sh = g.createLinearGradient(0, 560, 0, 720); sh.addColorStop(0, 'rgba(3,20,25,0)'); sh.addColorStop(1, 'rgba(3,20,25,.97)'); g.fillStyle = sh; g.fillRect(0, 560, W, 510); g.restore();
    const D = '"Reggae One",sans-serif', Z = '"Zen Kaku Gothic New",sans-serif'; g.textBaseline = 'alphabetic';
    g.font = `86px ${D}`; g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = '#03161b'; g.strokeText(RAR[r], 58, 128); g.fillStyle = fr; g.fillText(RAR[r], 58, 128);
    if (i.tried) { g.save(); g.translate(630, 112); g.rotate(.12); g.fillStyle = '#ff4d3d'; g.beginPath(); g.roundRect(-84, -38, 168, 76, 12); g.fill(); g.fillStyle = '#fff'; g.font = `40px ${D}`; g.textAlign = 'center'; g.fillText('実行済', 0, 15); g.restore(); }
    let z = 92; do g.font = `${z -= 2}px ${D}`; while (g.measureText(i.ab.name).width > 640); g.textAlign = 'center'; g.lineWidth = 16; g.strokeStyle = '#03161b'; g.strokeText(i.ab.name, 380, 690); g.fillStyle = '#fff'; g.fillText(i.ab.name, 380, 690);
    g.font = `700 27px ${Z}`; g.fillStyle = F[2]; g.fillText(i.ab.name === FAM[i.ab.fam].n ? `能力レベル ${lv}` : `${FAM[i.ab.fam].n}　Lv.${lv}`, 380, 736);
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `900 33px ${Z}`; let y = wrap(g, i.ab.effect, 64, 796, 632, 44, 3); g.font = `500 25px ${Z}`; g.fillStyle = '#b9dfe4'; wrap(g, '使いどころ：' + i.ab.use, 64, y + 6, 632, 34, 2);
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 972); g.lineTo(696, 972); g.stroke(); g.font = `500 22px ${Z}`; g.fillStyle = '#9cc3c9'; wrap(g, `解決した困りごと：${i.text}`, 64, 1008, 632, 30, 1);
  }
  Object.assign(window.HUNT, { rarity, drawCard });
}
