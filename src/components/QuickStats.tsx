import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

interface QuickStatsProps {
  totalSchools: number;
  activeAlerts: number;
  averageAirQuality: 'good' | 'warning' | 'danger';
  lastUpdate: Date;
}

import { useNow } from '@/hooks/use-now';

export const QuickStats = ({ 
  totalSchools, 
  activeAlerts, 
  averageAirQuality, 
  lastUpdate 
}: QuickStatsProps) => {
  const getAirQualityConfig = (quality: string) => {
    switch (quality) {
      case 'danger': return {
        label: 'Mala',
        color: 'text-destructive',
        icon: AlertTriangle,
        iconColor: 'text-destructive'
      };
      case 'warning': return {
        label: 'Regular',
        color: 'text-yellow-700',
        icon: AlertTriangle,
        iconColor: 'text-yellow-600'
      };
      default: return {
        label: 'Buena',
        color: 'text-primary',
        icon: CheckCircle,
        iconColor: 'text-primary'
      };
    }
  };

  const qualityConfig = getAirQualityConfig(averageAirQuality);
  const IconComponent = qualityConfig.icon;

  const now = useNow(1000);

  return (
    <Card className="col-span-full shadow-[var(--shadow-card)] bg-card border-l-4 border-l-primary">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-2xl font-bold text-foreground">
              Resumen del Sistema
            </h3>
            <p className="text-muted-foreground mt-1">Monitoreo en tiempo real</p>
          </div>
          <Badge variant="outline" className="px-3 py-1 text-sm">
            <Clock className="w-4 h-4 mr-2" />
            {now.toLocaleTimeString()}
          </Badge>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center space-x-4 p-4 rounded-lg bg-card border border-border">
            <div className="p-3 rounded-full bg-primary/10 border border-primary/20">
              <Activity className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Escuelas Activas</p>
              <p className="text-3xl font-bold text-foreground">{totalSchools}</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 p-4 rounded-lg bg-card border border-border">
            <div className="p-3 rounded-full bg-primary/10 border border-primary/20">
              <IconComponent className={`h-6 w-6 ${qualityConfig.iconColor}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Calidad Promedio</p>
              <div className={`text-lg font-bold ${qualityConfig.color} mt-1`}>
                {qualityConfig.label}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};