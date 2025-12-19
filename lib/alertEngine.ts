import { AlarmData, VesselData } from '@/types/vessel';
import { getSeverityLevel, SAFETY_THRESHOLDS } from './thresholds';

export class AlertEngine {
  private activeAlarms: Map<string, AlarmData> = new Map();
  private alarmHistory: AlarmData[] = [];
  private previousData: VesselData | null = null;

  checkAlarms(data: VesselData): AlarmData[] {
    const newAlarms: AlarmData[] = [];

    // Check main engine parameters
    this.checkParameter(
      'rpm',
      data.mainEngine.rpm,
      'Main Engine RPM',
      'Main Engine',
      newAlarms
    );

    // Check cylinder temperatures
    data.mainEngine.cylinderTemps.forEach((temp, index) => {
      this.checkParameter(
        'cylinderTemp',
        temp,
        `Cylinder ${index + 1} Temperature`,
        'Main Engine',
        newAlarms
      );
      
      // Critical alarm if any cylinder is too hot
      if (temp > 520) {
        this.addAlarm(
          `cyl-${index + 1}-critical`,
          'critical',
          `CRITICAL: Cylinder ${index + 1} temperature ${temp}°C exceeds safe limit!`,
          'Main Engine',
          newAlarms,
          temp,
          520
        );
      }
    });

    // Check exhaust temperature
    this.checkParameter(
      'exhaustTemp',
      data.mainEngine.exhaustTemp,
      'Exhaust Temperature',
      'Main Engine',
      newAlarms
    );

    // Check scavenge air pressure
    this.checkParameter(
      'scavengeAirPressure',
      data.mainEngine.scavengeAirPressure,
      'Scavenge Air Pressure',
      'Main Engine',
      newAlarms
    );

    // Check lube oil pressure
    this.checkParameter(
      'lubeOilPressure',
      data.lubeOil.pressure,
      'Lube Oil Pressure',
      'Lubrication System',
      newAlarms
    );

    if (data.lubeOil.pressure < 2.5) {
      this.addAlarm(
        'lube-oil-critical',
        'critical',
        `CRITICAL: Lube oil pressure ${data.lubeOil.pressure} bar - Engine protection required!`,
        'Lubrication System',
        newAlarms,
        data.lubeOil.pressure,
        2.5
      );
    }

    // Check cooling water temperature
    this.checkParameter(
      'coolingWaterTemp',
      data.cooling.htOutletTemp,
      'HT Cooling Water Temperature',
      'Cooling System',
      newAlarms
    );

    // Check for correlation alarms (multiple parameters in danger zone)
    this.checkCorrelationAlarms(data, newAlarms);

    // Check rate of change
    if (this.previousData) {
      this.checkRateOfChange(data, this.previousData, newAlarms);
    }

    this.previousData = data;

    // Update active alarms
    newAlarms.forEach(alarm => {
      this.activeAlarms.set(alarm.id, alarm);
      this.alarmHistory.push(alarm);
    });

    // Keep history limited
    if (this.alarmHistory.length > 100) {
      this.alarmHistory = this.alarmHistory.slice(-100);
    }

    return Array.from(this.activeAlarms.values());
  }

  private checkParameter(
    paramKey: string,
    value: number,
    label: string,
    system: string,
    alarms: AlarmData[]
  ): 'normal' | 'caution' | 'warning' | 'critical' {
    const severity = getSeverityLevel(paramKey, value);
    const threshold = SAFETY_THRESHOLDS[paramKey];

    if (severity !== 'normal' && threshold) {
      const alarmId = `${paramKey}-${severity}`;
      
      let message = '';
      let thresholdValue = 0;

      switch (severity) {
        case 'caution':
          message = `CAUTION: ${label} ${value} entering caution zone`;
          thresholdValue = value > threshold.normal.max ? threshold.normal.max : threshold.normal.min;
          break;
        case 'warning':
          message = `WARNING: ${label} ${value} in warning zone`;
          thresholdValue = value > threshold.caution.max ? threshold.caution.max : threshold.caution.min;
          break;
        case 'critical':
          message = `CRITICAL: ${label} ${value} in critical zone!`;
          thresholdValue = value > threshold.warning.max ? threshold.warning.max : threshold.warning.min;
          break;
      }

      this.addAlarm(alarmId, severity, message, system, alarms, value, thresholdValue);
    } else {
      // Clear alarm if it exists
      const alarmId = `${paramKey}-caution`;
      this.activeAlarms.delete(alarmId);
      this.activeAlarms.delete(`${paramKey}-warning`);
      this.activeAlarms.delete(`${paramKey}-critical`);
    }

    return severity;
  }

  private checkCorrelationAlarms(data: VesselData, alarms: AlarmData[]) {
    // High RPM + High Temperature = Dangerous combination
    if (data.mainEngine.rpm > 108 && data.mainEngine.cylinderTemps.some(t => t > 480)) {
      this.addAlarm(
        'correlation-rpm-temp',
        'critical',
        'CRITICAL: High RPM combined with elevated cylinder temperatures - Reduce load immediately!',
        'Main Engine',
        alarms
      );
    }

    // High load + Low cooling = Overheating risk
    if (data.mainEngine.load > 85 && data.cooling.htOutletTemp > 88) {
      this.addAlarm(
        'correlation-load-cooling',
        'warning',
        'WARNING: High load with insufficient cooling - Risk of overheating',
        'Cooling System',
        alarms
      );
    }

    // Low lube oil pressure + High RPM = Bearing damage risk
    if (data.lubeOil.pressure < 3.0 && data.mainEngine.rpm > 100) {
      this.addAlarm(
        'correlation-lube-rpm',
        'critical',
        'CRITICAL: Low lube oil pressure at high RPM - Bearing damage risk!',
        'Lubrication System',
        alarms
      );
    }
  }

  private checkRateOfChange(current: VesselData, previous: VesselData, alarms: AlarmData[]) {
    // Rapid temperature increase
    const avgCurrentTemp = current.mainEngine.cylinderTemps.reduce((a, b) => a + b, 0) / current.mainEngine.cylinderTemps.length;
    const avgPreviousTemp = previous.mainEngine.cylinderTemps.reduce((a, b) => a + b, 0) / previous.mainEngine.cylinderTemps.length;
    
    if (avgCurrentTemp - avgPreviousTemp > 15) {
      this.addAlarm(
        'rate-temp-increase',
        'warning',
        `WARNING: Rapid temperature increase detected (${Math.round(avgCurrentTemp - avgPreviousTemp)}°C) - Monitor closely`,
        'Main Engine',
        alarms
      );
    }

    // Rapid pressure drop
    if (previous.lubeOil.pressure - current.lubeOil.pressure > 0.5) {
      this.addAlarm(
        'rate-pressure-drop',
        'critical',
        `CRITICAL: Rapid lube oil pressure drop detected - Check for leaks!`,
        'Lubrication System',
        alarms
      );
    }
  }

  private addAlarm(
    id: string,
    severity: 'critical' | 'warning' | 'caution',
    message: string,
    system: string,
    alarms: AlarmData[],
    value?: number,
    threshold?: number
  ) {
    // Only add if not already in current batch
    if (!alarms.find(a => a.id === id)) {
      alarms.push({
        id,
        severity,
        message,
        system,
        timestamp: Date.now(),
        acknowledged: false,
        value,
        threshold,
      });
    }
  }

  acknowledgeAlarm(alarmId: string) {
    const alarm = this.activeAlarms.get(alarmId);
    if (alarm) {
      alarm.acknowledged = true;
    }
  }

  clearAlarm(alarmId: string) {
    this.activeAlarms.delete(alarmId);
  }

  getActiveAlarms(): AlarmData[] {
    return Array.from(this.activeAlarms.values());
  }

  getAlarmHistory(): AlarmData[] {
    return this.alarmHistory;
  }
}
