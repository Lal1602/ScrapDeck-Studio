import { QuoteMoodId, ReceiptItem } from '../types/scene';

export interface CuratedQuoteItem {
  title: string;
  text: string;
  author?: string;
}

export interface QuoteMoodPack {
  id: QuoteMoodId;
  name: string;
  tagline: string;
  headlines: string[];
  captions: string[];
  callouts: string[];
  quotes: CuratedQuoteItem[];
  chatLines: string[];
  soundtracks: Array<{ title: string; subtitle: string }>;
  receipts: Array<{ title: string; subtitle: string; items: ReceiptItem[] }>;
}

/**
 * Curated Bilingual Typography & Copy Bank (V7):
 * Sharp, grounded, witty, poetic & editorial — ZERO cringey/alay/overly-sweet filler.
 */
export const QUOTE_MOOD_PACKS: Record<QuoteMoodId, QuoteMoodPack> = {
  hangout: {
    id: 'hangout',
    name: 'Hangout & Circle',
    tagline: 'Momen bareng teman, tawa spontan & arsip kumpul tanpa jaim',
    headlines: ['CORE ARCHIVE', 'NO SKIP DAY', 'FULL SQUAD LOG', 'GOOD COMPANY', 'NIGHT OUT VOL. 20'],
    captions: [
      'NO SKIP DAY',
      'GOOD COMPANY',
      'KUMPUL SOLID',
      'LATE DINNER',
      'PANAS POLL',
      'CORE MEMO',
      'CANDID ONLY',
      'GAS REPEAT',
      'AFTER HOURS',
      'CAMERA ROLL',
      'TAWA PECAH',
      'WEEKEND LOG',
      'STILL FRAMES',
      'RAW SHOT',
      'OFF THE CLOCK',
      'SIDE QUEST',
    ],
    callouts: [
      'gas repeat!',
      'no skip day',
      'cakep bgt shotnya',
      'tawa pecah',
      'masuk core memo',
      'real cam!',
      'panas poll',
      'good run!',
      'late night',
      'solid bgt',
      'kirim raw-nya',
      'saved!',
    ],
    quotes: [
      {
        title: 'FIELD LOG · 01',
        text: 'Rencana dadakan hampir selalu berakhir jadi cerita yang paling lama diingat.',
        author: 'ARCHIVE NOTE',
      },
      {
        title: 'GOOD COMPANY',
        text: 'Good people turn an ordinary Tuesday into something worth printing on 35mm.',
        author: 'VOL. 20',
      },
      {
        title: 'ARSIP KUMPUL',
        text: 'Bukan soal tempatnya seberapa jauh, tapi siapa yang masih tertawa bareng di jam 11 malam.',
        author: 'NIGHT LOG',
      },
      {
        title: 'UNSCRIPTED',
        text: 'Half-blurry frames, loud tables, and zero desire to check the clock.',
        author: 'STILL FRAMES',
      },
      {
        title: 'CATATAN RINGKAS',
        text: 'Beberapa foto tidak perlu sempurna — cukup jujur menangkap riuhnya hari itu.',
        author: 'ROLL #20',
      },
      {
        title: 'NO SKIP',
        text: 'We came for coffee, stayed for four hours, and left with 140 frames.',
        author: 'WEEKEND EDITION',
      },
      {
        title: 'CORE MEMORY',
        text: 'Suatu hari nanti kita bakal buka folder ini lagi dan ketawa lihat gaya sendiri.',
        author: 'MEMO 2026',
      },
      {
        title: 'AFTER HOURS',
        text: 'Keep the frames where everyone forgot the camera was even pointing at them.',
        author: 'RAW DUMP',
      },
    ],
    chatLines: [
      'kirim raw filenya dong',
      'parah ini cakep bgt shotnya',
      'gas repeat minggu depan',
      'masuk core memo fix',
      'camera roll langsung penuh',
      'jangan dihapus yg blur, justru estetik',
      'eh foto yang di mobil mana?',
    ],
    soundtracks: [
      { title: 'Late Night Drive', subtitle: 'Now Playing · Circle Radio' },
      { title: 'City Lights & Coffee', subtitle: 'On Repeat · Weekend Mix' },
      { title: 'Sunset Blvd Tape', subtitle: 'Archive Radio · 02:14' },
      { title: 'After Hours Session', subtitle: 'Playing · 2026 Soundtrack' },
    ],
    receipts: [
      {
        title: 'WEEKEND LOG',
        subtitle: 'CORE MEMO ARCHIVE',
        items: [
          { label: '01. BLACK COFFEE', value: '10/10' },
          { label: '02. CITY WALK', value: '8.4KM' },
          { label: '03. CAMERA ROLL', value: '140+' },
          { label: '04. LATE DINNER', value: 'SOLID' },
          { label: '05. NO SKIP DAY', value: 'DONE' },
        ],
      },
      {
        title: 'SQUAD CHECKOUT',
        subtitle: 'VOL. 20 / 2026',
        items: [
          { label: '01. SPONTANEOUS PLAN', value: 'YES' },
          { label: '02. STREET FOOD', value: 'ELITE' },
          { label: '03. FILM ROLL', value: '36EXP' },
          { label: '04. SIDE QUEST', value: 'CLEAR' },
          { label: '05. REPEAT SOON', value: '100%' },
        ],
      },
    ],
  },

  travel: {
    id: 'travel',
    name: 'Travel & Escape',
    tagline: 'Perjalanan, jalan jauh, peta koordinat & catatan lapangan',
    headlines: ['FIELD ATLAS', 'OUT OF OFFICE', 'TRANSIT NOTES', 'FAR FROM HOME', 'ROUTE VOL. 20'],
    captions: [
      'OUT OF OFFICE',
      'WINDOW SEAT',
      'TRANSIT LOG',
      'LONG ROAD',
      'GOLDEN HOUR',
      'ALTITUDE 38K',
      'COASTAL AIR',
      'MORNING MIST',
      'NEW HORIZON',
      'POSTCARD #20',
      'OPEN ROAD',
      'LOCAL TIME',
      'BOARDING PASS',
      'FIELD STUDY',
      'DRIFTING NORTH',
      'ARRIVAL NOTE',
    ],
    callouts: [
      'out of office',
      'window seat!',
      'angin dingin',
      'langit bersih',
      'next stop →',
      'golden hour',
      'jalan terus',
      'fresh air',
      'horizon view',
      'transit log',
      'detour terbaik',
      'mile 420',
    ],
    quotes: [
      {
        title: 'FIELD ATLAS',
        text: 'Take the slower road whenever the map offers one; the best light never waits on highways.',
        author: 'ROUTE NOTE',
      },
      {
        title: 'TRANSIT JOURNAL',
        text: 'Pulang selalu membawa lebih dari sekadar foto — ada ritme baru yang diam-diam ikut terbawa.',
        author: 'CHAPTER 04',
      },
      {
        title: 'DEPARTURE',
        text: 'Someday we will find what we are looking for, or stumble into something far better along the detour.',
        author: 'FIELD LOG',
      },
      {
        title: 'KOORDINAT PAGI',
        text: 'Kopi pertama di kota asing selalu terasa dua kali lebih tenang.',
        author: '07:15 LOCAL',
      },
      {
        title: 'OUT OF OFFICE',
        text: 'Collect boarding passes, odd street corners, and light that only lasts seven minutes.',
        author: 'DISPATCH #20',
      },
      {
        title: 'CATATAN JALAN',
        text: 'Beberapa tempat tidak perlu diceritakan panjang lebar — cukup dilihat dan diingat udaranya.',
        author: 'ATLAS 2026',
      },
      {
        title: 'HORIZON',
        text: 'Distance has a quiet way of shrinking loud problems back to their true size.',
        author: 'TRANSIT EDITION',
      },
      {
        title: 'DETOUR',
        text: 'Belok tanpa rencana sering kali mengantar kita ke sudut paling jujur dari sebuah kota.',
        author: 'WAYPOINT 09',
      },
    ],
    chatLines: [
      'udah landing, dingin banget di sini',
      'view dari jendela gila sih',
      'otw cari kopi lokal dulu',
      'sinyal tipis tapi pemandangannya juara',
      'simpan koordinat tempat ini fix',
    ],
    soundtracks: [
      { title: 'Window Seat 14A', subtitle: 'Transit Mix · 03:42' },
      { title: 'Highway Before Dawn', subtitle: 'Roadtrip Tape · 04:11' },
      { title: 'Coastal Frequency', subtitle: 'Field Radio · 02:58' },
      { title: 'Terminal Echoes', subtitle: 'Night Flight · 03:19' },
    ],
    receipts: [
      {
        title: 'TRANSIT CHECKOUT',
        subtitle: 'DISPATCH VOL. 20',
        items: [
          { label: '01. WINDOW SEAT', value: '14A' },
          { label: '02. WALKED TODAY', value: '14.2KM' },
          { label: '03. LOCAL ESPRESSO', value: '3X' },
          { label: '04. SUNSET CHECK', value: '17:48' },
          { label: '05. MEMORIES', value: 'PACKED' },
        ],
      },
    ],
  },

  poetic: {
    id: 'poetic',
    name: 'Quiet Poetic',
    tagline: 'Tenang, sinematik, hangat & puitis elegan tanpa berlebihan',
    headlines: ['STILL FRAMES', 'QUIET HOURS', 'SOFT LIGHT', 'PASSING TIME', 'MONOGRAPH 20'],
    captions: [
      'STILL FRAMES',
      'QUIET HOURS',
      'IN BETWEEN',
      'SOFT LIGHT',
      'SLOW AFTERNOON',
      'FLEETING HOUR',
      'UNHURRIED',
      'STUDY IN LIGHT',
      'JEDA TENANG',
      'CAHAYA SORE',
      'UNTIL NEXT TIME',
      'SILENT ARCHIVE',
      'SMALL MERCIES',
      'HOLDING STILL',
      'GENTLE PACE',
      'WARM GRAIN',
    ],
    callouts: [
      'quiet hour',
      'cahaya sore',
      'hold still',
      'unhurried',
      'jeda sejenak',
      'soft grain',
      'slow frame',
      'passing light',
      'tenang sekali',
      'saved in time',
    ],
    quotes: [
      {
        title: 'ON STILLNESS',
        text: 'Nothing stays precisely the same; that is the entire reason we keep pressing the shutter.',
        author: 'MONOGRAPH 04',
      },
      {
        title: 'JEDA WAKTU',
        text: 'Ada hari-hari yang tidak perlu ramai untuk terasa penuh — cukup cahaya sore dan napas yang pelan.',
        author: 'CATATAN SENJA',
      },
      {
        title: 'LIGHT STUDY',
        text: 'Notice how afternoon light lingers on ordinary walls right before the room turns quiet.',
        author: 'PLATE XII',
      },
      {
        title: 'UNTIL WE MEET AGAIN',
        text: 'Waktu berjalan cepat, tapi arsip kecil ini menjaga musim yang pernah kita lewati dengan utuh.',
        author: 'FOLIO 2026',
      },
      {
        title: 'QUIET LUXURY',
        text: 'The rarest thing we own is an unhurried afternoon with nowhere else to be.',
        author: 'ESSAY NO. 08',
      },
      {
        title: 'INGATAN RINGAN',
        text: 'Kita tidak pernah benar-benar kehilangan hari yang sempat kita syukuri.',
        author: 'ARSIP TENANG',
      },
      {
        title: 'INTERLUDE',
        text: 'Between big milestones live the small frames that quietly define the year.',
        author: 'STILL FRAMES',
      },
      {
        title: 'EPILOG',
        text: 'Simpan pelan-pelan; kelak rasa tenang dari minggu ini akan dibutuhkan lagi.',
        author: 'PAGE 20',
      },
    ],
    chatLines: [
      'sore ini cahayanya tenang banget',
      'akhirnya sempet berhenti sebentar',
      'simpan momen ini buat nanti',
      'jarang-jarang langit sebersih ini',
    ],
    soundtracks: [
      { title: 'Rain on Glass', subtitle: 'Quiet Study · 04:05' },
      { title: 'Four O’Clock Light', subtitle: 'Ambient Tape · 03:33' },
      { title: 'Paper & Cedar', subtitle: 'Analog Vinyl · 05:12' },
    ],
    receipts: [
      {
        title: 'QUIET INVENTORY',
        subtitle: 'SLOW EDITION',
        items: [
          { label: '01. GOLDEN LIGHT', value: '17:20' },
          { label: '02. DEEP BREATH', value: 'NEEDED' },
          { label: '03. PHONE ON DND', value: '4HRS' },
          { label: '04. ANALOG GRAIN', value: '400ISO' },
        ],
      },
    ],
  },

  witty: {
    id: 'witty',
    name: 'Witty Raw Dump',
    tagline: 'Cerdas, jenaka tipis, street-smart & relatable tanpa alay',
    headlines: ['RAW DUMP 20', 'DIRECTOR CUT', 'NO CONTEXT', 'CAMERA ROLL', 'UNFILTERED'],
    captions: [
      'NO CONTEXT',
      'RAW DUMP',
      'PLOT TWIST',
      'ZERO REGRETS',
      'CAFFEINE FIRST',
      'MAIN QUEST',
      'SIDE QUEST',
      'BLUR = ART',
      'PROOF OF LIFE',
      'OUT OF POCKET',
      'PANAS POLL',
      'CERTIFIED',
      'DIRECTOR CUT',
      'UNFILTERED',
      'NOT SPONSORED',
      'SAVE FOR LATER',
    ],
    callouts: [
      'plot twist!',
      'no context',
      'blur = seni',
      'proof of life',
      'kopi dulu',
      'raw shot!',
      'tidak terencana',
      'director cut',
      'panas poll',
      'certified!',
      'real life',
      'skip? no.',
    ],
    quotes: [
      {
        title: 'DISCLAIMER',
        text: 'Tidak ada strategi konten di balik slide ini — murni hasil menolak menghapus foto dari galeri.',
        author: 'EDITOR NOTE',
      },
      {
        title: 'PROOF OF LIFE',
        text: 'Slightly out of focus, completely out of order, and somehow still the best week this quarter.',
        author: 'RAW ARCHIVE',
      },
      {
        title: 'STORAGE 99%',
        text: 'Memori HP hampir penuh, tapi menghapus satu pun dari 140 foto ini jelas bukan pilihan.',
        author: 'CAMERA ROLL',
      },
      {
        title: 'DIRECTOR CUT',
        text: 'If a photo is blurry, simply call it "kinetic analog motion" and move on with confidence.',
        author: 'FIELD MANUAL',
      },
      {
        title: 'SIDE QUEST',
        text: 'Niat awalnya cuma keluar 30 menit; entah bagaimana pulangnya bawa satu rol cerita baru.',
        author: 'LOG #020',
      },
      {
        title: 'NO CONTEXT',
        text: 'Context is overrated. Enjoy twenty slides of caffeine, bad jokes, and unexpectedly good lighting.',
        author: 'ISSUE 20',
      },
      {
        title: 'STATUS LAPANGAN',
        text: 'Cuaca panas, jadwal berantakan, tapi fotonya semua layak masuk arsip permanen.',
        author: 'RAW DUMP',
      },
      {
        title: 'END CREDIT',
        text: 'No aesthetics were harmed in the making of this chaotic 20-slide documentary.',
        author: 'FINALE',
      },
    ],
    chatLines: [
      'storage hp udah merah gara2 ini',
      'blur dikit gapapa, bilang aja estetik',
      'niat 30 menit jadi 6 jam',
      'ini beneran no context tapi bagus',
      'upload semua aja jangan dipilih-pilih',
    ],
    soundtracks: [
      { title: 'Caffeine & Chaos', subtitle: 'Side Quest Mix · 02:44' },
      { title: 'Analog Glitch Funk', subtitle: 'Street Radio · 03:18' },
      { title: 'Storage Almost Full', subtitle: 'Dump Vol. 20 · 03:02' },
    ],
    receipts: [
      {
        title: 'DUMP RECEIPT',
        subtitle: 'NO REFUNDS · VOL. 20',
        items: [
          { label: '01. ICED AMERICANO', value: '2X' },
          { label: '02. BLURRY MASTERPIECE', value: '18PCS' },
          { label: '03. STORAGE LEFT', value: '1.2GB' },
          { label: '04. VIBES AUDIT', value: '10/10' },
          { label: '05. REGRETS', value: '0.00' },
        ],
      },
    ],
  },

  minimal: {
    id: 'minimal',
    name: 'Minimalist Editorial',
    tagline: 'Presisi kuratorial, monograf pameran & bahasa majalah arsitektur',
    headlines: ['EXHIBITION 20', 'MONOGRAPH', 'INDEX FOLIO', 'CURATED WORK', 'EDITION 2026'],
    captions: [
      'PLATE 01',
      'FIG. 02',
      'ARCHIVE 26',
      'SERIES IV',
      'STUDY 09',
      'EDITION 20',
      'CONTACT SHEET',
      'MONOGRAPH',
      'CURATED',
      'FOLIO NO. 12',
      'EXHIBITION',
      'PROVENANCE',
      'INDEX 04',
      'SPECIMEN',
      'SCALE 1:1',
      'CATALOGUE',
    ],
    callouts: [
      'plate 01',
      'scale 1:1',
      'fig. iv',
      'curated',
      'edition 26',
      'archival',
      'index',
      'monograph',
      'detail',
      'study',
    ],
    quotes: [
      {
        title: 'CURATORIAL NOTE',
        text: 'Restraint is not the absence of feeling; it is giving each frame the silence it needs to speak.',
        author: 'CATALOGUE 2026',
      },
      {
        title: 'CATATAN KURASI',
        text: 'Ketika ruang kosong dijaga dengan sengaja, detail paling kecil justru tampil paling berwibawa.',
        author: 'EDISI MONOGRAF',
      },
      {
        title: 'EXHIBITION INDEX',
        text: 'Twenty plates assembled in sequence — light, architecture, gesture, and the quiet geometry between them.',
        author: 'GALLERY IV',
      },
      {
        title: 'PROPORSI & CAHAYA',
        text: 'Setiap bingkai adalah potongan waktu yang dipilih bukan karena paling keras, melainkan paling utuh.',
        author: 'PLATE XX',
      },
      {
        title: 'ON COMPOSITION',
        text: 'Form follows attention: what you choose to leave outside the frame defines what remains inside.',
        author: 'GRID STUDY',
      },
      {
        title: 'ARSIP EDISI',
        text: 'Dirangkum dalam 20 lembar tanpa potongan kasar — satu alur visual dari pembuka hingga penutup.',
        author: 'EDITION 20',
      },
    ],
    chatLines: [
      'komposisi frame ini presisi banget',
      'layoutnya bersih dan lega',
      'masuk katalog edisi 2026',
    ],
    soundtracks: [
      { title: 'Gallery Acoustics', subtitle: 'Exhibition Loop · 04:30' },
      { title: 'Monochrome Piano', subtitle: 'Edition IV · 03:54' },
      { title: 'Architecture of Silence', subtitle: 'Studio Tape · 04:18' },
    ],
    receipts: [
      {
        title: 'ARCHIVE INDEX',
        subtitle: 'EDITION 2026',
        items: [
          { label: '01. SERIES PLATES', value: '20' },
          { label: '02. PAPER STOCK', value: '300GSM' },
          { label: '03. ASPECT RATIO', value: '4:5' },
          { label: '04. EDITION RUN', value: '01/01' },
        ],
      },
    ],
  },
};

export const QUOTE_MOOD_LIST: QuoteMoodPack[] = [
  QUOTE_MOOD_PACKS.hangout,
  QUOTE_MOOD_PACKS.travel,
  QUOTE_MOOD_PACKS.poetic,
  QUOTE_MOOD_PACKS.witty,
  QUOTE_MOOD_PACKS.minimal,
];

/** Flattened curated quote list for 1-click individual Quote Picker in Right Inspector */
export const ALL_CURATED_QUOTES: Array<CuratedQuoteItem & { mood: QuoteMoodId; moodName: string }> =
  QUOTE_MOOD_LIST.flatMap((pack) =>
    pack.quotes.map((q) => ({
      ...q,
      mood: pack.id,
      moodName: pack.name,
    }))
  );
