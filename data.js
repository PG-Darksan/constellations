/* ==========================================================================
   星空・星座アトラス — Curated J2000 Star & Constellation Database
   38 Major Constellations Visible from Japan (including all 12 Zodiac),
   Authentic J2000 Coordinates, Stick Lines, Asterisms, Deep-Sky Objects,
   12-Month Calendar, Field Stars, and Stargazing Quiz.
   ========================================================================== */

(function (global) {
  "use strict";

  const SPEC_COLORS = {
    O: "#9cc9ff",
    B: "#b5d8ff",
    A: "#eef6ff",
    F: "#fff8e8",
    G: "#ffebc2",
    K: "#ffc982",
    M: "#ff9566"
  };

  function specColor(sp) {
    return SPEC_COLORS[(sp || "A").charAt(0).toUpperCase()] || "#eef6ff";
  }

  /* ------------------------------------------------------------------------
     38 Constellations Visible from Japan
     Each star: [id, raHours, decDeg, mag, spec, nameJa, bayer, distLy]
     ------------------------------------------------------------------------ */
  const CONSTELLATIONS = [
    /* ===================== 北天・一年中見える星座 ===================== */
    {
      id: "umi",
      nameJa: "こぐま座",
      nameEn: "Ursa Minor",
      abbr: "UMi",
      season: "circumpolar",
      seasonLabel: "北天・通年",
      zodiac: false,
      difficulty: 2,
      bestMonths: [1,2,3,4,5,6,7,8,9,10,11,12],
      bestMonthsText: "一年中（見頃は5月〜8月）",
      transitPeak: "6月下旬 21時頃（北極星の上）",
      directionSummary: "真北の空（高度は現在地の緯度と同じ：東京で約36°）",
      altitudeGuide: "北極星は動かず、腕を伸ばしてこぶし3.5個分（東京）の高さに常に見えます。",
      howToFind: [
        "まずは真北を向き、北斗七星（おおぐま座）かカシオペヤ座を探します。",
        "北斗七星のひしゃくの先端2星（メラク→ドゥーベ）の間隔をそのまま5倍延ばした先に輝く2等星が北極星（ポラリス）です。",
        "秋〜冬で北斗七星が低いときは、W字のカシオペヤ座の両端を延ばした交点から中央の星へ5倍延ばしても北極星に届きます。",
        "北極星を柄の先端として、小さなひしゃく（こぐま座）が北極の周りを回っています。"
      ],
      highlight: "動かない星「北極星（ポラリス）」を抱く、方角の基準となる星座。",
      myth: "ギリシャ神話では大熊カリストの息子アルカスが姿を変えられた小熊。尻尾（ひしゃくの柄）が長いのは、ゼウスが尻尾を掴んで天へ放り投げたからと伝えられます。",
      dsoText: "北極星は望遠鏡で見ると9等星の伴星を従える美しい二重星です。",
      center: { ra: 15.0, dec: 77.5 },
      stars: [
        ["polaris", 2.530, 89.264, 1.98, "F", "ポラリス（北極星）", "α UMi", 433],
        ["delUMi", 17.537, 86.586, 4.35, "A", "イルドゥン", "δ UMi", 172],
        ["epsUMi", 16.766, 82.037, 4.21, "G", "ε星", "ε UMi", 347],
        ["zetUMi", 15.734, 77.794, 4.32, "A", "アリファ", "ζ UMi", 380],
        ["etaUMi", 16.292, 75.755, 4.95, "F", "アンワル", "η UMi", 97],
        ["gamUMi", 15.345, 71.834, 3.00, "A", "フェルカド", "γ UMi", 487],
        ["betUMi", 14.845, 74.156, 2.07, "K", "コカブ", "β UMi", 131]
      ],
      lines: [
        ["polaris","delUMi"],["delUMi","epsUMi"],["epsUMi","zetUMi"],
        ["zetUMi","betUMi"],["betUMi","gamUMi"],["gamUMi","etaUMi"],["etaUMi","zetUMi"]
      ]
    },
    {
      id: "uma",
      nameJa: "おおぐま座（北斗七星）",
      nameEn: "Ursa Major",
      abbr: "UMa",
      season: "circumpolar",
      seasonLabel: "北天・春が見頃",
      zodiac: false,
      difficulty: 1,
      bestMonths: [3,4,5,6,7],
      bestMonthsText: "3月〜7月（北の空に一年中見える）",
      transitPeak: "5月上旬 21時頃（北の天頂近く）",
      directionSummary: "北の空（春は高く、秋は北の低い空）",
      altitudeGuide: "春21時は真上に近い高度70°、秋は北の低空（こぶし1〜2個分）に横たわります。",
      howToFind: [
        "北の空を見上げ、2等星を中心に大きな「ひしゃく型」に並ぶ7つの星（北斗七星）を探します。",
        "ひしゃくの柄の2番目の星「ミザール」は、視力が良ければすぐ隣に4等星「アルコル」が寄り添う肉眼二重星として見えます。",
        "北斗七星の柄のカーブをそのまま南東へ延ばすと、春の1等星アークトゥルスとスピカ（春の大曲線）へたどれます。"
      ],
      highlight: "夜空で最も有名な「北斗七星」を含む、北極星と春の星座の道しるべ。",
      myth: "ゼウスの愛を受けた美しいニンフ・カリストが、嫉妬したヘラによって大熊の姿に変えられ、天に上げられた姿とされます。",
      dsoText: "ひしゃくの先の近くに美しい渦巻銀河ペア（M81・M82）があり、双眼鏡でもぼんやり確認できます。",
      center: { ra: 11.8, dec: 55.0 },
      stars: [
        ["dubhe",   11.062, 61.751, 1.79, "K", "ドゥーベ", "α UMa", 123],
        ["merak",   11.031, 56.382, 2.37, "A", "メラク", "β UMa", 80],
        ["phecda",  11.897, 53.695, 2.44, "A", "フェクダ", "γ UMa", 83],
        ["megrez",  12.257, 57.033, 3.32, "A", "メグレズ", "δ UMa", 81],
        ["alioth",  12.900, 55.960, 1.76, "A", "アリオト", "ε UMa", 83],
        ["mizar",   13.399, 54.925, 2.23, "A", "ミザール", "ζ UMa", 83],
        ["alkaid",  13.792, 49.313, 1.85, "B", "アルカイド", "η UMa", 104],
        ["muscida",  8.504, 60.718, 3.35, "G", "ムシダ", "ο UMa", 179],
        ["talitha",  8.987, 48.042, 3.12, "A", "タリタ", "ι UMa", 47],
        ["taniaB",  10.285, 42.914, 3.45, "A", "タニア・ボレアリス", "λ UMa", 138],
        ["alulaB",  11.308, 33.094, 3.49, "K", "アルラ・ボレアリス", "ν UMa", 399]
      ],
      lines: [
        ["dubhe","merak"],["merak","phecda"],["phecda","megrez"],["megrez","dubhe"],
        ["megrez","alioth"],["alioth","mizar"],["mizar","alkaid"],
        ["dubhe","muscida"],["muscida","talitha"],["merak","taniaB"],["phecda","alulaB"]
      ]
    },
    {
      id: "cas",
      nameJa: "カシオペヤ座",
      nameEn: "Cassiopeia",
      abbr: "Cas",
      season: "circumpolar",
      seasonLabel: "北天・秋が見頃",
      zodiac: false,
      difficulty: 1,
      bestMonths: [9,10,11,12,1],
      bestMonthsText: "9月〜1月（北の空に一年中見える）",
      transitPeak: "11月中旬 21時頃（北の高い空）",
      directionSummary: "北の空（秋〜冬は高く、春〜夏は北の低空）",
      altitudeGuide: "秋21時は北の高い空に「M」の字、冬〜春は「W」の字に見えます。",
      howToFind: [
        "北の空を見上げ、2〜3等星が5つジグザグに並ぶ特徴的な「W」または「M」の形を探します。",
        "北斗七星とは北極星をはさんでちょうど反対側に位置するため、北斗七星が低い秋〜冬に大活躍します。",
        "秋にはカシオペヤ座の中を淡い天の川が通り抜けます。"
      ],
      highlight: "くっきりした「W字」で初心者でもすぐ見つかる北の空の女王。",
      myth: "エチオピア王妃カシオペヤ。美貌を誇った罰として海の怪物に娘アンドロメダを差し出す羽目になり、天では椅子に縛られたまま逆さまになる姿が描かれます。",
      dsoText: "天の川の中に散開星団M52やM103、フクロウ星団（NGC457）が点在し、双眼鏡散歩に最適です。",
      center: { ra: 1.0, dec: 60.0 },
      stars: [
        ["caph",   0.153, 59.150, 2.28, "F", "カフ", "β Cas", 55],
        ["schedar",0.675, 56.537, 2.24, "K", "シェダル", "α Cas", 228],
        ["gammaC", 0.945, 60.717, 2.15, "B", "ツィー（γ星）", "γ Cas", 550],
        ["ruchbah",1.430, 60.235, 2.66, "A", "ルクバー", "δ Cas", 99],
        ["segin",  1.906, 63.670, 3.35, "B", "セギン", "ε Cas", 442]
      ],
      lines: [
        ["caph","schedar"],["schedar","gammaC"],["gammaC","ruchbah"],["ruchbah","segin"]
      ]
    },
    {
      id: "cep",
      nameJa: "ケフェウス座",
      nameEn: "Cepheus",
      abbr: "Cep",
      season: "circumpolar",
      seasonLabel: "北天・秋が見頃",
      zodiac: false,
      difficulty: 3,
      bestMonths: [8,9,10,11,12],
      bestMonthsText: "8月〜12月（一年中北の空に見える）",
      transitPeak: "10月中旬 21時頃",
      directionSummary: "北の空（カシオペヤ座とはくちょう座の間）",
      altitudeGuide: "北極星とカシオペヤ座のすぐ西隣に、将棋の駒（五角形の家）の形で見つかります。",
      howToFind: [
        "まずカシオペヤ座のW字と、北極星を見つけます。",
        "カシオペヤ座の西側（はくちょう座寄り）に、とんがり屋根の五角形（家の形）を作る3等星たちの並びがケフェウス座です。",
        "家の底辺付近にあるδ星は、宇宙の距離を測る「セファイド変光星」の基準となった歴史的な星です。"
      ],
      highlight: "五角形の「家の形」が目印。宇宙の物差しセファイド変光星のふるさと。",
      myth: "古代エチオピア国王ケフェウス。王妃カシオペヤ、娘アンドロメダ、勇者ペルセウスとともに秋の夜空で神話物語を形作っています。",
      dsoText: "μ星「ガーネット・スター」は夜空で最も赤い星の一つとして知られ、双眼鏡でルビー色に輝きます。",
      center: { ra: 22.3, dec: 68.0 },
      stars: [
        ["alderamin", 21.310, 62.586, 2.45, "A", "アルデラミン", "α Cep", 49],
        ["alfirk",    21.478, 70.561, 3.23, "B", "アルフィルク", "β Cep", 690],
        ["errai",     23.656, 77.632, 3.21, "K", "エライ", "γ Cep", 45],
        ["iotaCep",   22.828, 66.200, 3.50, "K", "ι星", "ι Cep", 115],
        ["zetaCep",   22.181, 58.201, 3.39, "K", "ζ星", "ζ Cep", 840],
        ["deltaCep",  22.486, 58.415, 3.95, "F", "ケフェウス座δ星", "δ Cep", 887]
      ],
      lines: [
        ["alderamin","alfirk"],["alfirk","errai"],["errai","iotaCep"],
        ["iotaCep","deltaCep"],["deltaCep","zetaCep"],["zetaCep","alderamin"],["alfirk","iotaCep"]
      ]
    },
    {
      id: "dra",
      nameJa: "りゅう座",
      nameEn: "Draco",
      abbr: "Dra",
      season: "circumpolar",
      seasonLabel: "北天・夏が見頃",
      zodiac: false,
      difficulty: 3,
      bestMonths: [5,6,7,8,9],
      bestMonthsText: "5月〜9月（北の空に一年中見える）",
      transitPeak: "7月下旬 21時頃",
      directionSummary: "北の空（北斗七星とこぐま座の間をうねる）",
      altitudeGuide: "夏21時はこと座ベガのすぐ北側に「りゅうの頭」の四辺形が高く見えます。",
      howToFind: [
        "夏ならこと座の1等星ベガのすぐ北西に、4つの星が作る小さな台形（りゅうの頭）を探します。",
        "一番明るい2等星「エルタニン」は、夏の東京付近ではほぼ天頂付近を通ります。",
        "頭からこぐま座の周りをぐるりと取り巻き、北斗七星とこぐま座の間へと細長い尾が伸びています。"
      ],
      highlight: "こぐま座と北斗七星の間を優雅にうねる、北の空の大蛇。",
      myth: "ヘスペリデスの園の黄金のリンゴを守っていた眠らない竜ラドン。ヘルクレスの12の功業の物語に登場します。",
      dsoText: "尾の途中にある3.6等星トゥバン（α星）は、約4700年前の古代エジプト時代に北極星だった星です。",
      center: { ra: 16.5, dec: 63.0 },
      stars: [
        ["eltanin",  17.943, 51.489, 2.24, "K", "エルタニン", "γ Dra", 154],
        ["rastaban", 17.507, 52.301, 2.79, "G", "ラスタバン", "β Dra", 380],
        ["kuma",     17.537, 55.184, 4.86, "A", "クマ", "ν Dra", 99],
        ["grumium",  17.892, 56.873, 3.73, "K", "グルミウム", "ξ Dra", 112],
        ["altais",   19.209, 67.662, 3.07, "G", "アルタイス", "δ Dra", 97],
        ["aldhibah", 17.146, 65.715, 3.17, "B", "アルディバ", "ζ Dra", 330],
        ["athebyne", 16.400, 61.514, 2.73, "G", "アテュビネ", "η Dra", 92],
        ["edasich",  15.415, 58.966, 3.29, "K", "エダシク", "ι Dra", 101],
        ["thuban",   14.073, 64.376, 3.67, "A", "トゥバン", "α Dra", 303],
        ["giausar",  11.523, 69.331, 3.82, "M", "ギャウサル", "λ Dra", 333]
      ],
      lines: [
        ["eltanin","rastaban"],["rastaban","kuma"],["kuma","grumium"],["grumium","eltanin"],
        ["grumium","altais"],["altais","aldhibah"],["aldhibah","athebyne"],
        ["athebyne","edasich"],["edasich","thuban"],["thuban","giausar"]
      ]
    },

    /* ===================== 冬の星座 ===================== */
    {
      id: "ori",
      nameJa: "オリオン座",
      nameEn: "Orion",
      abbr: "Ori",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [11,12,1,2,3],
      bestMonthsText: "11月〜3月（最盛期：1月〜2月）",
      transitPeak: "1月下旬〜2月上旬 21時頃",
      directionSummary: "南の空（12月は南東、1〜2月は真南、3月は南西）",
      altitudeGuide: "南中時は地平線から高度約50°（こぶし5個分）。都会のど真ん中でも即座に見つかります。",
      howToFind: [
        "冬の夜に南の空を見上げ、等間隔にまっすぐ並んだ「三つ星（アルニタク・アルニラム・ミンタカ）」を探します。",
        "三つ星を囲む大きな鼓（つづみ）型の四辺形がオリオン座。左上に赤く輝く1等星ベテルギウス、右下に青白く輝く1等星リゲルがあります。",
        "三つ星のすぐ下に縦に並ぶ「小三つ星」の中央が、肉眼でもうっすら霞んで見えるオリオン大星雲（M42）です。"
      ],
      highlight: "赤のベテルギウス・青のリゲル・三つ星が輝く、全天で最も見つけやすい冬の王者。",
      myth: "海神ポセイドンの子で巨人の狩人オリオン。自らの狩りの腕を誇りすぎたため大地の女神が放った大サソリに刺され、今でもさそり座が東から昇ると西へ逃げるように沈みます。",
      dsoText: "M42（オリオン大星雲）は双眼鏡で鳥が翼を広げたような幻想的な星雲として観察できます。",
      center: { ra: 5.58, dec: 2.0 },
      stars: [
        ["betelgeuse", 5.919,  7.407, 0.45, "M", "ベテルギウス", "α Ori", 548],
        ["rigel",      5.242, -8.202, 0.18, "B", "リゲル", "β Ori", 863],
        ["bellatrix",  5.419,  6.350, 1.64, "B", "ベラトリックス", "γ Ori", 250],
        ["mintaka",    5.533, -0.299, 2.25, "O", "ミンタカ（三つ星）", "δ Ori", 1200],
        ["alnilam",    5.603, -1.202, 1.69, "B", "アルニラム（三つ星）", "ε Ori", 2000],
        ["alnitak",    5.679, -1.943, 1.74, "O", "アルニタク（三つ星）", "ζ Ori", 1260],
        ["saiph",      5.796, -9.670, 2.07, "B", "サイフ", "κ Ori", 650],
        ["meissa",     5.586,  9.934, 3.39, "O", "メイサ", "λ Ori", 1100],
        ["hatysa",     5.591, -5.910, 2.75, "O", "ハチサ（小三つ星）", "ι Ori", 1340]
      ],
      lines: [
        ["betelgeuse","bellatrix"],["bellatrix","mintaka"],["mintaka","rigel"],
        ["rigel","saiph"],["saiph","alnitak"],["alnitak","betelgeuse"],
        ["mintaka","alnilam"],["alnilam","alnitak"],
        ["betelgeuse","meissa"],["bellatrix","meissa"],["alnilam","hatysa"]
      ]
    },
    {
      id: "cma",
      nameJa: "おおいぬ座",
      nameEn: "Canis Major",
      abbr: "CMa",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [12,1,2,3],
      bestMonthsText: "12月〜3月（最盛期：2月）",
      transitPeak: "2月中旬 21時頃",
      directionSummary: "南の低い〜中空（オリオン座の左下）",
      altitudeGuide: "シリウスは南中高度約38°（東京）。青白くダイヤモンドのように瞬き、都会でも絶対に見逃しません。",
      howToFind: [
        "オリオン座の「三つ星」をそのまま左下（南東方向）へまっすぐ延ばします。",
        "最初に行き当たる、夜空の恒星の中でダントツに明るい−1.46等星が「シリウス」です。",
        "シリウスを犬の胸・鼻先とし、さらに南側に2等星たちが犬の胴体と後ろ足を描いています。"
      ],
      highlight: "全天で最も明るい恒星「シリウス（−1.46等）」が輝くオリオンの猟犬。",
      myth: "狩人オリオンに従う忠実な猟犬。古代エジプトでは、シリウスが明け方の東の空に昇る時期がナイル川の増水の合図とされました。",
      dsoText: "シリウスのすぐ南4°にある散開星団M41は双眼鏡で星が宝石箱のように集まって見えます。",
      center: { ra: 6.85, dec: -22.0 },
      stars: [
        ["sirius",  6.752, -16.716, -1.46, "A", "シリウス", "α CMa", 8.6],
        ["mirzam",  6.378, -17.956,  1.98, "B", "ミルザム", "β CMa", 490],
        ["muliphein",7.063,-15.633,  4.11, "B", "ムリフェイン", "γ CMa", 440],
        ["wezen",   7.140, -26.393,  1.83, "F", "ウェズン", "δ CMa", 1600],
        ["adhara",  6.977, -28.972,  1.50, "B", "アダラ", "ε CMa", 405],
        ["furud",   6.338, -30.063,  3.02, "B", "フルド", "ζ CMa", 362],
        ["aludra",  7.402, -29.303,  2.45, "B", "アルドラ", "η CMa", 2000]
      ],
      lines: [
        ["sirius","mirzam"],["sirius","muliphein"],["sirius","wezen"],
        ["wezen","adhara"],["adhara","furud"],["wezen","aludra"]
      ]
    },
    {
      id: "cmi",
      nameJa: "こいぬ座",
      nameEn: "Canis Minor",
      abbr: "CMi",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [12,1,2,3,4],
      bestMonthsText: "12月〜4月",
      transitPeak: "2月下旬 21時頃",
      directionSummary: "南の空（オリオン座ベテルギウスの左）",
      altitudeGuide: "南中時は高度約60°と高く、ベテルギウス・シリウスと正三角形（冬の大三角）を作ります。",
      howToFind: [
        "オリオン座の赤い1等星ベテルギウスと、おおいぬ座のシリウスを結びます。",
        "その2星を底辺として東側（左）にほぼ正三角形を描く位置に輝く0.38等星が「プロキオン」です。",
        "プロキオンとすぐ北西にある3等星ゴメイサの2つを結ぶシンプルな姿がこいぬ座です。"
      ],
      highlight: "冬の大三角の1角を担う0等星「プロキオン」が輝く、小さなもう1匹の猟犬。",
      myth: "オリオンの2匹目の猟犬。「プロキオン」はギリシャ語で「犬（シリウス）の前に昇る星」という意味を持ちます。",
      dsoText: "プロキオンは地球から約11.5光年と非常に近い太陽近傍の明るい星です。",
      center: { ra: 7.60, dec: 6.5 },
      stars: [
        ["procyon", 7.655, 5.225, 0.38, "F", "プロキオン", "α CMi", 11.5],
        ["gomeisa", 7.453, 8.289, 2.89, "B", "ゴメイサ", "β CMi", 162]
      ],
      lines: [
        ["procyon","gomeisa"]
      ]
    },
    {
      id: "tau",
      nameJa: "おうし座",
      nameEn: "Taurus",
      abbr: "Tau",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: true,
      difficulty: 1,
      bestMonths: [11,12,1,2,3],
      bestMonthsText: "11月〜3月（最盛期：1月）",
      transitPeak: "1月中旬 21時頃",
      directionSummary: "南の高い空（オリオン座の右上）",
      altitudeGuide: "南中時は高度70°付近まで昇ります。V字の顔と「すばる」が都会でも目立ちます。",
      howToFind: [
        "オリオン座の三つ星を今度は右上（北西方向）へまっすぐ延ばします。",
        "まずオレンジ色に輝く1等星「アルデバラン」と、その周りのV字型の星の並び（ヒアデス星団）が見つかります。",
        "さらに少し右上へ進むと、青白い星が6〜7個ぎゅっと集まった「すばる（プレアデス星団・M45）」が肉眼で見えます。"
      ],
      highlight: "赤い眼アルデバラン、V字のヒアデス星団、そして日本の名星団「すばる（M45）」の宝庫。",
      myth: "フェニキアの王女エウロペをさらうために大神ゼウスが化けた美しい白い牡牛の姿とされます。",
      dsoText: "M45（プレアデス星団／すばる）は双眼鏡で見ると数十個の青白い宝石が散らばる絶景です。角の先にはかに星雲（M1）もあります。",
      center: { ra: 4.55, dec: 18.0 },
      stars: [
        ["aldebaran", 4.599, 16.509, 0.85, "K", "アルデバラン", "α Tau", 65],
        ["elnath",    5.438, 28.607, 1.65, "B", "エルナト", "β Tau", 134],
        ["alcyone",   3.791, 24.105, 2.87, "B", "アルキオネ（すばる）", "η Tau", 440],
        ["tianguan",  5.627, 21.143, 3.00, "B", "ζ星（角の先）", "ζ Tau", 440],
        ["ain",       4.477, 19.180, 3.53, "K", "アイン", "ε Tau", 147],
        ["hyadum1",   4.330, 15.628, 3.65, "K", "ヒアドゥムI", "γ Tau", 154],
        ["hyadum2",   4.382, 17.542, 3.76, "K", "δ星", "δ Tau", 153],
        ["lambdaTau", 4.011, 12.490, 3.47, "B", "λ星", "λ Tau", 480]
      ],
      lines: [
        ["elnath","ain"],["ain","hyadum2"],["hyadum2","hyadum1"],
        ["hyadum1","aldebaran"],["aldebaran","tianguan"],["hyadum1","lambdaTau"],
        ["ain","alcyone"]
      ]
    },
    {
      id: "gem",
      nameJa: "ふたご座",
      nameEn: "Gemini",
      abbr: "Gem",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: true,
      difficulty: 1,
      bestMonths: [12,1,2,3,4],
      bestMonthsText: "12月〜4月（最盛期：2月）",
      transitPeak: "2月下旬 21時頃",
      directionSummary: "南〜天頂付近の高い空（オリオン座の左上）",
      altitudeGuide: "南中時はほぼ頭上（高度約80°）。2つの明るい星が寄り添う姿がすぐ目に入ります。",
      howToFind: [
        "オリオン座のリゲルとベテルギウスを結んでそのまま北東（左上）へ延ばします。",
        "仲良く並んで輝く2つの明るい星——白く輝く兄カストル（1.6等）とオレンジ色の弟ポルックス（1.1等）が見つかります。",
        "2つの星からオリオン座の方へ2本の平行な光の列が伸び、双子が肩を組んで立つ姿を描きます。"
      ],
      highlight: "仲良く並ぶ「カストル＆ポルックス」が目印。12月のふたご座流星群の放射点。",
      myth: "スパルタの王妃レダから生まれた双子の兄弟カストルとポルックス。兄の死を嘆いた不死身の弟が自らの命を分け合い、2人揃って星座となりました。",
      dsoText: "毎年12月14日頃に極大を迎える「ふたご座流星群」は年間三大流星群の中でも最も出現数が安定しています。",
      center: { ra: 7.05, dec: 24.0 },
      stars: [
        ["pollux",   7.755, 28.026, 1.14, "K", "ポルックス", "β Gem", 34],
        ["castor",   7.577, 31.888, 1.58, "A", "カストル", "α Gem", 51],
        ["alhena",   6.629, 16.399, 1.93, "A", "アルヘナ", "γ Gem", 109],
        ["wasat",    7.335, 21.982, 3.53, "F", "ワサト", "δ Gem", 60],
        ["mebsuta",  6.732, 25.131, 2.98, "G", "メブスタ", "ε Gem", 840],
        ["tejat",    6.383, 22.514, 2.88, "M", "テジャト", "μ Gem", 230],
        ["mekbuda",  7.068, 20.570, 3.79, "G", "メクブダ", "ζ Gem", 1200],
        ["propus",   6.248, 22.507, 3.28, "M", "プロプス", "η Gem", 380]
      ],
      lines: [
        ["castor","pollux"],["castor","mebsuta"],["mebsuta","tejat"],["tejat","propus"],
        ["pollux","wasat"],["wasat","mekbuda"],["mekbuda","alhena"]
      ]
    },
    {
      id: "aur",
      nameJa: "ぎょしゃ座",
      nameEn: "Auriga",
      abbr: "Aur",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [11,12,1,2,3],
      bestMonthsText: "11月〜3月（最盛期：1月〜2月）",
      transitPeak: "1月下旬 21時頃（真上！）",
      directionSummary: "天頂付近（真上の空・オリオン座のはるか上）",
      altitudeGuide: "東京では南中時に高度約80°とほぼ真上を通過します。五角形の形が特徴です。",
      howToFind: [
        "冬の夜、オリオン座のずっと上（北側・ほぼ頭上）を見上げます。",
        "黄色く明るく輝く0等星「カペラ」を頂点にした、整った大きな「五角形（将棋の駒型）」を探します。",
        "五角形の一番下の星はおうし座の角の先（エルナト）と共有して結ぶのが伝統的な見方です。"
      ],
      highlight: "冬の天頂に輝く黄金色の0等星「カペラ」と美しい五角形。",
      myth: "4頭立ての戦車を発明したアテネ王エリクトニオス。左肩に子ヤギ（カペラ）を抱えた姿で描かれます。",
      dsoText: "冬の淡い天の川の中にあり、M36・M37・M38の3つの美しい散開星団が並びます。",
      center: { ra: 5.55, dec: 40.5 },
      stars: [
        ["capella",    5.278, 45.998, 0.08, "G", "カペラ", "α Aur", 43],
        ["menkalinan", 5.992, 44.947, 1.90, "A", "メンカリナン", "β Aur", 81],
        ["mahasim",    5.995, 37.213, 2.62, "A", "マハシム", "θ Aur", 166],
        ["hassaleh",   4.950, 33.166, 2.69, "K", "ハッサレー", "ι Aur", 490],
        ["almaaz",     5.033, 43.823, 2.99, "F", "アルマーズ", "ε Aur", 2000],
        ["elnathAur",  5.438, 28.607, 1.65, "B", "エルナト（共有）", "β Tau", 134]
      ],
      lines: [
        ["capella","menkalinan"],["menkalinan","mahasim"],["mahasim","elnathAur"],
        ["elnathAur","hassaleh"],["hassaleh","almaaz"],["almaaz","capella"]
      ]
    },
    {
      id: "lep",
      nameJa: "うさぎ座",
      nameEn: "Lepus",
      abbr: "Lep",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [12,1,2,3],
      bestMonthsText: "12月〜3月",
      transitPeak: "1月下旬 21時頃",
      directionSummary: "南のやや低い空（オリオン座のすぐ足元）",
      altitudeGuide: "オリオン座のリゲルとサイフのすぐ下に高度約35°で可愛くうずくまっています。",
      howToFind: [
        "まずオリオン座の下辺（リゲルとサイフ）を見つけます。",
        "そのすぐ真下、おおいぬ座シリウスの西側（右）に、3等星たちが作る小さな台形と耳の形がうさぎ座です。",
        "狩人オリオンと猟犬シリウスに挟まれて身を潜める姿をイメージすると一発で覚えられます。"
      ],
      highlight: "オリオンの足元にこっそり隠れる、冬のかわいい名脇役星座。",
      myth: "オリオンの好物だった野うさぎ、あるいはシチリア島で増えすぎたうさぎを退治した故事にちなむとされます。",
      dsoText: "うさぎ座R星は「クリムゾン・スター」と呼ばれる深紅の変光星で、望遠鏡ファンに人気です。",
      center: { ra: 5.50, dec: -19.0 },
      stars: [
        ["arneb",  5.545, -17.822, 2.58, "F", "アルネブ", "α Lep", 2200],
        ["nihal",  5.471, -20.759, 2.84, "G", "ニハル", "β Lep", 160],
        ["epsLep", 5.091, -22.371, 3.19, "K", "ε星", "ε Lep", 213],
        ["muLep",  5.216, -16.205, 3.29, "B", "μ星", "μ Lep", 186],
        ["zetLep", 5.783, -14.822, 3.55, "A", "ζ星", "ζ Lep", 70],
        ["gamLep", 5.741, -22.448, 3.60, "F", "γ星", "γ Lep", 29]
      ],
      lines: [
        ["arneb","nihal"],["nihal","epsLep"],["epsLep","muLep"],["muLep","arneb"],
        ["arneb","zetLep"],["nihal","gamLep"],["zetLep","gamLep"]
      ]
    },
    {
      id: "car",
      nameJa: "りゅうこつ座（カノープス）",
      nameEn: "Carina",
      abbr: "Car",
      season: "winter",
      seasonLabel: "冬の南低空",
      zodiac: false,
      difficulty: 3,
      bestMonths: [1,2,3],
      bestMonthsText: "1月〜3月（2月中旬 21時頃が狙い目）",
      transitPeak: "2月中旬 21時頃（真南の水平線すれすれ）",
      directionSummary: "真南の地平線すれすれ（東京で最高高度わずか約1.7°・沖縄で約11°）",
      altitudeGuide: "日本では南の水平線が開けた海岸や高台が必須！大気のせいで赤く見えることから「南極老人星（見ると長生きする星）」と呼ばれます。",
      howToFind: [
        "おおいぬ座のシリウスが真南に来たタイミング（2月中旬の20:30〜21:00頃）を狙います。",
        "シリウスから真下（真南）へまっすぐ地平線すれすれまで視線を下ろします。",
        "地平線すぐ上に赤みがかって力強く輝く−0.74等星（全天2位の明るさ）が「カノープス」です！関東以北では標高の高い山や南の水平線が開けた海辺で見つけられます。"
      ],
      highlight: "全天第2位の輝き「カノープス（南極老人星）」——日本の冬に見られたら幸運な幻の星。",
      myth: "かつての巨大星座「アルゴ船座」の竜骨（船底）にあたる部分。カノープスはギリシャ神話のスパルタ王メネラオスの水先案内人の名です。",
      dsoText: "緯度の低い沖縄・石垣島では高度10°以上に昇り、白く眩しく輝く本来のカノープスを楽しめます。",
      center: { ra: 6.40, dec: -52.7 },
      stars: [
        ["canopus",   6.399, -52.696, -0.74, "A", "カノープス（南極老人星）", "α Car", 310],
        ["avial",     8.375, -59.509,  1.86, "K", "アヴィオール", "ε Car", 610],
        ["aspidiske", 9.285, -59.275,  2.21, "A", "アスピディスケ", "ι Car", 770]
      ],
      lines: [
        ["canopus","avial"],["avial","aspidiske"]
      ]
    },

    /* ===================== 春の星座 ===================== */
    {
      id: "leo",
      nameJa: "しし座",
      nameEn: "Leo",
      abbr: "Leo",
      season: "spring",
      seasonLabel: "春の星座",
      zodiac: true,
      difficulty: 1,
      bestMonths: [3,4,5,6],
      bestMonthsText: "3月〜6月（最盛期：4月）",
      transitPeak: "4月中旬 21時頃",
      directionSummary: "南の高い空",
      altitudeGuide: "南中時は高度65°〜70°。裏返しの「？」マーク（ししの大鎌）と尻尾の三角形がくっきり見えます。",
      howToFind: [
        "春の夜、南の高い空を見上げ、裏返しにしたクエスチョンマーク「？」の形（ししの大鎌）を探します。",
        "「？」の下の点にあたる青白い1等星が「レグルス（小さな王）」です。",
        "「？」の左側（東）に続く直角三角形が獅子の腰と尻尾で、東端の2等星が「デネボラ（春の大三角の1つ）」です。"
      ],
      highlight: "裏返しの「？」マーク（ししの大鎌）が印象的な、春の夜空の百獣の王。",
      myth: "ヘルクレスの12の功業の最初の相手・ネメアの化け獅子。どんな武器も通さない強靭な毛皮を持ち、素手で倒された後ゼウスによって天に上げられました。",
      dsoText: "毎年11月中旬の「しし座流星群」の放射点があるほか、腹の下にはM65・M66の銀河トリオがあります。",
      center: { ra: 10.7, dec: 16.5 },
      stars: [
        ["regulus",  10.139, 11.967, 1.36, "B", "レグルス", "α Leo", 79],
        ["denebola", 11.818, 14.572, 2.14, "A", "デネボラ", "β Leo", 36],
        ["algieba",  10.333, 19.842, 2.01, "K", "アルギエバ", "γ Leo", 130],
        ["zosma",    11.235, 20.524, 2.56, "A", "ゾスマ", "δ Leo", 58],
        ["rasalas",   9.764, 23.774, 2.97, "G", "アルゲヌビ", "ε Leo", 247],
        ["adhafera", 10.278, 23.417, 3.44, "F", "アダフェラ", "ζ Leo", 274],
        ["etaLeo",   10.122, 16.763, 3.48, "A", "η星", "η Leo", 1270],
        ["chertan",  11.237, 15.430, 3.33, "A", "シェルタン", "θ Leo", 165],
        ["muLeo",     9.879, 26.007, 3.88, "K", "ラサラス", "μ Leo", 124]
      ],
      lines: [
        ["rasalas","muLeo"],["muLeo","adhafera"],["adhafera","algieba"],["algieba","etaLeo"],["etaLeo","regulus"],
        ["algieba","zosma"],["zosma","denebola"],["denebola","chertan"],["chertan","zosma"],["chertan","regulus"]
      ]
    },
    {
      id: "boo",
      nameJa: "うしかい座",
      nameEn: "Boötes",
      abbr: "Boo",
      season: "spring",
      seasonLabel: "春の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [4,5,6,7],
      bestMonthsText: "4月〜7月（最盛期：5月〜6月）",
      transitPeak: "6月上旬 21時頃",
      directionSummary: "東〜南の高い空（春は東、初夏は真南の頭上近く）",
      altitudeGuide: "南中時は高度75°。オレンジ色の−0.05等星アークトゥルスとネクタイ（のし袋）型が目印。",
      howToFind: [
        "北斗七星のひしゃくの「柄」のカーブをそのまま南東へ延ばします（春の大曲線）。",
        "最初に出会う、オレンジ色に強く輝く0等星が「アークトゥルス（麦星）」です。",
        "アークトゥルスを先端に、北東側へ縦長の五角形（ネクタイ・アイスクリームのコーン型）に星が並んでいます。"
      ],
      highlight: "北天で最も明るい恒星「アークトゥルス（−0.05等）」が輝く、春のネクタイ型星座。",
      myth: "おおぐま（北斗七星）を追い立てる「熊の番人」、または人類に農耕を教えた巨人アトラスとも伝えられます。",
      dsoText: "アークトゥルスは日本では麦の刈り入れ時期に南中することから「麦星（むぎぼし）」と呼ばれて親しまれました。",
      center: { ra: 14.6, dec: 30.0 },
      stars: [
        ["arcturus", 14.261, 19.182, -0.05, "K", "アークトゥルス", "α Boo", 37],
        ["izar",     14.750, 27.074,  2.35, "K", "イザール", "ε Boo", 203],
        ["muphrid",  13.911, 18.398,  2.68, "G", "ムフリド", "η Boo", 37],
        ["seginus",  14.535, 38.308,  3.04, "A", "セギヌス", "γ Boo", 87],
        ["nekkar",   15.032, 40.391,  3.49, "G", "ネッカル", "β Boo", 225],
        ["deltaBoo", 15.258, 33.315,  3.46, "G", "δ星", "δ Boo", 122],
        ["rhoBoo",   14.531, 30.371,  3.57, "K", "ρ星", "ρ Boo", 160]
      ],
      lines: [
        ["arcturus","muphrid"],["arcturus","izar"],["izar","deltaBoo"],
        ["deltaBoo","nekkar"],["nekkar","seginus"],["seginus","rhoBoo"],["rhoBoo","arcturus"]
      ]
    },
    {
      id: "vir",
      nameJa: "おとめ座",
      nameEn: "Virgo",
      abbr: "Vir",
      season: "spring",
      seasonLabel: "春の星座",
      zodiac: true,
      difficulty: 2,
      bestMonths: [4,5,6,7],
      bestMonthsText: "4月〜7月（最盛期：5月）",
      transitPeak: "5月下旬 21時頃",
      directionSummary: "南の中空",
      altitudeGuide: "スピカは南中高度約43°（東京）。青白く澄んだ1等星なので都会でもはっきり見つけられます。",
      howToFind: [
        "北斗七星の柄のカーブからアークトゥルスを経て、さらにそのまま南へ延ばします（春の大曲線）。",
        "澄んだ青白色に輝く1等星が、おとめ座の麦の穂先にあたる「スピカ（真珠星）」です。",
        "スピカとアークトゥルス、しし座のデネボラを結ぶと巨大な正三角形「春の大三角」が完成します。"
      ],
      highlight: "青白い真珠星「スピカ」と、数千もの銀河が集まるおとめ座銀河団を擁する全天第2位の巨大星座。",
      myth: "農耕の女神デメテル、あるいは正義の女神アストライアが麦の穂を手にした姿とされます。",
      dsoText: "しし座の尻尾との間には巨大楕円銀河M87（人類初のブラックホール撮影対象）を含む「おとめ座銀河団」が広がっています。",
      center: { ra: 13.3, dec: -3.0 },
      stars: [
        ["spica",       13.420, -11.161, 0.98, "B", "スピカ（真珠星）", "α Vir", 250],
        ["porrima",     12.694,  -1.449, 2.74, "F", "ポリマ", "γ Vir", 38],
        ["vindemiatrix",13.036,  10.959, 2.85, "G", "ヴィンデミアトリックス", "ε Vir", 110],
        ["auva",        12.927,   3.397, 3.38, "M", "アウヴァ", "δ Vir", 198],
        ["heze",        13.578,  -0.596, 3.38, "A", "ヘゼ", "ζ Vir", 74],
        ["zavijava",    11.845,   1.765, 3.59, "F", "ザヴィヤヴァ", "β Vir", 36],
        ["zaniah",      12.332,  -0.667, 3.89, "A", "ザニア", "η Vir", 265],
        ["syrma",       14.267,  -5.997, 4.07, "F", "シルマ", "ι Vir", 73]
      ],
      lines: [
        ["spica","heze"],["heze","auva"],["auva","vindemiatrix"],
        ["auva","porrima"],["porrima","zaniah"],["zaniah","zavijava"],
        ["porrima","spica"],["heze","syrma"]
      ]
    },
    {
      id: "cnc",
      nameJa: "かに座",
      nameEn: "Cancer",
      abbr: "Cnc",
      season: "spring",
      seasonLabel: "春の星座",
      zodiac: true,
      difficulty: 3,
      bestMonths: [2,3,4,5],
      bestMonthsText: "2月〜5月（最盛期：3月）",
      transitPeak: "3月下旬 21時頃",
      directionSummary: "南の高い空（ふたご座としし座のちょうど真ん中）",
      altitudeGuide: "南中時は高度約75°。星自体は4等星中心で淡いため、暗い空や双眼鏡で「プレセペ星団」を狙うのがコツ。",
      howToFind: [
        "まず冬のふたご座（カストル・ポルックス）と、春のしし座（レグルス）の2つを見つけます。",
        "そのちょうど中間の高い空にあるのがかに座です。",
        "中心にある「プレセペ星団（M44）」は、郊外や暗い空では肉眼でも小さな綿雲のようにぼんやり光って見え、双眼鏡だと数十個の星が輝きます。"
      ],
      highlight: "ふたご座としし座の間に佇む黄道星座。中央に輝く「プレセペ星団（M44）」が最大の目印。",
      myth: "ヘルクレスがうみへびヒドラと戦った際、ヘラが送り込んだ化け蟹。ヘルクレスの足を挟んだ直後に踏みつぶされてしまいましたが、その健気さから天に上げられました。",
      dsoText: "M44（プレセペ星団／蜂の巣星団）は古代中国では「積尸気（せきしき）」と呼ばれ、双眼鏡観察の超定番です。",
      center: { ra: 8.65, dec: 20.0 },
      stars: [
        ["altarf",    8.275,  9.186, 3.53, "K", "アルタルフ", "β Cnc", 290],
        ["asellusA",  8.745, 18.154, 3.94, "K", "アセルス・アウストラリス", "δ Cnc", 131],
        ["asellusB",  8.721, 21.469, 4.66, "A", "アセルス・ボレアリス", "γ Cnc", 181],
        ["iotaCnc",   8.778, 28.760, 4.03, "G", "ι星", "ι Cnc", 330],
        ["acubens",   8.975, 11.858, 4.26, "A", "アクベンス", "α Cnc", 174]
      ],
      lines: [
        ["iotaCnc","asellusB"],["asellusB","asellusA"],["asellusA","altarf"],["asellusA","acubens"]
      ]
    },
    {
      id: "cvn",
      nameJa: "りょうけん座",
      nameEn: "Canes Venatici",
      abbr: "CVn",
      season: "spring",
      seasonLabel: "春の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [4,5,6,7],
      bestMonthsText: "4月〜7月",
      transitPeak: "5月下旬 21時頃",
      directionSummary: "北〜天頂付近（北斗七星の柄のすぐ下）",
      altitudeGuide: "北斗七星のひしゃくの柄のカーブの内側に、3等星コル・カロリがぽつんと輝きます。",
      howToFind: [
        "北斗七星の柄のカーブの内側（南西側）を覗き込みます。",
        "明るい星が少ない空間の中で、ひときわ目立って輝く2.9等星が「コル・カロリ（チャールズの心臓）」です。",
        "このコル・カロリと、デネボラ・スピカ・アークトゥルスの4星で「春のダイヤモンド」を作ります。"
      ],
      highlight: "春のダイヤモンドの一角「コル・カロリ」と、名銀河M51を擁する春の天頂の星座。",
      myth: "17世紀の天文学者ヘヴェリウスが作った星座で、うしかい座が連れる2匹の猟犬（アステリオンとカラ）を表します。",
      dsoText: "子持ち銀河（M51）やヒマワリ銀河（M63）、球状星団M3など、望遠鏡観察の名所がぎっしり詰まっています。",
      center: { ra: 12.9, dec: 40.0 },
      stars: [
        ["corCaroli", 12.934, 38.318, 2.89, "A", "コル・カロリ", "α CVn", 110],
        ["chara",     12.562, 41.358, 4.24, "G", "カラ", "β CVn", 27]
      ],
      lines: [
        ["corCaroli","chara"]
      ]
    },
    {
      id: "hya",
      nameJa: "うみへび座",
      nameEn: "Hydra",
      abbr: "Hya",
      season: "spring",
      seasonLabel: "春の星座",
      zodiac: false,
      difficulty: 3,
      bestMonths: [3,4,5,6],
      bestMonthsText: "3月〜6月（最盛期：4月）",
      transitPeak: "4月上旬 21時頃（頭〜心臓部）",
      directionSummary: "南のやや低い空（東西に非常に長く伸びる）",
      altitudeGuide: "心臓の2等星アルファルドは南中高度約45°。周りに明るい星がないため「孤独な者」と呼ばれます。",
      howToFind: [
        "しし座のレグルスと、こいぬ座のプロキオンの下方（南）の暗い空を探します。",
        "ポツンとオレンジ色に輝く2等星がうみへびの心臓「アルファルド」です。",
        "アルファルドの北西には4等星が小さな輪を描く「うみへびの頭」があり、そこからからす座の下を通っておとめ座の先まで、全天最長の胴体が伸びます。"
      ],
      highlight: "全天88星座の中で最大の面積と長さを誇る大蛇。孤独な2等星「アルファルド」が目印。",
      myth: "9つの頭を持ち、1つ斬ると2つ生えてくる不死身の怪物ヒドラ。ヘルクレスの12の功業の2番目の相手です。",
      dsoText: "頭から尾まで赤経で6時間以上も続くため、春一番に頭が昇ってから尻尾が沈むまで半日近くかかります。",
      center: { ra: 10.2, dec: -12.0 },
      stars: [
        ["alphard", 9.460,  -8.659, 1.99, "K", "アルファルド（孤独な者）", "α Hya", 177],
        ["zetaHya", 8.923,   5.946, 3.11, "G", "ζ星（頭）", "ζ Hya", 167],
        ["epsHya",  8.780,   6.419, 3.38, "G", "アシュレシャ（頭）", "ε Hya", 129],
        ["delHya",  8.628,   5.704, 4.14, "A", "δ星（頭）", "δ Hya", 179],
        ["sigHya",  8.645,   3.341, 4.45, "K", "ミンチル（頭）", "σ Hya", 353],
        ["nuHya",  10.828, -16.194, 3.11, "K", "ν星", "ν Hya", 144],
        ["xiHya",  11.550, -31.858, 3.54, "G", "ξ星", "ξ Hya", 130],
        ["gamHya", 13.315, -23.172, 2.99, "G", "γ星（尾）", "γ Hya", 134],
        ["piHya",  14.106, -26.682, 3.25, "K", "π星（尾の先）", "π Hya", 101]
      ],
      lines: [
        ["delHya","epsHya"],["epsHya","zetaHya"],["zetaHya","sigHya"],["sigHya","delHya"],
        ["zetaHya","alphard"],["alphard","nuHya"],["nuHya","xiHya"],["xiHya","gamHya"],["gamHya","piHya"]
      ]
    },
    {
      id: "crv",
      nameJa: "からす座",
      nameEn: "Corvus",
      abbr: "Crv",
      season: "spring",
      seasonLabel: "春の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [4,5,6],
      bestMonthsText: "4月〜6月（最盛期：5月）",
      transitPeak: "5月中旬 21時頃",
      directionSummary: "南のやや低い空（スピカの右下）",
      altitudeGuide: "南中時は高度35°前後。3等星4つがキュッと集まった台形（帆掛け舟）は意外と都会でも見えます。",
      howToFind: [
        "おとめ座の1等星スピカを見つけます。",
        "スピカの南西（右下・こぶし約1.5個分）に、3等星が4つ集まって歪んだ四角形（帆掛け舟の形）を作っているのがからす座です。",
        "上辺の2星を東（左）へ延ばすとちょうどスピカを指し示す道しるべにもなります。"
      ],
      highlight: "スピカの右下に浮かぶ小さな「帆掛け舟」の四辺形。春の南の隠れた名目印。",
      myth: "太陽神アポロンの使いのカラス。もともとは純白の羽を持っていましたが、嘘の報告をした罰で真っ黒にされて天に貼り付けられました。",
      dsoText: "有名な衝突銀河「触角銀河（アンテナ銀河・NGC4038/4039）」がすぐ近くに隠れています。",
      center: { ra: 12.4, dec: -18.5 },
      stars: [
        ["gienahC", 12.263, -17.542, 2.58, "B", "ギェナー", "γ Crv", 154],
        ["kraz",    12.573, -23.397, 2.65, "G", "クラズ", "β Crv", 146],
        ["algorab", 12.498, -16.515, 2.94, "A", "アルゴラブ", "δ Crv", 87],
        ["minkar",  12.169, -22.620, 3.02, "K", "ミンカル", "ε Crv", 318],
        ["alchiba", 12.140, -24.729, 4.02, "F", "アルキバ", "α Crv", 49]
      ],
      lines: [
        ["gienahC","algorab"],["algorab","kraz"],["kraz","minkar"],["minkar","gienahC"],["minkar","alchiba"]
      ]
    },
    {
      id: "crb",
      nameJa: "かんむり座",
      nameEn: "Corona Borealis",
      abbr: "CrB",
      season: "spring",
      seasonLabel: "春〜初夏の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [5,6,7,8],
      bestMonthsText: "5月〜8月（最盛期：6月）",
      transitPeak: "6月下旬 21時頃",
      directionSummary: "南〜天頂付近の高い空（アークトゥルスの左）",
      altitudeGuide: "南中時は高度約80°。U字型の優雅な半円の中央に2等星ゲンマが宝石のように輝きます。",
      howToFind: [
        "うしかい座のアークトゥルスと、こと座のベガを頭の中で結びます。",
        "アークトゥルスからベガ方向へ3分の1ほど進んだ高い空に、小さな半円（U字型・首飾り型）に並んだ7つの星が見つかります。",
        "U字の底でいちばん明るく輝く2.2等星が「ゲンマ（宝石）」です。"
      ],
      highlight: "美しい半円に並ぶ7つの星。中央に2等星「ゲンマ（宝石）」が輝く気品ある小星座。",
      myth: "クレタ島の王女アリアドネが酒神ディオニュソスから贈られた宝石の冠。愛の証として天に飾られました。",
      dsoText: "反復新星「かんむり座T星（ブレイズ・スター）」がある星座としても世界中の天文ファンに注目されています。",
      center: { ra: 15.6, dec: 29.0 },
      stars: [
        ["alphecca", 15.578, 26.715, 2.22, "A", "ゲンマ（アルフェッカ）", "α CrB", 75],
        ["nusakan",  15.464, 29.106, 3.66, "F", "ヌサカン", "β CrB", 112],
        ["thetaCrB", 15.549, 31.359, 4.14, "B", "θ星", "θ CrB", 377],
        ["gamCrB",   15.712, 26.296, 3.81, "A", "γ星", "γ CrB", 146],
        ["delCrB",   15.826, 26.068, 4.59, "G", "δ星", "δ CrB", 165],
        ["epsCrB",   15.960, 26.878, 4.14, "K", "ε星", "ε CrB", 230],
        ["iotaCrB",  16.025, 29.851, 4.98, "A", "ι星", "ι CrB", 312]
      ],
      lines: [
        ["thetaCrB","nusakan"],["nusakan","alphecca"],["alphecca","gamCrB"],
        ["gamCrB","delCrB"],["delCrB","epsCrB"],["epsCrB","iotaCrB"]
      ]
    },

    /* ===================== 夏の星座 ===================== */
    {
      id: "lyr",
      nameJa: "こと座",
      nameEn: "Lyra",
      abbr: "Lyr",
      season: "summer",
      seasonLabel: "夏の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [6,7,8,9,10],
      bestMonthsText: "6月〜10月（最盛期：8月）",
      transitPeak: "8月中旬 21時頃（真上！）",
      directionSummary: "東の高い空 → 8月はほぼ真上（天頂）",
      altitudeGuide: "東京では南中時に高度約87°とまさに頭上！青白く強烈に輝く0等星「ベガ（織姫）」が絶対の目印。",
      howToFind: [
        "夏の夜に空の高いところ（7月は東の高い空、8月は真上）を見上げます。",
        "ひときわ青白く明るく輝く0.03等星が「ベガ（七夕の織姫星）」です。",
        "ベガのすぐそばに小さな正三角形と平行四辺形を作る星々が並び、コンパクトな竪琴の形を描きます。"
      ],
      highlight: "七夕の「織姫星（ベガ）」が輝く、夏の大三角の主役。",
      myth: "吟遊詩人オルフェウスが弾いた魔法の竪琴。亡き妻エウリュディケを冥界から連れ戻そうとした切ない愛の物語で知られます。",
      dsoText: "平行四辺形の底辺の中央には望遠鏡でドーナツ型に見える「リング星雲（M57）」、ベガの隣には双眼鏡で分かれる「ダブル・ダブルスター（ε星）」があります。",
      center: { ra: 18.8, dec: 36.5 },
      stars: [
        ["vega",      18.616, 38.784, 0.03, "A", "ベガ（織姫星）", "α Lyr", 25],
        ["sheliak",   18.835, 33.363, 3.52, "B", "シェリアク", "β Lyr", 960],
        ["sulafat",   18.982, 32.690, 3.25, "B", "スラファト", "γ Lyr", 620],
        ["delta2Lyr", 18.908, 36.899, 4.22, "M", "δ星", "δ Lyr", 900],
        ["zetaLyr",   18.746, 37.605, 4.34, "A", "ζ星", "ζ Lyr", 156],
        ["epsLyr",    18.739, 39.613, 4.67, "A", "ε星（ダブルダブル）", "ε Lyr", 162]
      ],
      lines: [
        ["vega","epsLyr"],["epsLyr","zetaLyr"],["zetaLyr","vega"],
        ["zetaLyr","delta2Lyr"],["delta2Lyr","sulafat"],["sulafat","sheliak"],["sheliak","zetaLyr"]
      ]
    },
    {
      id: "cyg",
      nameJa: "はくちょう座",
      nameEn: "Cygnus",
      abbr: "Cyg",
      season: "summer",
      seasonLabel: "夏の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [7,8,9,10,11],
      bestMonthsText: "7月〜11月（最盛期：9月）",
      transitPeak: "9月中旬 21時頃（真上！）",
      directionSummary: "北東〜天頂の空（天の川の真ん中）",
      altitudeGuide: "夏から秋にかけてほぼ頭上に大きな十字架（北十字）が浮かび上がります。",
      howToFind: [
        "こと座のベガの北東側（左やや下）に輝く1等星「デネブ」を探します。",
        "デネブを白鳥の尾とし、南西方向へくちばしの「アルビレオ」まで一直線、さらに左右に大きく翼を広げた美しい十字架（北十字）が見つかります。",
        "暗い空では、まさに白鳥が天の川の上を南西へ飛び立つように見えます。"
      ],
      highlight: "天の川の上を羽ばたく壮大な「北十字」。尾の1等星デネブと宝石二重星アルビレオ。",
      myth: "スパルタの王妃レダに会うためゼウスが化けた美しい白鳥、あるいは親友パエトンの遺骸を川底から探して白鳥となったキュクノスの姿とされます。",
      dsoText: "くちばしの星「アルビレオ（β星）」は小型望遠鏡で見ると金色とサファイアブルーのペアに輝き「天上の宝石」と呼ばれます。",
      center: { ra: 20.4, dec: 42.0 },
      stars: [
        ["deneb",    20.690, 45.280, 1.25, "A", "デネブ", "α Cyg", 2600],
        ["sadr",     20.370, 40.257, 2.23, "F", "サドル", "γ Cyg", 1800],
        ["gienahCyg",20.770, 33.970, 2.48, "K", "ギェナー", "ε Cyg", 73],
        ["fawaris",  19.749, 45.131, 2.86, "B", "ファワリス", "δ Cyg", 165],
        ["albireo",  19.512, 27.960, 3.05, "K", "アルビレオ", "β Cyg", 430],
        ["zetaCyg",  21.216, 30.227, 3.21, "G", "ζ星", "ζ Cyg", 143],
        ["iotaCyg",  19.495, 51.730, 3.76, "A", "ι星", "ι Cyg", 121]
      ],
      lines: [
        ["deneb","sadr"],["sadr","albireo"],
        ["fawaris","sadr"],["sadr","gienahCyg"],
        ["fawaris","iotaCyg"],["gienahCyg","zetaCyg"]
      ]
    },
    {
      id: "aql",
      nameJa: "わし座",
      nameEn: "Aquila",
      abbr: "Aql",
      season: "summer",
      seasonLabel: "夏の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [7,8,9,10],
      bestMonthsText: "7月〜10月（最盛期：8月〜9月）",
      transitPeak: "8月下旬 21時頃",
      directionSummary: "南〜南東の高い空",
      altitudeGuide: "アルタイルは南中高度約63°。両脇に2つの星を従えた「3つ並び」がひと目でわかります。",
      howToFind: [
        "ベガとデネブを見たら、そこから南側（下）へ大きな鋭角二等辺三角形（夏の大三角）を描く位置を探します。",
        "白く輝く0.76等星「アルタイル（七夕の彦星）」の両脇に、3〜4等星がぴったり等間隔に並ぶ姿（犬飼星）が絶対の目印です。",
        "ベガとアルタイルの間を淡い天の川が流れています。"
      ],
      highlight: "両脇に従者を連れた七夕の「彦星（アルタイル）」が輝く、夏の大三角の南の頂点。",
      myth: "ゼウスの命を受け、美少年ガニュメデスを天上の神々の酒宴へとさらってきた巨大な鷲の姿とされます。",
      dsoText: "アルタイルは地球からわずか16.7光年の近距離にあり、猛スピードで自転しているため赤道方向に平たく潰れています。",
      center: { ra: 19.7, dec: 4.0 },
      stars: [
        ["altair",   19.846,  8.868, 0.76, "A", "アルタイル（彦星）", "α Aql", 16.7],
        ["tarazed",  19.771, 10.613, 2.72, "K", "タラゼド", "γ Aql", 395],
        ["alshain",  19.922,  6.407, 3.71, "G", "アルシャイン", "β Aql", 45],
        ["okab",     19.090, 13.863, 2.99, "A", "オカブ", "ζ Aql", 83],
        ["delAql",   19.425,  3.115, 3.36, "F", "δ星", "δ Aql", 51],
        ["lamAql",   19.104, -4.883, 3.43, "B", "λ星", "λ Aql", 125],
        ["thetaAql", 20.188, -0.821, 3.24, "B", "θ星", "θ Aql", 286],
        ["etaAql",   19.875,  1.006, 3.87, "F", "η星", "η Aql", 1380]
      ],
      lines: [
        ["tarazed","altair"],["altair","alshain"],
        ["altair","delAql"],["delAql","okab"],["delAql","lamAql"],
        ["alshain","etaAql"],["etaAql","thetaAql"]
      ]
    },
    {
      id: "sco",
      nameJa: "さそり座",
      nameEn: "Scorpius",
      abbr: "Sco",
      season: "summer",
      seasonLabel: "夏の星座",
      zodiac: true,
      difficulty: 1,
      bestMonths: [6,7,8,9],
      bestMonthsText: "6月〜9月（最盛期：7月）",
      transitPeak: "7月中旬 21時頃",
      directionSummary: "南の低い空",
      altitudeGuide: "アンタレスの南中高度は約28°（こぶし3個分）。尾の針（シャウラ）は高度約17°なので南の空が開けた場所がベスト！",
      howToFind: [
        "夏の夜、南の低い空で真っ赤に燃えるように輝く1等星「アンタレス（さそりの心臓）」を探します。",
        "アンタレスのすぐ右上に3つの星が弧を描く「ハサミ（頭）」があり、下へ垂れ下がって左へくるりと跳ね上がる巨大な「S字（釣り針型）」がさそり座です。",
        "宮沢賢治の『銀河鉄道の夜』の「蠍の火」としても有名です。"
      ],
      highlight: "真っ赤な1等星「アンタレス」と完璧なS字カーブ——夏の南の空の主役。",
      myth: "狩人オリオンを毒針で刺し殺した大サソリ。アンタレスの名は「火星（アレス）に対抗するもの」という意味で、赤さが火星に似ていることに由来します。",
      dsoText: "尾の針のすぐ東にある散開星団M7（トレミー星団）とM6（バタフライ星団）は双眼鏡で見事な星の群れに見えます。",
      center: { ra: 16.9, dec: -31.0 },
      stars: [
        ["antares", 16.490, -26.432, 1.06, "M", "アンタレス", "α Sco", 550],
        ["shaula",  17.560, -37.104, 1.62, "B", "シャウラ（毒針）", "λ Sco", 570],
        ["sargas",  17.622, -42.998, 1.86, "F", "サルガス", "θ Sco", 300],
        ["dschubba",16.006, -22.622, 2.29, "B", "ジュバ", "δ Sco", 490],
        ["larawag", 16.836, -34.293, 2.29, "K", "ララワグ", "ε Sco", 64],
        ["acrab",   16.091, -19.805, 2.56, "B", "アクラブ", "β Sco", 404],
        ["fang",    15.981, -26.114, 2.89, "B", "π星", "π Sco", 590],
        ["paikauhale",16.598,-28.216,2.82, "B", "τ星", "τ Sco", 470],
        ["kappaSco",17.708, -39.030, 2.39, "B", "κ星", "κ Sco", 480],
        ["lesath",  17.513, -37.296, 2.70, "B", "レサト", "υ Sco", 580],
        ["zetaSco", 16.900, -42.362, 3.62, "B", "ζ星", "ζ Sco", 2600]
      ],
      lines: [
        ["acrab","dschubba"],["dschubba","fang"],["dschubba","antares"],
        ["antares","paikauhale"],["paikauhale","larawag"],["larawag","zetaSco"],
        ["zetaSco","sargas"],["sargas","kappaSco"],["kappaSco","shaula"],["shaula","lesath"]
      ]
    },
    {
      id: "sgr",
      nameJa: "いて座（南斗六星）",
      nameEn: "Sagittarius",
      abbr: "Sgr",
      season: "summer",
      seasonLabel: "夏の星座",
      zodiac: true,
      difficulty: 2,
      bestMonths: [7,8,9],
      bestMonthsText: "7月〜9月（最盛期：8月）",
      transitPeak: "8月中旬 21時頃",
      directionSummary: "南の低い空（さそり座のすぐ左・東隣）",
      altitudeGuide: "南中高度は約25°前後。ティーポット（急須）の形と「南斗六星」を探すと見つけやすいです。",
      howToFind: [
        "まず南の低空でさそり座のS字を見つけます。",
        "さそりの毒針のすぐ東（左側）に、2〜3等星が「ティーポット（急須）」の形、そして柄と蓋の部分に小さなひしゃく「南斗六星」を作っているのがいて座です。",
        "天の川がいちばん濃く太く見える「銀河系の中心方向」が、まさにティーポットの注ぎ口の先にあります！"
      ],
      highlight: "「南斗六星」とティーポットの形が目印。天の川が最も濃く輝く銀河系の中心方向。",
      myth: "知恵と武芸に優れた半人半馬ケンタウロスの賢者ケイローンが、さそり座の心臓を狙って弓を引く姿とされます。",
      dsoText: "干潟星雲（M8）、三裂星雲（M20）、オメガ星雲（M17）、球状星団M22など、全天屈指の星雲・星団銀座です。",
      center: { ra: 18.9, dec: -28.0 },
      stars: [
        ["kausAus", 18.403, -34.385, 1.79, "B", "カウス・アウストラリス", "ε Sgr", 143],
        ["nunki",   18.921, -26.297, 2.05, "B", "ヌンキ（南斗六星）", "σ Sgr", 228],
        ["ascella", 19.043, -29.880, 2.60, "A", "アスケラ", "ζ Sgr", 88],
        ["kausMed", 18.350, -29.828, 2.72, "K", "カウス・メディア", "δ Sgr", 348],
        ["kausBor", 18.466, -25.422, 2.82, "K", "カウス・ボレアリス", "λ Sgr", 78],
        ["albaldah",19.163, -21.024, 2.88, "F", "アルバルダ（南斗六星）", "π Sgr", 510],
        ["alnasl",  18.097, -30.424, 2.98, "K", "アルナスル（注ぎ口）", "γ Sgr", 97],
        ["phiSgr",  18.761, -26.991, 3.17, "B", "φ星（南斗六星）", "φ Sgr", 239],
        ["tauSgr",  19.116, -27.670, 3.32, "K", "τ星（南斗六星）", "τ Sgr", 122],
        ["muSgr",   18.230, -21.059, 3.84, "B", "ポリス（南斗六星）", "μ Sgr", 3000]
      ],
      lines: [
        ["alnasl","kausMed"],["kausMed","kausAus"],["kausAus","ascella"],
        ["ascella","tauSgr"],["tauSgr","nunki"],["nunki","phiSgr"],
        ["phiSgr","kausBor"],["kausBor","kausMed"],["kausBor","alnasl"],
        ["phiSgr","kausMed"],["kausAus","alnasl"],["nunki","albaldah"],["kausBor","muSgr"]
      ]
    },
    {
      id: "her",
      nameJa: "ヘルクレス座",
      nameEn: "Hercules",
      abbr: "Her",
      season: "summer",
      seasonLabel: "夏の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [5,6,7,8,9],
      bestMonthsText: "5月〜9月（最盛期：7月）",
      transitPeak: "7月下旬 21時頃（真上付近）",
      directionSummary: "真上〜南の高い空（ベガとかんむり座の間）",
      altitudeGuide: "南中時はほぼ天頂（高度約85°）。中央の大きな「H」字（キーストーン四辺形）を探します。",
      howToFind: [
        "夏の大三角のベガと、春の星座のかんむり座の間を見上げます。",
        "ちょうど中間あたりに、3〜4等星4つが作る台形（要石＝キーストーン）と、そこから四方に伸びる手足（大きなHの形）が見つかります。",
        "Hの字の西辺（右側の辺）の途中には、北天最大の球状星団M13があります。"
      ],
      highlight: "夏の天頂に広がる大英雄のH字。北天最強の球状星団「M13」を宿す星座。",
      myth: "ギリシャ神話最大の英雄ヘルクレス。12の難業を成し遂げ、天の空では片膝をついてりゅう座を踏みつける姿で描かれます。",
      dsoText: "M13（ヘルクレス座大球状星団）は約30万個以上の星が球状に密集しており、双眼鏡でもくっきり丸い光の玉として見えます。",
      center: { ra: 17.0, dec: 30.0 },
      stars: [
        ["kornephoros", 16.504, 21.490, 2.78, "G", "コルネフォロス", "β Her", 139],
        ["ruticulus",   16.688, 31.603, 2.81, "G", "ζ星（キーストーン）", "ζ Her", 35],
        ["rasalgethi",  17.244, 14.390, 3.08, "M", "ラスアルゲティ", "α Her", 360],
        ["sarin",       17.250, 24.839, 3.12, "A", "サリン", "δ Her", 75],
        ["piHer",       17.251, 36.809, 3.16, "K", "π星（キーストーン）", "π Her", 377],
        ["etaHer",      16.715, 38.922, 3.48, "G", "η星（キーストーン）", "η Her", 112],
        ["epsHer",      17.005, 30.926, 3.91, "A", "ε星（キーストーン）", "ε Her", 155],
        ["tauHer",      16.329, 46.313, 3.90, "B", "τ星", "τ Her", 310],
        ["iotaHer",     17.658, 46.006, 3.80, "B", "ι星", "ι Her", 455]
      ],
      lines: [
        ["etaHer","piHer"],["piHer","epsHer"],["epsHer","ruticulus"],["ruticulus","etaHer"],
        ["etaHer","tauHer"],["piHer","iotaHer"],["ruticulus","kornephoros"],
        ["epsHer","sarin"],["sarin","rasalgethi"]
      ]
    },
    {
      id: "oph",
      nameJa: "へびつかい座",
      nameEn: "Ophiuchus",
      abbr: "Oph",
      season: "summer",
      seasonLabel: "夏の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [6,7,8,9],
      bestMonthsText: "6月〜9月（最盛期：7月）",
      transitPeak: "7月下旬 21時頃",
      directionSummary: "南の中空（さそり座のすぐ上）",
      altitudeGuide: "さそり座の真上に大きな将棋の駒（五角形）を描く巨大な星座です。",
      howToFind: [
        "南の空のさそり座アンタレスの真上を見上げます。",
        "頂点の2等星「ラス・アルハゲ」を頭に、大きな五角形（お椀を伏せた将棋の駒）のように星が並んでいます。",
        "実は太陽が11月末〜12月半ばに通るため「13番目の黄道星座」と呼ばれることもあります。"
      ],
      highlight: "さそり座を踏みつける巨大な五角形。医療の神アスクレピオスの星座。",
      myth: "死者を蘇らせるほどの名医アスクレピオス。彼が手にする蛇は脱皮による再生と医学の象徴で、現在もWHOなどの医療シンボルになっています。",
      dsoText: "球状星団M10・M12・M62や、全天で最も速く空を移動する「バーナード星」があることでも有名です。",
      center: { ra: 17.3, dec: -2.0 },
      stars: [
        ["rasalhague", 17.582,  12.560, 2.08, "A", "ラスアルハゲ", "α Oph", 49],
        ["sabik",      17.173, -15.725, 2.43, "A", "サビク", "η Oph", 88],
        ["zetaOph",    16.619, -10.567, 2.54, "O", "ζ星", "ζ Oph", 366],
        ["yedPrior",   16.239,  -3.694, 2.73, "M", "イェド・プリオル", "δ Oph", 171],
        ["cebalrai",   17.725,   4.567, 2.76, "K", "ケバルライ", "β Oph", 82],
        ["kappaOph",   16.961,   9.375, 3.19, "K", "κ星", "κ Oph", 92],
        ["yedPost",    16.305,  -4.693, 3.23, "G", "イェド・ポステリオル", "ε Oph", 106],
        ["thetaOph",   17.367, -25.000, 3.27, "B", "θ星", "θ Oph", 436]
      ],
      lines: [
        ["rasalhague","kappaOph"],["kappaOph","yedPrior"],["yedPrior","yedPost"],
        ["yedPost","zetaOph"],["zetaOph","sabik"],["sabik","cebalrai"],["cebalrai","rasalhague"],
        ["sabik","thetaOph"]
      ]
    },
    {
      id: "lib",
      nameJa: "てんびん座",
      nameEn: "Libra",
      abbr: "Lib",
      season: "summer",
      seasonLabel: "初夏の星座",
      zodiac: true,
      difficulty: 3,
      bestMonths: [5,6,7,8],
      bestMonthsText: "5月〜8月（最盛期：6月）",
      transitPeak: "6月下旬 21時頃",
      directionSummary: "南の中低空（スピカとアンタレスの間）",
      altitudeGuide: "おとめ座のスピカとさそり座アンタレスの中間にある、3等星主体のひし形（三角形）です。",
      howToFind: [
        "おとめ座の白い1等星スピカと、さそり座の赤い1等星アンタレスを見つけます。",
        "2つの1等星をまっすぐ結んだちょうど真ん中あたりに、2.6〜2.7等星のペア（ズベンエシャマリ＆ズベンエルゲヌビ）が並びます。",
        "その2星に南の星を加えた整った三角形〜ひし形が、正義の女神が持つ天秤です。"
      ],
      highlight: "スピカとアンタレスを結ぶ中間点。かつては「さそりの爪」と呼ばれた黄道星座。",
      myth: "隣のおとめ座（正義の女神アストライア）が人間の善悪を量るために携える天秤。星の名「ズベン〜」はアラビア語で「さそりの爪」に由来します。",
      dsoText: "α星ズベンエルゲヌビは双眼鏡で2つの星に分かれて見える美しい二重星です。",
      center: { ra: 15.2, dec: -15.5 },
      stars: [
        ["zubeneschamali", 15.283,  -9.383, 2.61, "B", "ズベンエシャマリ", "β Lib", 185],
        ["zubenelgenubi",  14.848, -16.042, 2.75, "A", "ズベンエルゲヌビ", "α Lib", 76],
        ["brachium",       15.068, -25.282, 3.25, "M", "ブラキウム", "σ Lib", 288],
        ["upsilonLib",     15.617, -28.135, 3.60, "K", "υ星", "υ Lib", 224],
        ["gamLib",         15.592, -14.790, 3.91, "G", "ズベンエルハクラビ", "γ Lib", 163]
      ],
      lines: [
        ["zubeneschamali","zubenelgenubi"],["zubenelgenubi","brachium"],
        ["zubeneschamali","gamLib"],["gamLib","upsilonLib"],["gamLib","zubenelgenubi"]
      ]
    },
    {
      id: "del",
      nameJa: "いるか座",
      nameEn: "Delphinus",
      abbr: "Del",
      season: "summer",
      seasonLabel: "夏の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [7,8,9,10],
      bestMonthsText: "7月〜10月（最盛期：9月）",
      transitPeak: "9月中旬 21時頃",
      directionSummary: "南〜東の高い空（アルタイルのすぐ左）",
      altitudeGuide: "夏の大三角のアルタイルから東へこぶし1個分ほど。4等星がキュッと詰まった可愛いひし形です。",
      howToFind: [
        "夏の大三角の彦星アルタイル（わし座）を見つけます。",
        "アルタイルの北東（左やや上）へ少し視線をずらすと、小さなひし形に尻尾がついたような星の集まりが見つかります。",
        "小ぶりですがまとまりが良いため、郊外なら一目で「イルカだ！」とわかる人気星座です。"
      ],
      highlight: "アルタイルのすぐ隣で跳ねる、夜空の愛らしいミニチュア・ひし形星座。",
      myth: "海賊に襲われた名音楽家アリオンを背中に乗せて岸まで送り届けた優しいイルカの姿とされます。",
      dsoText: "α星スアロキンとβ星ロタネヴを逆から読むと、19世紀の天文学者「ニコラウス・ヴェナトル」の名になるユニークな隠し文字が仕込まれています。",
      center: { ra: 20.68, dec: 14.5 },
      stars: [
        ["rotanev",  20.626, 14.595, 3.63, "F", "ロタネヴ", "β Del", 101],
        ["sualocin", 20.660, 15.912, 3.77, "B", "スアロキン", "α Del", 254],
        ["epsDel",   20.554, 11.303, 4.03, "B", "アルドゥルフィン（尾）", "ε Del", 330],
        ["gamDel",   20.777, 16.124, 3.87, "K", "γ星", "γ Del", 101],
        ["delDel",   20.724, 15.075, 4.43, "A", "δ星", "δ Del", 223]
      ],
      lines: [
        ["sualocin","gamDel"],["gamDel","delDel"],["delDel","rotanev"],["rotanev","sualocin"],["rotanev","epsDel"]
      ]
    },

    /* ===================== 秋の星座 ===================== */
    {
      id: "peg",
      nameJa: "ペガスス座（秋の四辺形）",
      nameEn: "Pegasus",
      abbr: "Peg",
      season: "autumn",
      seasonLabel: "秋の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [9,10,11,12],
      bestMonthsText: "9月〜12月（最盛期：10月〜11月）",
      transitPeak: "10月下旬 21時頃",
      directionSummary: "南の高い空〜天頂近く",
      altitudeGuide: "南中時は高度約75°。2〜3等星4つが作る大きな正方形「秋の四辺形」が秋の星空探しの出発点！",
      howToFind: [
        "秋の夜、南〜真上の高い空を見上げ、こぶし約1.5個分の幅がある大きな正方形（秋の四辺形）を探します。",
        "四辺形の中には明るい星がほとんどないため、都会でも「ぽっかり空いた大きな四角形」として見つけられます。",
        "四辺形の東側の2星を南へ延ばすと秋の1等星フォーマルハウトへ、西側を南へ延ばすとみずがめ座方面へ向かいます。"
      ],
      highlight: "秋の夜空すべての出発点「秋の四辺形（ペガススの大四辺形）」を描く天馬。",
      myth: "怪物メドゥーサの血から生まれた翼を持つ天馬ペガスス。詩の泉ヒッポクレネを蹄で湧き出させました。",
      dsoText: "鼻先の星エニフ（ε星）の近くに、双眼鏡で丸く輝く美しい球状星団M15があります。",
      center: { ra: 23.0, dec: 20.0 },
      stars: [
        ["enif",       21.736,  9.875, 2.38, "K", "エニフ（鼻先）", "ε Peg", 690],
        ["scheat",     23.063, 28.083, 2.44, "M", "シェアト（四辺形）", "β Peg", 196],
        ["markab",     23.079, 15.205, 2.49, "B", "マルカブ（四辺形）", "α Peg", 133],
        ["algenib",     0.221, 15.184, 2.83, "B", "アルゲニブ（四辺形）", "γ Peg", 390],
        ["alpheratzP",  0.140, 29.091, 2.07, "B", "アルフェラッツ（共有）", "α And", 97],
        ["homam",      22.691, 10.831, 3.41, "B", "ホマム", "ζ Peg", 204],
        ["matar",      22.717, 30.221, 2.93, "G", "マタル", "η Peg", 167],
        ["biham",      22.170,  6.198, 3.53, "A", "ビハム", "θ Peg", 92]
      ],
      lines: [
        ["markab","scheat"],["scheat","alpheratzP"],["alpheratzP","algenib"],["algenib","markab"],
        ["markab","homam"],["homam","biham"],["biham","enif"],["scheat","matar"]
      ]
    },
    {
      id: "and",
      nameJa: "アンドロメダ座",
      nameEn: "Andromeda",
      abbr: "And",
      season: "autumn",
      seasonLabel: "秋の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [9,10,11,12,1],
      bestMonthsText: "9月〜1月（最盛期：11月）",
      transitPeak: "11月中旬 21時頃（真上！）",
      directionSummary: "東の高い空 → 11月はほぼ真上（天頂）",
      altitudeGuide: "秋の四辺形の北東角（アルフェラッツ）から北東へ2等星が3つ等間隔に伸びる「大きなAの字」です。",
      howToFind: [
        "まず「秋の四辺形」を見つけ、その北東角の2等星「アルフェラッツ」を確認します。",
        "アルフェラッツから北東方向へ、ミラク（β星）・アルマク（γ星）と2等星が一直線に等間隔で並んでいます。",
        "真ん中のミラクから北（カシオペヤ座側）へ星を2つたどった先に、肉眼でも見える最も遠い天体「アンドロメダ銀河（M31）」があります！"
      ],
      highlight: "250万光年先の隣人「アンドロメダ銀河（M31）」を抱く、秋の王女の星座。",
      myth: "母カシオペヤの自慢のせいで海の怪物の生贄にされ岩に鎖でつながれた王女アンドロメダ。通りかかった勇者ペルセウスに救われました。",
      dsoText: "M31（アンドロメダ銀河）は双眼鏡なら郊外でも細長い雲のようにくっきり見え、感動必至の定番天体です。",
      center: { ra: 1.1, dec: 37.5 },
      stars: [
        ["alpheratz", 0.140, 29.091, 2.07, "B", "アルフェラッツ", "α And", 97],
        ["mirach",    1.162, 35.621, 2.07, "M", "ミラク", "β And", 197],
        ["almach",    2.065, 42.330, 2.10, "K", "アルマク", "γ And", 355],
        ["deltaAnd",  0.655, 30.861, 3.27, "K", "δ星", "δ And", 105],
        ["muAnd",     0.946, 38.499, 3.86, "A", "μ星（M31への目印）", "μ And", 130],
        ["nuAnd",     0.830, 41.079, 4.53, "B", "ν星（M31すぐ隣）", "ν And", 620]
      ],
      lines: [
        ["alpheratz","deltaAnd"],["deltaAnd","mirach"],["mirach","almach"],
        ["mirach","muAnd"],["muAnd","nuAnd"]
      ]
    },
    {
      id: "per",
      nameJa: "ペルセウス座",
      nameEn: "Perseus",
      abbr: "Per",
      season: "autumn",
      seasonLabel: "晩秋〜冬の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [10,11,12,1,2],
      bestMonthsText: "10月〜2月（最盛期：12月）",
      transitPeak: "12月下旬 21時頃（真上！）",
      directionSummary: "北東〜天頂付近（カシオペヤ座とアンドロメダ座の東隣）",
      altitudeGuide: "12月21時は真上付近を通過。「大」の字のような星並びと、明るさが変わる悪魔の星アルゴルが見どころ。",
      howToFind: [
        "カシオペヤ座のW字の東側（下または右）、またはアンドロメダ座の3つ並びをさらに東へ延ばします。",
        "2等星「ミルファク」を中心に、緩やかな弓なりに星が並ぶ姿と、少し南に輝く「アルゴル」が見つかります。",
        "カシオペヤ座とペルセウス座のちょうど中間には、双眼鏡で息を呑むほど美しい「二重星団」があります。"
      ],
      highlight: "三大流星群「ペルセウス座流星群（8月）」と変光星アルゴル・二重星団の勇者星座。",
      myth: "メドゥーサの首を討ち取り、海の怪物からアンドロメダ姫を救ったギリシャ神話の英雄ペルセウス。",
      dsoText: "β星アルゴルは約2.87日ごとに明るさが2.1等から3.4等へと急降下する食変光星。二重星団（NGC869/884）も必見です。",
      center: { ra: 3.4, dec: 45.0 },
      stars: [
        ["mirfak",  3.405, 49.861, 1.79, "F", "ミルファク", "α Per", 510],
        ["algol",   3.136, 40.956, 2.12, "B", "アルゴル（悪魔の星）", "β Per", 90],
        ["atik",    3.902, 31.884, 2.85, "B", "ζ星", "ζ Per", 750],
        ["epsPer",  3.964, 40.010, 2.90, "B", "ε星", "ε Per", 640],
        ["gamPer",  3.080, 53.506, 2.91, "G", "γ星", "γ Per", 243],
        ["delPer",  3.715, 47.788, 3.01, "B", "δ星", "δ Per", 520],
        ["rhoPer",  3.086, 38.840, 3.39, "M", "ゴルゴネア・テルティア", "ρ Per", 308],
        ["etaPer",  2.845, 55.896, 3.77, "K", "ミラム", "η Per", 880]
      ],
      lines: [
        ["etaPer","gamPer"],["gamPer","mirfak"],["mirfak","delPer"],["delPer","epsPer"],["epsPer","atik"],
        ["mirfak","algol"],["algol","rhoPer"]
      ]
    },
    {
      id: "psa",
      nameJa: "みなみのうお座",
      nameEn: "Piscis Austrinus",
      abbr: "PsA",
      season: "autumn",
      seasonLabel: "秋の星座",
      zodiac: false,
      difficulty: 1,
      bestMonths: [9,10,11],
      bestMonthsText: "9月〜11月（最盛期：10月）",
      transitPeak: "10月中旬 21時頃",
      directionSummary: "南の低い空",
      altitudeGuide: "フォーマルハウトの南中高度は約24°（こぶし2.5個分）。秋の南の低空にぽつんと1つだけ明るく輝きます。",
      howToFind: [
        "秋の四辺形（ペガスス座）の西辺（マルカブとシェアト）を南へまっすぐ約3倍延ばします。",
        "南の低い空に、周囲に明るい星が全くない中で凛と白く輝く1.16等星が「フォーマルハウト（南の一つ星）」です。",
        "秋の星座の中で唯一の1等星なので、南が開けていれば都会でも見つけられます。"
      ],
      highlight: "秋の星座唯一の1等星「フォーマルハウト（南の一つ星）」が静かに輝く星座。",
      myth: "みずがめ座の瓶から注がれる水を口で受け止める巨大な魚。美の女神アフロディーテが怪物テュポンから逃れるため化けた姿とも伝えられます。",
      dsoText: "フォーマルハウトは地球からわずか25光年。周囲に太陽系のカイパーベルトのような壮大な塵のリングを持つことで有名です。",
      center: { ra: 22.6, dec: -30.5 },
      stars: [
        ["fomalhaut", 22.961, -29.622, 1.16, "A", "フォーマルハウト（南の一つ星）", "α PsA", 25],
        ["epsPsA",    22.674, -27.044, 4.18, "B", "ε星", "ε PsA", 740],
        ["delPsA",    22.932, -32.540, 4.20, "G", "δ星", "δ PsA", 170],
        ["betPsA",    22.525, -32.346, 4.29, "A", "β星", "β PsA", 143],
        ["iotaPsA",   21.749, -33.026, 4.35, "A", "ι星", "ι PsA", 204]
      ],
      lines: [
        ["fomalhaut","epsPsA"],["epsPsA","iotaPsA"],["iotaPsA","betPsA"],["betPsA","delPsA"],["delPsA","fomalhaut"]
      ]
    },
    {
      id: "ari",
      nameJa: "おひつじ座",
      nameEn: "Aries",
      abbr: "Ari",
      season: "autumn",
      seasonLabel: "秋の星座",
      zodiac: true,
      difficulty: 2,
      bestMonths: [10,11,12,1],
      bestMonthsText: "10月〜1月（最盛期：12月）",
      transitPeak: "12月上旬 21時頃",
      directionSummary: "南の高い空（アンドロメダ座とすばるの間）",
      altitudeGuide: "南中時は高度約77°。2等星ハマルと3等星シェラタンが斜めに並ぶ小さな「くの字」が目印。",
      howToFind: [
        "アンドロメダ座とおうし座の「すばる（M45）」の中間の高い空を探します。",
        "2.0等星ハマル・2.6等星シェラタン・3.9等星メサルティムの3星が、わずかに折れ曲がった小さな弧を描いて並んでいます。",
        "小さな星座ですが、2等星ハマルは都会でも視認しやすい明るさです。"
      ],
      highlight: "黄金の毛皮を持つ羊。2等星ハマルと3等星シェラタンの小さな弧が目印の黄道第1星座。",
      myth: "継母に命を狙われた兄妹プリクソスとヘレを背に乗せて空を飛んで救った、黄金の毛皮を持つ翼ある牡羊。",
      dsoText: "約2000年前にはこの星座に春分点があったため、現在も占星術や天文学の春分点記号に牡羊座のマーク♈が使われます。",
      center: { ra: 2.35, dec: 22.0 },
      stars: [
        ["hamal",     2.120, 23.462, 2.01, "K", "ハマル", "α Ari", 66],
        ["sheratan",  1.911, 20.808, 2.64, "A", "シェラタン", "β Ari", 59],
        ["mesarthim", 1.892, 19.294, 3.88, "A", "メサルティム", "γ Ari", 164],
        ["botein",    3.194, 19.727, 4.35, "K", "ボテイン", "δ Ari", 170],
        ["c41Ari",    2.833, 27.260, 3.61, "B", "41番星", "41 Ari", 166]
      ],
      lines: [
        ["mesarthim","sheratan"],["sheratan","hamal"],["hamal","c41Ari"],["c41Ari","botein"]
      ]
    },
    {
      id: "psc",
      nameJa: "うお座",
      nameEn: "Pisces",
      abbr: "Psc",
      season: "autumn",
      seasonLabel: "秋の星座",
      zodiac: true,
      difficulty: 3,
      bestMonths: [9,10,11,12],
      bestMonthsText: "9月〜12月（最盛期：11月）",
      transitPeak: "11月中旬 21時頃",
      directionSummary: "南の高い空（秋の四辺形のすぐ下と左をL字に囲む）",
      altitudeGuide: "4等星中心の繊細な星座。秋の四辺形のすぐ南に並ぶ小さな輪（西の魚）が目印です。",
      howToFind: [
        "まず秋の四辺形（ペガスス座）を見つけます。",
        "四辺形のすぐ下（南）に、4等星が小さな五角形〜輪っかのように並んでいるのが「西の魚（サークレット）」です。",
        "そこから東へ紐のように星をたどり、結び目の星「アルレシャ（α星）」で折り返してアンドロメダ座の下へ向かう大きなV字がうお座です。"
      ],
      highlight: "現在の春分点がある黄道星座。秋の四辺形の下をV字に囲む2匹の魚の物語。",
      myth: "美の女神アフロディーテと子エロスが怪物テュポンから逃げる際、はぐれないよう互いの尾を紐で結んで魚に変身した姿です。",
      dsoText: "うお座の西の魚付近に現在の「春分点（赤経0時・赤緯0°）」があります。",
      center: { ra: 0.4, dec: 12.0 },
      stars: [
        ["alpherg",  1.524, 15.346, 3.62, "G", "アルフェルグ", "η Psc", 350],
        ["alrescha", 2.034,  2.764, 3.82, "A", "アルレシャ（結び目）", "α Psc", 150],
        ["fumalsam",23.063,  3.820, 4.53, "B", "フム・アル・サマカ", "β Psc", 410],
        ["gamPsc",  23.286,  3.282, 3.70, "G", "γ星（西の魚）", "γ Psc", 138],
        ["iotPsc",  23.666,  5.626, 4.13, "F", "ι星（西の魚）", "ι Psc", 45],
        ["omePsc",  23.988,  6.863, 4.03, "F", "ω星", "ω Psc", 104],
        ["epsPsc",   1.048,  7.890, 4.27, "K", "ε星", "ε Psc", 182],
        ["tauPsc",   1.193, 30.089, 4.51, "K", "τ星（北の魚）", "τ Psc", 169]
      ],
      lines: [
        ["fumalsam","gamPsc"],["gamPsc","iotPsc"],["iotPsc","omePsc"],
        ["omePsc","epsPsc"],["epsPsc","alrescha"],["alrescha","alpherg"],["alpherg","tauPsc"]
      ]
    },
    {
      id: "aqr",
      nameJa: "みずがめ座",
      nameEn: "Aquarius",
      abbr: "Aqr",
      season: "autumn",
      seasonLabel: "秋の星座",
      zodiac: true,
      difficulty: 3,
      bestMonths: [9,10,11],
      bestMonthsText: "9月〜11月（最盛期：10月）",
      transitPeak: "10月中旬 21時頃",
      directionSummary: "南の中空（秋の四辺形とフォーマルハウトの間）",
      altitudeGuide: "南中高度は約50°。3〜4等星が中心ですが、中央の小さなY字（三ツ矢サイダー型）の水瓶が目印です。",
      howToFind: [
        "秋の四辺形（ペガスス座）と、南の低空のフォーマルハウトの間を見ます。",
        "ペガスス座の鼻先（エニフ）の少し南東に、4つの星が小さな「Y」の字（三ツ矢型）に集まっている場所が水瓶の口です。",
        "そこから南のフォーマルハウトへ向かって、水が流れるように星々が連なっています。"
      ],
      highlight: "小さなY字（三ツ矢型）の水瓶からフォーマルハウトへ星の水が注ぐ黄道星座。",
      myth: "神々の給仕役として天上に招かれた美少年ガニュメデスが、神酒ネクターの入った水瓶を傾ける姿です。",
      dsoText: "球状星団M2や、望遠鏡で土星のように見える「土星状星雲（NGC7009）」、5月のみずがめ座η流星群の放射点があります。",
      center: { ra: 22.3, dec: -8.0 },
      stars: [
        ["sadalsuud",  21.526,  -5.571, 2.90, "G", "サダルスウド", "β Aqr", 540],
        ["sadalmelik", 22.096,  -0.320, 2.95, "G", "サダルメリク", "α Aqr", 520],
        ["skat",       22.911, -15.821, 3.27, "A", "スカト", "δ Aqr", 160],
        ["sadachbia",  22.361,  -1.387, 3.86, "A", "サダクビア（三ツ矢）", "γ Aqr", 164],
        ["zetaAqr",    22.481,  -0.020, 3.65, "F", "ζ星（三ツ矢中心）", "ζ Aqr", 92],
        ["etaAqr",     22.589,  -0.117, 4.04, "B", "η星（三ツ矢）", "η Aqr", 168],
        ["piAqr",      22.422,   1.377, 4.57, "B", "π星（三ツ矢）", "π Aqr", 780],
        ["albali",     20.794,  -9.496, 3.77, "A", "アルバリ", "ε Aqr", 208]
      ],
      lines: [
        ["albali","sadalsuud"],["sadalsuud","sadalmelik"],["sadalmelik","sadachbia"],
        ["sadachbia","zetaAqr"],["zetaAqr","etaAqr"],["zetaAqr","piAqr"],["etaAqr","skat"]
      ]
    },
    {
      id: "cap",
      nameJa: "やぎ座",
      nameEn: "Capricornus",
      abbr: "Cap",
      season: "autumn",
      seasonLabel: "初秋〜秋の星座",
      zodiac: true,
      difficulty: 2,
      bestMonths: [8,9,10,11],
      bestMonthsText: "8月〜11月（最盛期：9月）",
      transitPeak: "9月下旬 21時頃",
      directionSummary: "南の中低空（夏の大三角アルタイルの右下・南）",
      altitudeGuide: "南中高度は約38°。3等星主体の横に広い「逆三角形（笑顔の口のようなボート型）」が意外とまとまって見えます。",
      howToFind: [
        "夏の大三角のアルタイル（わし座）から真南（下）へこぶし約2.5個分ほど視線を下ろします。",
        "右端の星（アルゲディ＆ダビフ）と左端のデネブ・アルゲディを結んだ、横に広い逆三角形（船型）がやぎ座です。",
        "明るい星はありませんが、秋の南空で形が整っているため暗い夜には一目でわかります。"
      ],
      highlight: "アルタイルの真南に浮かぶ優美な逆三角形。上半身が山羊、下半身が魚の不思議な星座。",
      myth: "怪物テュポンに驚いてナイル川に飛び込んだ牧神パーンが、焦って上半身は山羊・下半身は魚のまま変身してしまったユーモラスな姿とされます。",
      dsoText: "右上の角の星α星アルゲディは、視力の良い人なら肉眼でも2つに分かれて見える見かけの二重星です。",
      center: { ra: 21.0, dec: -18.5 },
      stars: [
        ["denebAlgedi", 21.784, -16.127, 2.85, "A", "デネブ・アルゲディ", "δ Cap", 39],
        ["dabih",       20.350, -14.781, 3.05, "F", "ダビフ", "β Cap", 328],
        ["nashira",     21.668, -16.662, 3.69, "A", "ナシラ", "γ Cap", 157],
        ["algedi",      20.301, -12.545, 3.57, "G", "アルゲディ", "α Cap", 106],
        ["psiCap",      20.768, -25.271, 4.13, "F", "ψ星", "ψ Cap", 48],
        ["omegaCap",    20.864, -26.919, 4.12, "M", "ω星", "ω Cap", 630],
        ["zetaCap",     21.444, -22.411, 3.77, "G", "ζ星", "ζ Cap", 386],
        ["thetaCap",    21.099, -17.233, 4.08, "A", "θ星", "θ Cap", 162]
      ],
      lines: [
        ["algedi","dabih"],["dabih","thetaCap"],["thetaCap","nashira"],["nashira","denebAlgedi"],
        ["dabih","psiCap"],["psiCap","omegaCap"],["omegaCap","zetaCap"],["zetaCap","denebAlgedi"]
      ]
    },

    /* ===================== 追加の人気星座（充実の32+構成へ） ===================== */
    {
      id: "cet",
      nameJa: "くじら座",
      nameEn: "Cetus",
      abbr: "Cet",
      season: "autumn",
      seasonLabel: "秋の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [10,11,12,1],
      bestMonthsText: "10月〜1月（最盛期：11月〜12月）",
      transitPeak: "11月下旬 21時頃",
      directionSummary: "南のやや低い空（おひつじ座・うお座の下）",
      altitudeGuide: "尻尾の2等星ディフダは秋の南の空でフォーマルハウトの左にぽつんと輝く好目標です。",
      howToFind: [
        "秋の1等星フォーマルハウトの左（東）へこぶし約3個分ほど行くと、2.0等星「ディフダ（デネブ・カイトス）」が見つかります。",
        "さらにおひつじ座とおうし座の下方に、五角形の頭（メンカル）と大きな胴体が広がっています。",
        "首のあたりにある「ミラ（不思議な星）」は332日周期で2等星から10等星まで劇的に明るさが変化する有名な変光星です。"
      ],
      highlight: "明るさが劇的に変わる不思議な星「ミラ」と2等星ディフダを擁する、全天第4位の大型星座。",
      myth: "アンドロメダ王女を襲おうとした海の怪物ティアマト（クジラ）が、ペルセウスが掲げたメドゥーサの首を見て石にされた姿です。",
      dsoText: "o星「ミラ」は極大期には肉眼ではっきり見えるのに、数ヶ月後には肉眼から完全に姿を消します。",
      center: { ra: 1.7, dec: -7.0 },
      stars: [
        ["diphda",  0.726, -17.987, 2.04, "K", "ディフダ（尾）", "β Cet", 96],
        ["menkar",  3.038,   4.090, 2.54, "M", "メンカル（頭）", "α Cet", 249],
        ["batenK",  1.858, -10.335, 3.73, "K", "バテン・カイトス", "ζ Cet", 235],
        ["kaffal",  2.722,   3.237, 3.47, "A", "カファルジドマ", "γ Cet", 80],
        ["mira",    2.322,  -2.978, 3.50, "M", "ミラ（変光星）", "ο Cet", 300],
        ["etaCet",  1.143, -10.182, 3.46, "K", "η星", "η Cet", 124],
        ["tauCet",  1.735, -15.937, 3.49, "G", "くじら座τ星", "τ Cet", 11.9],
        ["thetaCet",1.400,  -8.183, 3.60, "K", "θ星", "θ Cet", 115]
      ],
      lines: [
        ["menkar","kaffal"],["kaffal","mira"],["mira","batenK"],
        ["batenK","thetaCet"],["thetaCet","etaCet"],["etaCet","diphda"],
        ["diphda","tauCet"],["tauCet","batenK"]
      ]
    },
    {
      id: "eri",
      nameJa: "エリダヌス座",
      nameEn: "Eridanus",
      abbr: "Eri",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: false,
      difficulty: 3,
      bestMonths: [11,12,1,2],
      bestMonthsText: "11月〜2月（最盛期：12月〜1月）",
      transitPeak: "12月下旬 21時頃",
      directionSummary: "南の空（オリオン座リゲルのすぐ西から南へ蛇行する大河）",
      altitudeGuide: "リゲルの隣にあるクルサ（β星）を源流として、うねりながら南の地平線の下まで続く大河です。",
      howToFind: [
        "オリオン座の足元の明るい1等星「リゲル」を探します。",
        "リゲルのすぐ北西（右上）に輝く2.8等星「クルサ」がエリダヌス川の源流です。",
        "そこから西（右）へくじら座のそばまで流れて大きくUターンし、さらに南の地平線へと下っていきます。"
      ],
      highlight: "オリオン座リゲルの足元から南天はるかまで流れる、天の巨大な大河。",
      myth: "太陽の戦車を暴走させた少年パエトンが雷に打たれて落ちた神話の大河エリダヌス川を表します。",
      dsoText: "最南端の1等星アケルナルは赤緯−57°のため東京からは見えませんが、石垣島・波照間島など日本の最南端の島々からは地平線上に姿を見せます。",
      center: { ra: 3.8, dec: -15.0 },
      stars: [
        ["cursa",    5.131,  -5.086, 2.78, "A", "クルサ（源流）", "β Eri", 89],
        ["zaurak",   3.967, -13.509, 2.97, "M", "ザウラク", "γ Eri", 203],
        ["rana",     3.721,  -9.763, 3.52, "K", "ラナ", "δ Eri", 29],
        ["epsEri",   3.549,  -9.458, 3.72, "K", "エリダヌス座ε星", "ε Eri", 10.5],
        ["acamar",   2.971, -40.305, 2.88, "A", "アカマル", "θ Eri", 163],
        ["beid",     4.200,  -6.838, 4.04, "F", "ベイド", "ο1 Eri", 122],
        ["etaEri",   2.940,  -8.898, 3.89, "K", "アザ", "η Eri", 133],
        ["tau4Eri",  3.326, -21.758, 3.70, "M", "τ4星", "τ4 Eri", 300]
      ],
      lines: [
        ["cursa","beid"],["beid","zaurak"],["zaurak","rana"],["rana","epsEri"],
        ["epsEri","etaEri"],["etaEri","tau4Eri"],["tau4Eri","acamar"]
      ]
    },
    {
      id: "tri",
      nameJa: "さんかく座",
      nameEn: "Triangulum",
      abbr: "Tri",
      season: "autumn",
      seasonLabel: "秋の星座",
      zodiac: false,
      difficulty: 2,
      bestMonths: [10,11,12,1],
      bestMonthsText: "10月〜1月",
      transitPeak: "12月上旬 21時頃",
      directionSummary: "南〜天頂の高い空（アンドロメダ座とおひつじ座の間）",
      altitudeGuide: "アンドロメダ座ミラクとアルマクのすぐ南に、細長い二等辺三角形がくっきり並んでいます。",
      howToFind: [
        "アンドロメダ座の2等星ミラクとおひつじ座のハマルの間を見上げます。",
        "3〜4等星3つが作る鋭い二等辺三角形がさんかく座です。",
        "すぐ北西にはアンドロメダ銀河に次ぐ近傍の大渦巻銀河「さんかく座銀河（M33）」があります。"
      ],
      highlight: "秋の天頂にくっきり描かれる鋭い二等辺三角形。近傍の大渦巻銀河M33のふるさと。",
      myth: "ナイル川の肥沃な三角州（デルタ）、あるいはギリシャ文字の「Δ（デルタ）」にちなむ古代からの星座です。",
      dsoText: "M33（さんかく座銀河）は地球から約280万光年。アンドロメダ銀河・天の川銀河とともに局部銀河群の3大銀河を構成します。",
      center: { ra: 2.1, dec: 32.0 },
      stars: [
        ["betTri",   2.159, 34.987, 3.00, "A", "β星", "β Tri", 127],
        ["mothallah",1.885, 29.579, 3.42, "F", "モタラー", "α Tri", 63],
        ["gamTri",   2.289, 33.847, 4.03, "A", "γ星", "γ Tri", 112]
      ],
      lines: [
        ["mothallah","betTri"],["betTri","gamTri"],["gamTri","mothallah"]
      ]
    },
    {
      id: "mon",
      nameJa: "いっかくじゅう座",
      nameEn: "Monoceros",
      abbr: "Mon",
      season: "winter",
      seasonLabel: "冬の星座",
      zodiac: false,
      difficulty: 3,
      bestMonths: [12,1,2,3],
      bestMonthsText: "12月〜3月",
      transitPeak: "2月中旬 21時頃",
      directionSummary: "南の空（冬の大三角のど真ん中！）",
      altitudeGuide: "4等星ばかりで肉眼では控えめですが、冬の大三角のちょうど中央を冬の天の川とともに横切っています。",
      howToFind: [
        "オリオン座ベテルギウス、おおいぬ座シリウス、こいぬ座プロキオンで作る「冬の大三角」を探します。",
        "その三角形のちょうど内側に広がっているのが、幻想的なユニコーンの星座「いっかくじゅう座」です。",
        "天の川の中にあるため、双眼鏡で流すと散開星団が次々飛び込んできます。"
      ],
      highlight: "冬の大三角の内側を満たすユニコーンの星座。バラ星雲など天体写真の聖地。",
      myth: "17世紀のオランダの天文学者プランシウスが、冬の大三角の空白を埋めるように設けた一角獣の星座です。",
      dsoText: "美しい真っ赤な「バラ星雲（NGC2237）」やクリスマスツリー星団、双眼鏡で楽しめる散開星団M50などがあります。",
      center: { ra: 6.9, dec: -3.0 },
      stars: [
        ["betMon",  6.480, -7.033, 3.76, "B", "β星（美しい三重星）", "β Mon", 690],
        ["alpMon",  7.687, -9.551, 3.94, "K", "α星", "α Mon", 148],
        ["gamMon",  6.247, -6.275, 3.99, "K", "γ星", "γ Mon", 640],
        ["delMon",  7.198, -0.492, 4.15, "A", "δ星", "δ Mon", 375],
        ["epsMon",  6.396,  4.593, 4.39, "A", "ε星", "ε Mon", 122],
        ["zetMon",  8.143, -2.984, 4.36, "G", "ζ星", "ζ Mon", 1050]
      ],
      lines: [
        ["epsMon","delMon"],["delMon","zetMon"],["zetMon","alpMon"],
        ["alpMon","betMon"],["betMon","gamMon"],["gamMon","epsMon"]
      ]
    },
    {
      id: "com",
      nameJa: "かみのけ座",
      nameEn: "Coma Berenices",
      abbr: "Com",
      season: "spring",
      seasonLabel: "春の星座",
      zodiac: false,
      difficulty: 3,
      bestMonths: [4,5,6],
      bestMonthsText: "4月〜6月",
      transitPeak: "5月中旬 21時頃",
      directionSummary: "南〜天頂の高い空（しし座デネボラとうしかい座の間）",
      altitudeGuide: "暗い空では、4〜5等星がふんわり集まって本当に「さらさらした美しい髪」のように見えます。",
      howToFind: [
        "しし座の尻尾の星デネボラと、うしかい座のアークトゥルスの中間を探します。",
        "肉眼でも郊外の空なら、淡い星が柔らかく集まった星団（Mel111＝かみのけ座星団）がぼんやり光っているのが見えます。",
        "双眼鏡を向けると、視界いっぱいに繊細な星々が広がる絶景です。"
      ],
      highlight: "双眼鏡で息を呑む美しさ！王妃ベレニケの美しい金髪が輝く星団の星座。",
      myth: "夫の無事の帰還を祈って自らの美しい髪を女神に捧げた古代エジプトの王妃ベレニケ2世の実話に由来します。",
      dsoText: "私たちの天の川銀河の「銀河北極」がこの星座にあり、宇宙の遠くの銀河（黒眼銀河M64など）が数多く見通せます。",
      center: { ra: 12.7, dec: 24.0 },
      stars: [
        ["betCom",  13.198, 27.878, 4.26, "G", "β星", "β Com", 30],
        ["diadem",  13.167, 17.529, 4.32, "F", "ディアデム", "α Com", 58],
        ["gamCom",  12.449, 28.268, 4.35, "K", "γ星（星団の入口）", "γ Com", 167]
      ],
      lines: [
        ["gamCom","betCom"],["betCom","diadem"]
      ]
    },
    {
      id: "ser",
      nameJa: "へび座（頭部）",
      nameEn: "Serpens Caput",
      abbr: "Ser",
      season: "summer",
      seasonLabel: "初夏〜夏の星座",
      zodiac: false,
      difficulty: 3,
      bestMonths: [5,6,7,8],
      bestMonthsText: "5月〜8月",
      transitPeak: "7月上旬 21時頃",
      directionSummary: "南の中空（かんむり座のすぐ下、へびつかい座の右側）",
      altitudeGuide: "かんむり座のすぐ下に小さなX字の「へびの頭」があり、そこから南へ細く垂れ下がります。",
      howToFind: [
        "まず春〜初夏の「かんむり座」のU字型を見つけます。",
        "かんむり座のすぐ真下に、3〜4等星が小さなX字を描く「へびの頭」が見つかります。",
        "全天88星座の中で唯一、へびつかい座を挟んで「頭部」と「尾部」の2つに分断されている珍しい星座です。"
      ],
      highlight: "全天唯一、頭と尾の2つに分かれた星座。かんむり座の真下に光るX字の頭。",
      myth: "名医アスクレピオス（へびつかい座）が両手で掴んでいる大蛇。薬草の秘密を人間に教えた知恵の象徴です。",
      dsoText: "球状星団M5は北天でM13に匹敵する美しさを誇り、尾部にはハッブル宇宙望遠鏡で有名な「創造の柱（わし星雲M16）」があります。",
      center: { ra: 15.7, dec: 10.0 },
      stars: [
        ["unukalhai", 15.738,  6.426, 2.63, "K", "ウヌクアルハイ", "α Ser", 74],
        ["betSer",    15.769, 15.422, 3.65, "A", "β星（頭）", "β Ser", 155],
        ["gamSer",    15.941, 15.662, 3.85, "F", "γ星（頭）", "γ Ser", 37],
        ["kapSer",    15.812, 18.142, 4.09, "M", "κ星（頭）", "κ Ser", 380],
        ["delSer",    15.581, 10.539, 3.80, "F", "δ星", "δ Ser", 210],
        ["epsSer",    15.847,  4.478, 3.71, "A", "ε星", "ε Ser", 70],
        ["muSer",     15.827, -3.430, 3.54, "A", "μ星", "μ Ser", 156]
      ],
      lines: [
        ["kapSer","gamSer"],["gamSer","betSer"],["betSer","kapSer"],
        ["betSer","delSer"],["delSer","unukalhai"],["unukalhai","epsSer"],["epsSer","muSer"]
      ]
    },
    {
      id: "col",
      nameJa: "はと座",
      nameEn: "Columba",
      abbr: "Col",
      season: "winter",
      seasonLabel: "冬の南低空",
      zodiac: false,
      difficulty: 3,
      bestMonths: [12,1,2],
      bestMonthsText: "12月〜2月",
      transitPeak: "1月下旬 21時頃",
      directionSummary: "南の低い空（うさぎ座のさらに下・おおいぬ座の右）",
      altitudeGuide: "南中高度は約20°。オリオン座→うさぎ座→はと座と南へ一直線に下がった低空にあります。",
      howToFind: [
        "冬の南の空で、オリオン座の下のうさぎ座を見つけます。",
        "うさぎ座のさらに真下（南）、おおいぬ座シリウスの右下に輝く2.6等星ファクト（α星）と3.1等星ワズン（β星）がはと座です。",
        "羽を広げて飛ぶ鳩の姿を描いています。"
      ],
      highlight: "冬の南低空を羽ばたく平和の鳩。シリウスとカノープスの通り道。",
      myth: "旧約聖書の「ノアの方舟」から陸地を探すために放たれ、オリーブの枝をくわえて戻ってきた鳩とされます。",
      dsoText: "冬の空気の澄んだ夜、東京湾や太平洋の海岸からカノープスを探す際の中間目印になります。",
      center: { ra: 5.8, dec: -35.0 },
      stars: [
        ["phact",  5.661, -34.074, 2.65, "B", "ファクト", "α Col", 261],
        ["wazn",   5.849, -35.768, 3.12, "K", "ワズン", "β Col", 87],
        ["epsCol", 5.520, -35.470, 3.86, "K", "ε星", "ε Col", 263],
        ["delCol", 6.369, -33.436, 3.85, "G", "δ星", "δ Col", 234],
        ["gamCol", 5.959, -35.283, 4.36, "B", "γ星", "γ Col", 870]
      ],
      lines: [
        ["epsCol","phact"],["phact","wazn"],["wazn","delCol"],["wazn","gamCol"]
      ]
    },
    {
      id: "cru",
      nameJa: "みなみじゅうじ座（沖縄・石垣島）",
      nameEn: "Crux",
      abbr: "Cru",
      season: "spring",
      seasonLabel: "南国限定・春",
      zodiac: false,
      difficulty: 3,
      bestMonths: [3,4,5,6],
      bestMonthsText: "3月〜6月（沖縄・石垣島など南西諸島限定）",
      transitPeak: "5月上旬 21時頃（石垣島で真南の水平線上）",
      directionSummary: "沖縄・石垣島など北緯27°以南の真南の水平線すれすれ",
      altitudeGuide: "本州（東京など）からは地平線下で見えませんが、現在地を「那覇」や「石垣島」に切り替えると5月夜の真南に昇る姿を確認できます！",
      howToFind: [
        "日本で見るには沖縄本島南部〜宮古島・石垣島・波照間島（北緯24°付近）へ行く必要があります。",
        "4月〜6月の夜（5月なら21時頃）、真南の水平線が完全に見渡せる海岸へ出ます。",
        "水平線のすぐ上に4つの明るい星がくっきりした十字架（南十字星）を描く姿は一生の思い出になります。"
      ],
      highlight: "日本最南端・沖縄〜石垣島から見られる憧れの「南十字星」。",
      myth: "大航海時代の船乗りたちが南極点を知るためのコンパスとして頼りにした、全天88星座で最小ながら最も有名な南天の星座です。",
      dsoText: "ライブ星空マップの地点を「石垣島」に変えて5月15日21:00に設定すると、南の低空に浮かぶ南十字星をシミュレートできます！",
      center: { ra: 12.45, dec: -60.0 },
      stars: [
        ["acrux",   12.443, -63.099, 0.77, "B", "アクルックス", "α Cru", 320],
        ["mimosa",  12.795, -59.689, 1.25, "B", "ミモザ（ベクルックス）", "β Cru", 280],
        ["gacrux",  12.519, -57.113, 1.59, "M", "ガクルックス", "γ Cru", 89],
        ["imai",    12.252, -58.749, 2.79, "B", "イマイ", "δ Cru", 345]
      ],
      lines: [
        ["acrux","gacrux"],["mimosa","imai"]
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     Additional Bright Field Stars (Real J2000 Hipparcos stars for realistic sky)
     Format: [raHours, decDeg, mag, spec, nameJa (optional)]
     ------------------------------------------------------------------------ */
  const FIELD_STARS = [
    // Northern & Circumpolar filler stars
    [13.42, 54.99, 3.99, "A", "アルコル"],
    [9.55, 51.68, 3.17, "F", "θ UMa"],
    [10.37, 41.50, 3.05, "A", "μ UMa"],
    [11.31, 31.53, 3.78, "G", "ξ UMa"],
    [9.01, 47.15, 3.59, "A", "κ UMa"],
    [12.77, 69.80, 3.85, "A", ""],
    [14.90, 65.80, 4.10, "K", ""],
    [16.05, 58.56, 4.01, "F", ""],
    [18.35, 72.73, 3.57, "F", "χ Dra"],
    [19.80, 70.27, 3.84, "K", "ε Dra"],
    [20.75, 61.84, 3.43, "K", "η Cep"],
    [21.71, 61.12, 4.08, "M", "ガーネットスター"],
    [23.13, 67.60, 4.20, "B", ""],
    [0.65, 53.90, 3.66, "B", "ζ Cas"],
    [1.14, 55.15, 4.06, "F", ""],
    [2.48, 67.40, 4.46, "A", "ι Cas"],
    [3.49, 59.94, 4.21, "F", ""],
    [4.90, 66.34, 4.03, "B", "α Cam"],
    [5.05, 60.44, 4.03, "G", "β Cam"],
    [6.55, 58.42, 4.25, "A", ""],
    [9.35, 34.39, 3.14, "M", "α Lyn"],
    [8.38, 43.19, 4.25, "K", ""],
    [7.22, 48.00, 4.15, "K", ""],
    // Winter sky filler stars
    [5.86, 39.15, 3.72, "K", "ν Aur"],
    [5.11, 41.23, 3.18, "B", "η Aur"],
    [4.95, 43.82, 3.75, "K", "ζ Aur"],
    [3.82, 24.05, 3.62, "B", "アトラス（すばる）"],
    [3.75, 24.11, 3.70, "B", "エレクトラ（すばる）"],
    [3.76, 24.37, 3.87, "B", "マイア（すばる）"],
    [3.77, 23.95, 4.18, "B", "メローペ（すばる）"],
    [4.48, 15.87, 3.40, "A", "θ2 Tau"],
    [4.85, 6.96, 3.19, "F", "π3 Ori"],
    [4.88, 5.60, 3.69, "B", "π4 Ori"],
    [4.90, 2.44, 3.72, "B", "π5 Ori"],
    [5.41, -2.40, 3.35, "B", "η Ori"],
    [5.65, -2.60, 3.77, "O", "σ Ori"],
    [6.13, 14.77, 4.15, "M", "ν Ori"],
    [6.76, 12.90, 3.36, "A", "ξ Gem"],
    [6.88, 33.96, 3.60, "A", "θ Gem"],
    [7.43, 27.80, 3.79, "K", "ι Gem"],
    [7.74, 24.40, 3.57, "G", "κ Gem"],
    [8.07, -24.30, 2.81, "F", "ρ Pup"],
    [7.82, -24.86, 3.34, "G", "ξ Pup"],
    [8.06, -40.00, 2.21, "O", "ナオス"],
    [7.29, -37.10, 2.71, "K", "π Pup"],
    [7.49, -43.30, 3.25, "K", "σ Pup"],
    [6.63, -43.20, 3.17, "B", "ν Pup"],
    [6.90, -24.18, 3.02, "B", "ο2 CMa"],
    [6.34, -19.20, 4.10, "A", ""],
    // Spring sky filler stars
    [9.46, 22.90, 4.30, "K", "λ Leo"],
    [10.46, 9.30, 3.85, "F", "ρ Leo"],
    [11.40, 10.53, 3.94, "F", "ι Leo"],
    [9.68, 9.89, 3.52, "F", "ο Leo"],
    [10.05, -0.37, 4.49, "A", "α Sex"],
    [10.99, -18.30, 4.08, "K", "α Crt"],
    [11.32, -14.78, 3.56, "K", "δ Crt"],
    [11.19, -22.83, 4.48, "A", "β Crt"],
    [14.11, -10.27, 4.16, "K", "κ Vir"],
    [14.77, -5.66, 3.88, "F", "μ Vir"],
    [13.83, 18.40, 4.10, "G", "τ Boo"],
    [14.68, 13.73, 3.72, "A", "ζ Boo"],
    [14.27, 46.09, 4.18, "A", "λ Boo"],
    [15.42, 37.38, 4.31, "F", "μ Boo"],
    [13.66, 37.00, 4.30, "K", ""],
    // Summer sky filler stars
    [16.35, -25.59, 2.89, "B", "σ Sco"],
    [16.86, -38.05, 3.00, "B", "μ1 Sco"],
    [17.20, -43.24, 3.32, "F", "η Sco"],
    [17.79, -40.13, 3.03, "F", "ι1 Sco"],
    [17.83, -37.04, 3.21, "K", "G Sco"],
    [16.95, -9.38, 3.20, "K", "κ Oph"],
    [17.96, 2.93, 3.75, "K", "ν Oph"],
    [17.94, 2.70, 3.90, "A", "γ Oph"],
    [18.09, 9.56, 3.73, "A", "72 Oph"],
    [18.36, -2.90, 3.26, "K", "η Ser"],
    [18.94, 4.20, 4.03, "A", "θ Ser"],
    [18.59, -8.24, 3.85, "K", "α Sct"],
    [18.78, -4.75, 4.22, "G", "β Sct"],
    [19.30, -17.85, 3.76, "K", "ο Sgr"],
    [19.50, -21.00, 3.87, "A", "ρ Sgr"],
    [19.95, -26.30, 4.50, "G", ""],
    [19.65, 18.01, 3.80, "M", "γ Sge"],
    [19.67, 17.48, 4.37, "G", "α Sge"],
    [19.48, 24.66, 4.44, "M", "α Vul"],
    [20.23, 46.74, 3.79, "K", "ο1 Cyg"],
    [20.37, 40.00, 3.90, "B", ""],
    [21.02, 43.93, 3.72, "K", "ξ Cyg"],
    [21.75, 49.00, 4.20, "B", "π2 Cyg"],
    [20.00, 35.08, 3.89, "K", "η Cyg"],
    [21.26, 38.05, 3.72, "F", "τ Cyg"],
    [22.52, 50.28, 3.77, "A", "α Lac"],
    // Autumn sky filler stars
    [21.26, 5.25, 3.92, "G", "α Equ"],
    [22.79, 24.60, 3.51, "K", "λ Peg"],
    [22.83, 24.60, 3.50, "G", "μ Peg"],
    [23.38, 23.40, 4.40, "K", "τ Peg"],
    [0.14, -8.82, 3.52, "K", "ι Cet"],
    [0.03, -29.62, 4.31, "B", "α Scl"],
    [0.44, -42.31, 2.39, "K", "アンカー（ほうおう座）"],
    [1.10, -46.72, 3.31, "G", "β Phe"],
    [22.14, -46.96, 1.74, "B", "アルナイル（つる座）"],
    [22.71, -46.88, 2.11, "M", "ティアキ（つる座）"],
    [2.72, 49.23, 4.06, "F", "θ Per"],
    [3.09, 53.50, 3.80, "A", "τ Per"],
    [3.98, 35.79, 3.89, "O", "ξ Per"],
    [4.15, 47.71, 4.03, "B", "μ Per"],
    [1.63, 48.63, 3.57, "K", "51 And"],
    [23.63, 46.46, 3.82, "G", "λ And"],
    [23.03, 42.33, 3.62, "B", "ο And"],
    [14.95, -42.10, 2.68, "B", "β Lup"],
    [14.69, -47.39, 2.30, "B", "α Lup"],
    [14.11, -36.37, 2.06, "K", "メンケント（ケンタウルス座）"],
    [13.66, -53.47, 2.55, "B", "ε Cen"],
    [14.59, -42.16, 2.31, "B", "η Cen"]
  ];

  /* ------------------------------------------------------------------------
     Famous Seasonal Asterisms (季節の大三角・目印ガイド)
     ------------------------------------------------------------------------ */
  const ASTERISMS = [
    {
      id: "winter-triangle",
      nameJa: "冬の大三角",
      season: "winter",
      seasonLabel: "冬（12月〜3月）",
      direction: "南の空",
      color: "#7ec8f2",
      summary: "オリオン座「ベテルギウス」・おおいぬ座「シリウス」・こいぬ座「プロキオン」の3つの1等星が作る巨大な正三角形。",
      howTo: "まずオリオン座の三つ星から左下のシリウス、右上の赤いベテルギウスを確認し、東（左）へ正三角形を完成させる位置がプロキオンです。",
      starIds: ["betelgeuse", "sirius", "procyon"],
      edges: [["betelgeuse","sirius"], ["sirius","procyon"], ["procyon","betelgeuse"]]
    },
    {
      id: "winter-diamond",
      nameJa: "冬のダイヤモンド",
      season: "winter",
      seasonLabel: "冬（1月〜3月）",
      direction: "南〜天頂の空",
      color: "#e2b86b",
      summary: "シリウス・プロキオン・ポルックス・カペラ・アルデバラン・リゲルの6つの1等星が作る豪華な六角形。",
      howTo: "ベテルギウスを中央に抱え込むように、冬の空の明るい1等星をぐるりと一周つなぐと夜空最大の宝石箱が完成します。",
      starIds: ["sirius", "procyon", "pollux", "capella", "aldebaran", "rigel"],
      edges: [
        ["sirius","procyon"],["procyon","pollux"],["pollux","capella"],
        ["capella","aldebaran"],["aldebaran","rigel"],["rigel","sirius"]
      ]
    },
    {
      id: "spring-curve",
      nameJa: "春の大曲線 ＆ 春の大三角",
      season: "spring",
      seasonLabel: "春（3月〜6月）",
      direction: "北東→南の空",
      color: "#f0b878",
      summary: "北斗七星の柄のカーブを南東へ延ばすとアークトゥルス→スピカに届く「春の大曲線」。デネボラを加えると「春の大三角」。",
      howTo: "春の夜はまず高い北の空で北斗七星を見つけ、柄のカーブを滑らかに延ばすだけで春の主役2星へ一直線にたどり着けます。",
      starIds: ["alioth", "mizar", "alkaid", "arcturus", "spica", "denebola"],
      edges: [
        ["alioth","mizar"],["mizar","alkaid"],["alkaid","arcturus"],["arcturus","spica"],
        ["spica","denebola"],["denebola","arcturus"]
      ]
    },
    {
      id: "summer-triangle",
      nameJa: "夏の大三角",
      season: "summer",
      seasonLabel: "夏〜初秋（6月〜10月）",
      direction: "東→真上の空",
      color: "#7ec8f2",
      summary: "こと座「ベガ（織姫）」・わし座「アルタイル（彦星）」・はくちょう座「デネブ」が作る巨大な直角三角形。",
      howTo: "夏の夜に頭上を見上げ、ひときわ明るいベガを見つけたら、その南にアルタイル、北東にデネブ。暗い空なら中を天の川が貫きます。",
      starIds: ["vega", "altair", "deneb"],
      edges: [["vega","altair"],["altair","deneb"],["deneb","vega"]]
    },
    {
      id: "autumn-square",
      nameJa: "秋の四辺形（ペガススの大四辺形）",
      season: "autumn",
      seasonLabel: "秋（9月〜12月）",
      direction: "南〜真上の空",
      color: "#e2b86b",
      summary: "ペガスス座のマルカブ・シェアト・アルゲニブとアンドロメダ座アルフェラッツが作る大きな正方形。",
      howTo: "明るい1等星が少ない秋の空で最重要な道しるべ。西辺を南へ延ばすとフォーマルハウト、北東角からはアンドロメダ座が伸びます。",
      starIds: ["markab", "scheat", "alpheratz", "algenib"],
      edges: [["markab","scheat"],["scheat","alpheratz"],["alpheratz","algenib"],["algenib","markab"]]
    },
    {
      id: "polaris-pointer",
      nameJa: "北極星の見つけ方（北斗七星＆カシオペヤ座）",
      season: "circumpolar",
      seasonLabel: "一年中",
      direction: "真北の空",
      color: "#57d19f",
      summary: "北斗七星の先端2星（メラク→ドゥーベ）を5倍延ばすと真北の北極星（ポラリス）に到達！",
      howTo: "春・夏は北斗七星から、秋・冬は反対側にあるW字のカシオペヤ座から北極星をたどれば、一年中いつでも正確な北がわかります。",
      starIds: ["merak", "dubhe", "polaris", "gammaC"],
      edges: [["merak","dubhe"],["dubhe","polaris"],["gammaC","polaris"]]
    }
  ];

  /* ------------------------------------------------------------------------
     Deep Sky Objects (Visible with Naked Eye / Binoculars)
     ------------------------------------------------------------------------ */
  const DEEP_SKY_OBJECTS = [
    { id: "m45", nameJa: "プレアデス星団（すばる）", code: "M45", type: "散開星団", ra: 3.79, dec: 24.12, mag: 1.6, constId: "tau", desc: "肉眼でも青白い6〜7個の星が集まって見える日本屈指の名星団。双眼鏡で圧巻。" },
    { id: "m42", nameJa: "オリオン大星雲", code: "M42", type: "散光星雲", ra: 5.588, dec: -5.39, mag: 4.0, constId: "ori", desc: "オリオン座の小三つ星中央。星が誕生している巨大なガス雲で、双眼鏡で霞んで見えます。" },
    { id: "m31", nameJa: "アンドロメダ銀河", code: "M31", type: "渦巻銀河", ra: 0.712, dec: 41.27, mag: 3.4, constId: "and", desc: "地球から250万光年。肉眼で見える最も遠い天体として知られます。" },
    { id: "m44", nameJa: "プレセペ星団", code: "M44", type: "散開星団", ra: 8.67, dec: 19.67, mag: 3.7, constId: "cnc", desc: "かに座の中心に輝く散開星団。郊外では肉眼でぼんやり光る雲に見えます。" },
    { id: "m13", nameJa: "ヘルクレス座大球状星団", code: "M13", type: "球状星団", ra: 16.695, dec: 36.46, mag: 5.8, constId: "her", desc: "約30万個の星が球状に集まる北天最大の球状星団。" },
    { id: "m8",  nameJa: "干潟星雲", code: "M8", type: "散光星雲", ra: 18.06, dec: -24.38, mag: 6.0, constId: "sgr", desc: "いて座の天の川の中心付近に輝く巨大な星雲。" },
    { id: "m7",  nameJa: "トレミー星団", code: "M7", type: "散開星団", ra: 17.898, dec: -34.79, mag: 3.3, constId: "sco", desc: "さそり座の尾のすぐ隣で肉眼でも見える明るい星の集まり。" },
    { id: "ngc869", nameJa: "ペルセウス座二重星団", code: "NGC869/884", type: "散開星団", ra: 2.34, dec: 57.13, mag: 3.7, constId: "per", desc: "カシオペヤ座とペルセウス座の間に並ぶ2つの宝石箱星団。" }
  ];

  /* ------------------------------------------------------------------------
     12-Month Observation Calendar for Japan (at ~21:00 JST)
     ------------------------------------------------------------------------ */
  const MONTHLY_CALENDAR = [
    {
      month: 1, title: "1月 — 冬のダイヤモンドが最も輝く厳冬の星空",
      season: "winter",
      primeConstellations: ["ori", "tau", "aur", "cma", "per"],
      asterisms: "冬の大三角・冬のダイヤモンド・すばる",
      directionNote: "21時頃、南の空にオリオン座と大犬座、真上にぎょしゃ座・おうし座が勢揃い。",
      event: "1月4日頃：三大流星群「しぶんぎ座流星群」極大。空気の透明度が年間最高レベル！"
    },
    {
      month: 2, title: "2月 — オリオン＆シリウス南中・幻のカノープス好機",
      season: "winter",
      primeConstellations: ["ori", "cma", "cmi", "gem", "car"],
      asterisms: "冬の大三角・冬のダイヤモンド",
      directionNote: "21時頃にシリウスが真南。南の水平線が開けた場所ではカノープス（南極老人星）に挑戦する最大のチャンス！",
      event: "冬の大三角が最も見やすい高さへ。東の空からは早くも春のしし座が昇り始めます。"
    },
    {
      month: 3, title: "3月 — 冬の星が西へ傾き、春のしし座＆北斗七星が主役へ",
      season: "spring",
      primeConstellations: ["gem", "cnc", "leo", "uma", "cmi"],
      asterisms: "冬の大三角（西）・北斗七星（北東高く）",
      directionNote: "21時頃、冬の星座は南西へ傾き、南東からしし座、北東の高い空へ北斗七星が堂々と昇ります。",
      event: "春分の日（3月20日頃）。宵の明星（金星）が西空にある年は夕暮れも見応え抜群。"
    },
    {
      month: 4, title: "4月 — しし座が南中・春の大曲線が全貌を見せる",
      season: "spring",
      primeConstellations: ["leo", "uma", "hya", "boo", "vir"],
      asterisms: "春の大曲線・春の大三角",
      directionNote: "21時頃、しし座が南の高い空に君臨し、北の頭上に北斗七星。東からアークトゥルスとスピカが昇ります。",
      event: "4月22日頃：こと座流星群極大。暖かくなり屋外での星空観察が快適になる季節。"
    },
    {
      month: 5, title: "5月 — 北斗七星が真上へ・春のダイヤモンド＆沖縄の南十字星",
      season: "spring",
      primeConstellations: ["uma", "vir", "boo", "crv", "cvn", "cru"],
      asterisms: "春の大曲線・春の大三角・春のダイヤモンド",
      directionNote: "21時頃、おとめ座スピカとからす座が真南。石垣島など沖縄南部では21時頃に南十字星が真南の水平線に現れます！",
      event: "5月6日頃：みずがめ座η流星群極大。GWの遠出で暗い夜空を楽しむ絶好期。"
    },
    {
      month: 6, title: "6月 — うしかい座南中・東の空に夏の大三角とさそり座登場",
      season: "summer",
      primeConstellations: ["boo", "crb", "lib", "sco", "her"],
      asterisms: "春の大三角（西）・夏の大三角（東）",
      directionNote: "21時頃、アークトゥルスが南の高い空、南東にさそり座アンタレス、東の空にベガ・アルタイル・デネブが揃います。",
      event: "夏至（6月21日頃）で夜が最も短い時期。梅雨の晴れ間は空気が澄んで美しい夜空に。"
    },
    {
      month: 7, title: "7月 — さそり座南中・七夕の織姫と彦星を見上げよう",
      season: "summer",
      primeConstellations: ["sco", "oph", "her", "lyr", "dra"],
      asterisms: "夏の大三角・天の川",
      directionNote: "21時頃、南の低空にさそり座のS字が完璧に横たわり、東の高い空に織姫（ベガ）と彦星（アルタイル）が輝きます。",
      event: "7月7日七夕（本来の旧暦七夕は8月頃で、天の川はさらに高く見やすくなります）。"
    },
    {
      month: 8, title: "8月 — 天の川ベストシーズン＆ペルセウス座流星群！",
      season: "summer",
      primeConstellations: ["lyr", "aql", "cyg", "sgr", "sco"],
      asterisms: "夏の大三角・天の川・南斗六星",
      directionNote: "21時頃、ベガがほぼ真上、南の低空にいて座のティーポットと最も濃い天の川が立ち昇ります。",
      event: "8月12〜13日頃：三大流星群「ペルセウス座流星群」極大！夏休み最大の星空イベント。"
    },
    {
      month: 9, title: "9月 — はくちょう座の北十字が真上・秋の星も東から登場",
      season: "autumn",
      primeConstellations: ["cyg", "aql", "del", "cap", "peg"],
      asterisms: "夏の大三角（真上〜西）・秋の四辺形（東）",
      directionNote: "21時頃、はくちょう座の北十字が頭上で輝き、南の空にやぎ座、東から秋の四辺形とカシオペヤ座が昇ります。",
      event: "中秋の名月・秋分の日。夏と秋の星空を同時に楽しめる贅沢なシーズン。"
    },
    {
      month: 10, title: "10月 — 秋の四辺形＆南の一つ星フォーマルハウトが見頃",
      season: "autumn",
      primeConstellations: ["peg", "psa", "aqr", "cep", "cas"],
      asterisms: "秋の四辺形・カシオペヤ座のW",
      directionNote: "21時頃、ペガスス座の秋の四辺形が真南高く、南の低い空に秋の唯一の1等星フォーマルハウトが輝きます。",
      event: "10月21日頃：オリオン座流星群極大（ハレー彗星由来）。"
    },
    {
      month: 11, title: "11月 — アンドロメダ銀河＆カシオペヤ座が天頂へ",
      season: "autumn",
      primeConstellations: ["and", "cas", "psc", "cet", "tri"],
      asterisms: "秋の四辺形・カシオペヤ座のM字",
      directionNote: "21時頃、アンドロメダ座とカシオペヤ座が真上近くを通過。東の空からはおうし座のすばるとオリオン座が昇り始めます。",
      event: "11月17日頃：しし座流星群極大。23時頃には冬の星座が東空に勢揃い。"
    },
    {
      month: 12, title: "12月 — ペルセウス座＆冬の星座勢揃い・ふたご座流星群！",
      season: "winter",
      primeConstellations: ["per", "ari", "tau", "ori", "aur"],
      asterisms: "冬のダイヤモンド（東〜南東）・すばる",
      directionNote: "21時頃、南東の空におうし座とオリオン座、北東にふたご座・ぎょしゃ座が輝き、一年で最も華やかな冬の夜空が開幕！",
      event: "12月14日頃：三大流星群の王様「ふたご座流星群」極大！夜が最も長く観察に最高。"
    }
  ];

  /* ------------------------------------------------------------------------
     12-Question Stargazing Knowledge Quiz
     ------------------------------------------------------------------------ */
  const QUIZ_QUESTIONS = [
    {
      q: "腕をまっすぐ前に伸ばしたとき、「握りこぶし1個分」は夜空の角度（高度・間隔）でおおよそ何度にあたりますか？",
      options: ["約3度", "約10度", "約25度", "約45度"],
      answer: 1,
      explain: "腕を伸ばしたこぶし1個分は約10°、親指と小指を広げた「パー」は約20°です。例えば東京で北極星（高度約36°）は北の地平線からこぶし約3.5個分の高さに見えます！"
    },
    {
      q: "日本の東京（北緯約35.7°）から北極星（ポラリス）を見上げたとき、地平線からの高度はおおよそ何度でしょうか？",
      options: ["約15度", "約36度", "約60度", "季節によって大きく変わる"],
      answer: 1,
      explain: "北極星の高度は「その場所の北緯」とほぼ同じです。東京なら約36°、札幌なら約43°、那覇なら約26°の高さに一年中ほぼ動かず輝いています。"
    },
    {
      q: "オリオン座の「三つ星」をそのまま左下（南東）へまっすぐ延ばすと、最初に見つかる全天で最も明るい恒星はどれですか？",
      options: ["ベガ", "シリウス", "アルデバラン", "アークトゥルス"],
      answer: 1,
      explain: "オリオン座の三つ星を左下へ延ばすとおおいぬ座のシリウス（−1.46等）、逆に右上へ延ばすとおうし座のアルデバランと「すばる」に届きます。"
    },
    {
      q: "「夏の大三角」を構成する3つの1等星の正しい組み合わせはどれですか？",
      options: [
        "ベガ・アルタイル・デネブ",
        "シリウス・プロキオン・ベテルギウス",
        "アークトゥルス・スピカ・デネボラ",
        "ベガ・アンタレス・フォーマルハウト"
      ],
      answer: 0,
      explain: "夏の大三角は、こと座のベガ（織姫）、わし座のアルタイル（彦星）、はくちょう座のデネブの3星で構成されます。"
    },
    {
      q: "北斗七星のひしゃくの「柄」のカーブをそのまま南東へ延ばして見つける「春の大曲線」が最初にたどり着く1等星はどれですか？",
      options: ["レグルス", "カペラ", "アークトゥルス", "アンタレス"],
      answer: 2,
      explain: "北斗七星の柄のカーブを延ばすと、まずうしかい座のオレンジ色の0等星「アークトゥルス」、さらに延ばすとおとめ座の青白い1等星「スピカ」に到達します。"
    },
    {
      q: "秋の星座の中で唯一の1等星であり、南の低い空にぽつんと輝く「南の一つ星」と呼ばれる星はどれですか？",
      options: ["デネブ", "アルフェラッツ", "フォーマルハウト", "カノープス"],
      answer: 2,
      explain: "みなみのうお座の「フォーマルハウト」は秋の星座唯一の1等星。ペガスス座の「秋の四辺形」の西辺を南へ約3倍延ばすと見つかります。"
    },
    {
      q: "星座早見盤や全天星空マップを空にかざして見上げるとき、北を上にした場合「東」と「西」はどちら側に描かれますか？",
      options: [
        "通常の地図と同じ（右が東・左が西）",
        "通常の地図と左右逆（左が東・右が西）",
        "上下が逆になる",
        "時間によって左右が入れ替わる"
      ],
      answer: 1,
      explain: "地面を見下ろす地図と違い、星空は頭上を見上げるため左右が反転します。北を上にすると「左が東・右が西」になります（南を正面に向けて見上げると東が左、西が右になるのと同じです！）。"
    },
    {
      q: "ギリシャ神話の物語の通り、東から「さそり座」が昇るころに西の空へ沈み、同じ夜空にほとんど同時に並ばない星座はどれですか？",
      options: ["ペガスス座", "しし座", "オリオン座", "はくちょう座"],
      answer: 2,
      explain: "冬のオリオン座（赤経5.5時）と夏のさそり座（赤経16.5時）は天球のほぼ反対側にあるため、さそり座が昇るとオリオン座が逃げるように沈みます。"
    },
    {
      q: "肉眼で見ることができる最も遠い天体として有名な「アンドロメダ銀河（M31）」は、およそ何光年離れた場所にありますか？",
      options: ["約250光年", "約2万5000光年", "約250万光年", "約25億光年"],
      answer: 2,
      explain: "アンドロメダ銀河（M31）は地球から約250万光年離れています。今夜私たちが見る光は、まだ人類の祖先が石器を使い始めた頃に出発した光です！"
    },
    {
      q: "日本の2月頃の夜21時ごろ、南の水平線すれすれに赤っぽく輝く全天2位の明るさの星で「見ると長生きする（南極老人星）」と伝えられるのはどれですか？",
      options: ["カノープス", "リゲル", "アンタレス", "アルデバラン"],
      answer: 0,
      explain: "りゅうこつ座のカノープス（−0.74等）は南天の星のため、東京付近では2月21時頃に真南の水平線から高度わずか1〜2°しか昇らず、赤い幻の星として親しまれています。"
    },
    {
      q: "夜に同じ時刻（例えば21時）で毎日空を見上げると、星座は1ヶ月あたりどのくらい西へ動いて見えるでしょうか？",
      options: ["約5度", "約15度", "約30度（時間にして約2時間分）", "約90度"],
      answer: 2,
      explain: "地球の公転により、星座は毎日約4分ずつ早く昇ります。1ヶ月（30日）では約2時間分＝約30°西へ進み、1年（12ヶ月×30°＝360°）で一周して元の季節の星空に戻ります。"
    },
    {
      q: "暗い場所で目が暗さに順応し、暗い星や天の川までよく見えるようになる「暗順応」にかかる目安時間はどれくらいですか？",
      options: ["約30秒", "約2〜3分", "約15〜20分", "約2時間"],
      answer: 2,
      explain: "網膜が暗さに慣れる「暗順応」には15〜20分ほどかかります。途中でスマホの白い画面を明るく見ると一瞬でリセットされるため、観察中は画面輝度を下げるのがコツです。"
    }
  ];

  /* ------------------------------------------------------------------------
     Build Fast Star Lookup Map
     ------------------------------------------------------------------------ */
  const STAR_BY_ID = {};
  const ALL_NAMED_STARS = [];

  for (const c of CONSTELLATIONS) {
    for (const s of c.stars) {
      const starObj = {
        id: s[0],
        ra: s[1],
        dec: s[2],
        mag: s[3],
        spec: s[4],
        color: specColor(s[4]),
        nameJa: s[5],
        bayer: s[6],
        distLy: s[7],
        constId: c.id,
        constNameJa: c.nameJa,
        constNameEn: c.nameEn
      };
      if (!STAR_BY_ID[starObj.id]) {
        STAR_BY_ID[starObj.id] = starObj;
        // Skip shared duplicate entries from global named star listing
        if (!starObj.nameJa.includes("共有")) {
          ALL_NAMED_STARS.push(starObj);
        }
      }
    }
  }

  global.SKY_DATA = {
    SPEC_COLORS,
    specColor,
    CONSTELLATIONS,
    FIELD_STARS,
    ASTERISMS,
    DEEP_SKY_OBJECTS,
    MONTHLY_CALENDAR,
    QUIZ_QUESTIONS,
    STAR_BY_ID,
    ALL_NAMED_STARS
  };
})(window);
