import { SafetyThreshold } from '@/types/vessel';

export const SAFETY_THRESHOLDS: Record<string, SafetyThreshold> = {
  cylinderTemp: {
    parameter: 'Cylinder Temperature',
    normal: { min: 0, max: 450 },
    caution: { min: 450, max: 480 },
    warning: { min: 480, max: 520 },
    critical: { min: 520, max: 700 },
  },
  lubeOilPressure: {
    parameter: 'Lube Oil Pressure',
    normal: { min: 2.5, max: 4.5 },
    caution: { min: 2.2, max: 2.5 },
    warning: { min: 1.8, max: 2.2 },
    critical: { min: 0, max: 1.8 },
  },
  coolingWaterTemp: {
    parameter: 'Cooling Water Temperature',
    normal: { min: 0, max: 85 },
    caution: { min: 85, max: 88 },
    warning: { min: 88, max: 92 },
    critical: { min: 92, max: 120 },
  },
  rpm: {
    parameter: 'Engine RPM',
    normal: { min: 0, max: 108 },
    caution: { min: 108, max: 114 },
    warning: { min: 114, max: 120 },
    critical: { min: 120, max: 127 },
  },
  exhaustTemp: {
    parameter: 'Exhaust Temperature',
    normal: { min: 0, max: 360 },
    caution: { min: 360, max: 390 },
    warning: { min: 390, max: 430 },
    critical: { min: 430, max: 600 },
  },
  scavengeAirPressure: {
    parameter: 'Scavenge Air Pressure',
    normal: { min: 2.0, max: 3.8 },
    caution: { min: 1.6, max: 2.0 },
    warning: { min: 1.2, max: 1.6 },
    critical: { min: 0, max: 1.2 },
  },
};

export function getSeverityLevel(
  parameter: string,
  value: number
): 'normal' | 'caution' | 'warning' | 'critical' {
  const threshold = SAFETY_THRESHOLDS[parameter];
  if (!threshold) return 'normal';

  if (value >= threshold.normal.min && value <= threshold.normal.max) {
    return 'normal';
  }

  const inCriticalRange =
    (value >= threshold.critical.min && value <= threshold.critical.max) ||
    (threshold.critical.max > threshold.normal.max && value > threshold.critical.max) ||
    (threshold.critical.min < threshold.normal.min && value < threshold.critical.min);

  if (inCriticalRange) {
    return 'critical';
  }

  if (value >= threshold.warning.min && value <= threshold.warning.max) {
    return 'warning';
  }

  if (value >= threshold.caution.min && value <= threshold.caution.max) {
    return 'caution';
  }

  return 'normal';
}

export function getSeverityColor(severity: 'normal' | 'caution' | 'warning' | 'critical'): string {
  switch (severity) {
    case 'critical':
      return 'rgb(239, 68, 68)'; // red-500
    case 'warning':
      return 'rgb(249, 115, 22)'; // orange-500
    case 'caution':
      return 'rgb(251, 191, 36)'; // amber-400
    default:
      return 'rgb(34, 197, 94)'; // green-500
  }
}
