
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wind, Activity, AlertTriangle, Thermometer, Droplets } from 'lucide-react';
import { alertStore } from '@/store/alertStore';

export const AlertsList = ({ values }: { values?: { co2: number; pm25: number; voc: number; temperature: number; humidity: number } }) => {
  const [agg, setAgg] = useState(alertStore.getLatestAggregate());

  useEffect(() => {
    const update = () => setAgg(alertStore.getLatestAggregate());
    const unsub = alertStore.subscribe(update);
    return unsub;
  }, []);

  type Param = 'CO2' | 'PM25' | 'VOC' | 'Temperature' | 'Humidity';
  const fallback = { CO2: { warning: 800, critical: 1000 }, PM25: { warning: 25, critical: 35 }, VOC: { warning: 300, critical: 500 }, Temperature: { warning: 28, critical: 32 }, Humidity: { warning: 70, critical: 85 } };
  const thresholds = alertStore.getGlobalThresholds() || fallback;

  const rows: Array<{ key: Param; label: string; unit: string; Icon: any }> = [
    { key: 'CO2', label: 'CO₂', unit: 'ppm', Icon: Wind },
    { key: 'PM25', label: 'PM2.5', unit: 'µg/m³', Icon: Activity },
    { key: 'VOC', label: 'COV', unit: 'ppb', Icon: AlertTriangle },
    { key: 'Temperature', label: 'Temperatura', unit: '°C', Icon: Thermometer },
    { key: 'Humidity', label: 'Humedad', unit: '%', Icon: Droplets },
  ];

  const getStatus = (key: Param, value: number) => {
    try {
      const { classify } = require('@/store/thresholds');
      return classify(key, value) as 'good' | 'warning' | 'danger';
    } catch {
      const t = thresholds[key as keyof typeof thresholds] as any;
      if (!t) return 'good';
      if (value >= t.critical) return 'danger';
      if (value >= t.warning) return 'warning';
      return 'good';
    }
  };

  const getClasses = (key: Param, value: number) => {
    const s = getStatus(key, value);
    if (s === 'danger') return 'bg-red-50 text-red-800 border-red-200';
    if (s === 'warning') return 'bg-yellow-50 text-yellow-800 border-yellow-200';
    return 'bg-green-50 text-green-800 border-green-200';
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle>Alertas Activas</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-rows-5 gap-4 flex-1">
        {rows.map(({ key, label, unit, Icon }) => {
          let value: number;
          if (values) {
            const v = values as any;
            if (key === 'CO2') value = Math.round(v.co2);
            else if (key === 'PM25') value = Math.round(v.pm25);
            else if (key === 'VOC') value = Math.round(v.voc * 1000); // convert mg/m³ -> ppb approx
            else if (key === 'Temperature') value = Math.round(v.temperature * 10) / 10;
            else value = Math.round(v.humidity);
          } else {
            const item = agg[key];
            value = typeof item?.value === 'number' ? item.value : 0;
          }
            return (
              <div key={key} className={`h-full p-4 sm:p-5 rounded-lg border flex items-center justify-between ${getClasses(key, value)}`}>
                <div className="flex items-center space-x-3">
                  <Icon className="h-6 w-6" />
                  <span className="font-medium text-base">{label}</span>
                </div>
                <div className="text-base font-semibold">
                  {(() => {
                    const s = getStatus(key, value);
                    return s === 'danger' ? 'Crítico' : s === 'warning' ? 'Advertencia' : 'Normal';
                  })()}
                </div>
              </div>
            );
        })}
      </CardContent>
    </Card>
  );
};
