import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useState, useEffect } from 'react';

interface AirQualityChartProps {
  selectedSchool: string;
  allSchoolIds: string[];
  currentData: {
    co2: number;
    pm25: number;
    voc: number;
    temperature: number;
    humidity: number;
  };
}

export const AirQualityChart = ({ selectedSchool, allSchoolIds, currentData }: AirQualityChartProps) => {
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [data, setData] = useState<Array<{ time: string; co2: number; pm25: number; voc: number; temperature: number; humidity: number }>>([]);

  const generateHistoricalPattern = (current: any, range: string) => {
    const now = Date.now();
    const data: Array<{ time: string; co2: number; pm25: number; voc: number; temperature: number; humidity: number }> = [];
    
    let points: number;
    let interval: number;
    let timeFormat: (date: Date) => string;
    
    if (range === '24h') {
      points = 24;
      interval = 60 * 60 * 1000; // 1 hour
      timeFormat = (d) => d.toTimeString().slice(0, 5);
    } else if (range === '7d') {
      points = 7;
      interval = 24 * 60 * 60 * 1000; // 1 day
      timeFormat = (d) => d.toLocaleDateString('es-ES', { weekday: 'short' });
    } else {
      points = 30;
      interval = 24 * 60 * 60 * 1000; // 1 day
      timeFormat = (d) => d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
    }

    // Generate historical pattern leading to current values
    for (let i = points - 1; i >= 0; i--) {
      const timestamp = now - i * interval;
      const date = new Date(timestamp);
      const hour = date.getHours();
      const dayOfWeek = date.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      
      let co2, pm25, voc, temperature, humidity;
      
      if (i === 0) {
        // Last point should be exactly current values
        co2 = current.co2;
        pm25 = current.pm25;
        voc = current.voc;
        temperature = current.temperature;
        humidity = current.humidity;
      } else {
        // Generate historical values that trend toward current
        const progression = (points - 1 - i) / (points - 1); // 0 to 1
        const stability = range === '30d' ? 0.95 : range === '7d' ? 0.85 : 0.7;
        
        let co2Factor = 1;
        let pm25Factor = 1;
        let vocFactor = 1;
        let tempFactor = 1;
        let humidityFactor = 1;
        
        if (range === '24h') {
          // Hourly patterns
          if (hour >= 6 && hour <= 8) {
            co2Factor = 0.85 + (hour - 6) * 0.05;
            pm25Factor = 0.9 + (hour - 6) * 0.02;
            vocFactor = 0.85 + (hour - 6) * 0.08;
            tempFactor = 0.96 + (hour - 6) * 0.02;
            humidityFactor = 1.05 - (hour - 6) * 0.015;
          } else if (hour >= 9 && hour <= 11) {
            co2Factor = 1.1 + Math.sin((hour - 9) * Math.PI / 4) * 0.08;
            pm25Factor = 1.02 + Math.random() * 0.06;
            vocFactor = 1.15 + Math.sin((hour - 9) * Math.PI / 3) * 0.1;
            tempFactor = 1.01 + Math.sin((hour - 9) * Math.PI / 4) * 0.02;
            humidityFactor = 0.98 - Math.sin((hour - 9) * Math.PI / 4) * 0.015;
          } else if (hour >= 12 && hour <= 13) {
            co2Factor = 0.95;
            pm25Factor = 0.98;
            vocFactor = 1.08 + Math.random() * 0.05;
            tempFactor = 1.01;
            humidityFactor = 1.02;
          } else if (hour >= 14 && hour <= 16) {
            co2Factor = 1.15 + Math.sin((hour - 14) * Math.PI / 3) * 0.06;
            pm25Factor = 1.05 + Math.random() * 0.05;
            vocFactor = 1.1 + Math.sin((hour - 14) * Math.PI / 2) * 0.08;
            tempFactor = 1.02 + Math.sin((hour - 14) * Math.PI / 3) * 0.015;
            humidityFactor = 0.97 - Math.sin((hour - 14) * Math.PI / 3) * 0.02;
          } else if (hour >= 17 && hour <= 19) {
            co2Factor = 1.05 - (hour - 17) * 0.1;
            pm25Factor = 1.0 - (hour - 17) * 0.03;
            vocFactor = 1.03 - (hour - 17) * 0.05;
            tempFactor = 1.005 - (hour - 17) * 0.01;
            humidityFactor = 0.99 + (hour - 17) * 0.008;
          } else {
            co2Factor = 0.85 + Math.random() * 0.1;
            pm25Factor = 0.9 + Math.random() * 0.08;
            vocFactor = 0.95 + Math.random() * 0.1;
            tempFactor = 0.98 + Math.random() * 0.03;
            humidityFactor = 1.01 + Math.random() * 0.02;
          }
        } else {
          // Daily/weekly patterns - more stable
          if (isWeekend) {
            co2Factor = stability + (1 - stability) * (0.75 + Math.random() * 0.15);
            pm25Factor = stability + (1 - stability) * (0.85 + Math.random() * 0.1);
            vocFactor = stability + (1 - stability) * (0.9 + Math.random() * 0.1);
            tempFactor = stability + (1 - stability) * (0.99 + Math.random() * 0.02);
            humidityFactor = stability + (1 - stability) * (1.005 + Math.random() * 0.015);
          } else {
            co2Factor = stability + (1 - stability) * (0.9 + Math.random() * 0.15);
            pm25Factor = stability + (1 - stability) * (0.95 + Math.random() * 0.08);
            vocFactor = stability + (1 - stability) * (0.95 + Math.random() * 0.1);
            tempFactor = stability + (1 - stability) * (0.995 + Math.random() * 0.015);
            humidityFactor = stability + (1 - stability) * (1.0 + Math.random() * 0.01);
          }
        }
        
        // Trend toward current values
        const targetCo2 = current.co2 * co2Factor;
        const targetPm25 = current.pm25 * pm25Factor;
        const targetVoc = current.voc * vocFactor;
        const targetTemp = current.temperature * tempFactor;
        const targetHumidity = current.humidity * humidityFactor;
        
        // Smooth interpolation toward current
        co2 = targetCo2 + (current.co2 - targetCo2) * progression * 0.3;
        pm25 = targetPm25 + (current.pm25 - targetPm25) * progression * 0.3;
        voc = targetVoc + (current.voc - targetVoc) * progression * 0.3;
        temperature = targetTemp + (current.temperature - targetTemp) * progression * 0.2;
        humidity = targetHumidity + (current.humidity - targetHumidity) * progression * 0.2;
        
        // Add noise based on range
        const noiseFactor = range === '24h' ? 1 : range === '7d' ? 0.3 : 0.15;
        co2 += (Math.random() - 0.5) * 20 * noiseFactor;
        pm25 += (Math.random() - 0.5) * 4 * noiseFactor;
        voc += (Math.random() - 0.5) * 0.2 * noiseFactor;
        temperature += (Math.random() - 0.5) * 1 * noiseFactor;
        humidity += (Math.random() - 0.5) * 5 * noiseFactor;
      }
      
      // Bounds checking
      co2 = Math.max(300, co2);
      pm25 = Math.max(1, pm25);
      voc = Math.max(0.1, voc);
      humidity = Math.max(20, Math.min(80, humidity));
      
      data.push({
        time: timeFormat(date),
        co2: Math.round(co2),
        pm25: Math.round(pm25 * 10) / 10,
        voc: Math.round(voc * 100) / 100,
        temperature: Math.round(temperature * 10) / 10,
        humidity: Math.round(humidity)
      });
    }
    
    return data;
  };

  const generateData = (range: '24h' | '7d' | '30d') => {
    return generateHistoricalPattern(currentData, range);
  };

  // Initialize and update when timeRange, selectedSchool or currentData changes
  useEffect(() => {
    setData(generateData(timeRange));
  }, [timeRange, selectedSchool, currentData]);

  useEffect(() => {
    const id = setInterval(() => {
      setData(generateData(timeRange));
    }, 10000); // Update every 10 seconds for more stable view
    return () => clearInterval(id);
  }, [timeRange, selectedSchool, currentData]);

  const nameMap: Record<string, string> = { co2: 'CO₂', pm25: 'PM2.5', voc: 'COV', temperature: 'Temp', humidity: 'Hum' };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Tendencias de Calidad del Aire</CardTitle>
          <Select value={timeRange} onValueChange={(v) => setTimeRange(v as typeof timeRange)}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">24 horas</SelectItem>
              <SelectItem value="7d">7 días</SelectItem>
              <SelectItem value="30d">30 días</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis yAxisId="left" domain={['dataMin - 50', 'dataMax + 50']} />
              <YAxis yAxisId="right" orientation="right" domain={['dataMin - 5', 'dataMax + 10']} />
              <Tooltip
                formatter={(value: number, name) => {
                  const key = String(name);
                  const unit = key === 'co2' ? ' ppm' : key === 'pm25' ? ' µg/m³' : key === 'voc' ? ' mg/m³' : key === 'temperature' ? '°C' : '%';
                  const displayName = nameMap[key] ?? key;
                  return [value + unit, displayName];
                }}
                labelFormatter={(label) => `Tiempo: ${label}`}
              />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="co2" stroke="#8884d8" strokeWidth={2} dot={false} name="CO₂" />
              <Line yAxisId="right" type="monotone" dataKey="pm25" stroke="#82ca9d" strokeWidth={2} dot={false} name="PM2.5" />
              <Line yAxisId="right" type="monotone" dataKey="voc" stroke="#ffc658" strokeWidth={2} dot={false} name="COV" />
              <Line yAxisId="right" type="monotone" dataKey="temperature" stroke="#ff7c7c" strokeWidth={2} dot={false} name="Temp" />
              <Line yAxisId="right" type="monotone" dataKey="humidity" stroke="#8dd1e1" strokeWidth={2} dot={false} name="Hum" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Quick stats */}
        <div className="mt-4 grid grid-cols-5 gap-4">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600">CO₂ Promedio</p>
            <p className="text-xl font-bold text-blue-600">{Math.round(data.reduce((a, b) => a + b.co2, 0) / (data.length || 1))} ppm</p>
            <p className="text-xs text-gray-500">{timeRange === '24h' ? 'Últimas 24h' : timeRange === '7d' ? 'Últimos 7 días' : 'Últimos 30 días'}</p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <p className="text-sm text-gray-600">PM2.5 Promedio</p>
            <p className="text-xl font-bold text-green-600">{Math.round(data.reduce((a, b) => a + b.pm25, 0) / (data.length || 1))} µg/m³</p>
            <p className="text-xs text-gray-500">{timeRange === '24h' ? 'Últimas 24h' : timeRange === '7d' ? 'Últimos 7 días' : 'Últimos 30 días'}</p>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <p className="text-sm text-gray-600">COV Promedio</p>
            <p className="text-xl font-bold text-yellow-600">{(data.reduce((a, b) => a + b.voc, 0) / (data.length || 1)).toFixed(2)} mg/m³</p>
            <p className="text-xs text-gray-500">{timeRange === '24h' ? 'Últimas 24h' : timeRange === '7d' ? 'Últimos 7 días' : 'Últimos 30 días'}</p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <p className="text-sm text-gray-600">Temperatura</p>
            <p className="text-xl font-bold text-red-600">{(data.reduce((a, b) => a + b.temperature, 0) / (data.length || 1)).toFixed(1)}°C</p>
            <p className="text-xs text-gray-500">{timeRange === '24h' ? 'Últimas 24h' : timeRange === '7d' ? 'Últimos 7 días' : 'Últimos 30 días'}</p>
          </div>
          <div className="text-center p-4 bg-cyan-50 rounded-lg">
            <p className="text-sm text-gray-600">Humedad</p>
            <p className="text-xl font-bold text-cyan-600">{Math.round(data.reduce((a, b) => a + b.humidity, 0) / (data.length || 1))}%</p>
            <p className="text-xs text-gray-500">{timeRange === '24h' ? 'Últimas 24h' : timeRange === '7d' ? 'Últimos 7 días' : 'Últimos 30 días'}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
