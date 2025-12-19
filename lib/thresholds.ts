import { SafetyThreshold } from '@/types/vessel';

export const SAFETY_THRESHOLDS: Record<string, SafetyThreshold> = {
  cylinderTemp: {
    parameter: 'Cylinder Temperature',
    normal: { min: 300, max: 450 },
    caution: { min: 450, max: 480 },
    warning: { min: 480, max: 520 },
    critical: { min: 520, max: 600 },
  },
  lubeOilPressure: {
    parameter: 'Lube Oil Pressure',
    normal: { min: 2.5, max: 2.8 },    // Normal operating range
    caution: { min: 2.3, max: 2.5 },   // Getting low
    warning: { min: 2.0, max: 2.3 },   // Low pressure warning
    critical: { min: 0, max: 2.0 },    // Critical - must stop engine
  },
  coolingWaterTemp: {
    parameter: 'Cooling Water Temperature',
    normal: { min: 75, max: 85 },
    caution: { min: 85, max: 88 },
    warning: { min: 88, max: 90 },
    critical: { min: 90, max: 100 },
  },
  rpm: {
    parameter: 'Engine RPM',
    normal: { min: 60, max: 108 }, // 85% MCR
    caution: { min: 108, max: 114 }, // 90% MCR
    warning: { min: 114, max: 120 }, // 95% MCR
    critical: { min: 120, max: 127 }, // 100% MCR
  },
  exhaustTemp: {
    parameter: 'Exhaust Temperature',
    normal: { min: 250, max: 350 },
    caution: { min: 350, max: 380 },
    warning: { min: 380, max: 420 },
    critical: { min: 420, max: 500 },
  },
  scavengeAirPressure: {
    parameter: 'Scavenge Air Pressure',
    normal: { min: 2.5, max: 3.5 },
    caution: { min: 2.2, max: 2.5 },
    warning: { min: 2.0, max: 2.2 },
    critical: { min: 0, max: 2.0 },
  },
};

export function getSeverityLevel(
  parameter: string,
  value: number
): 'normal' | 'caution' | 'warning' | 'critical' {
  const threshold = SAFETY_THRESHOLDS[parameter];
  if (!threshold) return 'normal';

  if (value >= threshold.critical.min && value <= threshold.critical.max) {
    // Check if it's outside normal range in critical zone
    if (value < threshold.normal.min || value > threshold.normal.max) {
      return 'critical';
    }
  }

  if (value >= threshold.warning.min && value <= threshold.warning.max) {
    if (value < threshold.normal.min || value > threshold.normal.max) {
      return 'warning';
    }
  }

  if (value >= threshold.caution.min && value <= threshold.caution.max) {
    if (value < threshold.normal.min || value > threshold.normal.max) {
      return 'caution';
    }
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
