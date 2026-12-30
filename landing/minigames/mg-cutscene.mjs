import { escapeHtml } from '../dashboard-prefs.mjs';
import { getLocale } from '../i18n.mjs';
import { getCachedBangasaPreviewUrl, renderBangasaPreviewDataUrl } from './mg-character-3d.mjs';

export const FESTIVAL_SEAL_IDS = ['center', 'east', 'west', 'north', 'south'];
export const RELIC_IDS = ['north', 'east', 'west', 'south'];

export const SEAL_META = {
  center: { id: 'center', name: 'Cahaya Lentera', nameEn: 'Lantern Light', virtue: 'Sapaan', guardian: 'Nara', island: 'Alun-Alun Sapa Asia', islandEn: 'Sapa Asia Central Square', color: '#eab354', task: 'Nyalakan 3 lentera kuis di alun-alun' },
  north: { id: 'north', name: 'Lentera Naga Emas', nameEn: 'Golden Dragon Lantern', virtue: 'Keberanian', guardian: 'Penjaga Tenzin', island: 'Pulau Tiongkok · Bukit Bambu', islandEn: 'China Island · Bamboo Ridge', color: '#4fd1a5', task: 'Terbang dari Katapel Utara & tangkap di udara' },
  east: { id: 'east', name: 'Cawan Teh Sakura', nameEn: 'Sakura Tea Cup', virtue: 'Ketulusan', guardian: 'Sensei Hana', island: 'Pulau Jepang · Tanjung Sakura', islandEn: 'Japan Island · Sakura Cape', color: '#f094ae', task: '1 Upacara Teh lalu ambil di Taman Sakura' },
  west: { id: 'west', name: 'Astrolab Rempah', nameEn: 'Spice Astrolabe', virtue: 'Berbagi', guardian: 'Astronom Farid', island: 'Pulau India · Bazar Rempah', islandEn: 'India Island · Spice Bazaar', color: '#f09a44', task: 'Teleskop / Jamuan / Kios lalu ambil di Gateway of India' },
  south: { id: 'south', name: 'Mahkota Stupa Nusantara', nameEn: 'Nusantara Stupa Crown', virtue: 'Persaudaraan', guardian: 'Nakhoda Bima', island: 'Pulau Indonesia · Dermaga Nusantara', islandEn: 'Indonesia Island · Nusantara Harbor', color: '#ef6c57', task: '4 rute Kurir Antar-Pulau lalu ambil di depan Pendopo Joglo' },
};

const MANIFEST_URL = new URL('../media/minigame/voices/cutscene-manifest.json', import.meta.url).href;
const VOICES_BASE = new URL('../media/minigame/voices/', import.meta.url).href;

const SVG_GIFT_UMBRELLA = `<svg viewBox="0 0 64 64" width="76" height="76" fill="none" aria-hidden="true"><g transform="rotate(-18 32 32)"><path d="M32 10v44" stroke="#b89460" stroke-width="3.2" stroke-linecap="round"/><path d="M32 48v6.5" stroke="#5b3d24" stroke-width="4.2" stroke-linecap="round"/><path d="M8 31C11 17 21 12 32 12c11 0 21 5 24 19-6.5-2.6-15.5-3.4-24-3.4S14.5 28.4 8 31Z" fill="#b44038" stroke="#e8dcc4" stroke-width="1.4" stroke-linejoin="round"/><path d="M18 28.8C20.5 18 25.8 12.6 32 12c6.2.6 11.5 6 14 16.8-4.4-.9-9.2-1.2-14-1.2s-9.6.3-14 1.2Z" fill="#e6dcc6"/><path d="M32 12 18 28.8M32 12 46 28.8M32 12v15.6" stroke="#7d4f2d" stroke-width="1.2" opacity="0.65"/><circle cx="32" cy="10.5" r="2.2" fill="#2c353d"/></g></svg>`;
const SVG_GIFT_STAR = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 1.4 14.7 9.3 22.6 12 14.7 14.7 12 22.6 9.3 14.7 1.4 12 9.3 9.3Z"/></svg>`;

export const NARA_CHAT_STAGE = {
  playerX: 1.15,
  playerZ: 10.35,
  naraX: 2.4,
  naraZ: 8.4,
};

export const CUTSCENE_SCRIPTS = {
  prolog: {
    id: 'prolog',
    title: 'Malam Badai & Hadiah Payung Angin',
    titleEn: 'The Monsoon Storm & Wind Umbrella',
    sky: 'malam',
    storm: true,
    shots: [
      {
        clipId: 'story-prolog-storm-01-id',
        clipIdEn: 'story-prolog-storm-01-en',
        sky: 'malam',
        storm: true,
        stormPhase: 'calm',
        hidePlayer: true,
        sfx: 'storm-start',
        titleCard: 'SEHARI SEBELUMNYA · MALAM BADAI MONSUN',
        titleCardEn: 'THE NIGHT BEFORE · MONSOON STORM',
        speaker: 'Narator',
        speakerEn: 'Narrator',
        role: 'Malam Sebelum Festival',
        roleEn: 'Eve of the Festival',
        line: 'Semalam, tepat sebelum Festival Sapa Asia dibuka, badai monsun mendadak menggulung langit kepulauan. Empat Pusaka Utama di Altar Alun-Alun mulai bergetar hebat diterpa angin kencang.',
        lineEn: 'Last night, right before the Sapa Asia Festival began, a sudden monsoon storm rolled across the archipelago. On the central square altar, the Four Great Relics began to tremble in the gale.',
        fromPos: [13, 6.2, 16],
        toPos: [6.5, 4.6, 11.5],
        fromLook: [0, 3.6, 0],
        toLook: [0, 4.0, 0],
        duration: 8.5,
      },
      {
        clipId: 'story-prolog-storm-02-id',
        clipIdEn: 'story-prolog-storm-02-en',
        sky: 'malam',
        storm: true,
        stormPhase: 'scatter',
        hidePlayer: true,
        sfx: 'scatter',
        cameraShake: 0.24,
        speaker: 'Narator',
        speakerEn: 'Narrator',
        role: 'Pusaka Terbang Tanpa Arah',
        roleEn: 'The Relics Scatter',
        line: 'Kilat menyambar dan pusaran angin menghantam Altar! Keempat pusaka terlepas dari pedestalnya, terangkat ke langit gelap, lalu terpental liar ke penjuru kepulauan tanpa arah.',
        lineEn: 'Lightning struck, and a violent gust slammed the altar! All four relics tore free from their pedestals, spiraled into the dark sky, and scattered wildly across the islands.',
        fromPos: [8.5, 5.4, 15.5],
        toPos: [-11.5, 16.5, 24.5],
        fromLook: [0, 5.0, 0],
        toLook: [0, 17.5, -6],
        duration: 8.5,
      },
      {
        clipId: 'story-prolog-morning-03-id',
        clipIdEn: 'story-prolog-morning-03-en',
        sky: 'pagi',
        storm: false,
        stormPhase: 'normal',
        stageActors: 'nara-chat',
        sfx: 'dawn',
        titleCard: 'KEESOKAN PAGINYA · KEPULAUAN SAPA ASIA',
        titleCardEn: 'THE NEXT MORNING · SAPA ASIA ISLES',
        speaker: 'Narator',
        speakerEn: 'Narrator',
        role: 'Pagi Setelah Badai',
        roleEn: 'Morning After the Storm',
        line: 'Keesokan paginya, langit kembali cerah. Namun keempat pedestal di Altar Alun-Alun kini kosong, dan seseorang di dekat dermaga sambut langsung melambai ke arahmu.',
        lineEn: 'The next morning, the skies cleared. Yet all four pedestals on the central altar stood empty, and someone waiting near the arrival pier waved straight at you.',
        fromPos: [8.8, 6.2, 16.5],
        toPos: [5.85, 3.75, 11.95],
        fromLook: [1.0, 3.2, 4.5],
        toLook: [1.78, 3.08, 9.35],
        duration: 7.5,
      },
      {
        clipId: 'story-prolog-nara-01-id',
        clipIdEn: 'story-prolog-nara-01-en',
        sky: 'pagi',
        storm: false,
        stormPhase: 'normal',
        stageActors: 'nara-chat',
        manualAdvance: true,
        sfx: 'dialog',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Pemandu Alun-Alun Sapa Asia',
        roleEn: 'Festival Square Guide',
        portrait: '/landing/media/nara-wave.webp',
        line: 'Eh, akhirnya ada kapal yang merapat juga! Kamu penjelajah yang diundang ke festival, kan? Syukurlah kamu datang tepat waktu... jujur, aku udah kelabakan dari subuh tadi.',
        lineEn: 'Hey, finally a boat made it in! You are the explorer invited to the festival, right? Thank goodness you are here on time. Honestly, I have been scrambling since sunrise.',
        fromPos: [5.85, 3.75, 11.95],
        toPos: [5.15, 3.6, 12.35],
        fromLook: [1.78, 3.08, 9.35],
        toLook: [1.82, 3.08, 9.32],
        duration: 5.0,
        choices: [
          {
            id: 'storm',
            label: 'Kenapa, Nara? Habis ada badai besar semalam?',
            labelEn: 'What happened, Nara? Was there a huge storm last night?',
            replySpeaker: 'Nara',
            replySpeakerEn: 'Nara',
            replyRole: 'Pemandu Alun-Alun',
            replyRoleEn: 'Festival Guide',
            replyClip: 'story-prolog-nara-01-a-id',
            replyClipEn: 'story-prolog-nara-01-a-en',
            replyLine: 'Nah, bener banget. Badai monsun semalam gila sih—sepuluh tahun aku jaga pulau ini, baru kali ini lihat angin segalak itu. Bangunan aman, tapi altar festival kita kena sapu telak.',
            replyLineEn: 'Yeah, you nailed it. Last night monsoon was wild. Ten years guarding these islands, and I have never seen wind hit that hard. The buildings held up, but our festival altar took a direct hit.',
          },
          {
            id: 'altar',
            label: 'Altar di belakangmu kelihatan kosong. Ada yang hilang?',
            labelEn: 'The altar behind you looks empty. Did something go missing?',
            replySpeaker: 'Nara',
            replySpeakerEn: 'Nara',
            replyRole: 'Pemandu Alun-Alun',
            replyRoleEn: 'Festival Guide',
            replyClip: 'story-prolog-nara-01-b-id',
            replyClipEn: 'story-prolog-nara-01-b-en',
            replyLine: 'Jeli juga matamu. Iya, tepat di empat pilar belakangku itu harusnya ada Empat Pusaka Utama festival. Semalam semuanya terangkat badai dan terbang hilang entah ke mana.',
            replyLineEn: 'Sharp eyes! Yep, those four pillars behind me are supposed to hold the Four Great Festival Relics. Last night the storm ripped them right off and sent them flying.',
          },
        ],
      },
      {
        clipId: 'story-prolog-nara-02-id',
        clipIdEn: 'story-prolog-nara-02-en',
        sky: 'pagi',
        storm: false,
        stormPhase: 'normal',
        stageActors: 'nara-chat',
        manualAdvance: true,
        sfx: 'swoosh',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Pemandu Alun-Alun Sapa Asia',
        roleEn: 'Festival Square Guide',
        portrait: '/landing/media/nara-map.webp',
        line: 'Singkatnya begini: Lentera Naga Emas, Cawan Teh Sakura, Astrolab Rempah, dan Mahkota Stupa terpencar ke empat pulau negara di sekitar kita. Tanpa keempatnya balik ke altar, Pesta Puncak malam ini terpaksa batal.',
        lineEn: 'Long story short: the Golden Dragon Lantern, the Sakura Tea Cup, the Spice Astrolabe, and the Stupa Crown got scattered across our four nation islands. Without all four back on the altar, tonight grand finale is off.',
        fromPos: [5.15, 3.6, 12.35],
        toPos: [6.4, 4.2, 11.4],
        fromLook: [1.82, 3.08, 9.32],
        toLook: [1.55, 3.18, 7.6],
        duration: 5.4,
      },
      {
        clipId: 'story-prolog-nara-03-id',
        clipIdEn: 'story-prolog-nara-03-en',
        sky: 'pagi',
        storm: false,
        stormPhase: 'normal',
        stageActors: 'nara-chat',
        manualAdvance: true,
        sfx: 'dialog',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Pemandu Alun-Alun Sapa Asia',
        roleEn: 'Festival Square Guide',
        portrait: '/landing/media/nara-map.webp',
        line: 'Para penjaga di Pulau Tiongkok, Jepang, India, dan Indonesia sudah melihat titik jatuhnya, tapi mereka gak bisa ninggalin pos pulau. Maukah kamu bantu aku ngumpulin semuanya balik? Tenang, bebas kok mau mulai dari pulau mana dulu.',
        lineEn: 'The guardians on China, Japan, India, and Indonesia Islands spotted where they landed, but they cannot leave their posts. Mind helping me track all four down? Do not worry, you can start on whichever island you like.',
        fromPos: [-2.15, 3.72, 6.95],
        toPos: [-2.45, 3.62, 7.55],
        fromLook: [1.78, 3.08, 9.35],
        toLook: [1.78, 3.08, 9.35],
        duration: 5.2,
        choices: [
          {
            id: 'far',
            label: 'Oke, aku bantu! Tapi antar pulaunya lumayan luas, ya?',
            labelEn: 'Sure, I will help! These islands look pretty spread out though?',
            replySpeaker: 'Nara',
            replySpeakerEn: 'Nara',
            replyRole: 'Pemandu Alun-Alun',
            replyRoleEn: 'Festival Guide',
            replyClip: 'story-prolog-nara-03-a-id',
            replyClipEn: 'story-prolog-nara-03-a-en',
            replyLine: 'Haha, santai! Masa aku nyuruh kamu lari keliling kepulauan tanpa bekal. Aku udah nyiapin perlengkapan spesial buat kamu pakai dari sekarang.',
            replyLineEn: 'Haha, relax! I would not send you sprinting across the whole archipelago empty-handed. I already set aside a special piece of gear just for you.',
          },
          {
            id: 'gear',
            label: 'Siap, gas cari! Ada alat biar nyebrangnya lebih seru?',
            labelEn: 'Count me in! Got any gear to make crossing the islands faster?',
            replySpeaker: 'Nara',
            replySpeakerEn: 'Nara',
            replyRole: 'Pemandu Alun-Alun',
            replyRoleEn: 'Festival Guide',
            replyClip: 'story-prolog-nara-03-b-id',
            replyClipEn: 'story-prolog-nara-03-b-en',
            replyLine: 'Nah, suka nih sama yang gercep! Pas banget, aku punya satu benda andalan pemandu kepulauan yang bakal bikin perjalananmu jauh lebih gampang.',
            replyLineEn: 'Now that is the spirit! Good timing too, because I have got the island guide signature tool ready to make getting around way more fun.',
          },
        ],
      },
      {
        clipId: 'story-prolog-nara-gift-id',
        clipIdEn: 'story-prolog-nara-gift-en',
        sky: 'pagi',
        storm: false,
        stormPhase: 'normal',
        stageActors: 'nara-chat',
        manualAdvance: true,
        sfx: 'gift',
        giftId: 'kite-glider',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Hadiah Pusaka Angin',
        roleEn: 'Gift of the Wind',
        portrait: '/landing/media/nara-stamp.webp',
        rewardModal: {
          kicker: 'Hadiah Pusaka Angin · Dari Nara',
          heading: 'Selamat!',
          itemName: 'Payung Angin Bangasa',
          desc: 'Payung kertas bambu ajaib dari Nara ini langsung terpasang di karaktermu.',
          tipTitle: 'Cara Memakai Payung Angin',
          tipText: 'Lompat dari tempat tinggi atau luncur dari Katapel, lalu tahan tombol SPASI di udara untuk melayang jauh melintasi pulau.',
          steps: [
            { key: 'E / Lompat', text: 'Naik Katapel (tekan E) atau lompat dari bukit / tempat tinggi.' },
            { key: 'Tahan SPASI', keyTouch: 'Tahan LOMPAT', text: 'Saat melayang di udara, tahan SPASI untuk membuka payung & meluncur jauh.', textTouch: 'Saat di udara, tahan tombol LOMPAT untuk membuka payung & meluncur jauh.' },
            { key: 'W A S D', keyTouch: 'Joystick', text: 'Arahkan terbang ke pulau tujuan, lalu lepas SPASI untuk mendarat.', textTouch: 'Arahkan terbang dengan joystick, lalu lepas tombol LOMPAT untuk mendarat.' },
          ],
          tipNote: 'Bisa cek tampilan atau pasang/lepas kapan saja di menu Aksesori → Terbang (tekan G).',
          cta: 'Pasang & Lanjutkan',
        },
        rewardModalEn: {
          kicker: 'Gift of the Wind · From Nara',
          heading: 'Congratulations!',
          itemName: 'Bangasa Wind Umbrella',
          desc: 'This traditional oiled-paper glider from Nara is now equipped on your explorer.',
          tipTitle: 'How to Use the Wind Umbrella',
          tipText: 'Jump from high ground or launch off a Catapult, then hold SPACE in midair to glide smoothly across the islands.',
          steps: [
            { key: 'E / Jump', text: 'Launch off a Catapult (press E) or jump from a ridge or high ground.' },
            { key: 'Hold SPACE', keyTouch: 'Hold JUMP', text: 'Hold SPACE while airborne to open the umbrella and glide smoothly.', textTouch: 'Hold the JUMP button while airborne to open the umbrella and glide smoothly.' },
            { key: 'W A S D', keyTouch: 'Joystick', text: 'Steer midair toward your target island, then release SPACE to land.', textTouch: 'Steer midair with the joystick, then release JUMP to land.' },
          ],
          tipNote: 'Preview or toggle it anytime in Character → Glider (press G).',
          cta: 'Equip & Continue',
        },
        nextLabel: 'Terima Payung Angin!',
        nextLabelEn: 'Receive Wind Umbrella!',
        line: 'Ambil ini, Payung Angin Bangasa! Kelihatannya kayak payung kertas bambu biasa, tapi rangka ajaibnya bisa menangkap arus angin kepulauan. Naik katapel atau lompat dari tempat tinggi, lalu tahan SPASI buat melayang.',
        lineEn: 'Here, take this: the Bangasa Wind Umbrella! Looks like a regular bamboo paper umbrella, right? Its enchanted frame catches the island updrafts. Launch off a catapult or high ridge, then hold Space to glide!',
        fromPos: [5.45, 3.68, 12.15],
        toPos: [4.95, 3.55, 12.45],
        fromLook: [1.8, 3.1, 9.35],
        toLook: [1.82, 3.1, 9.3],
        duration: 5.0,
      },
      {
        clipId: 'story-prolog-nara-04-id',
        clipIdEn: 'story-prolog-nara-04-en',
        sky: 'pagi',
        storm: false,
        stormPhase: 'normal',
        stageActors: 'nara-chat',
        manualAdvance: true,
        sfx: 'swoosh',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Petunjuk Pusaka Terbang',
        roleEn: 'Airborne Relic Tip',
        portrait: '/landing/media/nara-peak.webp',
        line: 'Oh iya, satu info penting dari Penjaga Tenzin di Pulau Tiongkok sebelah utara: Lentera Naga Emas masih melayang tinggi tersangkut pusaran angin! Kamu harus lompat dari Katapel Pulau Tiongkok lalu buka Payung Anginmu untuk menyambarnya di udara.',
        lineEn: 'Oh, one heads-up from Guardian Tenzin up north on China Island: the Golden Dragon Lantern is still stuck spinning high in a wind vortex! You will need to launch from the northern catapult and open your umbrella to snatch it right out of the sky.',
        fromPos: [4.95, 3.55, 12.45],
        toPos: [6.2, 4.1, 11.8],
        fromLook: [1.82, 3.1, 9.3],
        toLook: [1.78, 3.15, 9.2],
        duration: 5.4,
      },
      {
        clipId: 'story-prolog-nara-05-id',
        clipIdEn: 'story-prolog-nara-05-en',
        sky: 'pagi',
        storm: false,
        stormPhase: 'normal',
        stageActors: 'nara-chat',
        manualAdvance: true,
        sfx: 'dialog',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Siap Berburu 4 Pusaka',
        roleEn: 'Ready for the Hunt',
        portrait: '/landing/media/nara-wave.webp',
        line: 'Untuk tiga pusaka lainnya, tinggal bantu penjaga di Jepang, India, atau Indonesia. Klik pulau mana saja di layar untuk melacak arahnya. Kalau semua pusaka sudah terkumpul, temui aku di sini. Hati-hati di jalan, ya!',
        lineEn: 'As for the other three relics, just lend a hand to the guardians in Japan, India, or Indonesia. Click any island on your HUD to track it. Once you have got all four back, meet me right here. Safe travels!',
        fromPos: [6.2, 4.1, 11.8],
        toPos: [5.55, 3.7, 12.2],
        fromLook: [1.78, 3.15, 9.2],
        toLook: [1.78, 3.08, 9.35],
        duration: 5.0,
      },
    ],
  },
  'seal-center': {
    id: 'seal-center',
    title: 'Cahaya Lentera Alun-Alun Menyala',
    titleEn: 'Central Square Lanterns Lit',
    sealId: 'center',
    fx: { lanternsAt: [0, 3, -6], count: 4 },
    shots: [
      {
        clipId: 'story-seal-center-id',
        clipIdEn: 'story-seal-center-en',
        sfx: 'relic',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Bonus Alun-Alun Sapa Asia',
        roleEn: 'Central Square Bonus',
        portrait: '/landing/media/nara-stamp.webp',
        line: 'Mantap! Lentera kuis di sekitar Alun-Alun kembali berpendar hangat. Jalan menuju Pesta Puncak makin terang!',
        lineEn: 'Nice work! The quiz lanterns around the central square are glowing warm again. The road to the grand finale is looking bright!',
        fromPos: [6, 5.5, 4],
        toPos: [0, 6.2, 8],
        fromLook: [0, 3.0, 0],
        toLook: [0, 4.2, 0],
        duration: 5.2,
        badgeId: 'center',
      },
    ],
  },
  'seal-east': {
    id: 'seal-east',
    title: 'Pusaka Cawan Teh Sakura Ditemukan!',
    titleEn: 'Sakura Tea Cup Recovered!',
    sealId: 'east',
    fx: { lanternsAt: [76, 4, 14], count: 5 },
    shots: [
      {
        clipId: 'story-seal-east-id',
        clipIdEn: 'story-seal-east-en',
        sfx: 'relic',
        speaker: 'Sensei Hana',
        speakerEn: 'Sensei Hana',
        role: 'Pusaka Pulau Jepang',
        roleEn: 'Japan Island Relic',
        line: 'Luar biasa! Cawan Teh Sakura kembali bersinar hangat dan kini sudah menerangi pedestal timur di Altar Alun-Alun.',
        lineEn: 'Wonderful! The Sakura Tea Cup shines warmly once more, and the eastern pedestal on the central altar is glowing again.',
        fromPos: [64, 6.2, 22],
        toPos: [70, 5.2, 18],
        fromLook: [76, 3.4, 14],
        toLook: [76, 4.0, 14],
        duration: 5.4,
        badgeId: 'east',
      },
    ],
  },
  'seal-west': {
    id: 'seal-west',
    title: 'Pusaka Astrolab Rempah Ditemukan!',
    titleEn: 'Spice Astrolabe Recovered!',
    sealId: 'west',
    fx: { lanternsAt: [-94, 4, 22], count: 5 },
    shots: [
      {
        clipId: 'story-seal-west-id',
        clipIdEn: 'story-seal-west-en',
        sfx: 'relic',
        speaker: 'Astronom Farid',
        speakerEn: 'Astronomer Farid',
        role: 'Pusaka Pulau India',
        roleEn: 'India Island Relic',
        line: 'Brilian! Astrolab Rempah kembali ke tangan yang tepat. Pedestal barat di Altar Alun-Alun kini memancarkan cahaya keemasan!',
        lineEn: 'Brilliant! The Spice Astrolabe is back in safe hands. The western pedestal on the central altar is gleaming with golden light!',
        fromPos: [-80, 6.8, 12],
        toPos: [-86, 5.8, 16],
        fromLook: [-94, 3.5, 22],
        toLook: [-94, 4.2, 22],
        duration: 5.4,
        badgeId: 'west',
      },
    ],
  },
  'seal-north': {
    id: 'seal-north',
    title: 'Pusaka Lentera Naga Emas Tertangkap di Udara!',
    titleEn: 'Golden Dragon Lantern Caught Midair!',
    sealId: 'north',
    fx: { lanternsAt: [18.5, 26, -61.5], count: 6 },
    shots: [
      {
        clipId: 'story-seal-north-id',
        clipIdEn: 'story-seal-north-en',
        sfx: 'relic',
        speaker: 'Penjaga Tenzin',
        speakerEn: 'Guardian Tenzin',
        role: 'Pusaka Pulau Tiongkok · Tangkap di Udara',
        roleEn: 'China Island Relic · Midair Catch',
        line: 'Gila, tangkapan udara yang mulus banget! Payung Anginmu benar-benar menaklukkan angin Bukit Bambu. Lentera Naga Emas kini bersinar kembali di Altar Alun-Alun!',
        lineEn: 'What an incredible midair catch! Your wind umbrella truly tamed the Bamboo Ridge skies. The Golden Dragon Lantern shines on the central altar once more!',
        fromPos: [6, 33, -46],
        toPos: [12, 35.5, -52],
        fromLook: [18.5, 34.5, -61.5],
        toLook: [18.5, 36.2, -61.5],
        duration: 5.6,
        badgeId: 'north',
      },
    ],
  },
  'seal-south': {
    id: 'seal-south',
    title: 'Pusaka Mahkota Stupa Nusantara Ditemukan!',
    titleEn: 'Nusantara Stupa Crown Recovered!',
    sealId: 'south',
    fx: { lanternsAt: [-14, 4, 104], count: 5 },
    shots: [
      {
        clipId: 'story-seal-south-id',
        clipIdEn: 'story-seal-south-en',
        sfx: 'relic',
        speaker: 'Nakhoda Bima',
        speakerEn: 'Captain Bima',
        role: 'Pusaka Pulau Indonesia',
        roleEn: 'Indonesia Island Relic',
        line: 'Salut, pelaut! Mahkota Stupa Nusantara telah kembali aman dan pedestal selatan di Altar Alun-Alun kini menyala gagah!',
        lineEn: 'Well done, sailor! The Nusantara Stupa Crown is safely home, and the southern pedestal on the central altar stands proud and bright!',
        fromPos: [-4, 6.8, 94],
        toPos: [-8, 5.5, 98],
        fromLook: [-14, 3.2, 104],
        toLook: [-14, 4.0, 104],
        duration: 5.4,
        badgeId: 'south',
      },
    ],
  },
  'mid-twist': {
    id: 'mid-twist',
    title: 'Tiga Pusaka Telah Kembali!',
    titleEn: 'Three Relics Restored!',
    sky: 'senja',
    shots: [
      {
        clipId: 'story-mid-twist-id',
        clipIdEn: 'story-mid-twist-en',
        sfx: 'dawn',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Progres 3 dari 4 Pusaka',
        roleEn: '3 of 4 Relics Recovered',
        portrait: '/landing/media/nara-map.webp',
        line: 'Keren banget! Tiga dari empat pusaka sudah kembali ke Altar Alun-Alun. Tinggal satu pusaka lagi sebelum Pesta Puncak Festival bisa dimulai!',
        lineEn: 'Awesome job! Three out of four relics are already back on the central altar. Just one more relic to go before we can kick off the grand finale!',
        fromPos: [12, 9, 14],
        toPos: [-8, 11, 14],
        fromLook: [0, 3.5, 0],
        toLook: [0, 4.5, 0],
        duration: 5.6,
      },
    ],
  },
  finale: {
    id: 'finale',
    title: 'Pesta Puncak Festival Sapa Asia',
    titleEn: 'Sapa Asia Grand Festival Finale',
    sky: 'malam',
    fx: { fireworksAt: [[0, 0], [0, -64], [-18, -72], [18, -72], [0, 56]], lanternsAt: [0, 6, 0], count: 16 },
    shots: [
      {
        clipId: 'story-finale-01-id',
        clipIdEn: 'story-finale-01-en',
        sfx: 'firework',
        speaker: 'Narator',
        speakerEn: 'Narrator',
        role: '4 dari 4 Pusaka Bersatu',
        roleEn: 'All 4 Relics United',
        line: 'Keempat Pusaka Utama kembali menyatu di Altar Alun-Alun! Langit Kepulauan Sapa Asia kini bermandikan cahaya lampion dan kembang api.',
        lineEn: 'All four Great Relics reunite upon the central altar! The night sky over the Sapa Asia Archipelago bursts alive with glowing lanterns and fireworks.',
        fromPos: [18, 12, 20],
        toPos: [8, 14, -18],
        fromLook: [0, 5, 0],
        toLook: [0, 9, 0],
        duration: 6.4,
      },
      {
        clipId: 'story-finale-02-id',
        clipIdEn: 'story-finale-02-en',
        stageActors: 'nara-chat',
        sfx: 'gift',
        speaker: 'Nara',
        speakerEn: 'Nara',
        role: 'Gelar Baru · Penjelajah Agung Sapa Asia',
        roleEn: 'New Title · Grand Explorer of Sapa Asia',
        portrait: '/landing/media/nara-peak.webp',
        line: 'Kita berhasil! Pesta Puncak Festival akhirnya menyala berkat kerja kerasmu. Payung Angin Bangasa itu resmi jadi milikmu selamanya. Selamat menikmati malam festival!',
        lineEn: 'We did it! The grand festival finale is finally shining, all thanks to you. That Bangasa Wind Umbrella is officially yours to keep forever. Enjoy the festival night!',
        fromPos: [5.75, 3.85, 12.1],
        toPos: [6.8, 5.4, 13.4],
        fromLook: [1.78, 3.12, 9.35],
        toLook: [0, 6.5, 0],
        duration: 6.8,
      },
    ],
  },
};

export function checkRelicChallengeUnlocks(store) {
  const s = store || {};
  return {
    north: true,
    east: (s.teaCeremonies?.length || 0) >= 1,
    west: Boolean(s.indiaQuizPassed),
    south: (s.courierDeliveries?.length || 0) >= 4,
  };
}

export function countCollectedRelics(store) {
  const list = Array.isArray(store?.collectedRelics) ? store.collectedRelics : [];
  const count = RELIC_IDS.filter(id => list.includes(id)).length;
  return { count, total: RELIC_IDS.length, allCollected: count >= RELIC_IDS.length };
}

export function checkFestivalSealUnlocks(store) {
  const s = store || {};
  const relics = Array.isArray(s.collectedRelics) ? s.collectedRelics : [];
  return {
    center: (s.litLanterns?.length || 0) >= 3 || relics.length >= 4,
    east: relics.includes('east') || (s.teaCeremonies?.length || 0) >= 1,
    west: relics.includes('west'),
    north: relics.includes('north'),
    south: relics.includes('south'),
  };
}

export function countLitSeals(store) {
  const seals = store?.festivalSeals || {};
  let litCount = 0;
  let starCount = 0;
  for (const id of FESTIVAL_SEAL_IDS) {
    if (seals[id]?.lit) litCount += 1;
    starCount += Math.min(1, Number(seals[id]?.stars) || 0);
  }
  return { litCount, total: FESTIVAL_SEAL_IDS.length, starCount };
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
}

function lerpNum(a, b, t) {
  return a + (b - a) * t;
}

export function createCutsceneController({
  root,
  getWorld,
  getAvatar,
  getController,
  getMusic,
  getSfx,
  getStore,
  reducedMotion,
  canStart,
  onChoice,
  onGift,
  onVoiceLangChange,
  onFinished,
}) {
  let manifestClips = null;
  let manifestPromise = null;
  let layerEl = null;
  let active = null;
  let loadingPlay = false;
  let audioEl = null;
  let savedMusicVol = null;
  let fxTimer = 0;
  let rainAmbTimer = 0;

  function getLang() {
    if (getLocale() === 'en') return 'en';
    return getStore?.()?.voiceLang === 'en' ? 'en' : 'id';
  }

  function ensureLayer() {
    if (layerEl && layerEl.isConnected) return layerEl;
    const stage = root.querySelector('[data-mg-stage]');
    if (!stage) return null;
    const el = document.createElement('div');
    el.className = 'mg-cutscene';
    el.dataset.mgCutscene = '';
    el.setAttribute('data-i18n-skip', '');
    el.hidden = true;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Adegan cerita Pulau Festival');
    stage.appendChild(el);
    layerEl = el;
    return el;
  }

  function loadManifest() {
    if (!manifestPromise) {
      manifestPromise = fetch(MANIFEST_URL)
        .then(r => (r.ok ? r.json() : null))
        .then(j => {
          manifestClips = new Set(Array.isArray(j?.clips) ? j.clips : []);
          return manifestClips;
        })
        .catch(() => {
          manifestClips = new Set();
          return manifestClips;
        });
    }
    return manifestPromise;
  }

  function stopAudio() {
    if (!audioEl) return;
    audioEl.volume = 0;
    audioEl.pause();
    audioEl.onended = null;
    audioEl.onerror = null;
    audioEl.removeAttribute('src');
    audioEl.load();
    audioEl = null;
  }

  function restoreMusic() {
    const music = getMusic?.();
    if (music && savedMusicVol !== null) {
      music.setDucking?.(false);
      savedMusicVol = null;
    }
  }

  function duckMusic() {
    const music = getMusic?.();
    if (!music || savedMusicVol !== null) return;
    savedMusicVol = true;
    music.setDucking?.(true);
  }

  function playBakedVoice(clipId, onDone) {
    stopAudio();
    const st = getStore?.();
    if (!clipId || st?.voiceEnabled === false || !manifestClips?.has(clipId)) return false;
    const el = new Audio(`${VOICES_BASE}${clipId}.mp3?v=2`);
    el.volume = 0.98;
    audioEl = el;
    el.onended = () => { if (audioEl === el) { audioEl = null; onDone?.(); } };
    el.onerror = () => { if (audioEl === el) { audioEl = null; onDone?.(); } };
    void el.play().catch(() => { if (audioEl === el) { audioEl = null; onDone?.(); } });
    return true;
  }

  function resolveShotClip(shot, override = null) {
    const lang = getLang();
    if (override) return lang === 'en' ? (override.clipIdEn || override.clipId) : override.clipId;
    return lang === 'en' ? (shot.clipIdEn || shot.clipId) : shot.clipId;
  }

  function renderShotUi(shot, override = null) {
    const el = ensureLayer();
    if (!el || !active) return;
    const lang = getLang();
    const isEn = lang === 'en';
    const title = isEn ? (active.script.titleEn || active.script.title) : active.script.title;
    const speaker = override
      ? (isEn ? (override.speakerEn || override.speaker) : override.speaker)
      : (isEn ? (shot.speakerEn || shot.speaker) : shot.speaker);
    const role = override
      ? (isEn ? (override.roleEn || override.role) : override.role)
      : (isEn ? (shot.roleEn || shot.role || title) : (shot.role || title));
    const line = override
      ? (isEn ? (override.lineEn || override.line) : override.line)
      : (isEn ? (shot.lineEn || shot.line) : shot.line);
    const badge = !override && shot.badgeId ? SEAL_META[shot.badgeId] : null;
    const rewardModal = !override && active.showingGiftModal
      ? (isEn ? (shot.rewardModalEn || shot.rewardModal) : shot.rewardModal)
      : null;
    const isTouch = typeof window !== 'undefined'
      && (window.matchMedia?.('(pointer: coarse)').matches || (navigator?.maxTouchPoints || 0) > 0);
    const giftPreviewUrl = rewardModal ? getCachedBangasaPreviewUrl() : '';
    const giftMediaHtml = giftPreviewUrl
      ? `<img class="mg-cine-gift-img" src="${giftPreviewUrl}" alt="${escapeHtml(rewardModal.itemName)}" width="98" height="98">`
      : SVG_GIFT_UMBRELLA;
    const giftStepsHtml = Array.isArray(rewardModal?.steps) && rewardModal.steps.length > 0
      ? `<ol class="mg-cine-gift-steps">${rewardModal.steps.map((st, idx) => {
        const keyLabel = isTouch && st.keyTouch ? st.keyTouch : st.key;
        const bodyText = isTouch && st.textTouch ? st.textTouch : st.text;
        return `<li><span class="mg-cine-gift-step-num">${idx + 1}</span><div class="mg-cine-gift-step-body"><kbd>${escapeHtml(keyLabel)}</kbd><span>${escapeHtml(bodyText)}</span></div></li>`;
      }).join('')}</ol>`
      : `<span>${escapeHtml(rewardModal?.tipText || '')}</span>`;
    const titleCard = !override ? (isEn ? (shot.titleCardEn || shot.titleCard || '') : (shot.titleCard || '')) : '';
    const showChoices = !override && Array.isArray(shot.choices) && shot.choices.length > 0;
    const nextBtnLabel = !override && shot.nextLabel
      ? (isEn ? (shot.nextLabelEn || shot.nextLabel) : shot.nextLabel)
      : (active.index < active.script.shots.length - 1 ? (isEn ? 'Next' : 'Lanjut') : (isEn ? 'Start Adventure' : 'Mulai Petualangan'));
    const clipId = resolveShotClip(shot, override);
    const hasAudio = Boolean(manifestClips?.has(clipId));
    const isStorm = shot.storm !== undefined ? Boolean(shot.storm) : Boolean(active.script.storm);
    const stepNum = active.index + 1;
    const totalSteps = active.script.shots.length;
    el.classList.toggle('is-storm', isStorm);
    el.innerHTML = `
      ${isStorm ? '<div class="mg-cine-storm" aria-hidden="true"></div><div class="mg-cine-flash" aria-hidden="true"></div>' : ''}
      <div class="mg-cine-bar mg-cine-bar--top" aria-hidden="true"></div>
      <div class="mg-cine-bar mg-cine-bar--bottom" aria-hidden="true"></div>
      <div class="mg-cine-top">
        <span class="mg-cine-chapter">${escapeHtml(title)} · ${stepNum}/${totalSteps}</span>
        <div class="mg-cine-top-actions">
          <div class="mg-cine-lang" role="group" aria-label="Pilih bahasa suara cutscene">
            <button type="button" class="mg-cine-lang-btn ${lang === 'id' ? 'is-active' : ''}" data-mg-cine-lang="id" aria-pressed="${lang === 'id' ? 'true' : 'false'}">ID</button>
            <button type="button" class="mg-cine-lang-btn ${lang === 'en' ? 'is-active' : ''}" data-mg-cine-lang="en" aria-pressed="${lang === 'en' ? 'true' : 'false'}">EN</button>
          </div>
          <button type="button" class="mg-cine-skip" data-mg-cine-skip>${isEn ? 'Skip' : 'Lewati'} <kbd>Esc</kbd></button>
        </div>
      </div>
      ${titleCard && !rewardModal ? `<div class="mg-cine-stamp" aria-live="polite">${escapeHtml(titleCard)}</div>` : ''}
      ${rewardModal ? `
        <div class="mg-cine-gift-backdrop" role="dialog" aria-modal="true" aria-labelledby="mg-gift-modal-title">
          <div class="mg-cine-gift-modal">
            <div class="mg-cine-gift-crest">
              <span class="mg-cine-gift-ring" aria-hidden="true"></span>
              <span class="mg-cine-gift-spark mg-cine-gift-spark--a" aria-hidden="true">${SVG_GIFT_STAR}</span>
              <span class="mg-cine-gift-spark mg-cine-gift-spark--b" aria-hidden="true">${SVG_GIFT_STAR}</span>
              <span class="mg-cine-gift-media" data-mg-gift-media>${giftMediaHtml}</span>
            </div>
            <span class="mg-cine-gift-kicker">${escapeHtml(rewardModal.kicker)}</span>
            <h2 id="mg-gift-modal-title">${escapeHtml(rewardModal.heading)}</h2>
            <div class="mg-cine-gift-pill">${escapeHtml(rewardModal.itemName)}</div>
            <p class="mg-cine-gift-desc">${escapeHtml(rewardModal.desc)}</p>
            <div class="mg-cine-gift-tip">
              <strong>${escapeHtml(rewardModal.tipTitle)}</strong>
              ${giftStepsHtml}
              ${rewardModal.tipNote ? `<p class="mg-cine-gift-note">${escapeHtml(rewardModal.tipNote)}</p>` : ''}
            </div>
            <button type="button" class="mg-cine-gift-cta" data-mg-cine-gift-ok>${escapeHtml(rewardModal.cta)}</button>
          </div>
        </div>
      ` : ''}
      ${badge ? `<aside class="mg-cine-letter" style="border-color:${escapeHtml(badge.color)}" aria-label="${escapeHtml(isEn ? (badge.nameEn || badge.name) : badge.name)}"><span>${escapeHtml(isEn ? (badge.islandEn || badge.island) : badge.island)}</span><p><strong>${escapeHtml(isEn ? (badge.nameEn || badge.name) : badge.name)}</strong> ${isEn ? 'restored to the Central Altar!' : 'kembali ke Altar Alun-Alun!'}</p></aside>` : ''}
      <div class="mg-cine-sub" ${rewardModal ? 'hidden' : ''}>
        ${shot.portrait ? `<img class="mg-cine-portrait" src="${escapeHtml(shot.portrait)}" alt="${escapeHtml(speaker)}" width="64" height="64">` : ''}
        <div class="mg-cine-copy">
          <div class="mg-cine-speaker">
            <strong>${escapeHtml(speaker)}</strong>
            <span>${escapeHtml(role)}</span>
            ${hasAudio ? `<i class="mg-cine-voice-dot" title="${isEn ? 'VoiceStudio audio active' : 'Suara VoiceStudio aktif'}"></i>` : ''}
          </div>
          <p class="mg-cine-line">&ldquo;${escapeHtml(line)}&rdquo;</p>
          ${showChoices
            ? `<div class="mg-cine-choices">${shot.choices.map(c => `<button type="button" class="mg-cine-choice" data-mg-cine-choice="${escapeHtml(c.id)}">${escapeHtml(isEn ? (c.labelEn || c.label) : c.label)}</button>`).join('')}</div>`
            : `<button type="button" class="mg-cine-next" data-mg-cine-next>${escapeHtml(nextBtnLabel)}</button>`}
        </div>
      </div>
    `;
    el.hidden = false;
    if (rewardModal && !giftPreviewUrl) {
      const renderer = getWorld?.()?.renderer;
      if (renderer) {
        void renderBangasaPreviewDataUrl(renderer).then(url => {
          if (!url || !active?.showingGiftModal) return;
          const host = el.querySelector('[data-mg-gift-media]');
          if (host) {
            host.innerHTML = `<img class="mg-cine-gift-img" src="${url}" alt="${escapeHtml(rewardModal.itemName)}" width="98" height="98">`;
          }
        });
      }
    }
    el.querySelector('[data-mg-cine-skip]')?.addEventListener('click', () => {
      getSfx?.()?.playClick?.('back');
      finish(true);
    });
    el.querySelector('[data-mg-cine-next]')?.addEventListener('click', () => advance());
    el.querySelector('[data-mg-cine-gift-ok]')?.addEventListener('click', () => advance());
    el.querySelectorAll('[data-mg-cine-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextLang = btn.dataset.mgCineLang === 'en' ? 'en' : 'id';
        if (nextLang === getLang() || !active) return;
        getSfx?.()?.playClick?.();
        onVoiceLangChange?.(nextLang);
        active.audioDone = false;
        const curClip = resolveShotClip(shot, active.override);
        active.audioActive = playBakedVoice(curClip, () => { if (active) active.audioDone = true; });
        renderShotUi(shot, active.override);
      });
    });
    el.querySelectorAll('[data-mg-cine-choice]').forEach(btn => {
      btn.addEventListener('click', () => {
        const picked = shot.choices.find(c => c.id === btn.dataset.mgCineChoice);
        if (!picked || !active) return;
        getSfx?.()?.playDialogCue?.(true);
        onChoice?.(active.script.id, picked.id);
        active.waitingChoice = false;
        active.inReply = true;
        active.shotElapsed = 0;
        active.audioDone = false;
        active.override = {
          speaker: picked.replySpeaker,
          speakerEn: picked.replySpeakerEn || picked.replySpeaker,
          role: picked.replyRole || 'Reaksi',
          roleEn: picked.replyRoleEn || 'Reply',
          line: picked.replyLine,
          lineEn: picked.replyLineEn || picked.replyLine,
          clipId: picked.replyClip,
          clipIdEn: picked.replyClipEn || picked.replyClip,
        };
        const replyClip = resolveShotClip(shot, active.override);
        active.audioActive = playBakedVoice(replyClip, () => { if (active) active.audioDone = true; });
        renderShotUi(shot, active.override);
      });
    });
  }

  function applyActorStaging(shot) {
    const world = getWorld?.();
    const avatar = getAvatar?.();
    const ctrl = getController?.();
    if (!shot) return;
    if (avatar?.root) {
      avatar.root.visible = !shot.hidePlayer;
    }
    if (shot.stageActors === 'nara-chat') {
      ctrl?.stageFaceToFace?.(NARA_CHAT_STAGE.playerX, NARA_CHAT_STAGE.playerZ, NARA_CHAT_STAGE.naraX, NARA_CHAT_STAGE.naraZ);
      world?.faceNpc?.('npc-nara', NARA_CHAT_STAGE.playerX, NARA_CHAT_STAGE.playerZ);
    }
  }

  function applyShotEffects(shot) {
    const world = getWorld?.();
    const sfx = getSfx?.();
    if (!world || !shot) return;
    applyActorStaging(shot);
    if (shot.sky && world.setSkyMood) world.setSkyMood(shot.sky);
    const isStorm = shot.storm !== undefined ? Boolean(shot.storm) : Boolean(active?.script?.storm);
    world.setStormMode?.(isStorm);
    if (shot.stormPhase) world.setAltarStormPhase?.(shot.stormPhase, 0);
    if (shot.sfx === 'storm-start') {
      sfx?.playStormRainAmbience?.();
      sfx?.playStormGust?.();
    } else if (shot.sfx === 'scatter') {
      world.triggerStormFlash?.();
      sfx?.playThunder?.();
      sfx?.playRelicScatter?.();
    } else if (shot.sfx === 'dawn') {
      sfx?.playMorningDawn?.();
    } else if (shot.sfx === 'dialog') {
      sfx?.playDialogCue?.(true);
    } else if (shot.sfx === 'swoosh') {
      sfx?.playCameraSwoosh?.();
      sfx?.playDialogCue?.(false);
    } else if (shot.sfx === 'gift') {
      sfx?.playGiftFanfare?.();
      sfx?.playGlideOpen?.();
    } else if (shot.sfx === 'relic') {
      sfx?.playRelicCapture?.();
    } else if (shot.sfx === 'firework') {
      sfx?.playFirework?.();
    }
    if (shot.giftId) {
      onGift?.(shot.giftId);
      if (shot.giftId === 'kite-glider' && !getCachedBangasaPreviewUrl() && world.renderer) {
        void renderBangasaPreviewDataUrl(world.renderer);
      }
    }
  }

  function startShot(index) {
    if (!active) return;
    const shot = active.script.shots[index];
    if (!shot) { finish(false); return; }
    active.index = index;
    active.shotElapsed = 0;
    active.inReply = false;
    active.override = null;
    active.showingGiftModal = false;
    active.waitingChoice = Array.isArray(shot.choices) && shot.choices.length > 0;
    active.audioDone = false;
    active.flashFired = false;
    rainAmbTimer = 0;
    applyShotEffects(shot);
    const clip = resolveShotClip(shot);
    active.audioActive = playBakedVoice(clip, () => { if (active) active.audioDone = true; });
    renderShotUi(shot);
  }

  function advance() {
    if (!active) return;
    if (active.waitingChoice) return;
    const curShot = active.script.shots[active.index];
    if (curShot?.rewardModal && !active.showingGiftModal) {
      stopAudio();
      active.showingGiftModal = true;
      getSfx?.()?.playGiftFanfare?.();
      getSfx?.()?.playGlideOpen?.();
      getWorld?.()?.launchSkyLanterns?.(1.8, 3.2, 9.3, 4);
      if (curShot.giftId) onGift?.(curShot.giftId);
      renderShotUi(curShot);
      return;
    }
    if (active.showingGiftModal) {
      active.showingGiftModal = false;
      getSfx?.()?.playChime?.();
    } else {
      getSfx?.()?.playClick?.('primary');
    }
    stopAudio();
    if (active.index < active.script.shots.length - 1) startShot(active.index + 1);
    else finish(false);
  }

  function finish(skipped) {
    if (!active) return;
    const doneId = active.script.id;
    active = null;
    stopAudio();
    restoreMusic();
    const world = getWorld?.();
    const avatar = getAvatar?.();
    if (avatar?.root) avatar.root.visible = true;
    world?.setStormMode?.(false);
    world?.setAltarStormPhase?.('normal', 0);
    world?.setCutsceneShowcaseRelic?.(null);
    world?.setQuestWaypointHidden?.(false);
    if (layerEl) {
      layerEl.hidden = true;
      layerEl.classList.remove('is-storm');
      layerEl.innerHTML = '';
    }
    root.querySelector('[data-mg-stage]')?.classList.remove('is-cutscene');
    onFinished?.(doneId, { skipped: Boolean(skipped) });
  }

  async function play(scriptId) {
    const script = CUTSCENE_SCRIPTS[scriptId];
    if (!script) return false;
    loadingPlay = true;
    try {
      await loadManifest();
      if (canStart && !canStart(scriptId)) return false;
      const world = getWorld?.();
      if (!world) return false;
      if (active) finish(true);
      active = {
        script,
        index: 0,
        shotElapsed: 0,
        inReply: false,
        override: null,
        waitingChoice: false,
        audioActive: false,
        audioDone: false,
        flashFired: false,
      };
      fxTimer = 0;
      rainAmbTimer = 0;
      root.querySelector('[data-mg-stage]')?.classList.add('is-cutscene');
      world.setQuestWaypointHidden?.(true);
      const isRelicShowcase = Boolean(script.sealId && RELIC_IDS.includes(script.sealId));
      if (isRelicShowcase) {
        world.setCutsceneShowcaseRelic?.(script.sealId);
      }
      duckMusic();
      if (script.sky && world.setSkyMood) world.setSkyMood(script.sky);
      if (script.fx?.lanternsAt) {
        const [lx, ly, lz] = script.fx.lanternsAt;
        world.launchSkyLanterns?.(lx, ly, lz, script.fx.count || 4);
      }
      if (script.fx?.fireworksAt) {
        getSfx?.()?.playFirework?.();
        for (const [fx, fz] of script.fx.fireworksAt) world.launchFireworks?.(fx, fz);
      }
      startShot(0);
      return true;
    } finally {
      loadingPlay = false;
    }
  }

  function step(dt) {
    if (!active) return false;
    const world = getWorld?.();
    const shot = active.script.shots[active.index];
    if (!world || !shot) return false;

    active.shotElapsed += dt;
    const rawT = Math.min(1, active.shotElapsed / Math.max(0.5, shot.duration));
    const t = reducedMotion?.matches ? 1 : easeInOutCubic(rawT);

    let shakeX = 0;
    let shakeY = 0;
    if (shot.cameraShake && !reducedMotion?.matches) {
      const amp = shot.cameraShake * (1 - rawT * 0.45);
      shakeX = Math.sin(active.shotElapsed * 31) * amp;
      shakeY = Math.cos(active.shotElapsed * 27) * amp * 0.7;
    }

    world.camera.position.set(
      lerpNum(shot.fromPos[0], shot.toPos[0], t) + shakeX,
      lerpNum(shot.fromPos[1], shot.toPos[1], t) + shakeY,
      lerpNum(shot.fromPos[2], shot.toPos[2], t),
    );
    world.camera.lookAt(
      lerpNum(shot.fromLook[0], shot.toLook[0], t),
      lerpNum(shot.fromLook[1], shot.toLook[1], t),
      lerpNum(shot.fromLook[2], shot.toLook[2], t),
    );

    if (shot.stageActors === 'nara-chat') {
      world.faceNpc?.('npc-nara', NARA_CHAT_STAGE.playerX, NARA_CHAT_STAGE.playerZ);
    }

    if (shot.storm) {
      rainAmbTimer += dt;
      if (rainAmbTimer >= 1.5) {
        rainAmbTimer = 0;
        getSfx?.()?.playStormRainAmbience?.();
      }
    }

    if (shot.stormPhase === 'scatter') {
      world.setAltarStormPhase?.('scatter', rawT);
      if (!active.flashFired && rawT > 0.34) {
        active.flashFired = true;
        world.triggerStormFlash?.();
        getSfx?.()?.playThunder?.();
      }
    }

    if (active.script.id === 'finale') {
      fxTimer += dt;
      if (fxTimer >= 2.2) {
        fxTimer = 0;
        world.launchFireworks?.((Math.random() - 0.5) * 34, -4 + (Math.random() - 0.5) * 20);
      }
    }

    const isManual = Boolean(shot.manualAdvance);
    if (!active.waitingChoice && !isManual) {
      const minDur = active.inReply ? 4.0 : shot.duration;
      const doneByAudio = active.audioActive && active.audioDone && active.shotElapsed >= 1.6;
      const doneByTimer = (!active.audioActive || active.audioDone) && active.shotElapsed >= minDur;
      if (doneByAudio || doneByTimer) advance();
    }
    return true;
  }

  function dispose() {
    if (active) {
      active = null;
      stopAudio();
      restoreMusic();
    }
    layerEl?.remove();
    layerEl = null;
  }

  return {
    play,
    step,
    advance,
    skip: () => finish(true),
    isPlaying: () => Boolean(active || loadingPlay),
    getActiveId: () => active?.script.id || null,
    dispose,
  };
}
