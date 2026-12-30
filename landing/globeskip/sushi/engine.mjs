import {
  CAREER_LEVEL_BY_ID,
  CAREER_LEVELS,
  CUSTOMERS,
  DEFAULT_UNLOCKED_RECIPES,
  ENDLESS_CONFIG,
  INGREDIENT_BY_ID,
  RECIPE_BY_ID,
  getRecipesForSession,
} from './data.mjs';

export const CUT_TARGET = 3;
export const WRONG_PENALTY = 8;

export const PREP_STAGES = [
  { id: 'rice', label: 'Siapkan Nasi' },
  { id: 'ingredients', label: 'Tambah Bahan' },
  { id: 'roll', label: 'Gulung Sushi' },
  { id: 'cut', label: 'Potong Sushi' },
  { id: 'serve', label: 'Sajikan Sushi' },
];

let sessionSeq = 0;

export function createRng(seed = 1) {
  let state = (Number(seed) || 1) >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pushEvent(session, type, text, extra = {}) {
  session.events.push({ type, text, at: session.elapsed, ...extra });
  if (session.events.length > 40) session.events.shift();
  session.feedback = { type, text, at: session.elapsed, ...extra };
}

function resetPrep(session) {
  session.prep = { stageIndex: 0, addedIngredients: [], cutCount: 0 };
}

export function createSession(mode = 'career', levelId = 1, opts = {}) {
  const level = mode === 'career' ? CAREER_LEVEL_BY_ID[levelId] || CAREER_LEVELS[0] : null;
  const base = level || ENDLESS_CONFIG;
  const unlocked = Array.isArray(opts.unlockedRecipes) ? opts.unlockedRecipes : DEFAULT_UNLOCKED_RECIPES;
  const config = {
    ...base,
    recipes: getRecipesForSession(base, unlocked),
  };
  const rng = typeof opts.rng === 'function' ? opts.rng : createRng(opts.seed ?? Date.now());
  const session = {
    id: `sushi-${Date.now()}-${++sessionSeq}`,
    mode,
    levelId: mode === 'career' ? config.id : null,
    config,
    rng,
    status: 'playing',
    endReason: '',
    elapsed: 0,
    remainingTime: Number.isFinite(config.timeLimit) ? config.timeLimit : null,
    income: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    orders: [],
    activeOrderId: null,
    prep: { stageIndex: 0, addedIngredients: [], cutCount: 0 },
    spawnTimer: 0,
    spawnedCount: 0,
    nextOrderId: 1,
    lastRecipeId: '',
    stats: { served: 0, left: 0, wrong: 0, correct: 0, fast: 0, coinsEarned: 0 },
    events: [],
    feedback: null,
  };
  spawnOrder(session);
  session.spawnTimer = config.spawnInterval;
  return session;
}

function canSpawn(session) {
  const { config } = session;
  if (session.status !== 'playing') return false;
  if (Number.isFinite(config.customers) && session.spawnedCount >= config.customers) return false;
  return session.orders.length < config.maxActive;
}

function pickRecipeId(session) {
  const pool = session.config.recipes;
  if (pool.length <= 1) return pool[0];
  const filtered = pool.filter((id) => id !== session.lastRecipeId);
  const picked = filtered[Math.floor(session.rng() * filtered.length)] || pool[0];
  return picked;
}

export function spawnOrder(session) {
  if (!canSpawn(session)) return null;
  const { config, rng } = session;
  const recipeId = pickRecipeId(session);
  const recipe = RECIPE_BY_ID[recipeId];
  const customer = CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)] || CUSTOMERS[0];
  const quantity = config.difficulty >= 1.5 && rng() < 0.32 ? 2 : 1;
  const patienceMax = Number.isFinite(config.patience) ? config.patience : Infinity;
  const order = {
    id: `order-${session.nextOrderId++}`,
    recipeId,
    recipeName: recipe.name,
    recipeSprite: recipe.sprite,
    ingredients: [...recipe.ingredients],
    rewardBase: recipe.reward,
    pointsBase: recipe.points,
    customerId: customer.id,
    customerName: customer.name,
    customerSprite: customer.sprite,
    quantity,
    patienceMax,
    patienceLeft: patienceMax,
    age: 0,
    state: 'waiting',
  };
  session.orders.push(order);
  session.spawnedCount += 1;
  session.lastRecipeId = recipeId;
  pushEvent(session, 'order', `${customer.name} memesan ${recipe.name} x${quantity}.`, { orderId: order.id });
  return order;
}

export function endSession(session, reason = 'complete') {
  if (session.status !== 'playing') return session;
  session.status = reason === 'failed' ? 'failed' : 'completed';
  session.endReason = reason;
  const text =
    reason === 'failed'
      ? 'Terlalu banyak pelanggan pergi.'
      : reason === 'time'
        ? 'Waktu habis.'
        : 'Semua pelanggan sudah dilayani.';
  pushEvent(session, 'end', text);
  return session;
}

function checkCompletion(session) {
  const { config } = session;
  if (session.status !== 'playing') return;
  if (Number.isFinite(config.customers) && session.spawnedCount >= config.customers && session.orders.length === 0) {
    endSession(session, 'complete');
  }
}

function handleLeaves(session, step) {
  const expired = [];
  for (const order of session.orders) {
    order.age += step;
    if (!Number.isFinite(order.patienceMax)) continue;
    order.patienceLeft = Math.max(0, order.patienceLeft - step);
    if (order.patienceLeft <= 0) expired.push(order);
  }
  if (expired.length === 0) return;
  for (const order of expired) {
    order.state = 'left';
    session.stats.left += 1;
    session.combo = 0;
    if (session.activeOrderId === order.id) {
      session.activeOrderId = null;
      resetPrep(session);
    }
    pushEvent(session, 'leave', `${order.customerName} pergi karena terlalu lama menunggu.`, { orderId: order.id });
  }
  const expiredIds = new Set(expired.map((o) => o.id));
  session.orders = session.orders.filter((o) => !expiredIds.has(o.id));
  if (session.mode === 'endless' && session.stats.left >= session.config.maxLeft) {
    endSession(session, 'failed');
  }
}

export function tick(session, dt) {
  if (!session || session.status !== 'playing') return session;
  const step = Math.max(0, Math.min(Number(dt) || 0, 60));
  if (step <= 0) return session;
  session.elapsed += step;
  if (session.remainingTime !== null) {
    session.remainingTime = Math.max(0, session.remainingTime - step);
    if (session.remainingTime <= 0) {
      endSession(session, 'time');
      return session;
    }
  }
  handleLeaves(session, step);
  if (session.status !== 'playing') return session;
  session.spawnTimer -= step;
  if (session.spawnTimer <= 0 && canSpawn(session)) {
    spawnOrder(session);
    session.spawnTimer = session.config.spawnInterval * (0.85 + session.rng() * 0.3);
  }
  if (canSpawn(session) && session.orders.length === 0) {
    session.spawnTimer = Math.min(session.spawnTimer, 0.6);
  }
  checkCompletion(session);
  return session;
}

export function getActiveOrder(session) {
  return session?.orders.find((o) => o.id === session.activeOrderId) || null;
}

export function selectOrder(session, orderId) {
  if (!session || session.status !== 'playing') return { ok: false, reason: 'inactive' };
  const order = session.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, reason: 'missing', message: 'Pesanan sudah tidak tersedia.' };
  session.activeOrderId = order.id;
  resetPrep(session);
  return { ok: true, order };
}

function stageError(expected, message) {
  return { ok: false, reason: 'stage', expected, message };
}

export function prepareRice(session) {
  if (session.status !== 'playing') return { ok: false, reason: 'inactive', message: 'Permainan tidak aktif.' };
  if (!getActiveOrder(session)) return { ok: false, reason: 'no-order', message: 'Pilih pesanan pelanggan lebih dulu.' };
  if (session.prep.stageIndex !== 0) return stageError(0, 'Nasi sudah disiapkan.');
  session.prep.stageIndex = 1;
  pushEvent(session, 'rice', 'Nasi sushi siap dibentuk.');
  return { ok: true, stageIndex: 1 };
}

export function addIngredient(session, ingredientId) {
  if (session.prep.stageIndex !== 1) return stageError(1, 'Tahap menambah bahan belum aktif.');
  if (!INGREDIENT_BY_ID[ingredientId]) return { ok: false, reason: 'unknown', message: 'Bahan tidak dikenal.' };
  if (session.prep.addedIngredients.includes(ingredientId)) {
    return { ok: false, reason: 'duplicate', message: 'Bahan itu sudah ada di gulungan.' };
  }
  session.prep.addedIngredients.push(ingredientId);
  pushEvent(session, 'ingredient', `${INGREDIENT_BY_ID[ingredientId].name} ditambahkan.`, {
    ingredientId,
    added: [...session.prep.addedIngredients],
  });
  return { ok: true, addedIngredients: [...session.prep.addedIngredients] };
}

export function removeIngredient(session, ingredientId) {
  if (session.prep.stageIndex !== 1) return stageError(1, 'Tahap menambah bahan belum aktif.');
  if (!session.prep.addedIngredients.includes(ingredientId)) {
    return { ok: false, reason: 'missing', message: 'Bahan itu belum ditambahkan.' };
  }
  session.prep.addedIngredients = session.prep.addedIngredients.filter((id) => id !== ingredientId);
  return { ok: true, addedIngredients: [...session.prep.addedIngredients] };
}

function applyWrong(session, type, text) {
  session.stats.wrong += 1;
  session.combo = 0;
  session.score = Math.max(0, session.score - WRONG_PENALTY);
  pushEvent(session, type, text, { penalty: WRONG_PENALTY });
  return {
    ok: false,
    reason: type,
    message: text,
    penalty: WRONG_PENALTY,
    score: session.score,
  };
}

export function confirmIngredients(session) {
  if (session.prep.stageIndex !== 1) return stageError(2, 'Tahap menambah bahan belum aktif.');
  const order = getActiveOrder(session);
  if (!order) return { ok: false, reason: 'no-order', message: 'Pilih pesanan pelanggan lebih dulu.' };
  const expected = new Set(order.ingredients);
  const added = new Set(session.prep.addedIngredients);
  const missing = order.ingredients.filter((id) => !added.has(id));
  const extra = session.prep.addedIngredients.filter((id) => !expected.has(id));
  if (missing.length > 0) {
    const names = missing.map((id) => INGREDIENT_BY_ID[id].short).join(', ');
    return applyWrong(session, 'incomplete', `Bahan kurang: ${names}. Resep ${order.recipeName} belum lengkap.`);
  }
  if (extra.length > 0) {
    const names = extra.map((id) => INGREDIENT_BY_ID[id].short).join(', ');
    return applyWrong(session, 'wrong', `Bahan tidak cocok: ${names}. Resep ${order.recipeName} gagal.`);
  }
  session.prep.stageIndex = 2;
  session.stats.correct += 1;
  pushEvent(session, 'correct', `Resep ${order.recipeName} tepat. Siap digulung.`);
  return { ok: true, stageIndex: 2 };
}

export function rollSushi(session) {
  if (session.prep.stageIndex !== 2) return stageError(2, 'Resep belum siap digulung.');
  session.prep.stageIndex = 3;
  session.prep.cutCount = 0;
  pushEvent(session, 'roll', 'Gulungan sushi dibentuk rapi.');
  return { ok: true, stageIndex: 3 };
}

export function cutSushi(session) {
  if (session.prep.stageIndex !== 3) return stageError(3, 'Gulungan belum siap dipotong.');
  session.prep.cutCount = Math.min(CUT_TARGET, session.prep.cutCount + 1);
  const done = session.prep.cutCount >= CUT_TARGET;
  if (done) session.prep.stageIndex = 4;
  pushEvent(session, done ? 'cut-done' : 'cut', done ? 'Sushi terpotong rapi dan siap disajikan.' : `Potongan ${session.prep.cutCount}/${CUT_TARGET}.`, {
    cutCount: session.prep.cutCount,
    done,
  });
  return { ok: true, cutCount: session.prep.cutCount, target: CUT_TARGET, done, stageIndex: session.prep.stageIndex };
}

export function serveSushi(session) {
  if (session.prep.stageIndex !== 4) return stageError(4, 'Sushi belum selesai dipotong.');
  const order = getActiveOrder(session);
  if (!order) return { ok: false, reason: 'no-order', message: 'Pilih pesanan pelanggan lebih dulu.' };
  const { config } = session;
  const base = Math.round(order.rewardBase * order.quantity * config.rewardMult);
  const ratio = Number.isFinite(order.patienceMax) && order.patienceMax > 0 ? order.patienceLeft / order.patienceMax : 1;
  const fast = Number.isFinite(order.patienceMax) && ratio >= 0.45;
  const fastBonus = fast ? Math.round(base * 0.15) : 0;
  const nextCombo = session.combo + 1;
  const comboBonus = Math.min(12, Math.max(0, (nextCombo - 1) * 2));
  const reward = base + fastBonus + comboBonus;
  const points = Math.round(order.pointsBase * order.quantity) + (fast ? 10 : 0) + comboBonus;
  session.income += reward;
  session.score += points;
  session.combo = nextCombo;
  session.bestCombo = Math.max(session.bestCombo, nextCombo);
  session.stats.served += 1;
  if (fast) session.stats.fast += 1;
  session.stats.coinsEarned += Math.max(2, Math.round(reward * 0.25));
  order.state = 'served';
  session.orders = session.orders.filter((o) => o.id !== order.id);
  session.activeOrderId = null;
  resetPrep(session);
  pushEvent(session, 'serve', `${order.recipeName} disajikan. +${reward} koin${fast ? ' bonus cepat' : ''}.`, {
    orderId: order.id,
    reward,
    points,
    fast,
    combo: nextCombo,
  });
  checkCompletion(session);
  return { ok: true, reward, points, fast, combo: nextCombo, order };
}

export function computeStars(income, starTargets) {
  if (!Array.isArray(starTargets) || starTargets.length < 3) return 0;
  if (income >= starTargets[2]) return 3;
  if (income >= starTargets[1]) return 2;
  if (income >= starTargets[0]) return 1;
  return 0;
}

export function getStageStatuses(session) {
  const stage = session?.prep?.stageIndex ?? 0;
  return PREP_STAGES.map((item, index) => ({
    ...item,
    index,
    status: index < stage ? 'done' : index === stage ? 'active' : 'pending',
  }));
}

export function summarizeSession(session) {
  const { config, mode, status } = session;
  const career = mode === 'career';
  const failed = status === 'failed';
  const stars = career && !failed ? computeStars(session.income, config.starTargets) : 0;
  const passed = career ? !failed && session.income >= config.targetIncome : !failed;
  const bonus = passed && career ? config.bonusCoins : 0;
  const endlessBonus = passed && mode === 'endless' ? Math.floor(session.score / 50) : 0;
  const coins = session.stats.coinsEarned + bonus + endlessBonus;
  return {
    sessionId: session.id,
    mode,
    levelId: session.levelId,
    levelName: config.name,
    status,
    endReason: session.endReason,
    passed,
    stars,
    income: session.income,
    score: session.score,
    served: session.stats.served,
    left: session.stats.left,
    wrong: session.stats.wrong,
    fast: session.stats.fast,
    bestCombo: session.bestCombo,
    coins,
    bonusCoins: bonus,
    duration: Math.round(session.elapsed * 10) / 10,
    starTargets: config.starTargets || null,
    targetIncome: config.targetIncome || 0,
  };
}
