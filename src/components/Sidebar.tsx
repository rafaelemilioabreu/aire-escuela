
import { useState } from 'react';
import { 
  BarChart3, 
  School, 
  AlertTriangle, 
  FileText, 
  ChevronLeft, 
  ChevronRight,
  Home
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar = ({ activeTab, setActiveTab, isOpen, setIsOpen }: SidebarProps) => {
  const menuItems = [
    { id: 'dashboard', label: 'Monitoreo', icon: Home },
    { id: 'schools', label: 'Gestión de Escuelas', icon: School },
    { id: 'alerts', label: 'Configurar Alertas', icon: AlertTriangle },
    { id: 'reports', label: 'Reportes', icon: FileText },
  ];

  return (
    <div className={cn(
      "fixed left-0 top-16 h-[calc(100vh-4rem)] bg-background border-r border-border transition-all duration-300 z-10 overflow-y-auto",
      isOpen ? "w-64" : "w-16"
    )}>
      <div className="p-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="mb-4 w-full justify-center"
        >
          {isOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </Button>
        
        <nav className="space-y-2">
          {menuItems.map((item) => (
            <Button
              key={item.id}
              variant={activeTab === item.id ? 'default' : 'ghost'}
              className={cn(
                "w-full justify-start",
                !isOpen && "justify-center px-2"
              )}
              onClick={() => setActiveTab(item.id)}
            >
              <item.icon className="h-5 w-5" />
              {isOpen && <span className="ml-3">{item.label}</span>}
            </Button>
          ))}
        </nav>
      </div>
    </div>
  );
};
