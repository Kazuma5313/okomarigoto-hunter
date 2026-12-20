// ランク・困りごとの種類・能力・音
window.HUNT = (() => {
  // need＝必要な実績。困りごとを解決すると1、実際にやってみると、さらに1
  const RANKS = [
    { name: '見習い', look: ['段ボールの表紙に紙のラベル', 'マスキングテープとゴムバンド', '中は茶色いノート紙'], need: 0, mat: '段ボールの手帳', cover: '#a07a4c', rough: 235, acc: '#e0b070', foil: '#3b2716' },
    { name: '5級', look: ['茶色い革の表紙と縫い目', 'ベルトと留め具', '中は生成りの紙'], need: 1, mat: '革の手帳', cover: '#7a4526', rough: 150, acc: '#ff9a4d', foil: '#f0c48a', stitch: '#f1c998', strap: '#4a2713' },
    { name: '4級', look: ['赤い革に真ちゅうの紋章', '角に金具がつく（ここから）', '開いたページにも角の金具'], need: 3, mat: '赤革と真ちゅうの手帳', cover: '#98201f', rough: 130, acc: '#ff5a45', foil: '#ffc765', foilM: 1, stitch: '#ffc98a', strap: '#4d0d10' },
    { name: '3級', look: ['青緑の革に銀の紋章', '金具と紋章が大きくなる', '中は淡い緑の紙に青緑のインク'], need: 5, mat: '青緑の革と銀の手帳', cover: '#0c5a60', rough: 115, acc: '#35e0cc', foil: '#e8f4f6', foilM: 1, stitch: '#a8e8e2', strap: '#06292d' },
    { name: '2級', look: ['黒革に金の飾り枠', '中央に光る紅玉、角にとげ', 'ページに金の枠'], need: 7, mat: '黒革と金と紅玉の手帳', cover: '#17130f', rough: 95, acc: '#ffc13b', foil: '#ffcf5a', foilM: 1, lit: '#3a2400', gem: '#ff1f3d' },
    { name: '1級', look: ['白銀の装甲板', '背後に光の輪、まわりに結晶5個', '中は白い紙に青のインク'], need: 10, mat: '白銀の装甲手帳', cover: '#c9d6dc', rough: 80, metal: 150, acc: '#8ce6ff', foil: '#0a4c74', gear: '#e6f8ff', foilM: 1, lit: '#2bb8ff', gem: '#2bc4ff' },
    { name: '特級', look: ['虹色に光る表紙と光るひび', '金属の翼、光の輪2つ、七色の結晶9個', '中は黒い紙に桃色のインク'], need: 14, mat: '翼をもつ虹の手帳', cover: '#241a33', rough: 60, metal: 170, acc: '#ff6fd2', foil: '#ffe9fb', foilM: 1, lit: '#ff3fc0', gem: '#ff4fd0' }
  ];
  const TYPES = {
    wasure: { label: 'わすれる系', col: '#45d0e6', eye: '#ff5a7a', names: ['ワスレーヌ', 'ポカンゴ', 'アレドコダ'], note: '大事なことほど、出発の直前に消してしまう。' },
    jikan: { label: 'じかん系', col: '#ff6a33', eye: '#ff2e2e', names: ['バタバタン', 'ギリギリス', 'チコクドン'], note: '急いでいる人のまわりで、針を速く回す。' },
    hito: { label: 'つたわらない系', col: '#ff5fa2', eye: '#7a3cff', names: ['スレチガイア', 'モジモジラ', 'ツタワラン'], note: '言いたいことを糸のようにからませる。' },
    mono: { label: 'ちらかる系', col: '#b9702f', eye: '#ffb300', names: ['ゴチャマゼラ', 'ドコイッタ', 'チラカリオン'], note: '物をのみこんで、別の場所にはき出す。' },
    machi: { label: 'まち系', col: '#4d9c8c', eye: '#ffd54a', names: ['マチボウケ', 'コミコミドン', 'フベンゴン'], note: '道や駅に住み、みんなが少しずつがまんしている。' },
    karada: { label: 'からだ系', col: '#6d74ff', eye: '#9fe8ff', names: ['ネムネムス', 'グッタリア', 'ダルダルマ'], note: 'がんばりすぎた人の肩に乗ってくる。' },
    shigoto: { label: 'やること系', col: '#e83c3c', eye: '#e83c3c', names: ['ヤマヅミン', 'ハンコザウルス', 'シメキリン'], note: '放っておくと、毎日1枚ずつ背が高くなる。' },
    okane: { label: 'おかね系', col: '#f2b632', eye: '#ff4d6d', names: ['チョキンブー', 'ムダヅカイン', 'タカスギル'], note: '欲しい物の前に立つと、背中のふたが開く。' },
    sumaho: { label: 'デジタル系', col: '#3f78ff', eye: '#ff3b5c', names: ['ツウチンガー', 'ミテシマウ', 'フリーズン'], note: '5分だけのつもりの人を、1時間はなさない。' },
    gomi: { label: 'ごみ系', col: '#6f9a3c', eye: '#ffd23f', names: ['ポイステゴン', 'フクロダマ', 'ワケワカラン'], note: 'だれかが片づけると思われた場所で育つ。' },
    tabe: { label: 'ごはん系', col: '#ff8552', eye: '#3fae5a', names: ['コンダテナイ', 'ノコシムスビ', 'オナカスイタン'], note: '「今日なに食べる？」と毎日聞いてくる。' },
    tenki: { label: 'てんき系', col: '#5f86d9', eye: '#ffe14a', names: ['ドシャブリン', 'ゴロゴロゴン', 'カサワスレ'], note: '出かける予定の日をねらって雲を広げる。' },
    mayou: { label: 'まよう系', col: '#2fb39f', eye: '#ff7a2f', names: ['キメラレン', 'ドッチナノ', 'マヨイバシラ'], note: '選ぶものが増えるほど、矢印をふやす。' },
    kincho: { label: 'きんちょう系', col: '#9a5cff', eye: '#4af0ff', names: ['ドキドキング', 'フルエルン', 'マッシロン'], note: '人前に立つ直前、頭の中を白くする。' },
    tsuzuku: { label: 'つづかない系', col: '#ff9d42', eye: '#e0342b', names: ['ミッカボウ', 'キエカケン', 'アシタカラ'], note: '始めた日はよく燃え、3日目に小さくなる。' },
    kagi: { label: 'さがしもの系', col: '#e0a52e', eye: '#2f8cff', names: ['カギドコダ', 'サガシマワル', 'ナクシタン'], note: 'いつもの場所から、こっそり歩いて出ていく。' },
    souon: { label: 'うるさい系', col: '#e2447c', eye: '#ffd23f', names: ['ズンドコン', 'ヒビキワタル', 'ガヤガヤン'], note: '静かにしたいときほど、音を大きくする。' },
    norimono: { label: 'のりもの系', col: '#2f9fd0', eye: '#ff5a3c', names: ['ギュウギュウバス', 'ノリオクレ', 'ジュウタイン'], note: '人をつめこむほど、ゆっくり走る。' },
    benkyo: { label: 'べんきょう系', col: '#3c6fd1', eye: '#ff4d4d', names: ['シュクダイン', 'ワカランブック', 'テストマエ'], note: '開くと、わからないページから先に見せてくる。' },
    kaigi: { label: 'はなしあい系', col: '#7cae3a', eye: '#ff3b3b', names: ['ミツクビカイギ', 'マトマラン', 'バラバラゴン'], note: '3つの頭がそれぞれ違うことを言う。' },
    narabu: { label: 'ならぶ系', col: '#f08a3c', eye: '#3a7bff', names: ['ギョウレツムシ', 'マダカマダカ', 'サイコウビン'], note: '後ろにだれかが並ぶたび、体が1つのびる。' },
    kaji: { label: 'かじ系', col: '#3fb6c9', eye: '#ff6a5a', names: ['グルグルセンタ', 'アワダッテル', 'オワラナイン'], note: '終わったと思うと、もう1回分を出してくる。' },
    ikimono: { label: 'いきもの系', col: '#f0679a', eye: '#4a8f3a', names: ['シオレーナ', 'ミズマダカ', 'カレソウダ'], note: '忙しい人の家で、静かに首をたれている。' },
    abunai: { label: 'あぶない系', col: '#ff6a1f', eye: '#e01f2f', names: ['ヒヤリハット', 'コーンコロ', 'アブナイゾウ'], note: 'だれも気づいていない危険の横に立つ。' },
    kotoba: { label: 'ことば系', col: '#2f86e0', eye: '#ffb02e', names: ['ツウジナイン', 'ナンテイウノ', 'ペラペララ'], note: '言いたい単語だけを、頭からかくす。' },
    sabishi: { label: 'さびしい系', col: '#e8cf6a', eye: '#4f78ff', names: ['ポツンムーン', 'ヒトリボシ', 'シーンナイト'], note: 'にぎやかな場所の、いちばんすみに浮かぶ。' },
    ikari: { label: 'いらいら系', col: '#e8452a', eye: '#ffb000', names: ['ムカムカザン', 'プンスカン', 'バクハツマエ'], note: 'がまんした分だけ、下のほうが熱くなる。' },
    fuku: { label: 'ふく系', col: '#b64fd0', eye: '#2fbf8f', names: ['カタッポン', 'キルモノナイ', 'アナアキック'], note: '洗うたび、もう片方をどこかへかくす。' },
    dansa: { label: 'だんさ系', col: '#7f93a6', eye: '#ff5a2f', names: ['ノボレナイン', 'ダンダンダン', 'アトイッポ'], note: '車いすやベビーカーの前で、1段ふえる。' },
    tetsuzuki: { label: 'てつづき系', col: '#c23a3a', eye: '#3a6fd0', names: ['ハンコマダカ', 'モウイチマイ', 'タライマワシ'], note: '書き終わると、別の紙を出してくる。' },
    nimotsu: { label: 'にもつ系', col: '#3f9a6a', eye: '#ff7a3a', names: ['パンパンリュ', 'オモスギル', 'モチスギタン'], note: '念のため、の一言で中身がふえる。' },
    moya: { label: 'もやもや系', col: '#a995c9', eye: '#c8ff4a', names: ['モヤモヤン', 'ナンカヘン', 'ムムムン'], note: 'まだ名前のない困りごと。正体をさぐるほど小さくなる。' }
  };
  const TYPE_RE = [['wasure', /忘|わすれ|覚え|おぼえ|思い出/], ['benkyo', /宿題|勉強|テスト|受験|漢字|計算|授業/], ['dansa', /階段|段差|車いす|車椅子|ベビーカー|エレベーター|バリアフリー|坂道/], ['abunai', /危な|あぶな|危険|事故|けが|ケガ|怪我|転ん|転び|すべる|滑|夜道|防犯/], ['kagi', /鍵|かぎ|なくし|なくす|落とし物|さがし|探し|探す/], ['souon', /うるさ|騒音|音が|いびき|さわが|静かに/], ['ikari', /イライラ|いらいら|怒|むかつ|腹が立|ケンカ|けんか/], ['sabishi', /さびし|さみし|寂し|淋し|ひとりぼっち|孤独|話し相手|友達がいない|友だちがいない/], ['narabu', /行列|並ぶ|並んで|待ち時間|待たされ|レジ/], ['norimono', /電車|バス|満員|渋滞|通勤|通学|乗り/], ['kotoba', /英語|外国|言葉が通じ|翻訳|方言|通訳/], ['kaji', /洗濯|掃除|そうじ|家事|皿洗い|洗い物|アイロン/], ['ikimono', /植物|お花|花が|枯れ|ペット|犬|猫|虫が|水やり/], ['nimotsu', /荷物|重い|重た|重くて|運ぶ|かばん|カバン|ランドセル|リュック/], ['fuku', /洋服|服が|服を|靴下|くつした|着る|コーデ|靴が/], ['tetsuzuki', /手続|申請|はんこ|ハンコ|役所|書類|登録|パスワード/], ['kaigi', /会議|打ち合わせ|ミーティング|話し合い|まとまらな/], ['sumaho', /スマホ|携帯|通知|パソコン|アプリ|ゲーム|動画|SNS|充電|印刷|ネット/], ['okane', /お金|おかね|小遣|こづかい|貯金|節約|値段|高すぎ|買いすぎ|むだづかい|無駄遣い/], ['gomi', /ごみ|ゴミ|ポイ捨て|リサイクル|分別/], ['tabe', /ごはん|ご飯|料理|食べ|弁当|献立|野菜|給食|お菓子|食事/], ['tsuzuku', /続か|つづか|続け|三日坊主|やる気|さぼ|サボ|飽き|3日で/], ['mayou', /決められ|決まらな|迷う|迷って|まよ|選べ|選ぶ/], ['kincho', /緊張|きんちょう|不安|人前|面接|怖|こわい|はずかし|恥ずかし|心配/], ['tenki', /雨|天気|暑|寒|雪|台風|地震/], ['jikan', /遅刻|ちこく|時間|間に合|朝|急|早起き|待/], ['shigoto', /課題|仕事|資料|締|入力|メール|やること|提出/], ['machi', /駅|道|町|街|まち|公園|店|混|地域|自転車/], ['mono', /片付|かたづ|散らか|ちらか|見つから|壊|置き|部屋|冷蔵庫|傘/], ['karada', /眠|ねむ|疲|つかれ|痛|運動|寝|だる|目が|肩/], ['hito', /友|伝|話|言え|親|先生|家族|上司|仲|意見|人間関係|弟|妹/]];
  const FAM = {
    kiku: { n: '聞きだす力', re: /聞|きく|相談|話し|アンケート|質問|インタビュー/, e: '困っている人に話を聞いて、本当の原因までたどり着ける。', u: '理由がよくわからないまま、だれかが困っているとき' },
    nakama: { n: '仲間を集める力', re: /一緒|いっしょ|みんな|協力|誘|頼|お願い|手伝|仲間/, e: '「手伝って」と声をかけて、ひとりでは動かないことを動かせる。', u: 'ひとりでは時間も手も足りないとき' },
    shikumi: { n: 'しくみにする力', re: /ルール|当番|自動|毎|決め|習慣|リスト|チェック|アラーム|通知|アプリ|AI/i, e: 'がんばらなくても続くように、決まりや道具を先に用意できる。', u: '同じ失敗が何度もくり返されているとき' },
    tsutaeru: { n: '伝える力', re: /伝|知らせ|貼|はる|ポスター|看板|発表|説明|メモ|共有|SNS|書い/, e: '必要な人の目に入る場所とことばを選んで、知らせることができる。', u: '良い方法があるのに、だれも知らないとき' },
    seiri: { n: '整える力', re: /片付|整理|整|置|場所|分け|ラベル|まとめ|箱|前の日|準備/, e: '使う順番に並べかえて、迷う時間をなくせる。', u: '物や情報がありすぎて動けないとき' },
    herasu: { n: '減らす力', re: /減|やめ|捨|へら|なくす|短|省|しない/, e: 'やらないことを決めて、大事なことに時間を回せる。', u: '予定ややることが多すぎるとき' },
    shiraberu: { n: '調べる力', re: /調べ|検索|観察|数え|記録|測|比べ|見て/, e: '思いこみをいったん置いて、数えたり比べたりして確かめられる。', u: 'みんなの意見が食いちがっているとき' },
    tsukuru: { n: 'つくって試す力', re: /作|つく|工作|試作|プログラ|ため|試/, e: '完ぺきを待たずに、まず1つ作って反応を見られる。', u: 'アイデアはあるのに、まだ形がないとき' },
    ippo: { n: '一歩ふみだす力', re: /./, e: '小さくてもいいから、今日できることから始められる。', u: '何から始めればいいか迷っているとき' }
  };
  const RAR = ['R', 'SR', 'SSR', 'UR'];

  /* 音（WebAudioで合成。音源ファイルは使わない） */
  let ac, out, on = true, nb;
  const ctx = () => { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .55; out.connect(g).connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); return ac; };
  const osc = (type, f0, f1, dur, vol, at = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05); };
  const noise = (f0, f1, dur, vol, at = 0, q = 1, type = 'bandpass', rise = .01) => { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + dur + .05); };
  const bank = {
    tap() { osc('triangle', 700, 1100, .07, .25); }, page() { noise(1800, 5200, .28, .35, 0, .8); noise(3000, 900, .14, .2, .18, 1); },
    open() { noise(500, 3000, .4, .4); osc('sine', 180, 420, .4, .3); }, gather() { noise(200, 4800, 1.4, .5, 0, 2, 'bandpass', 1.1); osc('sawtooth', 60, 320, 1.4, .12); },
    boom() { osc('sine', 150, 32, .9, 1); noise(1400, 80, .7, .9, 0, .5, 'lowpass'); }, slam() { osc('sine', 190, 45, .4, 1); noise(2600, 200, .22, .9, 0, .6, 'lowpass'); osc('square', 90, 50, .14, .25); },
    roar() { osc('sawtooth', 130, 62, .8, .28); osc('sawtooth', 138, 55, .8, .25); noise(700, 240, .8, .35, 0, 2); }, slash() { noise(6500, 1200, .2, .75, 0, 1.6); osc('sawtooth', 1900, 320, .13, .1); },
    hit() { osc('square', 240, 48, .22, .4); noise(3400, 260, .28, .95, 0, .6, 'lowpass'); }, charge() { osc('sawtooth', 90, 1300, .95, .16); noise(300, 7500, .95, .4, 0, 3, 'bandpass', .8); },
    charge2() { osc('sawtooth', 50, 900, 2.7, .14); osc('sine', 100, 1800, 2.7, .16); noise(200, 8000, 2.7, .35, 0, 3, 'bandpass', 2.3); }, crack() { noise(5200, 600, .16, .9, 0, .9); osc('square', 420, 70, .1, .25); },
    explode() { osc('sine', 120, 24, 1.6, 1); osc('sine', 60, 28, 1.8, .8); noise(6000, 70, 1.5, 1, 0, .4, 'lowpass'); }, clank() { [2100, 3170, 4480].forEach(f => osc('triangle', f, f * .97, .25, .12)); noise(5000, 2000, .06, .4); },
    card() { [880, 1109, 1319, 1760, 2217].forEach((f, i) => osc('triangle', f, f, .55, .2, i * .065)); noise(7000, 11000, .7, .12, .1); },
    fanfare() { [[523, 0], [523, .13], [523, .26], [698, .39], [622, .72], [698, .92], [880, 1.08]].forEach(([f, t], i) => { const d = i > 5 ? 1.5 : .3; osc('sawtooth', f, f, d, .13, t); osc('square', f / 2, f / 2, d, .07, t); osc('triangle', f * 1.5, f * 1.5, d, .1, t); }); [1760, 2217, 2637, 3520].forEach((f, i) => osc('sine', f, f, 1, .07, 1.15 + i * .08)); }
  };
  const sfx = n => { if (!on) return; try { ctx(); bank[n]?.(); } catch { } };
  // 魔法の言葉（一覧をひらく合図）。大文字・小文字、全角・半角、空白のちがいは気にしない
  const magic = s => [...String(s).normalize('NFKC').replace(/\s/g, '').toLowerCase()].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261) === 103698186;
  return { magic, RANKS, TYPES, TYPE_RE, FAM, RAR, sfx, sound: v => on = v };
})();
