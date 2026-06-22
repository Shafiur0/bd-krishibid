export interface MarketTrend {
  m: string;
  price: number;
}

export interface MarketDetail {
  name: string;
  price: number;
}

export interface CropMarketInfo {
  name_bn: string;
  unit: string;
  markets: MarketDetail[];
  trend: MarketTrend[];
  advice: string;
  bestMarket: string;
}

export const MARKET_PRICES: Record<string, CropMarketInfo> = {
  paddy: {
    name_bn: "ধান",
    unit: "মণ",
    markets: [
      { name: "ঢাকা (কারওয়ান বাজার)", price: 1250 },
      { name: "বগুড়া হাট", price: 1180 },
      { name: "দিনাজপুর", price: 1150 },
    ],
    trend: [
      { m: "জানু", price: 1100 },
      { m: "ফেব", price: 1120 },
      { m: "মার্চ", price: 1090 },
      { m: "এপ্রিল", price: 1160 },
      { m: "মে", price: 1210 },
      { m: "জুন", price: 1250 },
    ],
    advice: "দাম বাড়ছে — আরও ১–২ সপ্তাহ অপেক্ষা করলে ভালো দাম পেতে পারেন।",
    bestMarket: "ঢাকা (কারওয়ান বাজার)",
  },
  potato: {
    name_bn: "আলু",
    unit: "কেজি",
    markets: [
      { name: "মুন্সিগঞ্জ", price: 28 },
      { name: "ঢাকা", price: 35 },
      { name: "রংপুর", price: 25 },
    ],
    trend: [
      { m: "জানু", price: 22 },
      { m: "ফেব", price: 20 },
      { m: "মার্চ", price: 24 },
      { m: "এপ্রিল", price: 30 },
      { m: "মে", price: 33 },
      { m: "জুন", price: 35 },
    ],
    advice: "এখন দাম ভালো — দ্রুত বিক্রি করার উপযুক্ত সময়।",
    bestMarket: "ঢাকা",
  },
  onion: {
    name_bn: "পেঁয়াজ",
    unit: "কেজি",
    markets: [
      { name: "পাবনা", price: 55 },
      { name: "ঢাকা", price: 70 },
      { name: "ফরিদপুর", price: 58 },
    ],
    trend: [
      { m: "জানু", price: 45 },
      { m: "ফেব", price: 50 },
      { m: "মার্চ", price: 48 },
      { m: "এপ্রিল", price: 60 },
      { m: "মে", price: 65 },
      { m: "জুন", price: 70 },
    ],
    advice: "চাহিদা বাড়ছে — ঢাকার বাজারে বিক্রি করলে বেশি লাভ।",
    bestMarket: "ঢাকা",
  },
};

export const OFFICERS = [
  {
    id: 1,
    name: "কৃষিবিদ রফিকুল ইসলাম",
    district: "ঢাকা",
    specialty: "ধান ও গম",
    fee: 100,
    rating: 4.8,
  },
  {
    id: 2,
    name: "কৃষিবিদ সালমা আক্তার",
    district: "বগুড়া",
    specialty: "সবজি ও আলু",
    fee: 150,
    rating: 4.9,
  },
  {
    id: 3,
    name: "কৃষিবিদ আব্দুল করিম",
    district: "রংপুর",
    specialty: "ভুট্টা ও পাট",
    fee: 80,
    rating: 4.6,
  },
];

export const OUTBREAKS = [
  { district: "বগুড়া", disease: "ধানের ব্লাস্ট রোগ", cases: 42, level: "high" },
  { district: "ঢাকা", disease: "টমেটো পাতার দাগ", cases: 18, level: "medium" },
  { district: "রংপুর", disease: "আলুর লেট ব্লাইট", cases: 31, level: "high" },
  { district: "খুলনা", disease: "পেঁয়াজের পার্পল ব্লচ", cases: 9, level: "low" },
  { district: "রাজশাহী", disease: "আমের অ্যানথ্রাকনোজ", cases: 14, level: "medium" },
];
