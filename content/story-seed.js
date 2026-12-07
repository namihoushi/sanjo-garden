// Standalone story seed; not yet wired into runtime. Tags are proposed filters.
// Stable IDs and text snapshots must be preserved when archiving.
const SanjoStorySeed = [
  {
    "id": "gpt.shoe",
    "place": "veranda",
    "period": "morning",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.shoe.0",
        "ja": "「兄上、沓をお脱ぎください。」「まだ出かけぬぞ。」「存じております。」",
        "zh": "直义发现哥哥的沓的系绳松了，取来针线，哥哥安静地把脚伸过去。",
        "offsetMinutes": 0
      },
      {
        "id": "gpt.shoe.1",
        "ja": "「これでよし。」「直義は何でも直すのう。」",
        "zh": "午后哥哥穿着修好的鞋回来，带了一片红叶。",
        "offsetMinutes": 180
      },
      {
        "id": "gpt.shoe.2",
        "ja": "「朝から見ておったぞ。」「……では、なぜ黙っておいででした。」",
        "zh": "夜里哥哥才承认，他只是喜欢看弟弟认真做事。",
        "offsetMinutes": 360
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.tea",
    "place": "study",
    "period": "afternoon",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.tea.0",
        "ja": "「茶を賭けて勝負せぬか。」「賭け事はなりませぬ。」「では、茶だけにしよう。」",
        "zh": "直义拒绝了哥哥的赌茶提议，却取出了自己珍藏的茶。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.persimmon",
    "place": "veranda",
    "period": "afternoon",
    "tags": [
      "autumn"
    ],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.persimmon.0",
        "ja": "「兄上の分は残してあります。」「どれじゃ。」「こちらの小さい方を。」",
        "zh": "直义把较大的柿子藏在袖后，自己先笑了。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.ink",
    "place": "study",
    "period": "morning",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.ink.0",
        "ja": "「兄上、そこは点が一つ多うございます。」「猫が書いたのじゃ。」「では猫に直させましょう。」",
        "zh": "直义把笔递到猫面前，哥哥笑得放下了纸。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.rain",
    "place": "veranda",
    "period": "afternoon",
    "tags": [
      "rain"
    ],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.rain.0",
        "ja": "「今日はどこへも参れませぬね。」「そうじゃな。」「……よい雨です。」",
        "zh": "直义把圆座往哥哥身边挪了挪。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.cloudmoon",
    "place": "veranda",
    "period": "night",
    "tags": [
      "cloudy"
    ],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.cloudmoon.0",
        "ja": "「雲に隠れておるな。」「月はなくなったわけではございませぬ。」",
        "zh": "两个人没有起身，继续听山间的风。",
        "offsetMinutes": 0
      },
      {
        "id": "gpt.cloudmoon.1",
        "ja": "「もう休むか。」「もう少しだけ。」",
        "zh": "直义望着云间微光，哥哥把衣裳披在他肩上。",
        "offsetMinutes": 180
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.catbook",
    "place": "study",
    "period": "noon",
    "tags": [],
    "who": [
      "tada",
      "cat"
    ],
    "beats": [
      {
        "id": "gpt.catbook.0",
        "ja": "「そこは読んでおるところだぞ。」",
        "zh": "猫趴在书上。直义看了它一会儿，索性合上另一册书。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.stone",
    "place": "stream",
    "period": "afternoon",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.stone.0",
        "ja": "「兄上、こちらの石をご覧ください。」「丸いのう。」「それだけです。」",
        "zh": "直义将圆石放在哥哥手心，两个人继续沿溪散步。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.letter",
    "place": "study",
    "period": "morning",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.letter.0",
        "ja": "「夕刻には戻るぞ。」",
        "zh": "哥哥下山前留下纸条。直义在背面添了一句：お気をつけて。",
        "offsetMinutes": 0
      },
      {
        "id": "gpt.letter.1",
        "ja": "「戻ったぞ。」「お帰りなさいませ。」",
        "zh": "直义把纸条夹进书里，没有告诉哥哥。",
        "offsetMinutes": 180
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.snow",
    "place": "veranda",
    "period": "morning",
    "tags": [
      "snow"
    ],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.snow.0",
        "ja": "「直義、雪じゃぞ。」「見ればわかります。」",
        "zh": "直义说着已经伸手去接雪，哥哥替他拢好袖口。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.flower",
    "place": "garden",
    "period": "morning",
    "tags": [
      "spring"
    ],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.flower.0",
        "ja": "「去年もここに咲いておりました。」",
        "zh": "直义蹲在花前看了很久，哥哥也蹲下来。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.quiet",
    "place": "veranda",
    "period": "noon",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.quiet.0",
        "ja": "",
        "zh": "哥哥画画，直义读书。猫换了三个地方睡觉。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 1
  },
  {
    "id": "gpt.visitor",
    "place": "garden",
    "period": "afternoon",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.visitor.0",
        "ja": "「この花は持って帰ってもよいぞ。」",
        "zh": "直义把落在地上的花送给来访的孩子，又嘱咐他走山路不要跑。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.proud",
    "place": "study",
    "period": "afternoon",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.proud.0",
        "ja": "「兄上、今度こそおわかりになりましたか。」「うむ。」「では、お聞かせください。」",
        "zh": "哥哥答不上来。直义得意地展开纸，又讲了一遍。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.stay",
    "place": "veranda",
    "period": "dusk",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.stay.0",
        "ja": "「そろそろ戻るか。」「兄上の円座は、まだ温かいままです。」",
        "zh": "直义拍拍身边的圆座，哥哥便又坐下。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.summer",
    "place": "stream",
    "period": "afternoon",
    "tags": [
      "summer"
    ],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.summer.0",
        "ja": "「冷たいぞ、直義。」「兄上が先に入られたのでしょう。」",
        "zh": "哥哥踩进浅水，直义笑着伸手扶他。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.winter",
    "place": "veranda",
    "period": "night",
    "tags": [
      "winter"
    ],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.winter.0",
        "ja": "「手を貸せ。」「兄上の方が冷たいではございませぬか。」",
        "zh": "两个人把手拢在一起，谁也没有先松开。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  },
  {
    "id": "gpt.gift",
    "place": "garden",
    "period": "dusk",
    "tags": [],
    "who": [
      "tada",
      "bro"
    ],
    "beats": [
      {
        "id": "gpt.gift.0",
        "ja": "「直義、土産じゃ。」",
        "zh": "哥哥带回一枝花。直义找了小瓶插起来，放在两人都看得见的地方。",
        "offsetMinutes": 0
      }
    ],
    "cooldownDays": 14
  }
];
