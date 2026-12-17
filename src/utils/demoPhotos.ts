import { MediaAsset } from '../types/scene';

interface LocalDemoMeta {
  id: string;
  file: string;
  name: string;
  width: number;
  height: number;
  hue: number;
  sat: number;
  light: number;
  hex: string;
}

const LOCAL_DEMO_CATALOG: LocalDemoMeta[] = [
  // Landscape / Scenic / Urban / Travel (1200x900) — measured RGB/Luminance from actual JPEGs
  { id: 'demo-01', file: 'photo-01.jpg', name: 'valley-river.jpg', width: 1200, height: 900, hue: 206, sat: 35, light: 55, hex: '#6592b4' },
  { id: 'demo-02', file: 'photo-02.jpg', name: 'canyon-light.jpg', width: 1200, height: 900, hue: 26, sat: 43, light: 28, hex: '#664329' },
  { id: 'demo-03', file: 'photo-03.jpg', name: 'mountain-mist.jpg', width: 1200, height: 900, hue: 96, sat: 2, light: 47, hex: '#777a75' },
  { id: 'demo-04', file: 'photo-04.jpg', name: 'twilight-coast.jpg', width: 1200, height: 900, hue: 200, sat: 30, light: 26, hex: '#2e4956' },
  { id: 'demo-05', file: 'photo-05.jpg', name: 'urban-glass.jpg', width: 1200, height: 900, hue: 240, sat: 3, light: 46, hex: '#72727a' },
  { id: 'demo-06', file: 'photo-06.jpg', name: 'metro-transit.jpg', width: 1200, height: 900, hue: 185, sat: 12, light: 21, hex: '#2e3a3b' },
  { id: 'demo-07', file: 'photo-07.jpg', name: 'alpine-winter.jpg', width: 1200, height: 900, hue: 220, sat: 20, light: 61, hex: '#8794af' },
  { id: 'demo-08', file: 'photo-08.jpg', name: 'old-street-trip.jpg', width: 1200, height: 900, hue: 176, sat: 7, light: 45, hex: '#6b7b7a' },
  { id: 'demo-09', file: 'photo-09.jpg', name: 'deep-ocean-surf.jpg', width: 1200, height: 900, hue: 203, sat: 36, light: 45, hex: '#4a7d9d' },
  { id: 'demo-10', file: 'photo-10.jpg', name: 'pine-valley.jpg', width: 1200, height: 900, hue: 43, sat: 12, light: 35, hex: '#655f50' },
  { id: 'demo-11', file: 'photo-11.jpg', name: 'coastal-cliffs.jpg', width: 1200, height: 900, hue: 197, sat: 15, light: 46, hex: '#647e88' },
  { id: 'demo-12', file: 'photo-12.jpg', name: 'golden-pier.jpg', width: 1200, height: 900, hue: 212, sat: 14, light: 60, hex: '#8a97a6' },

  // Portrait Lifestyle / Coffee / Street / Night (800x1050)
  { id: 'demo-13', file: 'photo-13.jpg', name: 'coffee-barista.jpg', width: 800, height: 1050, hue: 28, sat: 36, light: 36, hex: '#73543d' },
  { id: 'demo-14', file: 'photo-14.jpg', name: 'city-golden-hour.jpg', width: 800, height: 1050, hue: 32, sat: 44, light: 52, hex: '#b58450' },
  { id: 'demo-15', file: 'photo-15.jpg', name: 'mono-archive.jpg', width: 800, height: 1050, hue: 30, sat: 12, light: 42, hex: '#706860' },
  { id: 'demo-16', file: 'photo-16.jpg', name: 'white-architecture.jpg', width: 800, height: 1050, hue: 210, sat: 14, light: 78, hex: '#bcc7d1' },
  { id: 'demo-17', file: 'photo-17.jpg', name: 'vintage-keys.jpg', width: 800, height: 1050, hue: 26, sat: 28, light: 34, hex: '#6b5441' },
  { id: 'demo-18', file: 'photo-18.jpg', name: 'minimal-desk.jpg', width: 800, height: 1050, hue: 215, sat: 12, light: 64, hex: '#9aa2ab' },
  { id: 'demo-19', file: 'photo-19.jpg', name: 'night-bridge.jpg', width: 800, height: 1050, hue: 224, sat: 40, light: 26, hex: '#28365c' },
  { id: 'demo-20', file: 'photo-20.jpg', name: 'alley-walk.jpg', width: 800, height: 1050, hue: 34, sat: 30, light: 50, hex: '#9e8460' },
  { id: 'demo-21', file: 'photo-21.jpg', name: 'canal-view.jpg', width: 800, height: 1050, hue: 196, sat: 34, light: 52, hex: '#5991a8' },
  { id: 'demo-22', file: 'photo-22.jpg', name: 'journal-desk.jpg', width: 800, height: 1050, hue: 30, sat: 26, light: 48, hex: '#947a60' },
  { id: 'demo-23', file: 'photo-23.jpg', name: 'specs-minimal.jpg', width: 800, height: 1050, hue: 210, sat: 10, light: 72, hex: '#b2b8be' },
  { id: 'demo-24', file: 'photo-24.jpg', name: 'tea-tabletop.jpg', width: 800, height: 1050, hue: 24, sat: 32, light: 34, hex: '#6e503d' },

  // Square / Detail / Analog / Night Street (900x900)
  { id: 'demo-25', file: 'photo-25.jpg', name: 'analog-camera.jpg', width: 900, height: 900, hue: 210, sat: 12, light: 32, hex: '#4a5259' },
  { id: 'demo-26', file: 'photo-26.jpg', name: 'night-street-lights.jpg', width: 900, height: 900, hue: 230, sat: 46, light: 28, hex: '#273469' },
  { id: 'demo-27', file: 'photo-27.jpg', name: 'food-table.jpg', width: 900, height: 900, hue: 28, sat: 44, light: 44, hex: '#9c6c42' },
  { id: 'demo-28', file: 'photo-28.jpg', name: 'ceramic-coffee.jpg', width: 900, height: 900, hue: 32, sat: 34, light: 52, hex: '#ab8b63' },
  { id: 'demo-29', file: 'photo-29.jpg', name: 'workspace-break.jpg', width: 900, height: 900, hue: 205, sat: 18, light: 54, hex: '#758b9c' },
  { id: 'demo-30', file: 'photo-30.jpg', name: 'afternoon-shadow.jpg', width: 900, height: 900, hue: 36, sat: 40, light: 54, hex: '#b5935d' },
  { id: 'demo-31', file: 'photo-31.jpg', name: 'moody-table.jpg', width: 900, height: 900, hue: 14, sat: 36, light: 32, hex: '#6e4033' },
  { id: 'demo-32', file: 'photo-32.jpg', name: 'espresso-shot.jpg', width: 900, height: 900, hue: 26, sat: 38, light: 30, hex: '#694730' },
];

/**
 * Returns 32 curated real local photographs (/demo/photo-01..32.jpg) —
 * zero AI-slop cartoon drawings, 100% same-origin CORS-safe for Canvas 2D export.
 */
export function generateDemoMediaAssets(): MediaAsset[] {
  return LOCAL_DEMO_CATALOG.map((item, idx) => ({
    id: item.id,
    name: item.name,
    url: `/demo/${item.file}`,
    width: item.width,
    height: item.height,
    aspectRatio: item.width / item.height,
    lastModified: 1700000000000 + idx * 60000,
    dominantHue: item.hue,
    dominantSat: item.sat,
    dominantLight: item.light,
    dominantHex: item.hex,
    isDemo: true,
    isCutout: false,
  }));
}
