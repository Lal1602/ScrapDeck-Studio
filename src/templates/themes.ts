import { FilmFilter, ThemeId } from '../types/scene';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  badge: string;
  swatches: [string, string, string, string];
  canvasBgColor: string;
  defaultFilter: FilmFilter;
  paperGrainOpacity: number;
  headlineFont: string;
  scriptFont: string;
  monoFont: string;
  bodyFont: string;
  paperColors: string[];
  accentColors: string[];
  tapeColors: string[];
}

export const THEME_DEFINITIONS: Record<ThemeId, ThemeDefinition> = {
  snapcore: {
    id: 'snapcore',
    name: 'Snapcore Glass',
    tagline: 'Full-bleed urban & travel photo wall, macOS Finder & Dock, AirDrop, Camera HUD & iOS glass pills',
    badge: 'Flagship',
    swatches: ['#14161b', '#f8fafc', '#007aff', '#64748b'],
    canvasBgColor: '#14161b',
    defaultFilter: 'fuji',
    paperGrainOpacity: 0.08,
    headlineFont: '"Plus Jakarta Sans", sans-serif',
    scriptFont: '"Shantell Sans", cursive',
    monoFont: '"Space Mono", monospace',
    bodyFont: '"Plus Jakarta Sans", sans-serif',
    paperColors: ['#f8fafc', '#18181b', '#e2e8f0', '#ffffff', '#27272a'],
    accentColors: ['#007aff', '#38bdf8', '#22c55e', '#f59e0b', '#e4e4e7', '#3b82f6'],
    tapeColors: ['rgba(244, 242, 236, 0.56)', 'rgba(203, 213, 225, 0.54)', 'rgba(226, 232, 240, 0.52)'],
  },
  street: {
    id: 'street',
    name: 'Street Dump & Digicam',
    tagline: 'Sobekan kertas diagonal tegas, Digicam metalik, Photoism hitam, label street & dark iOS pills',
    badge: 'JFK Style',
    swatches: ['#18181b', '#e5e7eb', '#2563eb', '#f59e0b'],
    canvasBgColor: '#18181b',
    defaultFilter: 'disposable',
    paperGrainOpacity: 0.13,
    headlineFont: '"Plus Jakarta Sans", sans-serif',
    scriptFont: '"Shantell Sans", cursive',
    monoFont: '"Space Mono", monospace',
    bodyFont: '"Plus Jakarta Sans", sans-serif',
    paperColors: ['#ffffff', '#18181b', '#f4f4f5', '#27272a', '#e4e4e7'],
    accentColors: ['#2563eb', '#f59e0b', '#ef4444', '#10b981', '#0ea5e9', '#a1a1aa'],
    tapeColors: ['rgba(244, 242, 236, 0.58)', 'rgba(148, 163, 184, 0.5)', 'rgba(212, 212, 216, 0.54)'],
  },
  archive: {
    id: 'archive',
    name: 'Analog Film Archive',
    tagline: 'Full-bleed 35mm filmstrip, buku spiral gelap/krem lintas-slide, prangko monokrom & date stamp',
    badge: 'Editorial',
    swatches: ['#1c1b18', '#f3efe6', '#d97706', '#4d6b53'],
    canvasBgColor: '#1c1b18',
    defaultFilter: 'kodak',
    paperGrainOpacity: 0.17,
    headlineFont: '"Instrument Serif", Georgia, serif',
    scriptFont: '"Courier Prime", monospace',
    monoFont: '"Space Mono", monospace',
    bodyFont: '"Plus Jakarta Sans", sans-serif',
    paperColors: ['#f5f1e8', '#1c1b18', '#ebe5d8', '#272520', '#faf8f2'],
    accentColors: ['#d97706', '#4d6b53', '#334155', '#b45309', '#52525b', '#78716c'],
    tapeColors: ['rgba(232, 224, 208, 0.62)', 'rgba(244, 242, 236, 0.54)', 'rgba(180, 168, 148, 0.52)'],
  },
  zine: {
    id: 'zine',
    name: 'Culture Zine Dump',
    tagline: 'Kolase maksimalis rapat bertindih, judul ransom-note editorial, struk + binder clip & cutout tajam',
    badge: 'High-Contrast',
    swatches: ['#121316', '#f4f0e8', '#dc2626', '#1d4ed8'],
    canvasBgColor: '#121316',
    defaultFilter: 'kodak',
    paperGrainOpacity: 0.15,
    headlineFont: '"Playfair Display", Georgia, serif',
    scriptFont: '"Space Mono", monospace',
    monoFont: '"Space Mono", monospace',
    bodyFont: '"Plus Jakarta Sans", sans-serif',
    paperColors: ['#f6f3ec', '#18181b', '#eae5db', '#ffffff', '#27272a'],
    accentColors: ['#dc2626', '#1d4ed8', '#eab308', '#18181b', '#0d9488', '#ea580c'],
    tapeColors: ['rgba(244, 242, 236, 0.6)', 'rgba(212, 208, 200, 0.56)', 'rgba(161, 161, 170, 0.48)'],
  },
};

export const THEME_LIST: ThemeDefinition[] = [
  THEME_DEFINITIONS.snapcore,
  THEME_DEFINITIONS.street,
  THEME_DEFINITIONS.archive,
  THEME_DEFINITIONS.zine,
];
