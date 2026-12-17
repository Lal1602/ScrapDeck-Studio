# ScrapDeck Studio

Generator carousel scrapbook Instagram **4–20 slide seamless** (`1080×1350` 4:5, `3:4`, dan `1:1`) yang berjalan lokal di browser dengan dukungan 141+ foto, latar panorama bersambung, ornamen indie hand-inked, crop/pan langsung di kanvas, serta ekspor HD PNG/ZIP.

## Fitur Utama

- **4 Tema 20-Slide Terkurasi:** Snapcore Glass, Street Dump & Digicam, Analog Film Archive, dan Culture Zine Dump.
- **15 Varian Bingkai & Cutout:** Polaroid, Torn Photo, Photobooth 4-Cut, 35mm Filmstrip, macOS Window, Spiral Notebook, Phone Mockup, Digicam LCD, AirDrop, Postage Stamp, Postcard, Airplane Window, Retro CRT Monitor, Mini-Grid, dan Cutout Polygon.
- **Seamless Panoramic Backdrops:** Hybrid Flow (`soft-feather`, `brush-fade`, `diagonal-torn`) dengan 4 preset pemandangan yang bisa dikunci (`Pertahankan Background Pemandangan`).
- **Smart Auto-Fill & 3-in-1 Auto-Fit:** Pencocokan rasio portrait/landscape, penyesuaian ukuran bingkai otomatis, dan mode `Fit Utuh (No Crop)` (`object-contain`).
- **Direct In-Frame Crop & Dual Swap:** Double-klik atau tekan `Crop` untuk menggeser/zoom isi foto langsung di dalam bingkai; klik atau tarik `Swap` untuk menukar foto antar-slot dan antar-slide.
- **Auto-Orientasi (±90°):** Deteksi EXIF/lokal dan batch scan opsional via Gemini Vision API (melalui proxy dev `/api/gemini`).
- **Ekspor HD:** Render Canvas 2D resolusi penuh dan unduh seluruh slide dalam satu arsip `.zip` (`jszip`).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```
