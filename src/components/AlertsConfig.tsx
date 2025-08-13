
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Save, Mail, Bell, MessageSquare } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { RecipientsManager, type Recipient } from './RecipientsManager';
import { alertStore, type AlertThresholds } from '@/store/alertStore';
import { getRangeThresholds, setRangeThresholds, defaultRangeThresholds, type RangeThresholds } from '@/store/thresholds';
export const AlertsConfig = () => {
  const [settings, setSettings] = useState(() => {
    const global = alertStore.getGlobalThresholds();
    const notif = JSON.parse(localStorage.getItem('alertSettings') || '{}');
    const adv = JSON.parse(localStorage.getItem('alertAdvanced') || '{}');
    const ranges = getRangeThresholds();
    return {
      co2NormalMax: ranges.CO2.normal[0].max ?? 800,
      co2WarningMax: ranges.CO2.warning[0].max ?? 1200,
      pm25NormalMax: ranges.PM25.normal[0].max ?? 15,
      pm25WarningMax: ranges.PM25.warning[0].max ?? 35,
      vocNormalMax: ranges.VOC.normal[0].max ?? 220,
      vocWarningMax: ranges.VOC.warning[0].max ?? 660,
      tempNormalMin: ranges.Temperature.normal[0].min ?? 20,
      tempNormalMax: ranges.Temperature.normal[0].max ?? 24,
      humNormalMin: ranges.Humidity.normal[0].min ?? 40,
      humNormalMax: ranges.Humidity.normal[0].max ?? 60,
      emailEnabled: notif.emailEnabled ?? true,
      pushEnabled: notif.pushEnabled ?? true,
      smsEnabled: notif.smsEnabled ?? false,
      frequency: adv.frequency ?? 'immediate',
      schedule: adv.schedule ?? 'always',
    } as any;
  });


  const [recipients, setRecipients] = useState<Recipient[]>(() => {
    const saved = localStorage.getItem('alertRecipients');
    return saved ? JSON.parse(saved) : [
      { id: 1, name: 'Director General', email: 'director@escuela.edu', role: 'Administrador', phone: '+1234567890' },
      { id: 2, name: 'Coordinador de Mantenimiento', email: 'mantenimiento@escuela.edu', role: 'Técnico', phone: '+1234567891' },
      { id: 3, name: 'Supervisor de Salud', email: 'salud@escuela.edu', role: 'Salud', phone: '+1234567892' },
    ];
  });

const handleSave = () => {
  try {
    // Persist notification prefs, advanced settings and recipients
    const { emailEnabled, pushEnabled, smsEnabled, frequency, schedule } = settings as any;
    localStorage.setItem('alertSettings', JSON.stringify({ emailEnabled, pushEnabled, smsEnabled }));
    localStorage.setItem('alertAdvanced', JSON.stringify({ frequency, schedule }));
    localStorage.setItem('alertRecipients', JSON.stringify(recipients));

    // Apply GLOBAL thresholds (legacy compatibility)
    const thresholds: AlertThresholds = {
      CO2: { warning: (settings as any).co2NormalMax, critical: (settings as any).co2WarningMax },
      PM25: { warning: (settings as any).pm25NormalMax, critical: (settings as any).pm25WarningMax },
      VOC: { warning: (settings as any).vocNormalMax, critical: (settings as any).vocWarningMax },
      Temperature: { warning: (settings as any).tempNormalMax, critical: (settings as any).tempNormalMax + 3 },
      Humidity: { warning: (settings as any).humNormalMax, critical: (settings as any).humNormalMax + 10 },
    };
    alertStore.setGlobalThresholds(thresholds);

    // Save range thresholds (new model)
    const range: RangeThresholds = {
      CO2: {
        mode: 'upper-only',
        normal: [{ min: 0, max: (settings as any).co2NormalMax }],
        warning: [{ min: (settings as any).co2NormalMax, max: (settings as any).co2WarningMax }],
        danger: [{ min: (settings as any).co2WarningMax }],
      },
      PM25: {
        mode: 'upper-only',
        normal: [{ min: 0, max: (settings as any).pm25NormalMax }],
        warning: [{ min: (settings as any).pm25NormalMax, max: (settings as any).pm25WarningMax }],
        danger: [{ min: (settings as any).pm25WarningMax }],
      },
      VOC: {
        mode: 'upper-only',
        normal: [{ min: 0, max: (settings as any).vocNormalMax }],
        warning: [{ min: (settings as any).vocNormalMax, max: (settings as any).vocWarningMax }],
        danger: [{ min: (settings as any).vocWarningMax }],
      },
      Temperature: {
        mode: 'two-sided',
        normal: [{ min: (settings as any).tempNormalMin, max: (settings as any).tempNormalMax }],
        warning: [
          { min: (settings as any).tempNormalMin - 2, max: (settings as any).tempNormalMin },
          { min: (settings as any).tempNormalMax, max: (settings as any).tempNormalMax + 3 },
        ],
        danger: [
          { max: (settings as any).tempNormalMin - 2 },
          { min: (settings as any).tempNormalMax + 3 },
        ],
      },
      Humidity: {
        mode: 'two-sided',
        normal: [{ min: (settings as any).humNormalMin, max: (settings as any).humNormalMax }],
        warning: [
          { min: (settings as any).humNormalMin - 10, max: (settings as any).humNormalMin },
          { min: (settings as any).humNormalMax, max: (settings as any).humNormalMax + 10 },
        ],
        danger: [
          { max: (settings as any).humNormalMin - 10 },
          { min: (settings as any).humNormalMax + 10 },
        ],
      },
    };
    setRangeThresholds(range);

    // Re-evaluate
    alertStore.recalculateFromLatest();
    toast({ title: 'Configuración guardada', description: 'Umbrales actualizados.' });
  } catch (e) {
    toast({ title: 'Error al guardar', description: 'Revisa los valores e inténtalo de nuevo.' });
  }
};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Configuración de Alertas</h2>
        <p className="text-gray-600">Configura los umbrales y métodos de notificación</p>
      </div>

      <Tabs defaultValue="thresholds" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="thresholds">Umbrales</TabsTrigger>
          <TabsTrigger value="notifications">Notificaciones</TabsTrigger>
          <TabsTrigger value="recipients">Destinatarios</TabsTrigger>
        </TabsList>

<TabsContent value="thresholds" className="space-y-6">
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {/* CO₂ */}
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">CO₂ (ppm)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <Label>Normal (máx)</Label>
          <Input type="number" value={(settings as any).co2NormalMax} onChange={(e) => setSettings({ ...(settings as any), co2NormalMax: parseInt(e.target.value || '0') })} />
        </div>
        <div>
          <Label>Advertencia (máx)</Label>
          <Input type="number" value={(settings as any).co2WarningMax} onChange={(e) => setSettings({ ...(settings as any), co2WarningMax: parseInt(e.target.value || '0') })} />
        </div>
      </CardContent>
    </Card>

    {/* PM2.5 */}
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">PM2.5 (µg/m³)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <Label>Normal (máx)</Label>
          <Input type="number" value={(settings as any).pm25NormalMax} onChange={(e) => setSettings({ ...(settings as any), pm25NormalMax: parseInt(e.target.value || '0') })} />
        </div>
        <div>
          <Label>Advertencia (máx)</Label>
          <Input type="number" value={(settings as any).pm25WarningMax} onChange={(e) => setSettings({ ...(settings as any), pm25WarningMax: parseInt(e.target.value || '0') })} />
        </div>
      </CardContent>
    </Card>

    {/* COV */}
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">COV (ppb)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <Label>Normal (máx)</Label>
          <Input type="number" value={(settings as any).vocNormalMax} onChange={(e) => setSettings({ ...(settings as any), vocNormalMax: parseInt(e.target.value || '0') })} />
        </div>
        <div>
          <Label>Advertencia (máx)</Label>
          <Input type="number" value={(settings as any).vocWarningMax} onChange={(e) => setSettings({ ...(settings as any), vocWarningMax: parseInt(e.target.value || '0') })} />
        </div>
      </CardContent>
    </Card>

    {/* Temperatura */}
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Temperatura (°C)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Normal (mín)</Label>
            <Input type="number" step="0.1" value={(settings as any).tempNormalMin} onChange={(e) => setSettings({ ...(settings as any), tempNormalMin: parseFloat(e.target.value || '0') })} />
          </div>
          <div>
            <Label>Normal (máx)</Label>
            <Input type="number" step="0.1" value={(settings as any).tempNormalMax} onChange={(e) => setSettings({ ...(settings as any), tempNormalMax: parseFloat(e.target.value || '0') })} />
          </div>
        </div>
      </CardContent>
    </Card>

    {/* Humedad */}
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Humedad (%)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Normal (mín)</Label>
            <Input type="number" value={(settings as any).humNormalMin} onChange={(e) => setSettings({ ...(settings as any), humNormalMin: parseInt(e.target.value || '0') })} />
          </div>
          <div>
            <Label>Normal (máx)</Label>
            <Input type="number" value={(settings as any).humNormalMax} onChange={(e) => setSettings({ ...(settings as any), humNormalMax: parseInt(e.target.value || '0') })} />
          </div>
        </div>
      </CardContent>
    </Card>
  </div>

  <Card>
    <CardHeader>
      <CardTitle>Vista Previa de Umbrales</CardTitle>
    </CardHeader>
    <CardContent className="space-y-2">
      <div className="flex items-center justify-between p-3 rounded-lg border">
        <span className="font-medium">Normal</span>
        <span className="text-sm text-muted-foreground">
          CO₂ ≤ {(settings as any).co2NormalMax}, PM2.5 ≤ {(settings as any).pm25NormalMax}, COV ≤ {(settings as any).vocNormalMax}, Temp {(settings as any).tempNormalMin}-{(settings as any).tempNormalMax}°C, Hum {(settings as any).humNormalMin}-{(settings as any).humNormalMax}%
        </span>
      </div>
      <div className="flex items-center justify-between p-3 rounded-lg border">
        <span className="font-medium">Advertencia</span>
        <span className="text-sm text-muted-foreground">
          CO₂ &gt; {(settings as any).co2NormalMax} y ≤ {(settings as any).co2WarningMax}, PM2.5 &gt; {(settings as any).pm25NormalMax} y ≤ {(settings as any).pm25WarningMax}, COV &gt; {(settings as any).vocNormalMax} y ≤ {(settings as any).vocWarningMax}, Temp cerca de los límites normales, Hum cerca de los límites normales
        </span>
      </div>
      <div className="flex items-center justify-between p-3 rounded-lg border">
        <span className="font-medium">Crítico</span>
        <span className="text-sm text-muted-foreground">
          CO₂ &gt; {(settings as any).co2WarningMax}, PM2.5 &gt; {(settings as any).pm25WarningMax}, COV &gt; {(settings as any).vocWarningMax}, Temp fuera de rangos ampliados, Hum fuera de rangos ampliados
        </span>
      </div>
    </CardContent>
  </Card>
</TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Métodos de Notificación</CardTitle>
              <p className="text-sm text-gray-600">Configura cómo deseas recibir las alertas</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="font-medium">Correo Electrónico</p>
                    <p className="text-sm text-gray-500">Recibe alertas por email</p>
                  </div>
                </div>
                <Switch
                  checked={settings.emailEnabled}
                  onCheckedChange={(checked) => setSettings({...settings, emailEnabled: checked})}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Bell className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="font-medium">Notificaciones Push</p>
                    <p className="text-sm text-gray-500">Notificaciones en tiempo real en el navegador</p>
                  </div>
                </div>
                <Switch
                  checked={settings.pushEnabled}
                  onCheckedChange={(checked) => setSettings({...settings, pushEnabled: checked})}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <MessageSquare className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="font-medium">SMS</p>
                    <p className="text-sm text-gray-500">Mensajes de texto para alertas críticas</p>
                  </div>
                </div>
                <Switch
                  checked={settings.smsEnabled}
                  onCheckedChange={(checked) => setSettings({...settings, smsEnabled: checked})}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Configuración Avanzada</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Frecuencia de Notificaciones</Label>
                <Select value={(settings as any).frequency} onValueChange={(v) => setSettings({ ...(settings as any), frequency: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="immediate">Inmediata</SelectItem>
                    <SelectItem value="5min">Cada 5 minutos</SelectItem>
                    <SelectItem value="15min">Cada 15 minutos</SelectItem>
                    <SelectItem value="30min">Cada 30 minutos</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Horario de Notificaciones</Label>
                <Select value={(settings as any).schedule} onValueChange={(v) => setSettings({ ...(settings as any), schedule: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="always">24/7</SelectItem>
                    <SelectItem value="business">Horario laboral (8AM-6PM)</SelectItem>
                    <SelectItem value="school">Horario escolar (7AM-5PM)</SelectItem>
                    <SelectItem value="custom">Personalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recipients" className="space-y-6">
          <RecipientsManager recipients={recipients} onChange={setRecipients} />
        </TabsContent>
      </Tabs>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => { setSettings({
          ...settings,
          co2NormalMax: defaultRangeThresholds.CO2.normal[0].max,
          co2WarningMax: defaultRangeThresholds.CO2.warning[0].max,
          pm25NormalMax: defaultRangeThresholds.PM25.normal[0].max,
          pm25WarningMax: defaultRangeThresholds.PM25.warning[0].max,
          vocNormalMax: defaultRangeThresholds.VOC.normal[0].max,
          vocWarningMax: defaultRangeThresholds.VOC.warning[0].max,
          tempNormalMin: defaultRangeThresholds.Temperature.normal[0].min,
          tempNormalMax: defaultRangeThresholds.Temperature.normal[0].max,
          humNormalMin: defaultRangeThresholds.Humidity.normal[0].min,
          humNormalMax: defaultRangeThresholds.Humidity.normal[0].max,
        }); toast({ title: 'Valores recomendados aplicados' }); }}>
          Restablecer valores recomendados
        </Button>
        <Button onClick={handleSave} className="px-8">
          <Save className="h-4 w-4 mr-2" />
          Guardar Configuración
        </Button>
      </div>
    </div>
  );
};
