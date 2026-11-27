/**
 * BLUSH NAIL ATELIER · 50 关战役配置
 * ------------------------------------------------------------------
 * 每关 = 一位顾客的一套美甲：单指特写走完「打磨 → 上色 → 镶饰」三步，
 * 揭幕时整只手呈现同款设计，然后进入下一关。共 5 章 × 10 关 = 50 关。
 *
 * RAW 每行（便于直接改参数）：
 *  [nameEn, nameZh, shape, polishHex, polishEn, polishZh,
 *   decorCategoryId, decorCount, fileMs(按住总时长), brushRadius(px), accentHex]
 *
 * 难度曲线：打磨时长 2400 → 4200ms；饰品 2 → 6 枚；刷头 32 → 20px。
 * 核心玩法、判定规则、循环保持不变，只调整数值与外观组合。
 */
export const CHAPTERS = [
  { id: 1, en: "Pearl Beginnings", zh: "珍珠序曲",   from: 1,  to: 10 },
  { id: 2, en: "Rose Gold Studio", zh: "玫瑰金工坊", from: 11, to: 20 },
  { id: 3, en: "Velvet Twilight",  zh: "天鹅绒暮色", from: 21, to: 30 },
  { id: 4, en: "Crystal Soirée",   zh: "水晶晚宴",   from: 31, to: 40 },
  { id: 5, en: "Atelier Royale",   zh: "皇家高定",   from: 41, to: 50 }
];

const RAW = [
  ["Pearl Whisper","珍珠低语","almond","#f7dfe8","Pearl Blush","珠光腮红","pearls",2,2400,32,"#e9b7cd"],
  ["First Bloom","初绽","oval","#f2c1d6","Rose Milk","玫瑰牛奶","roses",2,2460,32,"#df9fbb"],
  ["Silk Ribbon","丝带序曲","squoval","#fff6f0","Ivory Silk","象牙绸","ribbons",2,2520,31,"#eec3d6"],
  ["Dew Drop","晨露","almond","#cfe9e1","Mint Dew","薄荷晨露","crystals",2,2580,31,"#a9d9ce"],
  ["Soft Moon","柔月","oval","#f6e3c8","Champagne Veil","香槟薄纱","moons",2,2640,31,"#e8c39c"],
  ["Petal Kiss","花瓣轻吻","coffin","#f3c9cd","Petal Pink","花瓣粉","hearts",2,2700,30,"#e89aa0"],
  ["Sea Whisper","海贝私语","squoval","#e5d2f2","Shell Lilac","贝母紫","shells",2,2760,30,"#cdb4e8"],
  ["Little Star","小星芒","stiletto","#cbdff5","Sky Glaze","晴空釉","starbursts",2,2820,30,"#a8c8ec"],
  ["Gold Thread","金丝","almond","#f0e0d0","Gilded Lace","鎏金蕾丝","chains",3,2860,29,"#d9a37a"],
  ["Tiara Debut","冠冕初现","ballerina","#f6e3c8","Crown Cream","冠冕奶油","crowns",3,2900,29,"#e6bd76"],

  ["Rose Gold Hour","玫瑰金时刻","coffin","#efc9a4","Rose Gold","玫瑰金","moons",3,2940,29,"#d9a37a"],
  ["Velvet Bow","天鹅绒结","oval","#e89ab7","Velvet Rose","天鹅绒玫瑰","ribbons",3,2980,28,"#c76a95"],
  ["Cameo Portrait","浮雕肖像","almond","#d8b9b0","Antique Cameo","复古浮雕","cameo",3,3020,28,"#a88288"],
  ["Petal Shower","花雨","stiletto","#f2c1d6","Blossom Glaze","繁花釉","roses",3,3060,28,"#e89ab7"],
  ["Foil Gleam","金箔微光","squoval","#e8b48f","Apricot Foil","杏金箔","goldleaf",3,3100,28,"#e6bd76"],
  ["Ocean Pearl","海洋珍珠","ballerina","#a9d9ce","Sea Pearl","海之珠","pearls",3,3140,27,"#83c6b9"],
  ["Heart facets","心之切面","oval","#e89aa0","Gem Rose","宝石蔷薇","hearts",3,3180,27,"#d9737f"],
  ["Chain Reaction","链之回响","coffin","#cdb4e8","Lilac Links","紫丁香链","chains",3,3220,27,"#b595da"],
  ["Frost Crystal","霜晶","stiletto","#a8c8ec","Frost Blue","霜蓝","crystals",3,3260,27,"#82aede"],
  ["Studio Finale","工坊终章","almond","#d97fa6","Studio Rouge","工坊红","ribbons",3,3300,26,"#c76a95"],

  ["Dusk Velvet","暮色天鹅绒","ballerina","#9a7ac7","Dusk Violet","暮紫","cameo",4,3340,26,"#7f62b0"],
  ["Midnight Pearl","午夜珍珠","coffin","#6b4a5c","Noir Pearl","夜色珠","pearls",4,3380,26,"#8c3c56"],
  ["Moonlit Rose","月光玫瑰","stiletto","#b595da","Moon Rose","月玫瑰","roses",4,3420,26,"#9a7ac7"],
  ["Twilight Chain","暮光链","oval","#628fc6","Blue Hour","蓝调时刻","chains",4,3460,25,"#3f6fa8"],
  ["Ember Foil","余烬金箔","squoval","#d99a72","Ember Gold","余烬金","goldleaf",4,3500,25,"#c6815e"],
  ["Shadow Heart","影之心","almond","#b9546a","Garnet Heart","石榴心","hearts",4,3540,25,"#8c3c56"],
  ["Noir Crystal","夜晶","coffin","#5fae9f","Deep Jade","深玉","crystals",4,3580,25,"#438d80"],
  ["Silver Moon","银月","stiletto","#d8b9b0","Silver Dust","银尘","moons",4,3620,24,"#a88288"],
  ["Night Bloom","夜之花","ballerina","#7f62b0","Night Bloom","夜绽","roses",4,3660,24,"#9a7ac7"],
  ["Velvet Crown","天鹅绒冠","oval","#8c3c56","Velvet Tiara","绒冠","crowns",4,3700,24,"#b9546a"],

  ["Crystal Toast","水晶祝酒","coffin","#fff6f0","Crystal Cream","水晶奶油","crystals",4,3720,24,"#e9c39c"],
  ["Soirée Pearl","晚宴珍珠","stiletto","#f0e2c8","Ball Pearl","舞会珠","pearls",4,3740,23,"#d9a37a"],
  ["Gilded Petal","鎏金花瓣","almond","#e6bd76","Gilded Rose","鎏金玫瑰","goldleaf",4,3760,23,"#e8b48f"],
  ["Sapphire Bow","蓝宝石结","ballerina","#82aede","Sapphire Silk","蓝宝绸","ribbons",4,3780,23,"#628fc6"],
  ["Chandelier","枝形吊灯","oval","#f4dcb6","Chandelier Glow","吊灯暖光","starbursts",5,3800,23,"#e6bd76"],
  ["Opal Shell","欧泊贝母","squoval","#e2dcf3","Opal Veil","欧泊纱","shells",5,3820,22,"#b595da"],
  ["Emerald Crest","翡翠冠饰","coffin","#83c6b9","Emerald Crest","翡翠纹","crowns",5,3840,22,"#5fae9f"],
  ["Rose Quartz","芙蓉石","stiletto","#f19cb9","Rose Quartz","芙蓉晶","hearts",5,3860,22,"#d97fa6"],
  ["Filigree Waltz","花丝圆舞","almond","#e8d3a9","Filigree Gold","花丝金","chains",5,3880,22,"#d9a37a"],
  ["Soirée Finale","晚宴终曲","ballerina","#c76a95","Grand Rouge","盛装红","cameo",5,3900,21,"#b8608c"],

  ["Royal Pearls","皇家珍珠","stiletto","#fff8f4","Royal Ivory","皇家象牙","pearls",5,3920,21,"#e9c39c"],
  ["Crown Jewel","冠冕宝石","coffin","#b595da","Amethyst Crown","紫晶冠","crowns",5,3940,21,"#7f62b0"],
  ["Imperial Rose","御庭玫瑰","oval","#d9737f","Imperial Rose","御庭红","roses",5,3960,21,"#b9546a"],
  ["Celestial","星辰之上","ballerina","#a8c8ec","Celestial Blue","星穹蓝","starbursts",5,3980,20,"#628fc6"],
  ["Gold Leaf Opera","金箔歌剧","almond","#e6bd76","Opera Gold","歌剧金","goldleaf",6,4000,20,"#c6815e"],
  ["Diamond Rain","钻雨","squoval","#cbdff5","Diamond Rain","碎钻雨","crystals",6,4020,20,"#82aede"],
  ["Moon Goddess","月之女神","stiletto","#cdb4e8","Luna Veil","月神纱","moons",6,4040,20,"#9a7ac7"],
  ["Satin Dynasty","绸缎王朝","coffin","#f2c1d6","Dynasty Satin","王朝绸","ribbons",6,4060,20,"#c76a95"],
  ["Atelier Secret","工坊秘藏","oval","#a9d9ce","Secret Jade","秘玉","cameo",6,4080,19,"#438d80"],
  ["Blush Signature","绯色典藏","ballerina","#e7a8c4","Blush Signature","绯色印记","pearls",6,4200,19,"#b8608c"]
];

export const LEVELS = RAW.map((r, i) => {
  const ch = CHAPTERS[Math.floor(i / 10)];
  return {
    id: i + 1,
    chapter: ch.id,
    chapterEn: ch.en,
    chapterZh: ch.zh,
    nameEn: r[0], nameZh: r[1],
    shape: r[2],
    polish: r[3],
    polishEn: r[4], polishZh: r[5],
    decor: r[6],
    decorCount: r[7],
    fileMs: r[8],
    brushRadius: r[9],
    accent: r[10]
  };
});

export const LEVEL_COUNT = LEVELS.length;
export function getLevel(id) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, id - 1))];
}
export default LEVELS;
