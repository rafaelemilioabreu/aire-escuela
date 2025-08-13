import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus, LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  trend: 'up' | 'down' | 'stable';
  status: 'good' | 'warning' | 'danger';
  lastUpdate: Date;
  className?: string;
}

export const MetricCard = ({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  status, 
  lastUpdate,
  className = ""
}: MetricCardProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'danger': return {
        bg: 'bg-red-50 border-red-200',
        text: 'text-[hsl(var(--status-danger))]',
        badge: 'destructive' as const
      };
      case 'warning': return {
        bg: 'bg-yellow-50 border-yellow-200',
        text: 'text-[hsl(var(--status-warning))]',
        badge: 'secondary' as const
      };
      default: return {
        bg: 'bg-green-50 border-green-200',
        text: 'text-[hsl(var(--status-success))]',
        badge: 'default' as const
      };
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'up': return <TrendingUp className="h-4 w-4 text-[hsl(var(--status-danger))]" />;
      case 'down': return <TrendingDown className="h-4 w-4 text-[hsl(var(--status-success))]" />;
      default: return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const statusConfig = getStatusColor(status);

  return (
    <Card className={`group hover:shadow-[var(--shadow-card)] transition-all duration-300 hover:scale-105 border-0 shadow-[var(--shadow-metric)] ${className}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
          <div className={`p-3 rounded-full transition-all duration-300 group-hover:scale-110 border ${statusConfig.bg}`}>
            <Icon className={`h-6 w-6 ${statusConfig.text}`} />
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center space-x-1">
            {getTrendIcon()}
            <span className="text-xs text-muted-foreground">
              {trend === 'up' ? 'Aumentando' : trend === 'down' ? 'Disminuyendo' : 'Estable'}
            </span>
          </div>
          <Badge variant={statusConfig.badge} className="text-xs">
            {status === 'danger' ? 'Alto' : status === 'warning' ? 'Medio' : 'Normal'}
          </Badge>
        </div>
        
        <div className="mt-2 pt-2 border-t border-border/50">
          <span className="text-xs text-muted-foreground">
            Actualizado: {lastUpdate.toLocaleTimeString()}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};