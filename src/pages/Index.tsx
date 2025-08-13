
import { useState } from 'react';
import { Header } from '../components/Header';
import { Sidebar } from '../components/Sidebar';
import { Dashboard } from '../components/Dashboard';
import { SchoolsManagement } from '../components/SchoolsManagement';
import { AlertsConfig } from '../components/AlertsConfig';
import { Reports } from '../components/Reports';

const Index = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const renderContent = () => {
      switch (activeTab) {
        case 'dashboard':
          return <Dashboard onNavigate={setActiveTab} />;
        case 'schools':
          return <SchoolsManagement />;
        case 'alerts':
          return <AlertsConfig />;
        case 'reports':
          return <Reports />;
        default:
          return <Dashboard onNavigate={setActiveTab} />;
      }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab}
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
        />
        <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'} p-6`}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default Index;
