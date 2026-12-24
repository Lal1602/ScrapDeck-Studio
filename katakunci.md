# Bank Kata Kunci Prompt Reusable — Standar Highcraft & Awwwards

> Kumpulan kata kunci, prinsip art direction, arsitektur gerak, aturan anti-AI-slop, dan template prompt siap pakai yang **independen dari tema atau proyek mana pun**. Dirancang agar dapat langsung disalin-tempel ke prompt pembuatan website, UI/UX, motion system, maupun generasi aset visual.

---

## 1. Kata Kunci Kualitas & Estetika Inti (Power Keywords)

Gunakan kombinasi kata-kata ini untuk menggeser standar output AI dari "rapi biasa" menuju desain kuratorial kelas atas:

### A. Standar Kualitas & Eksekusi
- **Kreatif, cerdas, brilian, jenius** (*inventive, brilliant design thinking, high-concept*)
- **Estetik, elegan, mewah, istimewa** (*refined, editorial luxury, bespoke, memorable*)
- **Highcraft / tingkat art-style designer profesional**
- **Setara Awwwards (Site of the Day) / The FWA** — memenuhi empat pilar: *Design, Usability, Creativity, Content*
- **Di atas standar AI biasa** (*beyond generic AI output*)
- **Satu bahasa visual yang utuh dan konsisten** (*cohesive visual language*, bukan tempelan antar-gaya)
- **Mewah melalui penahanan diri (*quiet luxury / restraint*)** — kemewahan lahir dari presisi, proporsi, ruang kosong yang lega, tempo lambat yang percaya diri, dan aksen terbatas; bukan dari kilau berlebihan atau warna ramai

### B. Karakter Dunia & Suasana
- **Natural / alami** — warna, bahan, cahaya, gerak, dan fisika diturunkan dari dunia/fenomena nyata
- **Hidup (*living / breathing*)** — terus bereaksi halus bahkan saat pengguna diam, terhubung ke konteks nyata (waktu lokal, cuaca/cahaya, perubahan state)
- **Organik & taktil (*tactile physical craft*)** — terasa seperti benda nyata atau cetakan langka, memiliki tekstur halus, serat, ketebalan, dan bayangan kontak fisik
- **Puitis, hangat, jujur, ilmiah/informatif** — salinan teks (*copywriting*) tajam, berdasar data nyata, tidak klise, tidak berlebihan
- **Sinematik & imersif** — punya ritme, jeda dramatis, pembuka yang langsung bercerita, dan momen puncak (*signature moments*) yang layak direkam layar

---

## 2. Arsitektur Gagasan & Pengalaman Pengguna (Concept & Flow)

### A. Konsep Besar & Konsistensi Menyeluruh
- **Satu gagasan besar (*one clear high concept*)** yang terbaca dalam **5 detik pertama**
- **Konsisten sampai ke detail terkecil**: preloader bercerita, indikator progres/scrollbar kustom, menu, kursor kontekstual, halaman `404` bertema, halaman `/colophon` (catatan proses & kredit), favicon tematik, OG image dinamis, warna seleksi teks, cincin fokus (*focus ring*) kustom, dan *print stylesheet* bertema
- **Tiga hingga empat momen andalan (*signature moments*)** yang tersebar merata (tidak menumpuk di satu tempat) dan layak di-screenshot/direkam
- **Penutup yang relevan & informatif** — menyajikan data hidup, ringkasan bermakna, atau suvenir interaktif dari perjalanan pengguna; bukan sekadar kalimat basa-basi umum

### B. Struktur, Tempo & Transisi Antar-Section
- **Latar berganti tiap section (*scene handoff / parallax A → B*)** — setiap bagian memiliki panggung, komposisi, kedalaman, dan suasana cahaya sendiri; bukan satu latar yang hanya diwarnai ulang
- **Transisi antar-section yang menyatu (*seamless*), tanpa potongan (*no hard cuts*)** — alur selalu: *latar lama → elemen penutup/perantara → latar baru*, di mana warna dan bahan perantara diturunkan dari kedua sisi yang dihubungkan
- **Transisi beragam & relevan secara naratif** — setiap perpindahan bagian memiliki varian transisi yang berbeda dengan alasan hubungan yang jelas (bukan satu efek fade/wipe yang diulang terus)
- **Transisi panjang & terasa (*unhurried*)** — progres perpindahan dikendalikan jarak scroll yang cukup lega (tidak lewat dalam sekejap mata) dan dapat diinterupsi kapan saja
- **Objek lintas-bidang (*cross-plane*) & transisi mikro (*mini-seam*)** — elemen yang menyeberang di atas perpindahan latar dan pemisah halus di antara baris konten
- **Kontras tempo & ritme naratif** — pergantian antara fase tenang/eksploratif, fase padat, dan momen ledakan klimaks

### C. Keterbacaan & Kejujuran (Non-Negotiable Gates)
- **Keterbacaan adalah gerbang wajib** — kontras minimal WCAG AA di semua kondisi (termasuk mode gelap/malam), teks panjang selalu berada di atas bidang opak atau kontras terkendali, tidak pernah bergantung pada efek cahaya/glow untuk bisa dibaca
- **Kejujuran data & transparansi UI** — bedakan fakta terverifikasi dengan model/simulasi ilustratif secara eksplisit di antarmuka; jangan meminta izin invasif (mis. GPS) jika konteks dapat diestimasi secara ringan (mis. zona waktu)

---

## 3. Tata Letak, Visual, Material & Tipografi

### A. Komposisi & Tata Letak (*Layout*)
- **Asimetris tetapi seimbang secara bobot visual** — fokus di luar tengah (*off-center*, mis. rasio 5:7 atau 3:5), kartu bergeser/miring halus dengan sudut terkendali, tetap menjaga keseimbangan pusat massa agar tidak berat sebelah
- **Ruang kosong yang disengaja (*intentional negative space*)** — selalu sisakan kolom/area terbuka di satu sisi agar panggung/latar di belakangnya terlihat bernapas
- **Tumpang-tindih yang disengaja (*deliberate overlap / occlusion*)** — elemen saling menimpa tipis untuk membangun kedalaman ruang (judul/angka menembus tepi bidang, lapisan depan memotong tepi layar)
- **Variasi peta tata letak** — tidak ada dua section berurutan yang memakai struktur kolom dan ritme visual yang identik
- **Arketipe non-template** — eksplorasi arah gerak dan struktur unik sesuai cerita: vertikal multi-adegan, diagonal bertingkat, simetris radial dengan pembagi melengkung, atau dunia 2D (horizontal dengan sisipan vertikal)
- **Uji "Tutup Logo / Versi Abu-Abu"** — jika nama brand ditutup dan warna dihilangkan menjadi grayscale, karakter gagasan besarnya tetap langsung terbaca dari layout dan tipografinya saja

### B. Materialitas, Warna & Permukaan
- **Bidang opak & scrim satu arah** — gunakan permukaan solid/opak berkarakter bahan nyata (opacity tinggi) serta gradien scrim lembut searah untuk menjaga keterbacaan
- **Garis rambut (*hairline 1px*) & bayangan fisik dua lapis** — gabungkan bayangan kontak (*contact shadow* tipis dekat permukaan) dan bayangan jatuh yang mengikuti satu arah sumber cahaya konsisten
- **Tekstur latar (*subtle organic grain*)** — serat halus, titik cetak halftone, arsir halus, atau butir mineral dengan opasitas rendah agar layar terasa hangat dan tidak steril
- **Palet terbatas dari bahan nyata (*restrained natural palette*)** — saturasi rendah–menengah; **hindari hitam `#000000` dan putih `#FFFFFF` murni** untuk teks maupun latar
- **Aksen foil/metalik tipis dan langka** — tanpa kilau bergerak (*no shimmer*), hanya untuk angka atau penanda kunci dalam jumlah sangat terbatas per layar

### C. Tipografi Ekspresif & Editorial
- **Sistem tipografi editorial berkarakter** — padukan maksimal 2–3 keluarga font yang kontras perannya (*Display, Body, Monospace/Technical*), dengan **skala kontras tegas** (judul vs catatan kecil minimal 8:1)
- **Sumbu font variabel yang bercerita (*narrative variable axes*)** — animasikan atau ubah `wght`, `opsz`, `wdth`, atau `SHRP` secara halus mengikuti sumbu scroll atau kondisi data hidup
- **Tipografi ekspresif (tunduk pada aksesibilitas)**:
  - **Numeral raksasa** (*oldstyle-nums* untuk prosa/editorial, *tabular-nums* untuk instrumen/data bergerak)
  - **Drop cap** editorial pada pembuka bab
  - **Teks vertikal margin** untuk label/penanda singkat
  - **Teks mengikuti busur/kurva** (*SVG `textPath`*) untuk elemen radial atau penunjuk arah
  - **Anotasi tulisan tangan** yang tergambar otomatis (*self-drawing `pathLength`*)
  - **Judul kinetik per huruf (*kinetic typography*)** yang bernapas sangat pelan atau bereaksi menjauh/bergetar halus terhadap pointer
- **Perawatan detail teks**: kerning dan leading terukur, panjang baris body nyaman dibaca (55–65 karakter), duplikat tersembunyi/`aria-label` untuk pembaca layar pada teks yang dipecah atau melengkung

### D. Kontrol & Komponen Bespoke
- **Primitif kontrol bertema (*bespoke control primitives*)** — bentuk tombol, label, catatan, dan sakelar diambil dari dunia desain proyek (mis. label bertali, plakat petunjuk, sakelar instrumen, cap bertepi kasar, kartu berlakban/berpin), **bukan komponen pill/card bawaan framework**

---

## 4. Kata Kunci Gerak, Fisika & Parallax (Motion & Depth)

### A. Arsitektur Gerak 5 Lapis (Clean Ownership)
1. **L0 — Atmosfer**: Shader / latar hidup berkesinambungan (langit, kabut, cahaya, distorsi lembut)
2. **L1 — Kedalaman (*Parallax Engine*)**: Lapisan latar, siluet, dan partikel berkecepatan bertingkat
3. **L2 — Koreografi Scroll (*Macro Motion*)**: Timeline terikat scroll, pin, scrub, dan transisi antar-bab
4. **L3 — Komponen (*Micro & Interactive Motion*)**: Reaksi gestur, spring pointer, tooltip, menu, perpindahan layout (`layoutId`), transisi masuk-keluar (`AnimatePresence`)
5. **L4 — Hidup (*Ambient & Idle*)**: Kursor adaptif, kanvas hidup, deteksi waktu diam (*idle*), animasi pernapasan (*ambient loops*)

> **Aturan emas arsitektur**: Satu elemen hanya memiliki **satu pemilik transform** (pembungkus mengurus parallax scroll, anak di dalamnya mengurus reaksi hover/spring komponen). Semua animasi hanya menyentuh properti ramah GPU (`transform`, `opacity`, `clip-path`, uniform shader, atribut SVG ringan) dan berhenti otomatis saat di luar viewport.

### B. 8 Jenis Parallax Wajib (Parallax Taxonomy)
- **Scroll Multi-Plane**: minimal 4–8 bidang kedalaman dengan *aerial perspective* nyata (makin jauh: gerak makin lambat, lembam/lag makin besar, kontras makin rendah, warna condong ke warna kabut/atmosfer, detail makin sedikit; makin dekat: lebih cepat, lebih tajam, kontras lebih kuat)
- **Zoom Parallax**: skala objek/latar membesar atau menyusut terikat progres sumbu
- **Idle Ambient**: lapisan selalu hidup meski scroll berhenti; gunakan **periode bilangan tidak berkelipatan / bilangan prima** (mis. 7 dtk, 11 dtk, 17 dtk) dengan fase awal acak deterministik (*seeded*) agar tidak pernah terasa berulang serempak
- **Pointer Depth**: pergeseran atau kemiringan 3D halus (*perspective tilt*) mengikuti kursor (hanya untuk pointer presisi/`hover: hover`, dinolkan di perangkat sentuh)
- **Velocity Reactive**: respons lembut terhadap kecepatan scroll (mis. miring atau melenting kecil saat scroll cepat, lalu kembali tenang saat berhenti)
- **Differential Rotation**: beberapa lapisan/cincin berputar pada kecepatan sudut yang berbeda
- **Cross-Plane**: objek kecil yang melintasi beberapa bidang kedalaman sekaligus
- **Occlusion**: lapisan terdepan memotong tepi layar, bergerak paling cepat, menutup sebagian tepi konten sesaat lalu membuka kembali

### C. Fisika Gerak & Kualitas Animasi (Awwwards Motion Bar)
- **Fisika bermotivasi & masuk akal**:
  - **Gerak per-elemen (*per-element physics*)**: tiap elemen lentur bergerak dengan fase, frekuensi, dan kekakuan masing-masing di bawah satu gaya lingkungan yang sama (tidak bergoyang serempak sebagai satu gambar utuh)
  - **Tertambat secara fisik (*physically anchored*)**: setiap benda gantung wajib terhubung ke titik jangkar/penahan yang tergambar jelas dan ikut bergerak bersamanya
  - **Hover yang menghormati kekakuan (*rigidity physics*)**: benda keras/kaku/masif tetap diam saat di-hover; hanya bagian lentur atau elemen interaktif yang bereaksi halus
- **12 Prinsip Animasi & Kontras Tempo**:
  - **Satu sutradara per layar**: hanya satu gerak utama yang mencuri perhatian pada satu waktu; elemen lain menjadi pendukung halus
  - Terapkan **antisipasi** (tarikan awal kecil), **overlap & follow-through** (bagian ringan menyusul), **busur gerak** (*arc*, bukan garis lurus kaku), dan **staging**
  - **Kontras tempo**: padukan gerak lambat yang tenang dengan aksen cepat atau momen ledakan di titik puncak
- **Dapat diinterupsi (*interruptible animations & springs*)**:
  - Hover terstruktur dalam tiga tahap mulus: *antisipasi → mekar → tenang*, selalu mulai dari nilai saat ini sehingga aman diputus di tengah jalan tanpa lompatan (*jitter-free*)
  - Token easing & spring terpusat, terbatas jumlahnya (mis. maksimal 4 kurva easing + 4 preset spring per proyek)
- **Hormati pembaca**: teks yang sedang dibaca tetap tenang (tanpa parallax dan tanpa skew pada body text atau tombol/form)

### D. Kontrak 6 Status Komponen Interaktif
Setiap komponen interaktif wajib mendukung transisi mulus antar keenam status berikut:
1. `idle` (diam berkarakter)
2. `hover` (hanya aktif pada perangkat pointer halus)
3. `press / tap` (umpan balik visual instan ≤ 80 ms)
4. `focus-visible` (cincin fokus bertema yang jelas untuk navigasi keyboard)
5. `disabled`
6. `busy / active`

### E. Visual Dinamis, Shading & Shader
- **Dinamis lewat SVG maupun aset (4 kelas visual hidup yang diizinkan)**:
  1. **SVG geometris/teknis** (busur, penggaris, tick skala, jarum, garis penunjuk) yang dihidupkan dengan Motion/`pathLength`.
  2. **Vektor hasil kurasi/vektorisasi aset** yang digambar otomatis (`pathLength`) atau di-*morph*.
  3. **SVG kecil beranimasi `d` / keyframes** (gerakan organik ringan seperti kepakan atau geliat).
  4. **Kanvas prosedural live** (foliase, partikel atmosfer, hujan, riak, kunang-kunang/cahaya).
- **Shading & Pencahayaan Fisik**:
  - Satu arah sumber cahaya yang konsisten (mis. dari kiri-atas atau mengikuti posisi matahari nyata).
  - **Shading bertingkat / *aerial perspective***: kedalaman diciptakan lewat pergeseran tone warna ke kabut/atmosfer, opasitas, ukuran, kontras, dan bayangan kontak fisik — **bukan** dengan CSS `filter: blur()` dinamis.
  - Tanpa *bloom* atau *drop-shadow* neon; kilau hanya jika bermotivasi fisika dan tetap kalem.
- **Shader (L0 Atmosfer & Medan)**:
  - Gunakan **shader prosedural** (WebGL/GLSL) untuk atmosfer dan fenomena kontinu: gradien langit fisika, hamburan cahaya, kabut/awan *fbm*, medan 3D dengan *hillshade* terarah, garis kontur tajam (`fwidth`), distorsi panas/fatamorgana, dan *filmic tonemapping*.
  - Sinkronkan uniform shader (`uScroll`, `uPointer`, `uTime`, `uSunDir`) dengan sumber data yang sama seperti lapisan DOM/parallax agar gerak latar dan elemen depan menyatu tanpa jeda.
  - Terapkan **skala adaptif** dan *tiering* kualitas (kurangi oktaf/sampel pada perangkat tier rendah) serta fallback CSS/SVG statis jika konteks WebGL tidak tersedia.

### F. Stack Teknis Web Design Modern (Opsional Sesuai Kebutuhan Proyek)
- **Framework & Rendering (`Next.js` App Router)**: Server Components untuk konten statis/SEO/LCP cepat, Client Islands untuk interaktivitas, `next/font` (variable font axes), `next/og` (OG image dinamis), `not-found` bertema, dan *hydration-safe external store* (`useSyncExternalStore`) untuk data waktu nyata.
- **WebGL & 3D (`WebGL / WebGL2`, `OGL`, `Three.js`, `React Three Fiber / R3F`)**: pilih `OGL` / raw WebGL untuk shader 2D/medan ringan atau `Three.js` / `React Three Fiber` (`@react-three/fiber`, `@react-three/drei`) untuk adegan 3D penuh; wajib **satu konteks WebGL**, `dpr` adaptif, *visibility gating* (berhenti render saat di luar viewport), dan *context-loss fallback*.
- **Scroll, Koreografi & Micro-Motion**: `Lenis` (smooth scroll dengan `lerp` adaptif per section) tersinkron ke satu `gsap.ticker` (`rAF` tunggal), `GSAP` (`ScrollTrigger` pin/scrub, `DrawSVG`, `MorphSVG`, `Draggable`) untuk koreografi scroll/makro, `Framer Motion` (`LazyMotion` + `m.*`, `MotionConfig reducedMotion="user"`) untuk reaksi komponen/gestur, serta `Tailwind CSS` untuk utilitas layout dan token desain.

---

## 5. Interaktivitas, Detail Mikro & Kejutan Hangat

### A. Kedalaman & Kepadatan Interaksi
- **Banyak interaksi mikro (≥ 30–60+) & momen makro (≥ 6–12+)** yang bermakna dan menyatu dengan tema, bukan gimmick kosong
- **Multi-beat per section** (minimal 3 fase per bagian: *beat masuk → beat selama membaca → beat keluar*)
- **Banyak gerak idle & detail kecil yang menghidupkan**: partikel atmosfer, perubahan cahaya, riak, embun/tetes, bayangan lembut, atau pergerakan kecil di pinggir layar

### B. Interaksi "Lucu", Hangat & Kejutan (*Delight Mechanics*)
- **Pendamping interaktif (*living companion / mascot*)**: elemen hidup yang mengikuti perjalanan pengguna, matanya mengikuti kursor, bereaksi saat diklik, pusing saat scroll terlalu cepat, dan beradaptasi dengan suasana tiap section
- **Kejutan saat diam (*event-based stillness*)**: jika pengguna diam tanpa menggerakkan pointer (diukur dari **waktu sejak gerakan terakhir**, bukan kecepatan kursor), muncul kejadian halus (mis. makhluk kecil mendekat, embun berkumpul, elemen lingkungan muncul); saat pointer bergerak cepat, efeknya bereaksi alami
- **Setiap petunjuk UI wajib terjadi (*UI hint integrity*)**: segala petunjuk interaktif yang tertulis di antarmuka harus benar-benar berfungsi dengan umpan balik jelas
- **Benda lempar berfisika (*throwables*)**: elemen yang dapat diseret, dilempar dengan inersia, dipres, dikaitkan ke jangkar, atau meninggalkan jejak (*persistent state*)
- **Klik area kosong bermakna**: mengklik latar/ruang kosong memicu respons lingkungan kecil sesuai konteks section
- **Kursor kontekstual**: berubah bentuk dan perilaku sesuai zona yang disinggahi, tanpa menghalangi kolom seleksi teks
- **Memori sesi & konteks real-time**: respons kecil saat pengguna **kembali ke tab (`visibilitychange`)**, saat **menyalin teks** (notifikasi/cap bertema), saat **menyeleksi teks**, serta saat **jam nyata berubah** ketika halaman sedang dibuka
- **Kontrol waktu/parameter berbasis metafora visual**: alih-alih input teks atau slider generik, izinkan pengguna menyeret objek bermakna (mis. posisi sumber cahaya, jarum instrumen, penanda bayangan) dengan padanan kontrol keyboard penuh
- **Lanskap suara sintetis terkurasi (*procedural soundscape*)**: Web Audio sintetis yang menyatu dengan lokasi scroll dan interaksi (foley organik halus saat hover/klik), **default mati**, hanya aktif setelah gestur pengguna

---

## 6. Kata Kunci Prompt Aset Visual & Art Direction

Gunakan untuk mengarahkan generator gambar AI, ilustrasi, atau perancang aset agar keluarannya otentik, kohesif, dan siap dipakai di web:

### A. Formula Prompt Aset Visual
`[Subjek spesifik + identitas ilmiah/teknis bila perlu] + [Pose / sudut pandang] + [Medium fisik & bahan dasar] + [Kualitas garis & arsiran] + [Ketidaksempurnaan alami] + [Pencahayaan & batas komposisi]`

### B. Deskriptor Medium & Gaya Otentik (Pengganti "Digital Art")
- **Medium cetak & tangan**: *pen-and-ink plate, copper-plate line engraving, woodcut, lithograph, risograph, offset-printed field journal, gouache on tinted rag paper, sparse watercolour wash in flat tones, stamped clay impression*
- **Tekstur bahan**: *cream cotton rag paper, bone paper, visible paper fibre, aged foxing at margins, subtle halftone dots, misregistered offset contour*
- **Kualitas garis & bayangan**: *fine irregular linework, varied stroke weight, ink pooling at joins, fine cross-hatching for shadow, delicate stippling, flat fills (2–3 tones max), no smooth airbrush*
- **Pencahayaan & komposisi**: *soft directional light from upper-left, generous wide margins, single isolated subject, natural asymmetry, hand-pressed slightly smeared edges*

### C. Aturan Teknis Aset untuk Web & Parallax
- **Style Bible & Style Anchor**: kunci satu acuan gaya bersama dan lakukan **Palette Lock** ke warna hex proyek agar seluruh aset terasa lahir dari satu tangan
- **Single-Element Atlas**: elemen yang akan bergerak independen (daun, helai, bagian sayap) dihasilkan **satu objek per gambar**, dilarang menggabungkan satu gugus objek dalam satu gambar diam
- **Siap parallax**: latar transparan / cutout bersih (periksa halo tepi di latar gelap & terang), lebar ekstra ±20% untuk ruang gerak, tepi *seamless horizontal tileable* jika diulang, bayangan jatuh terpisah untuk objek interaktif
- **Pembagian kerja cerdas**: aset organik/ilustratif dari generator visual dengan pasca-proses terkunci palet; elemen geometris/teknis (tick skala, busur, penggaris, garis penunjuk) dari SVG kode; atmosfer/partikel/fisika dinamis dari shader atau kanvas prosedural

---

## 7. Daftar Hitam — Anti AI-Slop (Larangan Keras / Negative Prompts)

Tempelkan daftar larangan ini agar AI atau desainer tidak kembali ke pola generik yang murahan:

### A. Anti AI-Slop UI & Desain Web
- **Dilarang efek klise AI**: gradasi neon / cyberpunk (magenta-cyan, ungu-biru "AI"), teks bergradasi, glow neon/generik, scanline, efek glitch RGB-split, lens flare, bokeh palsu
- **Dilarang Glassmorphism pasaran**: `backdrop-filter: blur`, kartu putih transparan berborder putih, panel "frosted glass"
- **Dilarang Neo-Brutalism kartun**: border hitam tebal 3–4px, bayangan kotak keras, kombinasi warna primer mencolok
- **Dilarang tombol & label kapsul generik**: hindari tombol/chip/badge `rounded-full` default UI kit kecuali memang relevan dengan dunia objeknya
- **Dilarang pola template pasaran**: hero dengan blob abstrak, 3 kartu fitur sejajar, bento grid kaku, glow card, carousel testimoni standar, logo marquee, foto stok generik
- **Dilarang tipografi & ikon generik**: font bawaan yang terlalu sering dipakai untuk tampilan utama (mis. Inter, Roboto, Poppins, Montserrat, Space Grotesk) tanpa alasan kuat; larang emoji di UI; larang ikon pustaka mentah tanpa karakter sistem desain; larang teks lorem ipsum atau bintang dekoratif (`✦`)

### B. Anti AI-Slop Gerak, SVG & Kode
- **Dilarang SVG organik statik / bergerak serempak**: ornamen atau kelompok objek berdaun/berbulu yang diam kaku atau digoyang bersamaan sebagai satu blok
- **Dilarang fisika mustahil**: benda gantung yang melayang di udara tanpa penambat; benda keras/kaku yang ikut bergoyang saat di-hover
- **Dilarang motion template**: `whileInView` fade-up generik di setiap elemen, `staggerChildren` seragam `y: 20 → 0`, efek memantul (*bounce/elastic*) berlebihan tanpa alasan fisik, animasi patah saat diinterupsi
- **Dilarang manipulasi performa buruk**: hindari `filter: blur()` CSS dinamis untuk kedalaman palsu; jangan menganimasikan `width`, `height`, `top`, atau `left` per frame; jangan membaca layout DOM berulang per frame

### C. Negative Prompt untuk Generasi Gambar AI
`neon, glowing, cyberpunk, futuristic, glassmorphism, 3D render, octane render, unreal engine, trending on artstation, 8k, ultra detailed, hyperrealistic, vibrant oversaturated colors, masterpiece, plastic gloss, smooth airbrush, lens flare, bokeh, vector clip-art look, thick cartoon outline, watermark, unwanted text, letters, numbers`

---

## 8. Gerbang Uji & Audit Kualitas (Verification Keywords)

Gunakan daftar pemeriksaan ini di akhir prompt untuk memaksa peninjauan mandiri sebelum hasil dianggap selesai:

1. **Uji Dua Mata (Kedalaman Parallax)**: dalam rekaman scroll 3 detik, lapisan jauh wajib bergerak lebih sedikit daripada lapisan dekat di setiap frame; kepadatan, kontras, dan kabut konsisten dengan kedalaman.
2. **Uji Satu Elemen (Anti-Slop Gerak)**: sorot satu elemen lentur di kelompok mana pun — fasenya harus bergerak independen dari tetangganya.
3. **Uji Tertambat & Uji Hover Fisika**: hentikan scroll dan periksa semua elemen gantung menyentuh jangkarnya; hover benda kaku harus menghasilkan nol gerakan.
4. **Uji Latar Berganti & Tanpa Potongan**: tangkapan layar dua section berurutan harus berbeda latar dan komposisi; rekaman melewati transisi tidak boleh melompat atau terpotong tiba-tiba.
5. **Uji Kecepatan Transisi**: satu guliran scroll standar tidak boleh melewati sebagian besar transisi terlalu cepat.
6. **Uji Keterbacaan & Bobot Visual**: cek kontras AA pada tangkapan layar mode abu-abu (*grayscale 50%*) di beberapa titik (atas/tengah/bawah) setiap section; cek keseimbangan bobot asimetri agar tidak timpang.
7. **Uji Janji UI**: setiap petunjuk interaktif yang tertulis di layar diuji secara perilaku dan terbukti terjadi.
8. **Uji Tutup Logo / Anti-Jiplak**: tanpa nama brand dan tanpa warna, struktur tata letak tetap unik dan mencerminkan gagasan besar proyek.
9. **Uji Aksesibilitas & Reduced Motion**: mode `prefers-reduced-motion` memiliki arahan seni statis yang tetap estetik dan lengkap; seluruh interaksi dapat diakses lewat keyboard dan layar sentuh (target sentuh ≥ 44px).
10. **Uji Anggaran Performa**: tanpa pergeseran tata letak (`CLS ≤ 0.02`), animasi halus (`≥ 55 fps` di tier tinggi dan `≥ 40 fps` di tier rendah), tanpa `console.error`, dan semua aset terkontrol bobotnya.

---

## 9. Template Prompt Siap Pakai (Copy-Paste)

### A. Preset Ringkas (Cocok untuk Prompt Desain / Prototype Cepat)
> Rancang pengalaman web yang **kreatif, jenius, estetik, elegan, mewah, istimewa, natural, dan hidup**, dengan tingkat **highcraft setara Awwwards / The FWA** — jauh di atas standar template AI biasa.
>
> **Aturan Desain & Komposisi:**
> - Bangun **satu gagasan besar yang utuh**, terbaca dalam 5 detik pertama, dan konsisten sampai detail terkecil (preloader, kursor, navigasi progres, status kosong/404).
> - Terapkan **kemewahan lewat penahanan diri (*restraint*)**: palet terbatas bernuansa alami tanpa `#000`/`#fff` murni, ruang kosong lega, satu fokus gerak utama per layar, dan detail taktil otentik.
> - Gunakan **tata letak asimetris yang seimbang secara bobot visual**, dengan *intentional negative space* dan variasi komposisi di setiap section (tidak ada dua section berurutan yang identik strukturnya).
> - Buat **tipografi editorial ekspresif** dengan hierarki kontras tegas dan keterbacaan minimal WCAG AA di semua kondisi cahaya.
>
> **Aturan Gerak, Parallax & Interaksi:**
> - Setiap section memiliki **latar parallax berlapis yang berbeda (serah-terima A → B)** dengan minimal 4–5 bidang kedalaman, *occlusion*, dan *cross-plane object*.
> - Transisi antar-section harus **panjang, menyatu, beragam, dan bermakna** sesuai keterkaitan kedua bagian — tanpa potongan kasar.
> - Semua gerakan memakai **fisika bermotivasi**: elemen lentur bergerak independen per elemen (tidak serempak), benda gantung selalu tertambat, benda kaku tidak ber-hover, dan seluruh animasi/hover memakai spring halus yang **dapat diinterupsi** dengan kontrak 6 status.
> - Buat visual **dinamis lewat SVG hidup maupun aset**, didukung **shading fisik konsisten** (*aerial perspective* & bayangan kontak) serta **shader atmosfer/medan** yang sinkron dengan scroll dan pointer.
> - Perbanyak **interaksi mikro, gerak idle tak berkelipatan periode, respons on-scroll multi-beat, serta detail kecil yang hangat dan hidup**. Setiap petunjuk UI harus benar-benar terjadi.
>
> **Anti AI-Slop (Larangan Keras):**
> - Dilarang keras: gradasi neon/cyberpunk, teks gradien, glow generik, glassmorphism (`backdrop-filter: blur`), neo-brutalism kartun, tombol/chip kapsul `rounded-full` generik, bento/3-kartu klise, font dan ikon template mentah, ornamen SVG statik/kaku, serta fade-up `whileInView` generik.

---

### B. Preset Audit & Poles Ulang ("Owner Picky Review")
> Berperan sebagai art director dan pemilik proyek yang sangat pemilih. Audit desain/kode dari layar pembuka hingga penutup berdasarkan standar berikut, lalu perbaiki semua temuan sebelum melapor selesai:
> 1. Apakah hero dan setiap section memiliki kedalaman parallax nyata yang berbeda-beda, bukan latar polos atau sekadar ganti warna?
> 2. Apakah transisi antar-section cukup panjang, mulus tanpa potongan, menyatu secara bahan/warna, dan bervariasi sesuai hubungan kedua section?
> 3. Apakah ada pola *AI slop* / *template* (glassmorphism, neobrutalism, pill/chip generik, glow neon, SVG statik, kelompok yang bergoyang serempak, fade-up seragam)?
> 4. Apakah fisika interaksinya masuk akal (benda kaku diam saat di-hover, benda gantung punya jangkar terlihat, daun/helai bergerak per elemen)?
> 5. Apakah tata letaknya asimetris namun seimbang, tipografinya ekspresif, dan **seluruh teks terbaca jelas** bahkan dalam mode gelap/abu-abu?
> 6. Apakah ada cukup gerak idle (periode tak serempak), hover halus 3-tahap yang bisa diinterupsi, detail mikro taktil, serta kejutan interaktif yang hangat dan lucu?
> 7. Apakah setiap petunjuk interaksi di UI benar-benar berfungsi, dan apakah bagian penutup informatif serta relevan dengan konsep situs?
> 8. Apakah reduced motion, tampilan mobile yang dirancang khusus, keyboard accessibility, dan performa 60fps/40fps terpenuhi?

---

### C. Preset Prompt Aset Visual / Ilustrasi
> **Prompt Struktur:**
> `[Subjek spesifik], [pose/sudut pandang], [medium cetak/lukis fisik, mis: pen-and-ink botanical plate / offset-printed field illustration / gouache on textured rag paper], [kualitas garis: fine irregular linework, subtle cross-hatching, flat 2–3 muted tones], [ketidaksempurnaan alami: delicate paper fibre, slight ink pooling, hand-made edge], [komposisi: single isolated subject, soft upper-left lighting, wide generous margin, natural asymmetry].`
>
> **Negative Prompt:**
> `neon, glowing, cyberpunk, futuristic, glassmorphism, 3D render, octane, unreal engine, trending on artstation, 8k, ultra detailed, hyperrealistic, vibrant colors, masterpiece, plastic gloss, smooth airbrush, lens flare, bokeh, vector clip-art look, cartoon thick outline, watermark, text, letters, numbers`
