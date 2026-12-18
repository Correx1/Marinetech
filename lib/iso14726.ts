export type Iso14726SystemId =
  | 'fuel-oil'
  | 'lube-oil'
  | 'fresh-water'
  | 'sea-water'
  | 'ballast-water'
  | 'starting-air'
  | 'exhaust-gas'
  | 'fire-fighting'
  | 'co2-system'
  | 'electrical';

export interface Iso14726Spec {
  id: Iso14726SystemId;
  label: string;
  shortLabel: string;
  ralCode: string;
  primaryHex: string;
  bandHex: string;
  pipeHex: string;
  cardFill: string;
  cardStroke: string;
  leaderStroke: string;
  dot: string;
  titleColor: string;
  valueColor: string;
  subColor: string;
  badgeColor: string;
}

export const ISO_14726_SYSTEMS: Record<Iso14726SystemId, Iso14726Spec> = {
  'fuel-oil': {
    id: 'fuel-oil',
    label: 'Fuel Oil (MDO / HFO)',
    shortLabel: 'Fuel Oil',
    ralCode: 'RAL 8001 / 1021',
    primaryHex: '#a16207',
    bandHex: '#eab308',
    pipeHex: '#d97706',
    cardFill: '#2a1908',
    cardStroke: '#d97706',
    leaderStroke: '#b45309',
    dot: '#f59e0b',
    titleColor: '#fde68a',
    valueColor: '#fffbeb',
    subColor: '#fcd34d',
    badgeColor: '#fde047',
  },
  'lube-oil': {
    id: 'lube-oil',
    label: 'Lubricating Oil',
    shortLabel: 'Lube Oil',
    ralCode: 'RAL 2003 / 6018',
    primaryHex: '#f97316',
    bandHex: '#22c55e',
    pipeHex: '#fb923c',
    cardFill: '#331908',
    cardStroke: '#fb923c',
    leaderStroke: '#ea580c',
    dot: '#fb923c',
    titleColor: '#fed7aa',
    valueColor: '#fff7ed',
    subColor: '#fdba74',
    badgeColor: '#fdba74',
  },
  'fresh-water': {
    id: 'fresh-water',
    label: 'Cooling Fresh Water',
    shortLabel: 'FW Cooling',
    ralCode: 'RAL 5015 / 4001',
    primaryHex: '#0ea5e9',
    bandHex: '#a855f7',
    pipeHex: '#38bdf8',
    cardFill: '#092238',
    cardStroke: '#38bdf8',
    leaderStroke: '#0284c7',
    dot: '#38bdf8',
    titleColor: '#bae6fd',
    valueColor: '#f0f9ff',
    subColor: '#7dd3fc',
    badgeColor: '#7dd3fc',
  },
  'sea-water': {
    id: 'sea-water',
    label: 'Cooling Sea Water',
    shortLabel: 'Sea Water',
    ralCode: 'RAL 6018 / 1021',
    primaryHex: '#22c55e',
    bandHex: '#eab308',
    pipeHex: '#4ade80',
    cardFill: '#072a1c',
    cardStroke: '#22c55e',
    leaderStroke: '#16a34a',
    dot: '#4ade80',
    titleColor: '#bbf7d0',
    valueColor: '#f0fdf4',
    subColor: '#86efac',
    badgeColor: '#86efac',
  },
  'ballast-water': {
    id: 'ballast-water',
    label: 'Ballast Water',
    shortLabel: 'Ballast',
    ralCode: 'RAL 6018 / 4001',
    primaryHex: '#22c55e',
    bandHex: '#a855f7',
    pipeHex: '#4ade80',
    cardFill: '#072a1c',
    cardStroke: '#22c55e',
    leaderStroke: '#16a34a',
    dot: '#4ade80',
    titleColor: '#bbf7d0',
    valueColor: '#f0fdf4',
    subColor: '#86efac',
    badgeColor: '#86efac',
  },
  'starting-air': {
    id: 'starting-air',
    label: 'Compressed Starting Air (HP)',
    shortLabel: 'HP Air',
    ralCode: 'RAL 7001 / 3000',
    primaryHex: '#94a3b8',
    bandHex: '#ef4444',
    pipeHex: '#cbd5e1',
    cardFill: '#172233',
    cardStroke: '#cbd5e1',
    leaderStroke: '#94a3b8',
    dot: '#e2e8f0',
    titleColor: '#e2e8f0',
    valueColor: '#f8fafc',
    subColor: '#cbd5e1',
    badgeColor: '#f1f5f9',
  },
  'exhaust-gas': {
    id: 'exhaust-gas',
    label: 'Exhaust Gas',
    shortLabel: 'Exhaust',
    ralCode: 'RAL 9005 / 7001',
    primaryHex: '#334155',
    bandHex: '#94a3b8',
    pipeHex: '#fb923c',
    cardFill: '#291614',
    cardStroke: '#fb923c',
    leaderStroke: '#ea580c',
    dot: '#fb923c',
    titleColor: '#fed7aa',
    valueColor: '#fff7ed',
    subColor: '#fdba74',
    badgeColor: '#fdba74',
  },
  'fire-fighting': {
    id: 'fire-fighting',
    label: 'Fire Fighting Main',
    shortLabel: 'Fire Main',
    ralCode: 'RAL 3000',
    primaryHex: '#ef4444',
    bandHex: '#ef4444',
    pipeHex: '#f87171',
    cardFill: '#360f16',
    cardStroke: '#ef4444',
    leaderStroke: '#dc2626',
    dot: '#f87171',
    titleColor: '#fecaca',
    valueColor: '#fef2f2',
    subColor: '#fca5a5',
    badgeColor: '#fca5a5',
  },
  'co2-system': {
    id: 'co2-system',
    label: 'CO₂ Fire Suppression',
    shortLabel: 'CO₂',
    ralCode: 'RAL 3000 / 7001',
    primaryHex: '#ef4444',
    bandHex: '#94a3b8',
    pipeHex: '#e2e8f0',
    cardFill: '#360f16',
    cardStroke: '#ef4444',
    leaderStroke: '#dc2626',
    dot: '#f87171',
    titleColor: '#fecaca',
    valueColor: '#fef2f2',
    subColor: '#fca5a5',
    badgeColor: '#fca5a5',
  },
  electrical: {
    id: 'electrical',
    label: '440V Electrical / Propulsion',
    shortLabel: '440V / ME',
    ralCode: 'IEC 60445',
    primaryHex: '#10b981',
    bandHex: '#38bdf8',
    pipeHex: '#34d399',
    cardFill: '#072a20',
    cardStroke: '#34d399',
    leaderStroke: '#10b981',
    dot: '#34d399',
    titleColor: '#a7f3d0',
    valueColor: '#ecfdf5',
    subColor: '#6ee7b7',
    badgeColor: '#6ee7b7',
  },
};

export const ISO_14726_LEGEND: Iso14726SystemId[] = [
  'fuel-oil',
  'lube-oil',
  'fresh-water',
  'sea-water',
  'starting-air',
  'exhaust-gas',
  'fire-fighting',
];
