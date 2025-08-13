
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Wifi, AlertTriangle } from 'lucide-react';

interface SchoolCardProps {
  name: string;
  status: 'good' | 'warning' | 'danger';
  co2: number;
  pm25: number;
  sensors: number;
  alerts: number;
}

export const SchoolCard = ({ name, status, co2, pm25, sensors, alerts }: SchoolCardProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'bg-green-100 text-green-800 border-green-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'danger': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'good': return 'Buena';
      case 'warning': return 'Regular';
      case 'danger': return 'Mala';
      default: return 'Desconocido';
    }
  };

  return (
    <Card className={`hover:shadow-lg transition-shadow ${status === 'danger' ? 'border-red-200' : status === 'warning' ? 'border-yellow-200' : 'border-green-200'}`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-semibold text-gray-900">{name}</h3>
            <div className="flex items-center text-sm text-gray-500 mt-1">
              <MapPin className="h-4 w-4 mr-1" />
              <span>Zona Centro</span>
            </div>
          </div>
          <Badge className={getStatusColor(status)} variant="outline">
            {getStatusLabel(status)}
          </Badge>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">CO₂:</span>
            <span className={`font-medium ${co2 > 1000 ? 'text-red-600' : co2 > 800 ? 'text-yellow-600' : 'text-green-600'}`}>
              {co2} ppm
            </span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">PM2.5:</span>
            <span className={`font-medium ${pm25 > 35 ? 'text-red-600' : pm25 > 25 ? 'text-yellow-600' : 'text-green-600'}`}>
              {pm25} µg/m³
            </span>
          </div>

          <div className="flex justify-between items-center pt-2 border-t border-gray-100">
            <div className="flex items-center text-sm text-gray-500">
              <Wifi className="h-4 w-4 mr-1" />
              <span>{sensors} sensores</span>
            </div>
            <div className={`flex items-center text-sm ${status === 'danger' ? 'text-red-600' : status === 'warning' ? 'text-yellow-600' : 'text-green-600'}`}>
              <AlertTriangle className="h-4 w-4 mr-1" />
              <span>{status === 'good' ? 'normal' : status}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
