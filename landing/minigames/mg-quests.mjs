import { TOTAL_ARTIFACTS, TOTAL_LANTERNS } from './mg-storage.mjs';

export const MAIN_QUESTS = [
  {
    id: 'quest-1',
    chapter: 'Bab 1',
    title: 'Gerbang Balai Agung Nusantara',
    npcId: 'npc-nara',
    npcName: 'Nara · Pemandu Festival',
    island: 'Kota Festival Nusantara',
    objective: 'Masuk ke Balai Agung Sapa Asia (utara Alun-Alun) lalu buka Papan Misi & Museum atau duduk sejenak di bangku.',
    where: 'Berjalan lurus ke utara dari Alun-Alun (x: 0, z: -18) melewati pintu gerbang merah Balai Agung.',
    targetX: 0,
    targetZ: -18,
    xp: 40,
    checkProgress: st => {
      const done = (st.visitedHouses?.includes('grand-hall') ? 1 : 0) + (st.satOnChair || st.litLanterns.length > 0 ? 1 : 0);
      return { current: Math.min(2, done), target: 2, complete: done >= 2 };
    },
  },
  {
    id: 'quest-2',
    chapter: 'Bab 2',
    title: 'Menyalakan Cahaya Lembah Lentera',
    npcId: 'npc-nara',
    npcName: 'Nara · Pemandu Festival',
    island: 'Kota Festival & 5 Pulau',
    objective: 'Nyalakan minimal 3 dari 10 Lentera Festival yang tersebar di seluruh pulau untuk memeriahkan malam festival.',
    where: 'Ikuti cahaya lentera emas di Alun-Alun, dekat Kedai Ramen, Kios Suvenir, atau pulau luar.',
    targetX: 46,
    targetZ: -18,
    xp: 55,
    checkProgress: st => {
      const n = st.litLanterns?.length || 0;
      return { current: Math.min(3, n), target: 3, complete: n >= 3 };
    },
  },
  {
    id: 'quest-3',
    chapter: 'Bab 3',
    title: 'Jamuan Dapur & Kios Jalur Sutra',
    npcId: 'npc-witness-0',
    npcName: 'Pedagang Rempah Bazar',
    island: 'Kota Festival Nusantara',
    objective: 'Sajikan minimal 1 hidangan di Kedai Ramen / Rumah Jamuan (timur plaza) dan selesaikan 1 transaksi di Kios Suvenir (barat plaza).',
    where: 'Rumah Jamuan & Kedai Ramen di sisi timur (x: 56, z: 42), Kios Suvenir di sisi barat (x: -54, z: 40).',
    targetX: 56,
    targetZ: 42,
    xp: 60,
    checkProgress: st => {
      const n = (st.servedStalls?.length >= 1 ? 1 : 0) + (st.shopCurrencies?.length >= 1 ? 1 : 0);
      return { current: n, target: 2, complete: n >= 2 };
    },
  },
  {
    id: 'quest-4',
    chapter: 'Bab 4',
    title: 'Ekspedisi Tanjung Sakura & Katapel',
    npcId: 'npc-tea-master',
    npcName: 'Sensei Hana · Rumah Teh Sakura',
    island: 'Tanjung Sakura & Teh (Timur Laut)',
    objective: 'Seberangi Jembatan Timur Laut ke Rumah Teh Sakura Agung (x: 208, z: -96), selesaikan 1 Upacara Teh, lalu coba luncurkan Katapel!',
    where: 'Dari Kota Festival jalan ke timur laut lewat Jembatan Timur Laut atau berenang melintasi teluk.',
    targetX: 208,
    targetZ: -96,
    xp: 75,
    checkProgress: st => {
      const n = (st.teaCeremonies?.length >= 1 ? 1 : 0) + ((st.catapultLaunches || 0) >= 1 ? 1 : 0);
      return { current: n, target: 2, complete: n >= 2 };
    },
  },
  {
    id: 'quest-5',
    chapter: 'Bab 5',
    title: 'Observatorium Barat & Bukit Kincir',
    npcId: 'npc-astro-guide',
    npcName: 'Astronom Farid · Observatorium',
    island: 'Pulau Observatorium & Kincir Utara',
    objective: 'Amati 1 kawasan Asia lewat Teleskop Barat (-212, 48), pecahkan 1 Kasus Detektif, dan kunjungi Balai Kincir Utara (-104, -194).',
    where: 'Lewati Jembatan Barat ke Pulau Observatorium atau meluncur memakai Katapel dari Tanjung Sakura!',
    targetX: -212,
    targetZ: 48,
    xp: 85,
    checkProgress: st => {
      const n = (st.telescopeSpots?.length >= 1 ? 1 : 0)
        + (st.solvedCases?.length >= 1 ? 1 : 0)
        + (st.visitedHouses?.includes('windmill-house') ? 1 : 0);
      return { current: n, target: 3, complete: n >= 3 };
    },
  },
  {
    id: 'quest-6',
    chapter: 'Bab 6',
    title: 'Pelayaran Nakhoda & Kolektor Museum',
    npcId: 'npc-harbor-captain',
    npcName: 'Nakhoda Bima · Dermaga Jalur Sutra',
    island: 'Pulau Dermaga Jalur Sutra (Tenggara)',
    objective: 'Temui Nakhoda Bima di Rumah Nakhoda (x: 166, z: 180), antarkan 1 paket Kurir Antar-Pulau, dan kumpulkan minimal 5 Artefak Museum.',
    where: 'Ikuti Jembatan Tenggara menuju Pulau Dermaga Jalur Sutra atau berenang melewati teluk selatan.',
    targetX: 166,
    targetZ: 180,
    xp: 100,
    checkProgress: st => {
      const n = (st.courierDeliveries?.length >= 1 ? 1 : 0) + ((st.foundArtifacts?.length || 0) >= 5 ? 1 : 0);
      return { current: n, target: 2, complete: n >= 2 };
    },
  },
];

export const ACHIEVEMENTS = [
  {
    id: 'ach-catapult',
    title: 'Penerbang Katapel',
    desc: 'Gunakan katapel pelontar dan meluncur di udara minimal 1 kali.',
    xp: 35,
    progress: st => ({ current: Math.min(1, st.catapultLaunches || 0), target: 1 }),
  },
  {
    id: 'ach-sky-ace',
    title: 'Penguasa Langit Kepulauan',
    desc: 'Gunakan katapel pelontar sebanyak 3 kali di seluruh pulau.',
    xp: 60,
    progress: st => ({ current: Math.min(3, st.catapultLaunches || 0), target: 3 }),
  },
  {
    id: 'ach-swimmer',
    title: 'Perenang Kepulauan',
    desc: 'Terjun ke perairan biru di sekitar pulau dan berenang bebas.',
    xp: 25,
    progress: st => ({ current: st.hasSwum ? 1 : 0, target: 1 }),
  },
  {
    id: 'ach-all-houses',
    title: 'Tamu Kehormatan 6 Rumah',
    desc: 'Masuk dan jelajahi bagian dalam seluruh 6 Rumah Besar walk-in.',
    xp: 90,
    progress: st => ({ current: Math.min(6, st.visitedHouses?.length || 0), target: 6 }),
  },
  {
    id: 'ach-sit-relax',
    title: 'Waktu Santai Festival',
    desc: 'Duduk santai di salah satu kursi atau bangku 3D pulau.',
    xp: 20,
    progress: st => ({ current: st.satOnChair ? 1 : 0, target: 1 }),
  },
  {
    id: 'ach-persona',
    title: 'Kolektor Peran',
    desc: 'Coba berganti karakter 3D melalui menu Karakter atau Pengaturan.',
    xp: 20,
    progress: st => ({ current: st.switchedCharacter ? 1 : 0, target: 1 }),
  },
  {
    id: 'ach-lantern-master',
    title: 'Penjaga 10 Lentera',
    desc: `Nyalakan seluruh ${TOTAL_LANTERNS}/${TOTAL_LANTERNS} lentera festival dan saksikan kembang api.`,
    xp: 100,
    progress: st => ({ current: Math.min(TOTAL_LANTERNS, st.litLanterns?.length || 0), target: TOTAL_LANTERNS }),
  },
  {
    id: 'ach-chef',
    title: 'Koki Keliling Asia',
    desc: 'Sajikan minimal 4 hidangan berbeda di Kedai Ramen & Rumah Jamuan.',
    xp: 65,
    progress: st => ({ current: Math.min(4, st.servedStalls?.length || 0), target: 4 }),
  },
  {
    id: 'ach-tea-master',
    title: 'Master Upacara Teh',
    desc: 'Selesaikan minimal 3 tradisi seduh teh di Rumah Teh Sakura Agung.',
    xp: 70,
    progress: st => ({ current: Math.min(3, st.teaCeremonies?.length || 0), target: 3 }),
  },
  {
    id: 'ach-detective',
    title: 'Detektif Alun-Alun',
    desc: 'Pecahkan minimal 2 misteri kompas budaya bersama 4 saksi.',
    xp: 75,
    progress: st => ({ current: Math.min(2, st.solvedCases?.length || 0), target: 2 }),
  },
  {
    id: 'ach-curator',
    title: 'Kurator Museum Agung',
    desc: `Temukan seluruh ${TOTAL_ARTIFACTS}/${TOTAL_ARTIFACTS} artefak budaya untuk Balai Agung.`,
    xp: 120,
    progress: st => ({ current: Math.min(TOTAL_ARTIFACTS, st.foundArtifacts?.length || 0), target: TOTAL_ARTIFACTS }),
  },
  {
    id: 'ach-courier',
    title: 'Kurir Jalur Sutra',
    desc: 'Antarkan minimal 2 paket antar-pulau dari Nakhoda Bima.',
    xp: 60,
    progress: st => ({ current: Math.min(2, st.courierDeliveries?.length || 0), target: 2 }),
  },
];

export function computeQuestStates(store) {
  return MAIN_QUESTS.map(q => {
    const prog = q.checkProgress(store);
    const claimed = Boolean(store.claimedQuests?.includes(q.id));
    return { ...q, ...prog, claimed };
  });
}

export function getActiveQuest(store) {
  const list = computeQuestStates(store);
  const tracked = list.find(q => q.id === store.trackedQuestId && !q.claimed);
  if (tracked) return tracked;
  return list.find(q => !q.complete) || list.find(q => !q.claimed) || list[list.length - 1];
}

export function computeAchievementStates(store) {
  return ACHIEVEMENTS.map(a => {
    const p = a.progress(store);
    const unlocked = p.current >= p.target;
    const claimed = Boolean(store.claimedAchievements?.includes(a.id));
    return { ...a, current: p.current, target: p.target, unlocked, claimed };
  });
}

const NPC_STRUCTURED_PROFILES = {
  'npc-nara': {
    name: 'Nara',
    role: 'Pemandu Utama Pulau Festival',
    greeting: 'Selamat datang di Kepulauan Festival Sapa Asia! Semua 6 rumah besar kini terbuka untuk dimasuki, dan 3 katapel siap melontarkanmu terbang antar-pulau.',
    lore: 'Pulau ini memadukan 5 kawasan budaya Asia: dari Balai Agung Nusantara di pusat, Tanjung Sakura di timur laut, Bukit Kincir di utara, Observatorium di barat, hingga Pelabuhan Phinisi di tenggara.',
    actionLabel: 'Buka Daftar Tugas & Pencapaian',
    actionKey: 'open-tasks',
  },
  'npc-tea-master': {
    name: 'Sensei Hana',
    role: 'Penjaga Rumah Teh Sakura Agung',
    greeting: 'Selamat datang di Tanjung Sakura! Rumah Teh Sakura Agung sekarang jauh lebih luas dan terbuka. Ayo duduk atau seduh 5 tradisi teh Asia bersamaku.',
    lore: 'Upacara teh di Asia mengajarkan ketenangan: Matcha di Kyoto, Oolong Gongfu di Taiwan, Teh Melati Nusantara, Masala Chai India, hingga Çay Turki.',
    actionLabel: 'Mulai Upacara Seduh Teh',
    actionKey: 'open-tea',
  },
  'npc-harbor-captain': {
    name: 'Nakhoda Bima',
    role: 'Kepala Pelabuhan Jalur Sutra',
    greeting: 'Salam pelaut! Dari Rumah Nakhoda ini aku mengatur kiriman budaya lintas pulau. Kamu bisa menyeberangi jembatan, berenang di teluk, atau terbang memakai katapel!',
    lore: 'Perahu Phinisi dan jalur rempah menghubungkan pelabuhan Asia Tenggara, Asia Selatan, hingga Timur Tengah selama berabad-abad.',
    actionLabel: 'Ambil Misi Kurir Antar-Pulau',
    actionKey: 'open-courier',
  },
  'npc-astro-guide': {
    name: 'Astronom Farid',
    role: 'Kurator Rumah Astronom & Observatorium',
    greeting: 'Langit di Pulau Barat sedang jernih! Masuklah ke Rumah Astronom atau intip Teleskop Observasi di sebelahku untuk memindai 5 penjuru kawasan Asia.',
    lore: 'Para astronom Jalur Sutra memetakan bintang untuk membantu kafilah darat dan kapal dagang menentukan arah melintasi benua Asia.',
    actionLabel: 'Intip Teleskop 5 Kawasan',
    actionKey: 'open-telescope',
  },
  'npc-north-keeper': {
    name: 'Penjaga Angin Tenzin',
    role: 'Pengawas Balai Kincir & Katapel Utara',
    greeting: 'Angin pegunungan di Dataran Tinggi Kincir sangat cocok untuk terbang! Coba Katapel Bukit Kincir di sebelah selatan balai ini lalu tahan SPASI untuk meluncur melintasi teluk.',
    lore: 'Kincir angin kuno di Persia dan Asia Tengah memanfaatkan hembusan angin lembah yang konsisten untuk menggerakkan roda batu dan irigasi.',
    actionLabel: 'Reset & Mulai Spark Glide Run',
    actionKey: 'start-spark',
  },
};

export function buildStructuredNpcDialog(npcId, store, activeQuest) {
  const base = NPC_STRUCTURED_PROFILES[npcId] || NPC_STRUCTURED_PROFILES['npc-nara'];
  const q = activeQuest || getActiveQuest(store);
  const questStepText = q
    ? `${q.chapter} — ${q.title}: ${q.objective} (${q.current}/${q.target}). Arah: ${q.where}`
    : 'Semua tugas utama selesai! Kamu bebas menjelajah, mencoba katapel, berenang, dan melengkapi seluruh pencapaian.';
  return {
    npcId,
    ...base,
    activeQuest: q,
    questStepText,
  };
}
