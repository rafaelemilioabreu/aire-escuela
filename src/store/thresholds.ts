export type Severity = 'good' | 'warning' | 'danger';

export type ParamKey = 'CO2' | 'PM25' | 'VOC' | 'Temperature' | 'Humidity';

export interface RangeBand { min?: number; max?: number }

export interface ParamBands {
  mode: 'upper-only' | 'two-sided';
  normal: RangeBand[];
  warning: RangeBand[];
  danger: RangeBand[];
}

export interface RangeThresholds {
  CO2: ParamBands;
  PM25: ParamBands;
  VOC: ParamBands;
  Temperature: ParamBands;
  Humidity: ParamBands;
}

export const defaultRangeThresholds: RangeThresholds = {
  CO2: {
    mode: 'upper-only',
    normal: [{ min: 0, max: 800 }],
    warning: [{ min: 800, max: 1200 }],
    danger: [{ min: 1200 }],
  },
  PM25: {
    mode: 'upper-only',
    normal: [{ min: 0, max: 15 }],
    warning: [{ min: 15, max: 35 }],
    danger: [{ min: 35 }],
  },
  VOC: {
    mode: 'upper-only',
    normal: [{ min: 0, max: 220 }],
    warning: [{ min: 220, max: 660 }],
    danger: [{ min: 660 }],
  },
  Temperature: {
    mode: 'two-sided',
    normal: [{ min: 20, max: 24 }],
    warning: [
      { max: 20, min: 18 },
      { min: 24, max: 27 },
    ],
    danger: [
      { max: 18 },
      { min: 27 },
    ],
  },
  Humidity: {
    mode: 'two-sided',
    normal: [{ min: 40, max: 60 }],
    warning: [
      { max: 40, min: 30 },
      { min: 60, max: 70 },
    ],
    danger: [
      { max: 30 },
      { min: 70 },
    ],
  },
};

const STORAGE_KEY = 'air-quality-range-thresholds';

export function getRangeThresholds(): RangeThresholds {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return defaultRangeThresholds;
}

export function setRangeThresholds(th: RangeThresholds) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(th));
}

export function classify(param: ParamKey, value: number): Severity {
  const th = getRangeThresholds();
  const bands = th[param];
  const inBand = (b: RangeBand) => {
    const minOk = b.min !== undefined ? value >= b.min : true;
    const maxOk = b.max !== undefined ? value <= b.max : true;
    return minOk && maxOk;
  };
  if (bands.danger.some(inBand)) return 'danger';
  if (bands.warning.some(inBand)) return 'warning';
  if (bands.normal.some(inBand)) return 'good';
  // If not found (e.g., gaps), infer by mode
  if (bands.mode === 'upper-only') {
    const lastWarn = bands.warning[bands.warning.length - 1];
    if (lastWarn?.max !== undefined && value > lastWarn.max) return 'danger';
    return 'good';
  } else {
    // two-sided: outside normal but not in warning treated as danger
    return 'danger';
  }
}
