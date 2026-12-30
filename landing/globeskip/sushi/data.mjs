export const SPRITE_BASE = '/landing/globeskip/sushi/assets/sprites/';

export const INGREDIENTS = [
  { id: 'rice', name: 'Nasi Sushi', short: 'Nasi', color: '#f7f1df' },
  { id: 'nori', name: 'Rumput Laut Nori', short: 'Nori', color: '#1f3a2b' },
  { id: 'salmon', name: 'Salmon', short: 'Salmon', color: '#ff8a65' },
  { id: 'tuna', name: 'Tuna', short: 'Tuna', color: '#c73b4a' },
  { id: 'cucumber', name: 'Timun', short: 'Timun', color: '#7fcf6a' },
  { id: 'avocado', name: 'Alpukat', short: 'Alpukat', color: '#b8d86a' },
  { id: 'tamago', name: 'Telur Tamago', short: 'Tamago', color: '#f6c344' },
  { id: 'shrimp', name: 'Udang Ebi', short: 'Udang', color: '#ff9f80' },
  { id: 'wasabi', name: 'Wasabi', short: 'Wasabi', color: '#71c27a' },
];

export const INGREDIENT_BY_ID = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item]));

export const INGREDIENT_ICONS = {
  rice: '<rect x="5" y="7" width="6" height="6" fill="#fffaf0"/><rect x="3" y="9" width="10" height="4" fill="#ece2c8"/><rect x="6" y="5" width="4" height="2" fill="#fffaf0"/><rect x="7" y="8" width="1" height="1" fill="#d8c9a8"/><rect x="9" y="10" width="1" height="1" fill="#d8c9a8"/>',
  nori: '<rect x="3" y="3" width="10" height="10" fill="#173525"/><rect x="4" y="4" width="8" height="8" fill="#234a35"/><rect x="5" y="5" width="6" height="1" fill="#2f5f45"/><rect x="5" y="10" width="6" height="1" fill="#122a1d"/>',
  salmon: '<rect x="2" y="6" width="12" height="5" fill="#ff8a65"/><rect x="3" y="5" width="10" height="1" fill="#ffb199"/><rect x="5" y="6" width="1" height="5" fill="#ffe1d6"/><rect x="8" y="6" width="1" height="5" fill="#ffe1d6"/><rect x="11" y="6" width="1" height="5" fill="#ffe1d6"/><rect x="2" y="10" width="12" height="1" fill="#d96645"/>',
  tuna: '<rect x="2" y="6" width="12" height="5" fill="#c73b4a"/><rect x="3" y="5" width="10" height="1" fill="#e26a78"/><rect x="5" y="6" width="1" height="5" fill="#f3b5bd"/><rect x="8" y="6" width="1" height="5" fill="#f3b5bd"/><rect x="11" y="6" width="1" height="5" fill="#f3b5bd"/><rect x="2" y="10" width="12" height="1" fill="#962634"/>',
  cucumber: '<rect x="3" y="5" width="10" height="7" fill="#3f8f3a"/><rect x="4" y="5" width="8" height="7" fill="#8ad46f"/><rect x="5" y="6" width="6" height="5" fill="#d7f0b8"/><rect x="7" y="8" width="1" height="1" fill="#a6d67e"/><rect x="9" y="9" width="1" height="1" fill="#a6d67e"/>',
  avocado: '<rect x="4" y="4" width="8" height="9" fill="#3c6b2f"/><rect x="5" y="4" width="6" height="9" fill="#b8d86a"/><rect x="6" y="5" width="4" height="7" fill="#e3ee9a"/><rect x="7" y="8" width="2" height="2" fill="#7a4d2a"/>',
  tamago: '<rect x="3" y="6" width="10" height="6" fill="#f6c344"/><rect x="4" y="5" width="8" height="1" fill="#ffe28a"/><rect x="3" y="10" width="10" height="2" fill="#d99f1f"/><rect x="5" y="8" width="6" height="1" fill="#ffd863"/>',
  shrimp: '<rect x="6" y="4" width="4" height="3" fill="#ff9f80"/><rect x="4" y="6" width="8" height="4" fill="#ff7d5c"/><rect x="3" y="9" width="10" height="3" fill="#ffb199"/><rect x="4" y="8" width="3" height="1" fill="#fff0e8"/><rect x="9" y="8" width="3" height="1" fill="#fff0e8"/><rect x="7" y="11" width="2" height="2" fill="#e85b3e"/>',
  wasabi: '<rect x="6" y="4" width="4" height="3" fill="#a7df9a"/><rect x="4" y="7" width="8" height="4" fill="#71c27a"/><rect x="5" y="6" width="6" height="1" fill="#bcecb0"/><rect x="5" y="10" width="6" height="2" fill="#4f9f5c"/>',
};

export const RECIPES = [
  {
    id: 'salmon-maki',
    name: 'Salmon Maki',
    desc: 'Gulungan nori klasik dengan salmon segar.',
    ingredients: ['rice', 'nori', 'salmon'],
    reward: 28,
    points: 30,
    sprite: 'roll-1.png',
    tier: 'basic',
  },
  {
    id: 'tuna-maki',
    name: 'Tuna Maki',
    desc: 'Tuna merah lembut dalam balutan nasi dan nori.',
    ingredients: ['rice', 'nori', 'tuna'],
    reward: 30,
    points: 32,
    sprite: 'roll-2.png',
    tier: 'basic',
  },
  {
    id: 'kappa-maki',
    name: 'Kappa Maki',
    desc: 'Gulungan timun renyah untuk tamu vegetarian.',
    ingredients: ['rice', 'nori', 'cucumber'],
    reward: 22,
    points: 24,
    sprite: 'roll-3.png',
    tier: 'basic',
  },
  {
    id: 'avocado-maki',
    name: 'Avocado Maki',
    desc: 'Alpukat lembut dengan nasi hangat dan nori.',
    ingredients: ['rice', 'nori', 'avocado'],
    reward: 25,
    points: 26,
    sprite: 'roll-4.png',
    tier: 'basic',
  },
  {
    id: 'tamago-nigiri',
    name: 'Tamago Nigiri',
    desc: 'Telur tamago manis di atas gumpalan nasi.',
    ingredients: ['rice', 'tamago'],
    reward: 24,
    points: 26,
    sprite: 'nigiri-1.png',
    tier: 'basic',
  },
  {
    id: 'ebi-nigiri',
    name: 'Ebi Nigiri',
    desc: 'Udang rebus dengan warna merah muda cerah.',
    ingredients: ['rice', 'shrimp'],
    reward: 27,
    points: 28,
    sprite: 'nigiri-2.png',
    tier: 'basic',
  },
  {
    id: 'california-roll',
    name: 'California Roll',
    desc: 'Alpukat dan udang dibungkus nori gurih.',
    ingredients: ['rice', 'nori', 'avocado', 'shrimp'],
    reward: 44,
    points: 46,
    sprite: 'roll-5.png',
    tier: 'premium',
  },
  {
    id: 'spicy-salmon',
    name: 'Spicy Salmon Roll',
    desc: 'Salmon dengan sentuhan wasabi yang menendang.',
    ingredients: ['rice', 'nori', 'salmon', 'wasabi'],
    reward: 42,
    points: 45,
    sprite: 'roll-6.png',
    tier: 'premium',
  },
  {
    id: 'tempura-roll',
    name: 'Tempura Roll',
    desc: 'Udang renyah, alpukat, dan wasabi pedas.',
    ingredients: ['rice', 'nori', 'shrimp', 'avocado', 'wasabi'],
    reward: 50,
    points: 52,
    sprite: 'nigiri-3.png',
    tier: 'premium',
  },
  {
    id: 'rainbow-roll',
    name: 'Rainbow Roll',
    desc: 'Salmon, tuna, dan alpukat dalam satu gulungan warna.',
    ingredients: ['rice', 'nori', 'salmon', 'tuna', 'avocado'],
    reward: 58,
    points: 60,
    sprite: 'roll-7.png',
    tier: 'premium',
  },
  {
    id: 'deluxe-futomaki',
    name: 'Futomaki Deluxe',
    desc: 'Gulungan jumbo delapan bahan untuk tamu spesial.',
    ingredients: ['rice', 'nori', 'salmon', 'tuna', 'cucumber', 'avocado', 'tamago', 'wasabi'],
    reward: 72,
    points: 78,
    sprite: 'roll-8.png',
    tier: 'premium',
  },
];

export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map((recipe) => [recipe.id, recipe]));

export const DEFAULT_UNLOCKED_RECIPES = RECIPES.filter((r) => r.tier === 'basic').map((r) => r.id);
export const PREMIUM_RECIPE_IDS = RECIPES.filter((r) => r.tier === 'premium').map((r) => r.id);

export const CAREER_LEVELS = [
  {
    id: 1,
    name: 'Sushi Pemula',
    subtitle: 'Kenali lima tahap dasar membuat maki.',
    targetIncome: 160,
    customers: 6,
    timeLimit: 150,
    difficulty: 1,
    spawnInterval: 4.6,
    patience: 34,
    rewardMult: 1,
    maxActive: 3,
    recipes: ['salmon-maki', 'tuna-maki', 'kappa-maki', 'tamago-nigiri'],
    starTargets: [160, 230, 300],
    bonusCoins: 20,
  },
  {
    id: 2,
    name: 'Warung Sushi Kecil',
    subtitle: 'Pelanggan mulai berdatangan lebih cepat.',
    targetIncome: 320,
    customers: 9,
    timeLimit: 180,
    difficulty: 1.35,
    spawnInterval: 4,
    patience: 30,
    rewardMult: 1,
    maxActive: 3,
    recipes: ['salmon-maki', 'tuna-maki', 'kappa-maki', 'avocado-maki', 'tamago-nigiri', 'ebi-nigiri'],
    starTargets: [320, 420, 520],
    bonusCoins: 35,
  },
  {
    id: 3,
    name: 'Restoran Ramai',
    subtitle: 'Meja penuh dan dapur harus bergerak sigap.',
    targetIncome: 540,
    customers: 12,
    timeLimit: 200,
    difficulty: 1.7,
    spawnInterval: 3.4,
    patience: 26,
    rewardMult: 1.05,
    maxActive: 3,
    recipes: 'unlocked',
    starTargets: [540, 690, 840],
    bonusCoins: 50,
  },
  {
    id: 4,
    name: 'Sushi Master',
    subtitle: 'Uji ketepatan resep dan kecepatan tangan.',
    targetIncome: 820,
    customers: 15,
    timeLimit: 220,
    difficulty: 2.05,
    spawnInterval: 2.9,
    patience: 22,
    rewardMult: 1.1,
    maxActive: 3,
    recipes: 'unlocked',
    starTargets: [820, 1030, 1240],
    bonusCoins: 70,
  },
  {
    id: 5,
    name: 'Festival Kuliner Jepang',
    subtitle: 'Antrean panjang di panggung utama festival.',
    targetIncome: 1180,
    customers: 18,
    timeLimit: 240,
    difficulty: 2.4,
    spawnInterval: 2.4,
    patience: 19,
    rewardMult: 1.15,
    maxActive: 3,
    recipes: 'unlocked',
    starTargets: [1180, 1450, 1750],
    bonusCoins: 100,
  },
];

export const CAREER_LEVEL_BY_ID = Object.fromEntries(CAREER_LEVELS.map((level) => [level.id, level]));

export const ENDLESS_CONFIG = {
  name: 'Tanpa Batas',
  targetIncome: 0,
  customers: Infinity,
  timeLimit: null,
  difficulty: 1.5,
  spawnInterval: 3.6,
  patience: 26,
  rewardMult: 1.1,
  maxActive: 3,
  recipes: 'unlocked',
  maxLeft: 5,
  starTargets: null,
  bonusCoins: 0,
};

export const SHOP_ITEMS = [
  { id: 'recipe-california', category: 'resep', slot: 'recipe', recipeId: 'california-roll', name: 'Resep California Roll', desc: 'Buka resep alpukat dan udang dengan harga jual tinggi.', cost: 120 },
  { id: 'recipe-spicy-salmon', category: 'resep', slot: 'recipe', recipeId: 'spicy-salmon', name: 'Resep Spicy Salmon Roll', desc: 'Salmon dan wasabi untuk lidah pemberani.', cost: 150 },
  { id: 'recipe-tempura', category: 'resep', slot: 'recipe', recipeId: 'tempura-roll', name: 'Resep Tempura Roll', desc: 'Udang renyah dengan alpukat dan wasabi.', cost: 180 },
  { id: 'recipe-rainbow', category: 'resep', slot: 'recipe', recipeId: 'rainbow-roll', name: 'Resep Rainbow Roll', desc: 'Tiga warna ikan dalam satu gulungan.', cost: 220 },
  { id: 'recipe-deluxe', category: 'resep', slot: 'recipe', recipeId: 'deluxe-futomaki', name: 'Resep Futomaki Deluxe', desc: 'Resep paling rumit dengan bayaran tertinggi.', cost: 300 },
  { id: 'decor-classic', category: 'dekorasi', slot: 'decor', value: 'classic', name: 'Lentera Merah Klasik', desc: 'Interior kayu hangat dengan lentera merah.', cost: 0, default: true },
  { id: 'decor-sakura', category: 'dekorasi', slot: 'decor', value: 'sakura', name: 'Lentera Sakura', desc: 'Lentera merah muda dan noren bunga sakura.', cost: 90 },
  { id: 'decor-indigo', category: 'dekorasi', slot: 'decor', value: 'indigo', name: 'Noren Indigo', desc: 'Tirai indigo dengan aksen emas.', cost: 110 },
  { id: 'decor-neko', category: 'dekorasi', slot: 'decor', value: 'neko', name: 'Patung Maneki Neko', desc: 'Kucing keberuntungan di meja kasir.', cost: 170 },
  { id: 'decor-bonsai', category: 'dekorasi', slot: 'decor', value: 'bonsai', name: 'Bonsai Meja', desc: 'Pohon bonsai kecil di samping piring.', cost: 140 },
  { id: 'variant-classic', category: 'varian', slot: 'variant', value: 'classic', name: 'Seragam Putih Klasik', desc: 'Seragam chef putih bersih.', cost: 0, default: true },
  { id: 'variant-headband', category: 'varian', slot: 'variant', value: 'headband', name: 'Ikat Kepala Chef', desc: 'Ikat kepala merah untuk dapur yang panas.', cost: 70 },
  { id: 'variant-navy', category: 'varian', slot: 'variant', value: 'navy', name: 'Seragam Biru', desc: 'Seragam biru tua bergaya restoran tepi laut.', cost: 100 },
  { id: 'plate-wood', category: 'varian', slot: 'plate', value: 'wood', name: 'Papan Kayu', desc: 'Papan saji kayu tradisional.', cost: 0, default: true },
  { id: 'plate-ceramic', category: 'varian', slot: 'plate', value: 'ceramic', name: 'Piring Keramik', desc: 'Piring keramik biru putih.', cost: 80 },
  { id: 'plate-lacquer', category: 'varian', slot: 'plate', value: 'lacquer', name: 'Piring Lacquer Merah', desc: 'Piring kayu berlapis merah mengilap.', cost: 95 },
];

export const SHOP_ITEM_BY_ID = Object.fromEntries(SHOP_ITEMS.map((item) => [item.id, item]));

export const SHOP_CATEGORIES = [
  { id: 'resep', label: 'Resep' },
  { id: 'dekorasi', label: 'Dekorasi' },
  { id: 'varian', label: 'Varian' },
];

export const ACHIEVEMENTS = [
  { id: 'first-order', name: 'Pesanan Pertama', desc: 'Sajikan satu pesanan pelanggan.', check: (s) => s.totalServed >= 1 },
  { id: 'ten-orders', name: 'Dapur Hangat', desc: 'Sajikan 10 pesanan.', check: (s) => s.totalServed >= 10 },
  { id: 'combo-5', name: 'Tangan Sigap', desc: 'Capai kombo 5 pesanan berturut-turut.', check: (s) => s.bestCombo >= 5 },
  { id: 'three-stars', name: 'Bintang Tiga', desc: 'Raih 3 bintang di satu level Karir.', check: (s) => Object.values(s.levels).some((lv) => lv.stars >= 3) },
  { id: 'recipe-collector', name: 'Kolektor Resep', desc: 'Buka 3 resep premium.', check: (s) => s.unlockedRecipes.filter((id) => PREMIUM_RECIPE_IDS.includes(id)).length >= 3 },
  { id: 'shop-owner', name: 'Penata Restoran', desc: 'Beli 2 item toko.', check: (s) => s.purchases.filter((id) => !SHOP_ITEM_BY_ID[id]?.default).length >= 2 },
  { id: 'endless-1000', name: 'Layani Tanpa Henti', desc: 'Cetak skor 1.000 di mode Tanpa Batas.', check: (s) => s.highScore >= 1000 },
  { id: 'festival-star', name: 'Bintang Festival', desc: 'Selesaikan level Festival Kuliner Jepang.', check: (s) => (s.levels[5]?.stars ?? 0) >= 1 },
  { id: 'career-master', name: 'Sushi Master Sejati', desc: 'Selesaikan semua 5 level Karir.', check: (s) => [1, 2, 3, 4, 5].every((id) => (s.levels[id]?.stars ?? 0) >= 1) },
  { id: 'daily-chef', name: 'Chef Harian', desc: 'Selesaikan satu level Karir hari ini.', check: (s) => Boolean(s.dailyCareerIso) },
];

export const CUSTOMER_NAMES = ['Aiko', 'Kenji', 'Sora', 'Hana', 'Rina', 'Takeshi', 'Yuki', 'Mika'];

export const CUSTOMERS = CUSTOMER_NAMES.map((name, index) => ({
  id: `customer-${index + 1}`,
  name,
  sprite: `${SPRITE_BASE}customer-${index + 1}.png`,
}));

export const SOUNDTRACK = {
  url: '/landing/globeskip/sushi/assets/audio/asian-oriental.mp3',
  title: 'Asian Oriental 1',
  creator: 'Tozan',
  license: 'CC0 1.0',
  source: 'https://opengameart.org/content/asianoriental1',
};

export const CREDIT_LINES = [
  { asset: 'Pixel Art Sushi Pack (sushi roll, nigiri, tray, wasabi, soy, sake, sticks)', creator: 'karsiori', license: 'CC0 1.0', source: 'https://karsiori.itch.io/free-pixel-art-sushi-pack' },
  { asset: 'Restaurant Customers Staff (8 customer sprites, chef, waiter)', creator: 'kangaru111', license: 'CC0 1.0', source: 'https://opengameart.org/content/resturant-customers-staff' },
  { asset: 'Asian Oriental 1 (musik latar)', creator: 'Tozan', license: 'CC0 1.0', source: 'https://opengameart.org/content/asianoriental1' },
  { asset: 'Latar restoran, pisau dapur knife.png, roll-7 Rainbow Roll, roll-8 Futomaki Deluxe, ikon bahan, animasi, dan efek suara', creator: 'Dibuat orisinal untuk Sapa Asia', license: 'Milik proyek', source: 'landing/globeskip/sushi/render.mjs + audio.mjs' },
];

export function getRecipesForSession(config, unlockedRecipes = DEFAULT_UNLOCKED_RECIPES) {
  const unlocked = new Set(unlockedRecipes);
  const allowed = Array.isArray(config.recipes)
    ? config.recipes.filter((id) => RECIPE_BY_ID[id] && (unlocked.has(id) || RECIPE_BY_ID[id].tier === 'basic'))
    : RECIPES.filter((recipe) => unlocked.has(recipe.id)).map((recipe) => recipe.id);
  return allowed.length > 0 ? allowed : [...DEFAULT_UNLOCKED_RECIPES];
}
