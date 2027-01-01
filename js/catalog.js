export const YEAR_TARGET = 25000;

const ILK = rakats => ({ id: 'ilkSunnet', name: 'Sünnet', rakats });
const FARZ = rakats => ({ id: 'farz', name: 'Farz', rakats });
const SON = rakats => ({ id: 'sonSunnet', name: 'Son sünnet', rakats });

export const PRAYERS = [
  { id: 'sabah', name: 'Sabah', parts: [ILK(2), FARZ(2)] },
  { id: 'ogle', name: 'Öğle', parts: [ILK(4), FARZ(4), SON(2)] },
  { id: 'ikindi', name: 'İkindi', parts: [ILK(4), FARZ(4)] },
  { id: 'aksam', name: 'Akşam', parts: [FARZ(3), { ...SON(2), name: 'Sünnet' }] },
  { id: 'yatsi', name: 'Yatsı', parts: [ILK(4), FARZ(4), SON(2), { id: 'vitir', name: 'Vitir', rakats: 3 }] },
];

export const NAFILE = [
  { id: 'teheccud', name: 'Teheccüd', defaultRakats: 2 },
  { id: 'israk', name: 'İşrak', defaultRakats: 2 },
  { id: 'duha', name: 'Duha (Kuşluk)', defaultRakats: 2 },
  { id: 'evvabin', name: 'Evvabin', defaultRakats: 6 },
  { id: 'teravih', name: 'Teravih', defaultRakats: 20 },
  { id: 'tahiyyetulMescid', name: 'Tahiyyetül mescid', defaultRakats: 2 },
  { id: 'hacet', name: 'Hacet', defaultRakats: 2 },
  { id: 'istihare', name: 'İstihare', defaultRakats: 2 },
  { id: 'tovbe', name: 'Tövbe', defaultRakats: 2 },
];

// "points" puan, her "per" birim için verilir.
const counter = (id, name, unit, points, per) => ({ id, name, unit, points, per, step: per });
export const COUNTERS = [
  counter('kuran', "Kur'an", 'sayfa', 1, 1),
  counter('meal', 'Meal', 'sayfa', 1, 2),
  counter('hadis', 'Hadis', 'adet', 1, 1),
  counter('kitap', 'Kitap', 'sayfa', 1, 5),
  counter('sadaka', 'Sadaka', 'adet', 5, 1),
  counter('zikir', 'Toplu zikir / sohbet', 'adet', 20, 1),
  counter('yardim', 'Yardım etkinliği', 'adet', 50, 1),
  counter('ezber', 'Ezberlenen sure', 'adet', 50, 1),
  counter('sosyal', 'Sosyal medya', 'dakika', -1, 10),
];

export const GOALS = [
  { id: 'vakit', name: 'Vakit namazları', target: 18250 },
  { id: 'cemaat', name: 'Cemaat ek puanı', target: 2080 },
  { id: 'teravih', name: 'Teravih', target: 1500 },
  { id: 'kuran', name: "Kur'an", target: 1208 },
  { id: 'nafile', name: 'Nafile namazlar', target: 520 },
  { id: 'kitap', name: 'Kitap', target: 400 },
  { id: 'sadaka', name: 'Sadaka', target: 260 },
  { id: 'zikir', name: 'Toplu zikir / sohbet', target: 240 },
  { id: 'yardim', name: 'Yardım etkinliği', target: 100 },
  { id: 'ezber', name: 'Ezberlenen sure', target: 100 },
  { id: 'ramazan', name: 'Ramazan orucu', target: 87 },
  { id: 'nafileOruc', name: 'Nafile oruç', target: 50 },
  { id: 'hadis', name: 'Hadis', target: null },
  { id: 'meal', name: 'Meal', target: null },
  { id: 'sosyal', name: 'Sosyal medya', target: null },
];
