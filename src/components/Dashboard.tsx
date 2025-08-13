
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AirQualityChart } from './AirQualityChart';
import { SchoolCard } from './SchoolCard';
import { AlertsList } from './AlertsList';
import { MetricCard } from './MetricCard';
import { QuickStats } from './QuickStats';
import { 
  Thermometer, 
  Droplets, 
  Wind, 
  Activity,
  TrendingUp,
  TrendingDown,
  AlertTriangle
} from 'lucide-react';

import { alertStore } from '@/store/alertStore';
import { historyStore } from '@/store/historyStore';

export const Dashboard = ({ onNavigate }: { onNavigate?: (tab: string) => void }) => {
  const [selectedSchool, setSelectedSchool] = useState<string>('all');

  type SchoolData = {
    id: string;
    key: string; // alertStore school key
    name: string;
    co2: number;
    pm25: number;
    voc: number;
    temperature: number;
    humidity: number;
    sensors: number;
    alerts: number;
    lastUpdate: Date;
  };

  const [schoolsData, setSchoolsData] = useState<SchoolData[]>(() => {
    const base: SchoolData[] = [
      { id: 'school1', key: 'escuela-central', name: 'Escuela Primaria Central', co2: 380, pm25: 12, voc: 0.7, temperature: 24, humidity: 55, sensors: 8, alerts: 0, lastUpdate: new Date() },
      { id: 'school2', key: 'liceo-norte', name: 'Liceo Secundario Norte', co2: 850, pm25: 28, voc: 1.3, temperature: 25, humidity: 50, sensors: 12, alerts: 2, lastUpdate: new Date() },
      { id: 'school3', key: 'centro-sur', name: 'Centro Educativo Sur', co2: 1050, pm25: 38, voc: 1.8, temperature: 26, humidity: 48, sensors: 10, alerts: 4, lastUpdate: new Date() },
      { id: 'school4', key: 'instituto-este', name: 'Instituto Técnico Este', co2: 620, pm25: 22, voc: 1.1, temperature: 24.5, humidity: 52, sensors: 9, alerts: 1, lastUpdate: new Date() },
    ];
    const custom = JSON.parse(localStorage.getItem('custom-schools') || '[]');
    const mapped: SchoolData[] = (Array.isArray(custom) ? custom : []).map((c: any) => ({
      id: `custom-${c.id}`,
      key: c.key || `custom-${c.id}`,
      name: c.name,
      co2: c.baseline?.co2 ?? 600,
      pm25: c.baseline?.pm25 ?? 20,
      voc: c.baseline?.voc ?? 1.1,
      temperature: c.baseline?.temperature ?? 24,
      humidity: c.baseline?.humidity ?? 50,
      sensors: c.sensors ?? 8,
      alerts: 0,
      lastUpdate: new Date(),
    }));
    return [...base, ...mapped];
  });

  // Hydrate latest snapshot and seed history on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem('schools-latest');
      if (raw) {
        const map = JSON.parse(raw) as Record<string, Partial<SchoolData & { lastUpdate: string }>>;
        setSchoolsData(prev => prev.map(s => {
          const latest = (map as any)[s.id] as any;
          if (!latest) return s;
          return { ...s, ...latest, lastUpdate: latest.lastUpdate ? new Date(latest.lastUpdate as any) : new Date() };
        }));
      }
    } catch {}
    // seed history for all current schools
    try {
      setSchoolsData(prev => { prev.forEach(s => historyStore.initIfMissing(s.id, { co2: s.co2, pm25: s.pm25, voc: s.voc, temperature: s.temperature, humidity: s.humidity })); return prev; });
    } catch {}
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setSchoolsData(prev => {
        const updated = prev.map(s => {
          const next = {
            ...s,
            co2: Math.max(300, s.co2 + (Math.random() - 0.5) * 20),
            pm25: Math.max(5, s.pm25 + (Math.random() - 0.5) * 2),
            voc: Math.max(0, s.voc + (Math.random() - 0.5) * 0.1),
            temperature: s.temperature + (Math.random() - 0.5) * 0.5,
            humidity: Math.max(0, Math.min(100, s.humidity + (Math.random() - 0.5) * 2)),
            lastUpdate: new Date(),
          };
          const schoolKey = s.key;
          // Generate alerts based on thresholds
          const a1 = alertStore.checkThresholds(schoolKey, 'CO2', Math.round(next.co2));
          if (a1) {
            alertStore.addAlert({
              type: a1.type,
              school: a1.school,
              location: a1.location,
              value: a1.value,
              time: a1.time,
              severity: a1.severity,
              parameter: a1.parameter,
              threshold: a1.threshold,
              currentValue: a1.currentValue
            });
          }
const a2 = alertStore.checkThresholds(schoolKey, 'PM2.5', Math.round(next.pm25));
if (a2) {
  alertStore.addAlert({
    type: a2.type,
    school: a2.school,
    location: a2.location,
    value: a2.value,
    time: a2.time,
    severity: a2.severity,
    parameter: a2.parameter,
    threshold: a2.threshold,
    currentValue: a2.currentValue
  });
}
// VOC (scale to ppb approximation)
const a3 = alertStore.checkThresholds(schoolKey, 'VOC', Math.round(next.voc * 1000));
if (a3) {
  alertStore.addAlert({
    type: a3.type,
    school: a3.school,
    location: a3.location,
    value: a3.value,
    time: a3.time,
    severity: a3.severity,
    parameter: a3.parameter,
    threshold: a3.threshold,
    currentValue: a3.currentValue
  });
}
// Temperature
const a4 = alertStore.checkThresholds(schoolKey, 'Temperature', Math.round(next.temperature * 10) / 10);
if (a4) {
  alertStore.addAlert({
    type: a4.type,
    school: a4.school,
    location: a4.location,
    value: a4.value,
    time: a4.time,
    severity: a4.severity,
    parameter: a4.parameter,
    threshold: a4.threshold,
    currentValue: a4.currentValue
  });
}
// Humidity
const a5 = alertStore.checkThresholds(schoolKey, 'Humidity', Math.round(next.humidity));
if (a5) {
  alertStore.addAlert({
    type: a5.type,
    school: a5.school,
    location: a5.location,
    value: a5.value,
    time: a5.time,
    severity: a5.severity,
    parameter: a5.parameter,
    threshold: a5.threshold,
    currentValue: a5.currentValue
  });
}
historyStore.addSample(s.id, { ts: Date.now(), co2: next.co2, pm25: next.pm25, voc: next.voc, temperature: next.temperature, humidity: next.humidity });
return next;
        });

// Update alert counters per school
const active = alertStore.getActiveAlerts();
const withCounts = updated.map(s => ({
  ...s,
  alerts: active.filter(a => a.school === s.name).length
}));

// Persist latest snapshot
try {
  const snapshot = Object.fromEntries(updated.map(u => [u.id, { co2: u.co2, pm25: u.pm25, voc: u.voc, temperature: u.temperature, humidity: u.humidity, lastUpdate: u.lastUpdate }]));
  localStorage.setItem('schools-latest', JSON.stringify(snapshot));
} catch {}

return withCounts;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const selectedData = (() => {
    if (selectedSchool === 'all') {
      const total = schoolsData.length || 1;
      const sum = schoolsData.reduce((acc, s) => ({
        co2: acc.co2 + s.co2,
        pm25: acc.pm25 + s.pm25,
        voc: acc.voc + s.voc,
        temperature: acc.temperature + s.temperature,
        humidity: acc.humidity + s.humidity,
      }), { co2: 0, pm25: 0, voc: 0, temperature: 0, humidity: 0 });
      return {
        co2: sum.co2 / total,
        pm25: sum.pm25 / total,
        voc: sum.voc / total,
        temperature: sum.temperature / total,
        humidity: sum.humidity / total,
        lastUpdate: new Date(),
      };
    }
    const found = schoolsData.find(s => s.id === selectedSchool);
    return {
      co2: found?.co2 ?? 420,
      pm25: found?.pm25 ?? 15,
      voc: found?.voc ?? 0.8,
      temperature: found?.temperature ?? 24,
      humidity: found?.humidity ?? 55,
      lastUpdate: found?.lastUpdate ?? new Date(),
    };
  })();


  const getSelectionThresholds = () => {
    const t = alertStore.getGlobalThresholds() || { CO2: { warning: 800, critical: 1000 }, PM25: { warning: 25, critical: 35 }, VOC: { warning: 300, critical: 500 }, Temperature: { warning: 28, critical: 32 }, Humidity: { warning: 70, critical: 85 } } as any;
    return t;
  };

  const getAirQualityStatus = (co2: number, pm25: number) => {
    try {
      const { classify } = require('@/store/thresholds');
      const s1 = classify('CO2', Math.round(co2));
      const s2 = classify('PM25', Math.round(pm25));
      const anyDanger = s1 === 'danger' || s2 === 'danger';
      const anyWarning = s1 === 'warning' || s2 === 'warning';
      if (anyDanger) return {
        label: 'Mala',
        color: 'bg-[hsl(var(--status-danger))]',
        textColor: 'text-[hsl(var(--status-danger))]',
        bgClass: 'bg-red-50'
      };
      if (anyWarning) return {
        label: 'Regular',
        color: 'bg-[hsl(var(--status-warning))]',
        textColor: 'text-[hsl(var(--status-warning))]',
        bgClass: 'bg-yellow-50'
      };
      return {
        label: 'Buena',
        color: 'bg-[hsl(var(--status-success))]',
        textColor: 'text-[hsl(var(--status-success))]',
        bgClass: 'bg-green-50'
      };
    } catch {
      const th = getSelectionThresholds();
      if (co2 >= th.CO2.critical || pm25 >= th.PM25.critical) return {
        label: 'Mala',
        color: 'bg-[hsl(var(--status-danger))]',
        textColor: 'text-[hsl(var(--status-danger))]',
        bgClass: 'bg-red-50'
      };
      if (co2 >= th.CO2.warning || pm25 >= th.PM25.warning) return {
        label: 'Regular',
        color: 'bg-[hsl(var(--status-warning))]',
        textColor: 'text-[hsl(var(--status-warning))]',
        bgClass: 'bg-yellow-50'
      };
      return {
        label: 'Buena',
        color: 'bg-[hsl(var(--status-success))]',
        textColor: 'text-[hsl(var(--status-success))]',
        bgClass: 'bg-green-50'
      };
    }
  };

const airQuality = getAirQualityStatus(selectedData.co2, selectedData.pm25);

const metrics: Array<{
  title: string;
  value: string;
  icon: typeof Wind;
  trend: 'up' | 'down' | 'stable';
  status: 'good' | 'warning' | 'danger';
}> = [
  {
    title: 'CO₂',
    value: `${Math.round(selectedData.co2)} ppm`,
    icon: Wind,
    trend: (selectedData.co2 > getSelectionThresholds().CO2.warning ? 'up' : 'down') as 'up' | 'down',
    status: (() => {
      try {
        const { classify } = require('@/store/thresholds');
        const s = classify('CO2', Math.round(selectedData.co2));
        return s === 'danger' ? 'danger' : s === 'warning' ? 'warning' : 'good';
      } catch { return (selectedData.co2 >= getSelectionThresholds().CO2.critical ? 'danger' : selectedData.co2 >= getSelectionThresholds().CO2.warning ? 'warning' : 'good') as 'good' | 'warning' | 'danger'; }
    })() as 'good' | 'warning' | 'danger'
  },
  {
    title: 'PM2.5',
    value: `${selectedData.pm25.toFixed(1)} µg/m³`,
    icon: Activity,
    trend: (selectedData.pm25 > getSelectionThresholds().PM25.warning ? 'up' : 'down') as 'up' | 'down',
    status: (() => {
      try {
        const { classify } = require('@/store/thresholds');
        const s = classify('PM25', Math.round(selectedData.pm25));
        return s === 'danger' ? 'danger' : s === 'warning' ? 'warning' : 'good';
      } catch { return (selectedData.pm25 >= getSelectionThresholds().PM25.critical ? 'danger' : selectedData.pm25 >= getSelectionThresholds().PM25.warning ? 'warning' : 'good') as 'good' | 'warning' | 'danger'; }
    })() as 'good' | 'warning' | 'danger'
  },
  {
    title: 'COV',
    value: `${selectedData.voc.toFixed(2)} mg/m³`,
    icon: AlertTriangle,
    trend: (selectedData.voc > 1.2 ? 'up' : 'down') as 'up' | 'down',
    status: (selectedData.voc > 1.5 ? 'danger' : selectedData.voc > 1.0 ? 'warning' : 'good') as 'good' | 'warning' | 'danger'
  },
  {
    title: 'Temperatura',
    value: `${selectedData.temperature.toFixed(1)}°C`,
    icon: Thermometer,
    trend: 'stable' as const,
    status: 'good' as const
  },
  {
    title: 'Humedad',
    value: `${selectedData.humidity.toFixed(0)}%`,
    icon: Droplets,
    trend: 'stable' as const,
    status: 'good' as const
  }
];

  return (
    <div className="space-y-6">
      {/* Header con filtros */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Monitoreo de Escuelas</h2>
          <p className="text-gray-600">Monitoreo en tiempo real de la calidad del aire</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <Select value={selectedSchool} onValueChange={(v) => setSelectedSchool(v as any)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Seleccionar escuela" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las escuelas</SelectItem>
              {schoolsData.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Card className={`p-4 ${airQuality.bgClass} border-l-4 border-l-[hsl(var(--${airQuality.label === 'Mala' ? 'status-danger' : airQuality.label === 'Regular' ? 'status-warning' : 'status-success'}))]`}>
            <div className="flex items-center space-x-3">
              <div className={`w-4 h-4 rounded-full ${airQuality.color} shadow-lg animate-pulse`}></div>
              <div className="flex flex-col">
                <span className="text-xs font-medium text-muted-foreground">Calidad del aire</span>
                <span className={`text-sm font-bold ${airQuality.textColor}`}>{airQuality.label}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Estadísticas rápidas */}
      <div className="grid grid-cols-1 gap-4">
        <QuickStats 
          totalSchools={schoolsData.length}
          activeAlerts={schoolsData.reduce((sum, s) => sum + s.alerts, 0)}
          averageAirQuality={airQuality.label === 'Mala' ? 'danger' : airQuality.label === 'Regular' ? 'warning' : 'good'}
          lastUpdate={selectedData.lastUpdate}
        />
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {metrics.map((metric, index) => (
          <MetricCard
            key={index}
            title={metric.title}
            value={metric.value}
            icon={metric.icon}
            trend={metric.trend}
            status={metric.status}
            lastUpdate={selectedData.lastUpdate}
          />
        ))}
      </div>

      {/* Gráficos y datos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2">
          <AirQualityChart selectedSchool={selectedSchool} allSchoolIds={schoolsData.map((s) => s.id)} currentData={selectedData} />
        </div>
        <div className="h-full">
          <AlertsList values={{
            co2: selectedData.co2,
            pm25: selectedData.pm25,
            voc: selectedData.voc,
            temperature: selectedData.temperature,
            humidity: selectedData.humidity,
          }} />
        </div>
      </div>

      {/* Lista de escuelas */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Estado de las Escuelas</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {schoolsData.map((s) => {
              try {
                const { classify } = require('@/store/thresholds');
                const sCO2 = classify('CO2', Math.round(s.co2));
                const sPM = classify('PM25', Math.round(s.pm25));
                const status = (sCO2 === 'danger' || sPM === 'danger') ? 'danger' : (sCO2 === 'warning' || sPM === 'warning') ? 'warning' : 'good';
                return (
                  <SchoolCard
                    key={s.id}
                    name={s.name}
                    status={status as 'good' | 'warning' | 'danger'}
                    co2={Math.round(s.co2)}
                    pm25={Math.round(s.pm25)}
                    sensors={s.sensors}
                    alerts={s.alerts}
                  />
                );
              } catch {
                const th = alertStore.getGlobalThresholds() || { CO2: { warning: 800, critical: 1000 }, PM25: { warning: 25, critical: 35 } } as any;
                const status = s.co2 >= th.CO2.critical || s.pm25 >= th.PM25.critical ? 'danger' : s.co2 >= th.CO2.warning || s.pm25 >= th.PM25.warning ? 'warning' : 'good';
                return (
                  <SchoolCard
                    key={s.id}
                    name={s.name}
                    status={status as 'good' | 'warning' | 'danger'}
                    co2={Math.round(s.co2)}
                    pm25={Math.round(s.pm25)}
                    sensors={s.sensors}
                    alerts={s.alerts}
                  />
                );
              }
            })}
        </div>
      </div>
    </div>
  );
};
