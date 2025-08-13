import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar, FileText, TrendingDown, TrendingUp } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export const Reports = () => {
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedSchool, setSelectedSchool] = useState<string>('all');
  const [viewReport, setViewReport] = useState<Report | null>(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [generateForm, setGenerateForm] = useState({
    school: 'all',
    includeCO2: true,
    includePM25: true,
    includeVOC: true,
    includeTemperature: false,
    includeHumidity: false,
  });

  type Report = {
    id: number;
    title: string;
    school: string;
    schoolKey: string;
    status: 'completed' | 'generating' | 'error';
    date: string;
    endDate?: string;
    included: { co2?: boolean; pm25?: boolean; voc?: boolean; temperature?: boolean; humidity?: boolean };
    metrics: { avgCO2?: number; avgPM25?: number; avgVOC?: number; avgTemperature?: number; avgHumidity?: number; trend: 'up' | 'down' };
  };

  const [reports, setReports] = useState<Report[]>(() => {
    const saved = localStorage.getItem('reports');
    if (saved) return JSON.parse(saved);
    return [
      { id: 1, title: 'Reporte - Todas las Escuelas', school: 'Todas las escuelas', schoolKey: 'all', status: 'completed', date: '2024-06-20', endDate: '2024-06-24', included: { co2: true, pm25: true }, metrics: { avgCO2: 560, avgPM25: 22, trend: 'down' } },
      { id: 2, title: 'Reporte - Escuela Primaria Central', school: 'Escuela Primaria Central', schoolKey: 'school1', status: 'completed', date: '2024-06-21', endDate: '2024-06-23', included: { co2: true, pm25: true }, metrics: { avgCO2: 420, avgPM25: 18, trend: 'down' } },
      { id: 3, title: 'Reporte - Liceo Secundario Norte', school: 'Liceo Secundario Norte', schoolKey: 'school2', status: 'completed', date: '2024-06-22', endDate: '2024-06-24', included: { co2: true, pm25: true }, metrics: { avgCO2: 850, avgPM25: 28, trend: 'up' } },
      { id: 4, title: 'Reporte - Centro Educativo Sur', school: 'Centro Educativo Sur', schoolKey: 'school3', status: 'completed', date: '2024-06-01', endDate: '2024-06-30', included: { co2: true, pm25: true }, metrics: { avgCO2: 690, avgPM25: 24, trend: 'down' } },
      { id: 5, title: 'Reporte - Todas las Escuelas', school: 'Todas las escuelas', schoolKey: 'all', status: 'completed', date: '2024-04-01', endDate: '2024-06-30', included: { co2: true, pm25: true }, metrics: { avgCO2: 615, avgPM25: 23, trend: 'down' } },
      { id: 6, title: 'Reporte - Liceo Secundario Norte', school: 'Liceo Secundario Norte', schoolKey: 'school2', status: 'generating', date: '2024-06-24', endDate: '2024-06-24', included: { co2: true, pm25: true }, metrics: { avgCO2: 900, avgPM25: 32, trend: 'up' } },
    ];
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'generating': return 'bg-yellow-100 text-yellow-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return 'Completado';
      case 'generating': return 'Generando';
      case 'error': return 'Error';
      default: return 'Desconocido';
    }
  };

  const visibleReports = reports.filter(r => {
    const rDate = new Date(r.date);
    const filterStart = new Date(startDate);
    const filterEnd = new Date(endDate);
    const dateInRange = rDate >= filterStart && rDate <= filterEnd;
    return dateInRange && (selectedSchool === 'all' ? true : r.schoolKey === selectedSchool);
  });

  const totalReports = visibleReports.length;
  const completedReports = visibleReports.filter(r => r.status === 'completed').length;
  const generatingReports = visibleReports.filter(r => r.status === 'generating').length;
  const successRate = totalReports ? Math.round((completedReports / totalReports) * 100) : 0;

  const handleGenerateReport = () => {
    const id = Math.max(0, ...reports.map(r => r.id)) + 1;
    const schoolLabel = generateForm.school === 'all' ? 'Todas las escuelas' : 
                       generateForm.school === 'school1' ? 'Escuela Primaria Central' : 
                       generateForm.school === 'school2' ? 'Liceo Secundario Norte' : 
                       generateForm.school === 'school3' ? 'Centro Educativo Sur' :
                       generateForm.school === 'school4' ? 'Instituto Técnico Este' :
                       (() => {
                         const list = JSON.parse(localStorage.getItem('custom-schools') || '[]') as any[];
                         const found = (list || []).find((c) => `custom-${c.id}` === generateForm.school);
                         return found?.name || 'Escuela personalizada';
                       })();
    const rnd = (min: number, max: number) => Math.round(min + Math.random() * (max - min));
    const included = { co2: generateForm.includeCO2, pm25: generateForm.includePM25, voc: generateForm.includeVOC, temperature: generateForm.includeTemperature, humidity: generateForm.includeHumidity };
    const metrics: any = { trend: Math.random() > 0.5 ? 'up' : 'down' };
    if (included.co2) metrics.avgCO2 = rnd(380, 900);
    if (included.pm25) metrics.avgPM25 = rnd(10, 35);
    if (included.voc) metrics.avgVOC = rnd(150, 900);
    if (included.temperature) metrics.avgTemperature = rnd(18, 28);
    if (included.humidity) metrics.avgHumidity = rnd(35, 75);
    const newReport: Report = {
      id,
      title: `Reporte - ${schoolLabel}`,
      school: schoolLabel,
      schoolKey: generateForm.school as any,
      status: 'completed',
      date: new Date().toISOString().split('T')[0],
      included,
      metrics
    };
    setReports([...reports, newReport]);
    setShowGenerateDialog(false);
  };
  // Persist reports
  useEffect(() => {
    localStorage.setItem('reports', JSON.stringify(reports));
  }, [reports]);
    return (
      <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reportes</h2>
          <p className="text-gray-600">Genera y visualiza reportes de calidad del aire</p>
        </div>
        
        <Button onClick={() => setShowGenerateDialog(true)}>
          <FileText className="h-4 w-4 mr-2" />
          Generar Nuevo Reporte
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex space-x-4">
        <div className="flex space-x-2">
          <div>
            <Label htmlFor="start-date">Fecha inicio</Label>
            <Input 
              id="start-date"
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)}
              className="w-40"
            />
          </div>
          <div>
            <Label htmlFor="end-date">Fecha fin</Label>
            <Input 
              id="end-date"
              type="date" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)}
              className="w-40"
            />
          </div>
        </div>
        
        <div>
          <Label>Escuela</Label>
          <Select value={selectedSchool} onValueChange={setSelectedSchool}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Escuela" />
            </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las escuelas</SelectItem>
                <SelectItem value="school1">Escuela Primaria Central</SelectItem>
                <SelectItem value="school2">Liceo Secundario Norte</SelectItem>
                <SelectItem value="school3">Centro Educativo Sur</SelectItem>
                <SelectItem value="school4">Instituto Técnico Este</SelectItem>
                {/* Custom schools */}
                {(JSON.parse(localStorage.getItem('custom-schools') || '[]') || []).map((c: any) => (
                  <SelectItem key={`custom-${c.id}`} value={`custom-${c.id}`}>{c.name}</SelectItem>
                ))}
              </SelectContent>
          </Select>
        </div>
      </div>

      {/* Lista de reportes */}
      <div className="space-y-4">
        {visibleReports.map((report) => (
          <Card key={report.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center space-x-4">
                    <h3 className="text-lg font-semibold text-gray-900">{report.title}</h3>
                  </div>
                  
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <span>{report.school}</span>
                    <span>•</span>
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      <span>{report.date}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6 mt-3">
                    {report.metrics.avgCO2 !== undefined && (
                      <div className="text-sm">
                        <span className="text-gray-500">CO₂ promedio: </span>
                        <span className="font-medium">{report.metrics.avgCO2} ppm</span>
                      </div>
                    )}
                    {report.metrics.avgPM25 !== undefined && (
                      <div className="text-sm">
                        <span className="text-gray-500">PM2.5 promedio: </span>
                        <span className="font-medium">{report.metrics.avgPM25} µg/m³</span>
                      </div>
                    )}
                    {report.metrics.avgVOC !== undefined && (
                      <div className="text-sm">
                        <span className="text-gray-500">COV promedio: </span>
                        <span className="font-medium">{report.metrics.avgVOC} ppb</span>
                      </div>
                    )}
                    {report.metrics.avgTemperature !== undefined && (
                      <div className="text-sm">
                        <span className="text-gray-500">Temperatura promedio: </span>
                        <span className="font-medium">{report.metrics.avgTemperature} °C</span>
                      </div>
                    )}
                    {report.metrics.avgHumidity !== undefined && (
                      <div className="text-sm">
                        <span className="text-gray-500">Humedad promedio: </span>
                        <span className="font-medium">{report.metrics.avgHumidity} %</span>
                      </div>
                    )}
                    <div className="flex items-center text-sm">
                      {report.metrics.trend === 'up' ? (
                        <TrendingUp className="h-4 w-4 text-red-500 mr-1" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-green-500 mr-1" />
                      )}
                      <span className="text-gray-500">Tendencia</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  <Button variant="ghost" size="sm" onClick={() => setViewReport(report)}>
                    Ver Detalles
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => setReports(reports.filter(r => r.id !== report.id))}>
                    Eliminar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialog para generar reporte */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Generar Nuevo Reporte</DialogTitle>
            <DialogDescription>Configura los parámetros del reporte</DialogDescription>
          </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Escuela</Label>
                <Select value={generateForm.school} onValueChange={(v) => setGenerateForm({...generateForm, school: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las escuelas</SelectItem>
                    <SelectItem value="school1">Escuela Primaria Central</SelectItem>
                    <SelectItem value="school2">Liceo Secundario Norte</SelectItem>
                    <SelectItem value="school3">Centro Educativo Sur</SelectItem>
                    <SelectItem value="school4">Instituto Técnico Este</SelectItem>
                    {(JSON.parse(localStorage.getItem('custom-schools') || '[]') || []).map((c: any) => (
                      <SelectItem key={`custom-${c.id}`} value={`custom-${c.id}`}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Métricas a incluir</Label>
                <div className="space-y-2 mt-2">
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="co2" 
                      checked={generateForm.includeCO2}
                      onChange={(e) => setGenerateForm({...generateForm, includeCO2: e.target.checked})}
                    />
                    <Label htmlFor="co2">CO₂</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="pm25" 
                      checked={generateForm.includePM25}
                      onChange={(e) => setGenerateForm({...generateForm, includePM25: e.target.checked})}
                    />
                    <Label htmlFor="pm25">PM2.5</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="voc" 
                      checked={generateForm.includeVOC}
                      onChange={(e) => setGenerateForm({...generateForm, includeVOC: e.target.checked})}
                    />
                    <Label htmlFor="voc">COV</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="temp" 
                      checked={generateForm.includeTemperature}
                      onChange={(e) => setGenerateForm({...generateForm, includeTemperature: e.target.checked})}
                    />
                    <Label htmlFor="temp">Temperatura</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="humidity" 
                      checked={generateForm.includeHumidity}
                      onChange={(e) => setGenerateForm({...generateForm, includeHumidity: e.target.checked})}
                    />
                    <Label htmlFor="humidity">Humedad</Label>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleGenerateReport}>
                  Generar Reporte
                </Button>
              </div>
            </div>
        </DialogContent>
      </Dialog>

      {/* Detalle de reporte */}
      <Dialog open={!!viewReport} onOpenChange={(o) => !o && setViewReport(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{viewReport?.title}</DialogTitle>
            <DialogDescription>Detalles del reporte seleccionado</DialogDescription>
          </DialogHeader>
          {viewReport && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span className="text-gray-500">Escuela</span><span>{viewReport.school}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-500">Fecha</span><span>{viewReport.date}</span></div>
              {viewReport.metrics.avgCO2 !== undefined && (
                <div className="flex justify-between text-sm"><span className="text-gray-500">CO₂ promedio</span><span>{viewReport.metrics.avgCO2} ppm</span></div>
              )}
              {viewReport.metrics.avgPM25 !== undefined && (
                <div className="flex justify-between text-sm"><span className="text-gray-500">PM2.5 promedio</span><span>{viewReport.metrics.avgPM25} µg/m³</span></div>
              )}
              {viewReport.metrics.avgVOC !== undefined && (
                <div className="flex justify-between text-sm"><span className="text-gray-500">COV promedio</span><span>{viewReport.metrics.avgVOC} ppb</span></div>
              )}
              {viewReport.metrics.avgTemperature !== undefined && (
                <div className="flex justify-between text-sm"><span className="text-gray-500">Temperatura promedio</span><span>{viewReport.metrics.avgTemperature} °C</span></div>
              )}
              {viewReport.metrics.avgHumidity !== undefined && (
                <div className="flex justify-between text-sm"><span className="text-gray-500">Humedad promedio</span><span>{viewReport.metrics.avgHumidity} %</span></div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
};