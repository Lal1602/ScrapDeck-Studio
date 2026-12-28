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
      'CIRCLE ARCHIVE',
      'FULL SQUAD',
      'UNSCRIPTED',
      'NIGHT DRIVE',
      'KOPI DADAKAN',
      'GOLDEN CIRCLE',
      'LOUD TABLES',
      'BEST RUN',
      'OUTSIDE ALL DAY',
      'ZERO PLANS',
      'KEEP THIS ONE',
      'REAL MOMENTS',
      'MEMORY ROLL',
      'GOOD ENERGY',
      'SPONTAN TERUS',
      'SUNSET CREW',
      'LAST CALL',
      'FILM DUMP',
      'FRIDAY NIGHT',
      'NEXT CHAPTER',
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
      'full squad',
      'candid juara',
      'dadakan terbaik',
      'kopi dulu',
      'keep forever',
      'vibe 10/10',
      'side quest clear',
      'frame favorit',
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
      {
        title: 'KUMPUL DADAKAN',
        text: 'Chat cuma satu kalimat "jadi nggak?", dua jam kemudian sudah penuh satu rol foto.',
        author: 'DISPATCH 09',
      },
      {
        title: 'GOLDEN CIRCLE',
        text: 'The best souvenirs from any weekend are the inside jokes nobody else understands.',
        author: 'CIRCLE LOG',
      },
      {
        title: 'MEJA PANJANG',
        text: 'Obrolan yang mulai dari kopi sore dan baru selesai saat lampu kafe hampir dimatikan.',
        author: 'LATE TABLE',
      },
      {
        title: 'OFF THE CLOCK',
        text: 'No itinerary, no tight schedule — just good lighting and people who match the pace.',
        author: 'WEEKEND 26',
      },
      {
        title: 'JEJAK TAWA',
        text: 'Foto yang sedikit miring dan terpotong sering kali menyimpan tawa paling keras.',
        author: 'CANDID ROLL',
      },
      {
        title: 'NIGHT DRIVE',
        text: 'Windows down, playlist on shuffle, and twenty minutes that felt like an entire movie.',
        author: 'ROAD TAPE',
      },
      {
        title: 'SOLID CREW',
        text: 'Tidak perlu tempat mewah untuk membuat akhir pekan terasa penuh dan layak dirayakan.',
        author: 'SQUAD FILE',
      },
      {
        title: 'RAW FRAMES',
        text: 'Years from now we will barely remember the captions, only how effortless this day felt.',
        author: 'MEMORY 16',
      },
      {
        title: 'LANGIT SORE',
        text: 'Berhenti sebentar di pinggir jalan cuma buat foto bareng sebelum matahari benar-benar turun.',
        author: 'SUNSET LOG',
      },
      {
        title: 'SPONTANITAS',
        text: 'Plans written on paper rarely beat the detours we decide in five seconds flat.',
        author: 'DETOUR 18',
      },
      {
        title: 'ARSIP MALAM',
        text: 'Pulang dengan kaki pegal, suara serak, tapi galeri penuh momen yang nggak bisa diulang.',
        author: 'NIGHT NOTE',
      },
      {
        title: 'FULL FRAME',
        text: 'Every person in this frame made the noise of the week disappear for a few good hours.',
        author: 'EDITION 20',
      },
      {
        title: 'CATATAN AKHIR',
        text: 'Simpan semua versi — yang rapi, yang blur, sampai yang ketawa sebelum hitungan ketiga.',
        author: 'FINAL ROLL',
      },
      {
        title: 'NEXT RUN',
        text: 'Same circle, new route next month; consider this folder officially archived.',
        author: 'CLOSING LOG',
      },
      {
        title: 'MOMEN JUJUR',
        text: 'Hal paling berharga dari hari ini tidak pernah masuk jadwal, justru muncul di sela-selanya.',
        author: 'SIDE NOTE',
      },
      {
        title: 'LAST FRAME',
        text: 'Closing the roll with zero skipped slides and every chaotic second accounted for.',
        author: 'END ROLL',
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
      'ALTITUDE 1235M',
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
      'RIDGE LINE',
      'TRAIL MARKER',
      'SUMMIT AIR',
      'PINE CANOPY',
      'CLOUD SEA',
      'BASECAMP LOG',
      'COMPASS CHECK',
      'HIGHLAND PASS',
      'DAWN ASCENT',
      'VALLEY VIEW',
      'WILDERNESS',
      'FOOTPRINT 08',
      'ROUTE MAP',
      'FOREST TRAIL',
      'COLD MORNING',
      'EXPEDITION',
      'NORTHBOUND',
      'WAYPOINT 14',
      'DESCENT NOTE',
      'HOMEWARD',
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
      'kabut pagi',
      'jalur naik',
      'puncak dekat',
      'udara tipis',
      'view juara',
      'jejak kaki',
      'camp site',
      'saved coords',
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
        text: 'Kopi pertama di tempat tinggi selalu terasa dua kali lebih hangat dan tenang.',
        author: '07:15 LOCAL',
      },
      {
        title: 'OUT OF OFFICE',
        text: 'Collect trail markers, odd mountain bends, and morning light that only lasts seven minutes.',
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
        text: 'Belok tanpa rencana sering kali mengantar kita ke sudut paling jujur dari sebuah perjalanan.',
        author: 'WAYPOINT 09',
      },
      {
        title: 'GARIS PUNGGUNG',
        text: 'Langkah pelan di jalur menanjak selalu dibayar tuntas begitu awan mulai turun di bawah kaki.',
        author: 'ELEV. LOG',
      },
      {
        title: 'MORNING MIST',
        text: 'Cold air, wet leaves, and the quiet thrill of watching a valley wake up before the city does.',
        author: 'DAWN NOTE',
      },
      {
        title: 'LAUTAN AWAN',
        text: 'Berangkat sebelum subuh terasa berat sampai akhirnya kita berdiri tepat di atas garis kabut.',
        author: 'SUMMIT 05:40',
      },
      {
        title: 'TRAIL DISPATCH',
        text: 'Every muddy boot print on this ridge earned its place inside the permanent field archive.',
        author: 'ROUTE #12',
      },
      {
        title: 'ANGIN PUNCAK',
        text: 'Sinyal menghilang sepenuhnya, dan anehnya justru di situlah kepala terasa paling lega.',
        author: 'OFFLINE LOG',
      },
      {
        title: 'HIGHLAND STUDY',
        text: 'Green slopes, shifting clouds, and silence wide enough to hear your own footsteps again.',
        author: 'FIELD PLATE',
      },
      {
        title: 'JEJAK EKSPEDISI',
        text: 'Tidak ada jalan pintas menuju pemandangan yang benar-benar membuat kita berhenti bicara.',
        author: 'PASS 15',
      },
      {
        title: 'OPEN SKY',
        text: 'Pack light, walk steady, and leave room in the roll for whatever weather decides to arrive.',
        author: 'ATLAS NOTE',
      },
      {
        title: 'POS SINGGAH',
        text: 'Istirahat lima menit di bawah pohon pinus sering kali berubah jadi setengah jam cerita panjang.',
        author: 'POST 04',
      },
      {
        title: 'ALTITUDE',
        text: 'Higher ground changes more than the view — it resets the speed at which the whole week moves.',
        author: 'ELEVATION',
      },
      {
        title: 'PERJALANAN TURUN',
        text: 'Lutut bergetar di jalur turun, tapi senyum belum hilang sejak foto pertama di atas sana.',
        author: 'DESCENT 19',
      },
      {
        title: 'NEW COORDINATES',
        text: 'Marked on the map, pressed into memory, and ready to revisit whenever the city gets too loud.',
        author: 'NORTH 07°',
      },
      {
        title: 'CATATAN KABUT',
        text: 'Awan bergerak cepat sekali; satu kedipan saja, bingkai gunungnya sudah berubah total.',
        author: 'WEATHER LOG',
      },
      {
        title: 'FARTHER OUT',
        text: 'Go where the pavement ends and the sky refuses to be cropped by concrete buildings.',
        author: 'OUTLAND 22',
      },
      {
        title: 'SAMPAI BASECAMP',
        text: 'Teh hangat di akhir jalur terasa seperti hadiah terbaik setelah berjam-jam melawan tanjakan.',
        author: 'BASECAMP',
      },
      {
        title: 'RETURN ROUTE',
        text: 'We left only footprints on the ridge and brought home twenty seamless slides of mountain air.',
        author: 'FINAL PASS',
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
      'PRESSED LEAVES',
      'CALM HORIZON',
      'AMBER DUSK',
      'MORNING DEW',
      'QUIET TRAIL',
      'MOSS & STONE',
      'FIELD SPECIMEN',
      'SOFT SHADOWS',
      'DRIFTING CLOUD',
      'SLOW BREATH',
      'PAPER & INK',
      'GREEN SILENCE',
      'CEDAR AIR',
      'FADING SUN',
      'LIGHT FALL',
      'FOREST FLOOR',
      'QUIET SEASON',
      'OPEN JOURNAL',
      'DISTANT RIDGE',
      'FINAL PAGE',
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
      'embun pagi',
      'daun basah',
      'angin pelan',
      'field note',
      'soft mist',
      'warm film',
      'moss & pine',
      'golden rim',
      'calm pace',
      'pressed leaf',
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
        text: 'Notice how afternoon light lingers on ordinary leaves right before the valley turns quiet.',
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
      {
        title: 'MOSS & MIST',
        text: 'Every quiet ridge teaches the same lesson: slow down long enough for the horizon to settle.',
        author: 'HERBARIUM 09',
      },
      {
        title: 'EMBUT PAGI',
        text: 'Cahaya pagi yang menembus pepohonan selalu punya cara lembut menyembuhkan minggu yang lelah.',
        author: 'DAWN FOLIO',
      },
      {
        title: 'PRESSED IN TIME',
        text: 'Like dried botanical leaves between linen pages, certain afternoons keep their warmth for years.',
        author: 'SPECIMEN 11',
      },
      {
        title: 'RUANG HENING',
        text: 'Di antara langkah yang pelan dan angin gunung, pikiran akhirnya bisa duduk tenang.',
        author: 'FIELD STUDY',
      },
      {
        title: 'SOFT GRAIN',
        text: 'Some moments are meant to stay slightly imperfect, wrapped in mist and analog warmth.',
        author: 'ROLL 13',
      },
      {
        title: 'CAHAYA TEDUH',
        text: 'Tidak semua kenangan harus berisik; yang paling awet sering kali datang dengan sangat pelan.',
        author: 'NOTE 14',
      },
      {
        title: 'GREEN HORIZON',
        text: 'Carry a pocket of this quiet green air back into the rush of Monday morning.',
        author: 'PLATE XV',
      },
      {
        title: 'MUSIM YANG LEWAT',
        text: 'Setiap lembar foto adalah bukti kecil bahwa kita pernah hadir sepenuhnya di hari itu.',
        author: 'JOURNAL 16',
      },
      {
        title: 'SHADOW & PINE',
        text: 'Watch how the clouds drift across the ridge without asking permission from any clock.',
        author: 'SKY STUDY',
      },
      {
        title: 'LANGKAH PELAN',
        text: 'Ketika kita berhenti terburu-buru, hal-hal sederhana di pinggir jalan mulai terlihat indah.',
        author: 'TRAIL NOTE',
      },
      {
        title: 'WARM ARCHIVE',
        text: 'Keep the quiet photographs close — they hold the exact temperature of a good season.',
        author: 'VOL. XIX',
      },
      {
        title: 'TITIK TENANG',
        text: 'Kadang rumah bukan sekadar alamat, melainkan rasa lapang saat menatap langit yang sama.',
        author: 'HORIZON 20',
      },
      {
        title: 'PAPER MEMORY',
        text: 'What the camera gathers in a fraction of a second, the heart keeps unfolding for years.',
        author: 'FOLIO XXI',
      },
      {
        title: 'AROMA HUJAN',
        text: 'Tanah basah, kabut tipis, dan percakapan kecil yang tidak perlu tergesa-gesa selesai.',
        author: 'RAIN LOG',
      },
      {
        title: 'UNHURRIED DAYS',
        text: 'May we always make room for slow mornings, tall trees, and photographs taken without rush.',
        author: 'ESSAY 23',
      },
      {
        title: 'PENUTUP LEMBAR',
        text: 'Satu bab selesai disimpan rapi — siap dibuka kembali kapan pun rindu suasana hari ini.',
        author: 'LAST PAGE',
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
      'STORAGE 99%',
      'CHAOTIC GOOD',
      'ZERO STRATEGY',
      'REAL FOOTAGE',
      'NO RETAKES',
      'BONUS SCENE',
      'LOW BATTERY',
      'GOOD ENOUGH',
      'HARD LAUNCH',
      'ARCHIVE TAX',
      'PURE LUCK',
      'ACCIDENTAL ART',
      'MIDNIGHT LOG',
      'TOO MANY SHOTS',
      'KEEP ALL',
      'RAW FILE',
      'VIBES CHECK',
      'BEHIND SCENES',
      'FINAL CUT',
      'END CREDITS',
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
      'storage merah',
      'no retakes',
      'accidental art',
      'bonus scene',
      'chaos rapi',
      'vibes lolos',
      'auto simpan',
      'end credit',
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
      {
        title: 'NO RETAKES',
        text: 'Take pertama miring, take kedua ketawa, akhirnya dua-duanya tetap dipajang di slide ini.',
        author: 'RAW NOTE',
      },
      {
        title: 'CAFFEINE LOG',
        text: 'Powered entirely by iced coffee, questionable navigation skills, and surprisingly steady sunlight.',
        author: 'FUEL 10',
      },
      {
        title: 'BONUS SCENE',
        text: 'Kalau masih ada yang geser sampai slide ini, selamat — kamu lolos uji ketahanan photo dump.',
        author: 'SCENE 11',
      },
      {
        title: 'ACCIDENTAL ART',
        text: 'Ninety percent of great photography is pressing the shutter two seconds too early by mistake.',
        author: 'LUCK 12',
      },
      {
        title: 'LOW BATTERY',
        text: 'Baterai sisa empat persen, tapi insting dokumentasi tetap jalan seperti biasa.',
        author: 'POWER 4%',
      },
      {
        title: 'PLOT TWIST',
        text: 'The detour we complained about for twenty minutes turned out to be the highlight of the whole roll.',
        author: 'TWIST 14',
      },
      {
        title: 'ZERO REGRETS',
        text: 'Capeknya cuma sehari, tapi bahan becandaan dari foto-foto ini awet sampai tahun depan.',
        author: 'LOG 15',
      },
      {
        title: 'UNFILTERED',
        text: 'Curated with zero corporate synergy and maximum respect for chaotic candid energy.',
        author: 'DUMP 16',
      },
      {
        title: 'NOT SPONSORED',
        text: 'Tidak disponsori siapa pun, murni bentuk syukur karena cuaca akhirnya mendukung.',
        author: 'REAL 17',
      },
      {
        title: 'CHAOTIC GOOD',
        text: 'Somewhere between a travel monograph and an unhinged group chat backup lives this carousel.',
        author: 'VOL. 18',
      },
      {
        title: 'ARCHIVE TAX',
        text: 'Sudah jauh-jauh bawa kamera dan penuhin memori, masa cuma disimpan di folder tersembunyi.',
        author: 'TAX 19',
      },
      {
        title: 'CLOSING STATEMENT',
        text: 'Thank you for attending this twenty-slide slideshow; refreshments are unfortunately not provided.',
        author: 'OUTRO 20',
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
      'PLATE II',
      'ARCHIVAL 300G',
      'ROOM 03',
      'SEQUENCE V',
      'LIGHT STUDY',
      'SURFACE 06',
      'FORM & LINE',
      'GALLERY NOTE',
      'EDITION 01/01',
      'GRID STUDY',
      'SECTION VII',
      'TONAL PLATE',
      'FIELD INDEX',
      'MONOGRAPH II',
      'FRAME ORDER',
      'VOLUME 26',
      'PROPORTION',
      'CURATION 18',
      'APPENDIX A',
      'COLOPHON',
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
      'folio ii',
      'section a',
      'room 04',
      'provenance',
      'grid 5:7',
      'surface',
      'specimen',
      'sequence',
      'catalogue',
      'colophon',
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
      {
        title: 'MATERIAL STUDY',
        text: 'Paper grain, measured margins, and honest light carry more weight than loud ornament ever could.',
        author: 'FOLIO 07',
      },
      {
        title: 'URUTAN VISUAL',
        text: 'Sebuah rangkaian foto bekerja layaknya musik — jeda di antara bingkai sama pentingnya dengan nada.',
        author: 'SERIES VIII',
      },
      {
        title: 'PROVENANCE',
        text: 'Catalogued in chronological clarity so every shift in weather, tone, and distance remains legible.',
        author: 'INDEX 09',
      },
      {
        title: 'BIDANG & GARIS',
        text: 'Keseimbangan asimetris menjaga mata tetap bergerak tanpa kehilangan pusat ketenangan.',
        author: 'STUDY X',
      },
      {
        title: 'ARCHIVAL PRINT',
        text: 'Designed to feel closer to a printed monograph on a gallery table than a fleeting social feed.',
        author: 'PRESS 11',
      },
      {
        title: 'JEJAK CAHAYA',
        text: 'Kontras lembut antara bayangan dan kertas memberi kedalaman yang tidak mudah usang dimakan tren.',
        author: 'PLATE XII',
      },
      {
        title: 'SEQUENCE NOTE',
        text: 'Continuity across twenty seams turns scattered snapshots into a single coherent visual essay.',
        author: 'EDITION XIII',
      },
      {
        title: 'DETAIL KECIL',
        text: 'Presisi lahir dari ratusan keputusan kecil yang tidak berteriak, namun langsung terasa rapi.',
        author: 'MONOGRAPH XIV',
      },
      {
        title: 'SPATIAL RHYTHM',
        text: 'Alternating dense contact sheets with solitary hero frames keeps every swipe deliberately paced.',
        author: 'ROOM XV',
      },
      {
        title: 'KATALOG MUSIM',
        text: 'Setiap warna latar dipilih mengikuti napas foto, bukan menyaingi cerita utamanya.',
        author: 'TONE XVI',
      },
      {
        title: 'EXHIBITION ROOM',
        text: 'When photographs are given breathing room, ordinary hours quietly acquire permanence.',
        author: 'GALLERY XVII',
      },
      {
        title: 'CATATAN PENYUSUN',
        text: 'Tidak ada halaman yang diisi asal-asalan; seluruh dua puluh lembar disusun sebagai satu kesatuan.',
        author: 'ARCHIVE XVIII',
      },
      {
        title: 'FINAL PROOF',
        text: 'Verified plate by plate from opening cover to closing colophon without a single broken seam.',
        author: 'PROOF XIX',
      },
      {
        title: 'COLOPHON',
        text: 'Set in archival serif and monospace, bound digitally as a complete twenty-slide edition.',
        author: 'EDITION XX',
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

const COMPLEMENTARY_MOOD_ORDER: Record<QuoteMoodId, QuoteMoodId[]> = {
  poetic: ['poetic', 'travel', 'hangout', 'minimal', 'witty'],
  travel: ['travel', 'poetic', 'hangout', 'minimal', 'witty'],
  hangout: ['hangout', 'travel', 'witty', 'poetic', 'minimal'],
  witty: ['witty', 'hangout', 'travel', 'poetic', 'minimal'],
  minimal: ['minimal', 'poetic', 'travel', 'hangout', 'witty'],
};

/**
 * Creates a strictly non-repeating quote generator for an entire 20-slide carousel:
 * draws all unique quotes from the active mood pack first, then falls back cleanly
 * to unused quotes from complementary moods so ZERO duplicate quotes ever appear!
 */
export function createUniqueQuoteDeck(mood: QuoteMoodId): () => CuratedQuoteItem {
  const order = COMPLEMENTARY_MOOD_ORDER[mood] ?? COMPLEMENTARY_MOOD_ORDER.poetic;
  const deck: CuratedQuoteItem[] = [];
  const seenText = new Set<string>();
  const seenTitle = new Set<string>();

  for (const m of order) {
    const pack = QUOTE_MOOD_PACKS[m];
    if (!pack) continue;
    for (const q of pack.quotes) {
      const key = q.text.trim().toLowerCase();
      if (seenText.has(key)) continue;
      seenText.add(key);
      let title = q.title;
      if (seenTitle.has(title.toUpperCase())) {
        title = `${q.title} · ${String(deck.length + 1).padStart(2, '0')}`;
      }
      seenTitle.add(title.toUpperCase());
      deck.push({ ...q, title });
    }
  }

  let cursor = 0;
  return () => {
    if (cursor < deck.length) {
      return deck[cursor++];
    }
    const idx = cursor++;
    const base = deck[idx % Math.max(1, deck.length)];
    return {
      title: `ARCHIVE NOTE · ${String(idx + 1).padStart(2, '0')}`,
      text: `${base.text} (Plate ${idx + 1})`,
      author: base.author,
    };
  };
}

/**
 * Creates a strictly non-repeating caption generator across all 20 slides:
 * draws from the active mood pack's 36+ captions first, then unused complementary captions,
 * guaranteeing 0% duplicate frame captions from Slide 1 through Slide 20!
 */
export function createUniqueCaptionDeck(mood: QuoteMoodId): () => string {
  const order = COMPLEMENTARY_MOOD_ORDER[mood] ?? COMPLEMENTARY_MOOD_ORDER.poetic;
  const deck: string[] = [];
  const seen = new Set<string>();

  for (const m of order) {
    const pack = QUOTE_MOOD_PACKS[m];
    if (!pack) continue;
    for (const c of pack.captions) {
      const norm = c.trim().toUpperCase();
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      deck.push(c);
    }
  }

  let cursor = 0;
  return () => {
    if (cursor < deck.length) {
      return deck[cursor++];
    }
    const n = ++cursor;
    return `PLATE ${String(n).padStart(2, '0')} · ARCHIVE`;
  };
}

/** Creates a strictly non-repeating callout generator across all 20 slides */
export function createUniqueCalloutDeck(mood: QuoteMoodId): () => string {
  const order = COMPLEMENTARY_MOOD_ORDER[mood] ?? COMPLEMENTARY_MOOD_ORDER.poetic;
  const deck: string[] = [];
  const seen = new Set<string>();

  for (const m of order) {
    const pack = QUOTE_MOOD_PACKS[m];
    if (!pack) continue;
    for (const c of pack.callouts) {
      const norm = c.trim().toLowerCase();
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      deck.push(c);
    }
  }

  let cursor = 0;
  return () => {
    if (cursor < deck.length) {
      return deck[cursor++];
    }
    const n = ++cursor;
    return `note #${n}`;
  };
}
