export const games = [
  {
    id: "plane",
    name: "Самолётик",
    genre: "Воздушная аркада",
    description:
      "Пилотируйте над ледяной бухтой. Собирайте звёзды и успейте на посадку.",
  },
  {
    id: "mines",
    name: "Mines",
    genre: "Головоломка",
    description:
      "Открывайте безопасные клетки снежного поля и вовремя завершайте экспедицию.",
  },
  {
    id: "cow",
    name: "Коровка",
    genre: "На реакцию",
    description:
      "Проведите коровку через зимнее шоссе. На каждом из 25 люков можно передохнуть.",
  },
  {
    id: "upgrader",
    name: "Upgrader",
    genre: "Мастерская скинов",
    description:
      "Выберите скин из своей коллекции, настройте шанс и откройте новую расцветку.",
  },
] as const;
export type GameId = (typeof games)[number]["id"];
export const rarities = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
  "Secret",
] as const;
export const categories = {
  pistol: "Пистолет",
  smg: "ПП",
  rifle: "Винтовка",
} as const;
export type SkinCategory = keyof typeof categories;
export type Definition = {
  id: string;
  name: string;
  kind: "gift" | "skin" | "frame";
  rarity: number;
  cost: number;
  description: string;
  category: string;
};
const skin = (
  id: string,
  name: string,
  category: SkinCategory,
  cost: number,
  rarity: number,
  description: string,
): Definition => ({
  id,
  name,
  kind: "skin",
  category,
  cost,
  rarity,
  description,
});
export const skins = [
  skin(
    "drift",
    "Снежный след",
    "pistol",
    5,
    0,
    "Матовый лёд и светлые диагональные полосы.",
  ),
  skin(
    "ember",
    "Тлеющий уголь",
    "rifle",
    10,
    1,
    "Тёплая медь среди зимних оттенков.",
  ),
  skin(
    "whiteout",
    "Белая мгла",
    "smg",
    12,
    1,
    "Серо-белая арктическая расцветка.",
  ),
  skin("taiga", "Тайга", "rifle", 20, 2, "Хвойные тона северного леса."),
  skin(
    "aurora",
    "Аврора",
    "smg",
    40,
    3,
    "Бирюзовые переливы полярного сияния.",
  ),
  skin("signal", "Сигнал", "rifle", 60, 4, "Янтарный узор сигнального маяка."),
  skin(
    "polar",
    "Полярная ночь",
    "rifle",
    80,
    4,
    "Голубая сталь и морозное серебро.",
  ),
  skin(
    "eclipse",
    "Затмение",
    "pistol",
    120,
    5,
    "Сиреневые грани и лунная пыль.",
  ),
  skin(
    "solstice",
    "Солнцестояние",
    "rifle",
    160,
    6,
    "Золотой свет в самую долгую ночь.",
  ),
];
const gift = (
  id: string,
  name: string,
  rarity: number,
  description: string,
): Definition => ({
  id,
  name,
  kind: "gift",
  rarity,
  cost: 0,
  description,
  category: "gift",
});
export const gifts = [
  gift("bear", "Bear", 0, "Плюшевый медведь в тёплом шарфе."),
  gift("golden-bear", "Golden Bear", 4, "Золотое издание зимнего медвежонка."),
  gift("star", "Star", 1, "Первая звезда полярной ночи."),
  gift("diamond", "Diamond", 2, "Чистый ледяной бриллиант."),
  gift("rocket", "Rocket", 2, "Модель исследовательской ракеты."),
  gift("crown", "Crown", 3, "Корона зимнего фестиваля."),
  gift("trophy", "Trophy", 4, "Кубок зимних аркад."),
  gift("galaxy", "Galaxy", 5, "Карманная галактика северного неба."),
];
export const frame: Definition = {
  id: "frost-frame",
  name: "Иней",
  kind: "frame",
  rarity: 2,
  cost: 0,
  category: "frame",
  description: "Серебристая рамка профиля.",
};
export const definitions = [...skins, ...gifts, frame];
export const byId = Object.fromEntries(definitions.map((d) => [d.id, d]));
export function art(d: Definition) {
  return (
    "/art/" +
    (d.kind === "skin"
      ? "skin-" + d.id
      : d.kind === "frame"
        ? "gift-frame"
        : "gift-" + d.id) +
    ".svg"
  );
}
export function chance(source: number, target: number, points: number) {
  if (source <= 0 || target <= source) return 0;
  return Math.min(9500, Math.floor(((source + points) * 9600) / target));
}
export const quests = [
  {
    id: "welcome",
    name: "Добро пожаловать в darkup",
    description: "Зарегистрируйтесь и получите стартовую награду.",
    event: "signup",
    goal: 1,
    stars: 5,
    daily: false,
    box: false,
  },
  {
    id: "first-game",
    name: "Первый запуск",
    description: "Завершите одну игровую попытку.",
    event: "game",
    goal: 1,
    stars: 10,
    daily: false,
    box: true,
  },
  {
    id: "miner",
    name: "Сапёр",
    description: "Откройте пять безопасных клеток в Mines.",
    event: "cells",
    goal: 5,
    stars: 8,
    daily: false,
    box: false,
  },
  {
    id: "aviator",
    name: "Звездолёт",
    description: "Соберите 20 звёзд в полётах.",
    event: "stars",
    goal: 20,
    stars: 12,
    daily: false,
    box: false,
  },
  {
    id: "crossing",
    name: "Переход",
    description: "Пройдите пять люков в Коровке.",
    event: "steps",
    goal: 5,
    stars: 8,
    daily: false,
    box: false,
  },
  {
    id: "upgrade",
    name: "Новая расцветка",
    description: "Получите скин в Upgrader.",
    event: "upgrade",
    goal: 1,
    stars: 10,
    daily: false,
    box: false,
  },
  {
    id: "collector",
    name: "Первый подарок",
    description: "Добавьте первый подарок в коллекцию.",
    event: "gift",
    goal: 1,
    stars: 4,
    daily: false,
    box: false,
  },
  {
    id: "streak",
    name: "Три дня на орбите",
    description: "Посетите платформу три дня подряд.",
    event: "streak",
    goal: 3,
    stars: 15,
    daily: false,
    box: true,
  },
  {
    id: "daily-game",
    name: "Разминка",
    description: "Завершите две партии сегодня.",
    event: "game",
    goal: 2,
    stars: 6,
    daily: true,
    box: false,
  },
  {
    id: "daily-mines",
    name: "Ледовый маршрут",
    description: "Откройте три безопасные клетки сегодня.",
    event: "cells",
    goal: 3,
    stars: 5,
    daily: true,
    box: false,
  },
];
export const achievements = [
  {
    id: "arcade",
    name: "Аркадный пилот",
    goal: 3,
    description: "Завершите три партии.",
  },
  {
    id: "veteran",
    name: "Полярный ветеран",
    goal: 25,
    description: "Завершите 25 партий.",
  },
];
export const caseDefs = [
  {
    id: "field",
    name: "Полевой кейс",
    reward: "whiteout",
    description: "За первый игровой маршрут.",
  },
  {
    id: "polar-box",
    name: "Полярный кейс",
    reward: "diamond",
    description: "За достижения и зимние события.",
  },
];
type Reward =
  | { kind: "stars" | "points"; amount: number }
  | { kind: "item"; item: string }
  | { kind: "vip" | "case" };
export const days: Reward[] = [
  { kind: "stars", amount: 5 },
  { kind: "item", item: "bear" },
  { kind: "stars", amount: 10 },
  { kind: "vip" },
  { kind: "points", amount: 8 },
  { kind: "item", item: "star" },
  { kind: "case" },
  { kind: "item", item: "frost-frame" },
  { kind: "stars", amount: 12 },
  { kind: "item", item: "rocket" },
  { kind: "points", amount: 12 },
  { kind: "item", item: "crown" },
  { kind: "stars", amount: 15 },
  { kind: "item", item: "golden-bear" },
  { kind: "points", amount: 10 },
  { kind: "item", item: "taiga" },
  { kind: "vip" },
  { kind: "item", item: "trophy" },
  { kind: "case" },
  { kind: "stars", amount: 20 },
  { kind: "item", item: "galaxy" },
];
export function rewardName(r: Reward) {
  switch (r.kind) {
    case "stars":
      return r.amount + " звёзд";
    case "points":
      return r.amount + " очк. настройки";
    case "item":
      return byId[r.item].name;
    case "vip":
      return "VIP на 24 часа";
    case "case":
      return "Полярный кейс";
  }
}
export const avatars = [
  "bear",
  "rocket",
  "star",
  "diamond",
  "crown",
  "galaxy",
] as const;
export const utcDay = (d = new Date()) => d.toISOString().slice(0, 10);
export const level = (xp: number) => 1 + Math.floor(xp / 100);
