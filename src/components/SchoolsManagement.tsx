
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, MapPin, Wifi, Users, Settings } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export const SchoolsManagement = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newStudents, setNewStudents] = useState<number | ''>('');
  const [newSensors, setNewSensors] = useState<number | ''>('');

  const [configOpen, setConfigOpen] = useState(false);
  const [editing, setEditing] = useState<null | { id: number; name: string; status: 'active' | 'maintenance' | 'inactive'; sensors: number }>(null);

  const [schools, setSchools] = useState(() => {
    const base = [
      {
        id: 1,
        name: 'Escuela Primaria Central',
        address: 'Av. Principal 123, Centro',
        students: 450,
        sensors: 8,
        status: 'active',
        lastUpdate: '2 min ago',
        airQuality: 'good'
      },
      {
        id: 2,
        name: 'Liceo Secundario Norte',
        address: 'Calle Norte 456, Zona Norte',
        students: 620,
        sensors: 12,
        status: 'active',
        lastUpdate: '1 min ago',
        airQuality: 'warning'
      },
      {
        id: 3,
        name: 'Centro Educativo Sur',
        address: 'Av. Sur 789, Zona Sur',
        students: 380,
        sensors: 10,
        status: 'maintenance',
        lastUpdate: '15 min ago',
        airQuality: 'danger'
      },
      {
        id: 4,
        name: 'Instituto Técnico Este',
        address: 'Av. Este 321, Zona Este',
        students: 420,
        sensors: 9,
        status: 'active',
        lastUpdate: '3 min ago',
        airQuality: 'good'
      }
    ];

    const custom = JSON.parse(localStorage.getItem('custom-schools') || '[]');
    const mapped = (Array.isArray(custom) ? custom : []).map((c: any) => ({
      id: c.id,
      name: c.name,
      address: c.address || 'Dirección no especificada',
      students: c.students ?? 300,
      sensors: c.sensors ?? 6,
      status: 'active',
      lastUpdate: 'justo ahora',
      airQuality: 'good'
    }));

    return [...base, ...mapped];
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'maintenance': return 'bg-yellow-100 text-yellow-800';
      case 'inactive': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAirQualityColor = (quality: string) => {
    switch (quality) {
      case 'good': return 'bg-green-100 text-green-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'danger': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };
  const filteredSchools = schools.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' ? true : s.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const deriveAirQuality = (school: any): 'good' | 'warning' | 'danger' => {
    try {
      const raw = localStorage.getItem('schools-latest');
      const snap = raw ? JSON.parse(raw) : {};
      const nameToId: Record<string, string> = {
        'Escuela Primaria Central': 'school1',
        'Liceo Secundario Norte': 'school2',
        'Centro Educativo Sur': 'school3',
        'Instituto Técnico Este': 'school4',
      };
      const key = nameToId[school.name] || `custom-${school.id}`;
      const latest = (snap as any)[key] || {};
      const co2 = typeof latest.co2 === 'number' ? latest.co2 : 600;
      const pm25 = typeof latest.pm25 === 'number' ? latest.pm25 : 20;
      const { classify } = require('@/store/thresholds');
      const s1 = classify('CO2', Math.round(co2));
      const s2 = classify('PM25', Math.round(pm25));
      if (s1 === 'danger' || s2 === 'danger') return 'danger';
      if (s1 === 'warning' || s2 === 'warning') return 'warning';
      return 'good';
    } catch {
      return 'good';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestión de Escuelas</h2>
          <p className="text-gray-600">Administra las escuelas y sus sistemas de monitoreo</p>
        </div>
        
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Agregar Escuela
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Agregar Nueva Escuela</DialogTitle>
              <DialogDescription>Complete los campos para registrar una nueva escuela.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label htmlFor="name">Nombre de la Escuela</Label>
                <Input id="name" placeholder="Ej: Escuela Primaria..." value={newName} onChange={(e) => setNewName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="address">Dirección</Label>
                <Textarea id="address" placeholder="Dirección completa..." value={newAddress} onChange={(e) => setNewAddress(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="students">Número de Estudiantes</Label>
                  <Input id="students" type="number" placeholder="450" value={newStudents} onChange={(e) => setNewStudents(e.target.value ? parseInt(e.target.value) : '')} />
                </div>
                <div>
                  <Label htmlFor="sensors">Cantidad de Sensores</Label>
                  <Input id="sensors" type="number" placeholder="8" value={newSensors} onChange={(e) => setNewSensors(e.target.value ? parseInt(e.target.value) : '')} />
                </div>
              </div>
              <div className="flex space-x-2">
                <Button className="flex-1" onClick={() => {
                  if (!newName || !newAddress || newStudents === '' || newSensors === '') {
                    toast({ title: 'Campos incompletos', description: 'Complete todos los campos.' });
                    return;
                  }
                  const id = Math.max(0, ...schools.map(s => s.id)) + 1;
                  const createdAt = new Date().toISOString();
                  // Persist also to localStorage for global visibility
                  const existing = JSON.parse(localStorage.getItem('custom-schools') || '[]');
                  const key = `custom-${id}`;
                  const baseline = {
                    co2: Math.round(500 + Math.random() * 500),
                    pm25: Math.round(10 + Math.random() * 20),
                    voc: +(0.8 + Math.random() * 0.8).toFixed(2),
                    temperature: +(23 + Math.random() * 3).toFixed(1),
                    humidity: Math.round(45 + Math.random() * 15),
                  };
                  const entry = { id, key, name: newName, address: newAddress, students: Number(newStudents), sensors: Number(newSensors), createdAt, baseline };
                  localStorage.setItem('custom-schools', JSON.stringify([...(Array.isArray(existing) ? existing : []), entry]));

                  setSchools([...schools, { id, name: newName, address: newAddress, students: Number(newStudents), sensors: Number(newSensors), status: 'active', lastUpdate: 'justo ahora', airQuality: 'good' }]);
                  setAddOpen(false);
                  setNewName('');
                  setNewAddress('');
                  setNewStudents('');
                  setNewSensors('');
                  toast({ title: 'Escuela agregada', description: `${newName} fue registrada.` });
                }}>Agregar</Button>
                <Button variant="outline" className="flex-1" onClick={() => setAddOpen(false)}>Cancelar</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <div className="flex space-x-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Buscar escuelas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filtrar por estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las escuelas</SelectItem>
            <SelectItem value="active">Activas</SelectItem>
            <SelectItem value="maintenance">En mantenimiento</SelectItem>
            <SelectItem value="inactive">Inactivas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Lista de escuelas */}
      <div className="grid grid-cols-1 gap-4">
        {filteredSchools.map((school) => (
          <Card key={school.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold">{school.name.substring(0, 2).toUpperCase()}</span>
                  </div>
                  
                  <div className="space-y-2">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{school.name}</h3>
                      <div className="flex items-center text-sm text-gray-500">
                        <MapPin className="h-4 w-4 mr-1" />
                        <span>{school.address}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1 text-gray-400" />
                        <span className="text-gray-600">{school.students} estudiantes</span>
                      </div>
                      <div className="flex items-center">
                        <Wifi className="h-4 w-4 mr-1 text-gray-400" />
                        <span className="text-gray-600">{school.sensors} sensores</span>
                      </div>
                      <span className="text-gray-400">•</span>
                      <span className="text-gray-500">Actualizado {school.lastUpdate}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="text-right space-y-2">
                    <Badge className={getStatusColor(school.status)} variant="outline">
                      {school.status === 'active' ? 'Activa' : 
                       school.status === 'maintenance' ? 'Mantenimiento' : 'Inactiva'}
                    </Badge>
                    <div>
                      <Badge className={getAirQualityColor(deriveAirQuality(school))} variant="outline">
                        Aire: {deriveAirQuality(school) === 'good' ? 'Bueno' : 
                               deriveAirQuality(school) === 'warning' ? 'Regular' : 'Malo'}
                      </Badge>
                    </div>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditing({ id: school.id, name: school.name, status: school.status as any, sensors: school.sensors });
                      setConfigOpen(true);
                    }}
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    Configurar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Configurar Escuela */}
      <Dialog open={configOpen} onOpenChange={setConfigOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configurar {editing?.name}</DialogTitle>
            <DialogDescription>Actualiza el estado y sensores.</DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Estado</Label>
                  <Select value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: v as any })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Activa</SelectItem>
                      <SelectItem value="maintenance">Mantenimiento</SelectItem>
                      <SelectItem value="inactive">Inactiva</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Sensores</Label>
                <Input
                  type="number"
                  value={editing.sensors}
                  onChange={(e) => setEditing({ ...editing, sensors: parseInt(e.target.value || '0') })}
                />
              </div>
              <div className="flex justify-between">
                <Button
                  variant="destructive"
                  onClick={() => {
                    setSchools(schools.filter(s => s.id !== editing.id));
                    // Quitar de localStorage si es una escuela personalizada
                    const existing = JSON.parse(localStorage.getItem('custom-schools') || '[]');
                    if (Array.isArray(existing)) {
                      const updated = existing.filter((c: any) => c.id !== editing.id);
                      localStorage.setItem('custom-schools', JSON.stringify(updated));
                    }
                    setConfigOpen(false);
                    toast({ title: 'Escuela eliminada' });
                  }}
                >
                  Eliminar Escuela
                </Button>
                <div className="space-x-2">
                  <Button variant="outline" onClick={() => setConfigOpen(false)}>Cancelar</Button>
                  <Button
                    onClick={() => {
                      setSchools(schools.map(s => s.id === editing.id ? { ...s, status: editing.status, sensors: editing.sensors } : s));
                      setConfigOpen(false);
                      toast({ title: 'Escuela actualizada', description: `${editing.name} fue configurada.` });
                    }}
                  >
                    Guardar
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{filteredSchools.length}</p>
              <p className="text-sm text-gray-600">Total Escuelas</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                {filteredSchools.reduce((acc, school) => acc + school.sensors, 0)}
              </p>
              <p className="text-sm text-gray-600">Sensores Activos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">
                {filteredSchools.reduce((acc, school) => acc + school.students, 0)}
              </p>
              <p className="text-sm text-gray-600">Estudiantes Protegidos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">99.2%</p>
              <p className="text-sm text-gray-600">Tiempo Operativo</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
