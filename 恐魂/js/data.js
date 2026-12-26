export const CANVAS_WIDTH = 1120;
export const CANVAS_HEIGHT = 620;
export const FLOOR_Y = 515;
export const GRAVITY = 2100;

export const DARKNESS_BY_MODE = {
  hub: [0.24, 0.72, 0],
  combat: [0.34, 0.82, 0]
};

export const BOSS_PATTERNS = [
  { name: "橫劈", windup: 0.64, active: 0.22, recovery: 0.58, fearDmg: 14, soulDmg: 20 },
  { name: "貼地波", windup: 0.72, active: 0.92, recovery: 0.55, fearDmg: 16, soulDmg: 18 },
  { name: "下砸", windup: 0.78, active: 0.25, recovery: 0.72, fearDmg: 22, soulDmg: 26 }
];

export const CONTRACTS = [
  {
    id: 1,
    title: "委任 01｜舊鐘樓",
    target: "無鐘聲司鐸",
    rank: "★☆☆",
    brief: "節奏穩定，適合測試銀蝕短劍、貼地波與蝕魂印記",
    hp: 240,
    speed: 92,
    dmgScale: 1.0,
    color: "#4c1d45",
    eye: "#f472b6"
  },
  {
    id: 2,
    title: "委任 02｜沉沒地窖",
    target: "鐵鍊看守者",
    rank: "★★☆",
    brief: "橫劈與下砸更重，需抓好薰衣草鎮靜劑時機",
    hp: 310,
    speed: 112,
    dmgScale: 1.2,
    color: "#5a1a2c",
    eye: "#fb7185"
  },
  {
    id: 3,
    title: "委任 03｜鏡廳迴廊",
    target: "迴響人偶",
    rank: "★★★",
    brief: "高恐懼度壓迫，考驗聖灰香囊與恐慌下閃避",
    hp: 360,
    speed: 128,
    dmgScale: 1.35,
    color: "#312e81",
    eye: "#c084fc"
  }
];

export const HOTSPOTS = [
  { id: "cot", x: 145, label: "休眠榻與苦艾茶几" },
  { id: "desk", x: 525, label: "獵魔委任簿" },
  { id: "door", x: 955, label: "鐵閂門" }
];

export const SEAL_ZONE = {
  x: CANVAS_WIDTH * 0.5,
  y: FLOOR_Y,
  radius: 120,
  target: 3.0
};