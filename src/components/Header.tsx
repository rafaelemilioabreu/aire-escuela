import { User, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';

export const Header = () => {
  const { user, logout } = useAuth();

  return (
    <header className="bg-background border-b shadow-sm px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/70 rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-lg">SM</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Sistema de Monitoreo de Calidad del Aire</h1>
            <p className="text-sm text-muted-foreground">Escuelas Públicas - Dashboard de Control</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-muted rounded-full px-3 py-2">
            <User className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm font-medium">{user?.name ?? 'Administrador'}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            aria-label="Cerrar sesión"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Cerrar sesión
          </Button>
        </div>
      </div>
    </header>
  );
};

