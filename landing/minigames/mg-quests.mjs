import { TOTAL_ARTIFACTS, TOTAL_LANTERNS } from './mg-storage.mjs';

const questRow = (id, chapter, title, npcId, npcName, island, objective, where, coords, xp, checkProgress) => ({
  id,
  chapter,
  title,
  npcId,
  npcName,
  island,
  objective,
  where,
  targetX: coords[0],
  targetZ: coords[1],
  xp,
  checkProgress,
});

const npcProfile = (name, role, greeting, lore, actionLabel, actionKey) => ({
  name,
  role,
  greeting,
  lore,
  actionLabel,
  actionKey,
});

export const MAIN_QUESTS = [
  questRow(
    'quest-1',
    'Bab 1',
    'Gerbang Balai Agung Nusantara',
    'npc-nara',
    'Nara · Pemandu Festival',
    'Kota Festival Nusantara',
    'Masuk ke Balai Agung Sapa Asia (utara Alun-Alun) lalu buka Papan Misi & Museum atau duduk sejenak di bangku.',
    'Berjalan lurus ke utara dari Alun-Alun (x: 0, z: -18) melewati pintu gerbang merah Balai Agung.',
    [0, -18],
    40,
    st => {
      const done = (st.visitedHouses?.includes('grand-hall') ? 1 : 0) + (st.satOnChair || st.litLanterns.length > 0 ? 1 : 0);
      return { current: Math.min(2, done), target: 2, complete: done >= 2 };
    },
  ),
  questRow(
    'quest-2',
    'Bab 2',
    'Menyalakan Cahaya Lembah Lentera',
    'npc-nara',
    'Nara · Pemandu Festival',
    'Kota Festival & 5 Pulau',
    'Nyalakan minimal 3 dari 10 Lentera Festival yang tersebar di seluruh pulau untuk memeriahkan malam festival.',
    'Ikuti cahaya lentera emas di Alun-Alun, dekat Kedai Ramen, Kios Suvenir, atau pulau luar.',
    [46, -18],
    55,
    st => {
      const n = st.litLanterns?.length || 0;
      return { current: Math.min(3, n), target: 3, complete: n >= 3 };
    },
  ),
  questRow(
    'quest-3',
    'Bab 3',
    'Jamuan Dapur & Kios Jalur Sutra',
    'npc-witness-0',
    'Pedagang Rempah Bazar',
    'Kota Festival Nusantara',
    'Sajikan minimal 1 hidangan di Kedai Ramen / Rumah Jamuan (timur plaza) dan selesaikan 1 transaksi di Kios Suvenir (barat plaza).',
    'Rumah Jamuan & Kedai Ramen di sisi timur (x: 56, z: 42), Kios Suvenir di sisi barat (x: -54, z: 40).',
    [56, 42],
    60,
    st => {
      const n = (st.servedStalls?.length >= 1 ? 1 : 0) + (st.shopCurrencies?.length >= 1 ? 1 : 0);
      return { current: n, target: 2, complete: n >= 2 };
    },
  ),
  questRow(
    'quest-4',
    'Bab 4',
    'Ekspedisi Tanjung Sakura & Katapel',
    'npc-tea-master',
    'Sensei Hana · Rumah Teh Sakura',
    'Tanjung Sakura & Teh (Timur Laut)',
    'Seberangi Jembatan Timur Laut ke Rumah Teh Sakura Agung (x: 208, z: -96), selesaikan 1 Upacara Teh, lalu coba luncurkan Katapel!',
    'Dari Kota Festival jalan ke timur laut lewat Jembatan Timur Laut atau berenang melintasi teluk.',
    [208, -96],
    75,
    st => {
      const n = (st.teaCeremonies?.length >= 1 ? 1 : 0) + ((st.catapultLaunches || 0) >= 1 ? 1 : 0);
      return { current: n, target: 2, complete: n >= 2 };
    },
  ),
  questRow(
    'quest-5',
    'Bab 5',
    'Observatorium Barat & Bukit Kincir',
    'npc-astro-guide',
    'Astronom Farid · Observatorium',
    'Pulau Observatorium & Kincir Utara',
    'Amati 1 kawasan Asia lewat Teleskop Barat (-212, 48), pecahkan 1 Kasus Detektif, dan kunjungi Balai Kincir Utara (-104, -194).',
    'Lewati Jembatan Barat ke Pulau Observatorium atau meluncur memakai Katapel dari Tanjung Sakura!',
    [-212, 48],
    85,
    st => {
      const n = (st.telescopeSpots?.length >= 1 ? 1 : 0)
        + (st.solvedCases?.length >= 1 ? 1 : 0)
        + (st.visitedHouses?.includes('windmill-house') ? 1 : 0);
      return { current: n, target: 3, complete: n >= 3 };
    },
  ),
  questRow(
    'quest-6',
    'Bab 6',
    'Pelayaran Nakhoda & Kolektor Museum',
    'npc-harbor-captain',
    'Nakhoda Bima · Dermaga Jalur Sutra',
    'Pulau Dermaga Jalur Sutra (Tenggara)',
    'Temui Nakhoda Bima di Rumah Nakhoda (x: 166, z: 180), antarkan 1 paket Kurir Antar-Pulau, dan kumpulkan minimal 5 Artefak Museum.',
    'Ikuti Jembatan Tenggara menuju Pulau Dermaga Jalur Sutra atau berenang melewati teluk selatan.',
    [166, 180],
    100,
    st => {
      const n = (st.courierDeliveries?.length >= 1 ? 1 : 0) + ((st.foundArtifacts?.length || 0) >= 5 ? 1 : 0);
      return { current: n, target: 2, complete: n >= 2 };
    },
  ),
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
  'npc-nara': npcProfile(
    'Nara',
    'Pemandu Utama Pulau Festival',
    'Selamat datang di Kepulauan Festival Sapa Asia! Semua 6 rumah besar kini terbuka untuk dimasuki, dan 3 katapel siap melontarkanmu terbang antar-pulau.',
    'Pulau ini memadukan 5 kawasan budaya Asia: dari Balai Agung Nusantara di pusat, Tanjung Sakura di timur laut, Bukit Kincir di utara, Observatorium di barat, hingga Pelabuhan Phinisi di tenggara.',
    'Buka Daftar Tugas & Pencapaian',
    'open-tasks',
  ),
  'npc-tea-master': npcProfile(
    'Sensei Hana',
    'Penjaga Rumah Teh Sakura Agung',
    'Selamat datang di Tanjung Sakura! Rumah Teh Sakura Agung sekarang jauh lebih luas dan terbuka. Ayo duduk atau seduh 5 tradisi teh Asia bersamaku.',
    'Upacara teh di Asia mengajarkan ketenangan: Matcha di Kyoto, Oolong Gongfu di Taiwan, Teh Melati Nusantara, Masala Chai India, hingga Çay Turki.',
    'Mulai Upacara Seduh Teh',
    'open-tea',
  ),
  'npc-harbor-captain': npcProfile(
    'Nakhoda Bima',
    'Kepala Pelabuhan Jalur Sutra',
    'Salam pelaut! Dari Rumah Nakhoda ini aku mengatur kiriman budaya lintas pulau. Kamu bisa menyeberangi jembatan, berenang di teluk, atau terbang memakai katapel!',
    'Perahu Phinisi dan jalur rempah menghubungkan pelabuhan Asia Tenggara, Asia Selatan, hingga Timur Tengah selama berabad-abad.',
    'Ambil Misi Kurir Antar-Pulau',
    'open-courier',
  ),
  'npc-astro-guide': npcProfile(
    'Astronom Farid',
    'Kurator Rumah Astronom & Observatorium',
    'Langit di Pulau Barat sedang jernih! Masuklah ke Rumah Astronom atau intip Teleskop Observasi di sebelahku untuk memindai 5 penjuru kawasan Asia.',
    'Para astronom Jalur Sutra memetakan bintang untuk membantu kafilah darat dan kapal dagang menentukan arah melintasi benua Asia.',
    'Intip Teleskop 5 Kawasan',
    'open-telescope',
  ),
  'npc-north-keeper': npcProfile(
    'Penjaga Angin Tenzin',
    'Pengawas Balai Kincir & Katapel Utara',
    'Angin pegunungan di Dataran Tinggi Kincir sangat cocok untuk terbang! Coba Katapel Bukit Kincir di sebelah selatan balai ini lalu tahan SPASI untuk meluncur melintasi teluk.',
    'Kincir angin kuno di Persia dan Asia Tengah memanfaatkan hembusan angin lembah yang konsisten untuk menggerakkan roda batu dan irigasi.',
    'Reset & Mulai Spark Glide Run',
    'start-spark',
  ),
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
