import { classify } from './thresholds';

interface Alert {
  id: string;
  type: string;
  school: string;
  location: string;
  value: string;
  time: string;
  severity: 'high' | 'medium' | 'low';
  dismissed: boolean;
  timestamp: Date;
  parameter: 'CO2' | 'PM2.5' | 'VOC' | 'Temperature' | 'Humidity';
  threshold: number;
  currentValue: number;
}

interface AlertThresholds {
  CO2: { warning: number; critical: number };
  PM25: { warning: number; critical: number };
  VOC: { warning: number; critical: number };
  Temperature: { warning: number; critical: number };
  Humidity: { warning: number; critical: number };
}

interface SchoolThresholds {
  [schoolId: string]: AlertThresholds;
}

class AlertStore {
  private alerts: Alert[] = [];
  private listeners: (() => void)[] = [];
  private schoolThresholds: SchoolThresholds = {};
  private paramsEnabled: { [schoolId: string]: { CO2: boolean; PM25: boolean; VOC: boolean; Temperature: boolean; Humidity: boolean } } = {};
  private latestReadings: { [schoolId: string]: Partial<{ CO2: number; PM25: number; VOC: number; Temperature: number; Humidity: number }> } = {};
  private globalThresholds: AlertThresholds | null = null;

  constructor() {
    this.loadFromStorage();
    this.initializeDefaultThresholds();
  }

private loadFromStorage() {
  const saved = localStorage.getItem('air-quality-alerts');
  if (saved) {
    this.alerts = JSON.parse(saved);
  }

  const savedThresholds = localStorage.getItem('air-quality-thresholds');
  if (savedThresholds) {
    this.schoolThresholds = JSON.parse(savedThresholds);
  }

  const savedGlobal = localStorage.getItem('air-quality-global-thresholds');
  if (savedGlobal) {
    this.globalThresholds = JSON.parse(savedGlobal);
  }

  const savedParams = localStorage.getItem('air-quality-params-enabled');
  if (savedParams) {
    this.paramsEnabled = JSON.parse(savedParams);
  }
}

private saveToStorage() {
  localStorage.setItem('air-quality-alerts', JSON.stringify(this.alerts));
  localStorage.setItem('air-quality-thresholds', JSON.stringify(this.schoolThresholds));
  localStorage.setItem('air-quality-params-enabled', JSON.stringify(this.paramsEnabled));
  if (this.globalThresholds) {
    localStorage.setItem('air-quality-global-thresholds', JSON.stringify(this.globalThresholds));
  }
}

  private initializeDefaultThresholds() {
    const defaultThresholds: AlertThresholds = {
      CO2: { warning: 800, critical: 1000 },
      PM25: { warning: 25, critical: 35 },
      VOC: { warning: 300, critical: 500 },
      Temperature: { warning: 28, critical: 32 },
      Humidity: { warning: 70, critical: 85 }
    };

    const schools = ['liceo-norte', 'centro-sur', 'escuela-central', 'instituto-este'];
    schools.forEach((schoolId) => {
      if (!this.schoolThresholds[schoolId]) {
        this.schoolThresholds[schoolId] = { ...defaultThresholds };
      }
      if (!this.paramsEnabled[schoolId]) {
        this.paramsEnabled[schoolId] = { CO2: true, PM25: true, VOC: true, Temperature: true, Humidity: true };
      }
    });

    // Initialize global thresholds if missing
    if (!this.globalThresholds) {
      this.globalThresholds = { ...defaultThresholds };
    }
    this.saveToStorage();
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  subscribe(listener: () => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  getActiveAlerts(): Alert[] {
    return this.alerts.filter((alert) => !alert.dismissed);
  }

  getTopActiveAlerts(limit = 3): Alert[] {
    const rank = (s: Alert['severity']) => (s === 'high' ? 3 : s === 'medium' ? 2 : 1);
    return this.getActiveAlerts()
      .sort((a, b) => {
        const r = rank(b.severity) - rank(a.severity);
        if (r !== 0) return r;
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      })
      .slice(0, limit);
  }

  dismissAlert(alertId: string) {
    const alertIndex = this.alerts.findIndex((alert) => alert.id === alertId);
    if (alertIndex >= 0) {
      this.alerts[alertIndex].dismissed = true;
      this.saveToStorage();
      this.notify();
    }
  }

  addAlert(alertData: Omit<Alert, 'id' | 'dismissed' | 'timestamp'>) {
    const alert: Alert = {
      ...alertData,
      id: Date.now().toString(),
      dismissed: false,
      timestamp: new Date(),
    };

    this.alerts.unshift(alert);
    this.saveToStorage();
    this.notify();
  }

isParameterEnabled(schoolId: string, parameter: 'CO2' | 'PM25' | 'VOC' | 'Temperature' | 'Humidity'): boolean {
  // Global alerts: always enabled
  return true;
}

  setParameterEnabled(
    schoolId: string,
    parameter: 'CO2' | 'PM25' | 'VOC' | 'Temperature' | 'Humidity',
    enabled: boolean
  ) {
    if (!this.paramsEnabled[schoolId]) {
      this.paramsEnabled[schoolId] = { CO2: true, PM25: true, VOC: true, Temperature: true, Humidity: true };
    }
    this.paramsEnabled[schoolId][parameter] = enabled;
    this.saveToStorage();
    this.notify();
  }

  checkThresholds(schoolId: string, parameter: string, value: number): Alert | null {
    // update latest readings (normalized key)
    const normalizedKey = (parameter === 'PM2.5' ? 'PM25' : parameter) as 'CO2' | 'PM25' | 'VOC' | 'Temperature' | 'Humidity';
    if (!this.latestReadings[schoolId]) this.latestReadings[schoolId] = {};
    this.latestReadings[schoolId][normalizedKey] = value;

    // respect enable flags
    if (!this.isParameterEnabled(schoolId, normalizedKey)) return null;

    const thresholds = this.globalThresholds || this.schoolThresholds[schoolId];
    if (!thresholds) return null;

    const threshold = thresholds[normalizedKey as keyof AlertThresholds] as { warning: number; critical: number } | undefined;
    if (!threshold) return null;

    // Use range-based classification for severity
    let severity: 'high' | 'medium' | 'low' | null = null;
    let thresholdValue = 0;

    // classify using range thresholds
    try {
      const status = classify(normalizedKey as any, value as number);
      if (status === 'danger') {
        severity = 'high';
        thresholdValue = threshold.critical;
      } else if (status === 'warning') {
        severity = 'medium';
        thresholdValue = threshold.warning;
      }
    } catch {
      // fallback to simple numeric thresholds
      if (value >= threshold.critical) {
        severity = 'high';
        thresholdValue = threshold.critical;
      } else if (value >= threshold.warning) {
        severity = 'medium';
        thresholdValue = threshold.warning;
      }
    }

    if (!severity) return null;

    // Check if similar alert already exists and is not dismissed
    const schoolNames: { [key: string]: string } = {
      'liceo-norte': 'Liceo Secundario Norte',
      'centro-sur': 'Centro Educativo Sur',
      'escuela-central': 'Escuela Primaria Central',
      'instituto-este': 'Instituto Técnico Este',
    };
    const displayName = schoolNames[schoolId] || schoolId;

    const existingAlert = this.alerts.find(
      (alert) =>
        alert.school === displayName &&
        alert.parameter === (parameter as Alert['parameter']) &&
        !alert.dismissed &&
        Date.now() - new Date(alert.timestamp).getTime() < 30 * 60 * 1000 // 30 minutes
    );

    if (existingAlert) return null;

    return {
      id: Date.now().toString(),
      type: `${parameter} ${severity === 'high' ? 'Alto' : 'Elevado'}`,
      school: displayName,
      location: `Aula ${Math.floor(Math.random() * 3) + 1}-${String.fromCharCode(65 + Math.floor(Math.random() * 3))}`,
      value: `${value} ${parameter === 'CO2' ? 'ppm' : parameter === 'PM2.5' ? 'µg/m³' : parameter === 'VOC' ? 'ppb' : parameter === 'Temperature' ? '°C' : '%'}`,
      time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      severity,
      dismissed: false,
      timestamp: new Date(),
      parameter: parameter as Alert['parameter'],
      threshold: thresholdValue,
      currentValue: value,
    };
  }

  recalculateFromLatest() {
    const schools = Object.keys(this.latestReadings);
    schools.forEach((schoolId) => {
      const readings = this.latestReadings[schoolId];
      if (!readings) return;
      (['CO2', 'PM25', 'VOC', 'Temperature', 'Humidity'] as const).forEach((param) => {
        const val = readings[param];
        if (typeof val === 'number') {
          const uiParam = param === 'PM25' ? 'PM2.5' : param;
          const a = this.checkThresholds(schoolId, uiParam, val);
          if (a) {
            this.addAlert({
              type: a.type,
              school: a.school,
              location: a.location,
              value: a.value,
              time: a.time,
              severity: a.severity,
              parameter: a.parameter,
              threshold: a.threshold,
              currentValue: a.currentValue,
            });
          }
        }
      });
    });
  }

updateSchoolThresholds(_schoolId: string, thresholds: AlertThresholds) {
  // Redirect to global thresholds to apply to all schools
  this.globalThresholds = { ...thresholds };
  this.saveToStorage();
  this.notify();
}

getSchoolThresholds(_schoolId: string): AlertThresholds | null {
  return this.globalThresholds;
}

getAllSchoolThresholds(): SchoolThresholds {
  return this.schoolThresholds;
}

getGlobalThresholds(): AlertThresholds | null {
  return this.globalThresholds;
}

setGlobalThresholds(thresholds: AlertThresholds) {
  this.globalThresholds = { ...thresholds };
  this.saveToStorage();
  this.notify();
}

getLatestAggregate() {
  // Returns the max value across schools for each parameter and the school id where it occurred
  const result: Record<'CO2'|'PM25'|'VOC'|'Temperature'|'Humidity', { value: number; schoolId: string | null }> = {
    CO2: { value: -Infinity, schoolId: null },
    PM25: { value: -Infinity, schoolId: null },
    VOC: { value: -Infinity, schoolId: null },
    Temperature: { value: -Infinity, schoolId: null },
    Humidity: { value: -Infinity, schoolId: null },
  };
  const schools = Object.keys(this.latestReadings);
  schools.forEach((id) => {
    const r = this.latestReadings[id];
    if (!r) return;
    (['CO2','PM25','VOC','Temperature','Humidity'] as const).forEach((k) => {
      const v = r[k];
      if (typeof v === 'number' && v > result[k].value) {
        result[k] = { value: v, schoolId: id };
      }
    });
  });
  return result;
}
}
export const alertStore = new AlertStore();
export type { Alert, AlertThresholds, SchoolThresholds };