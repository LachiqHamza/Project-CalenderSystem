// pages/SupervisorLayout.tsx
import React from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import SupervisorTopBar from '../Components/SupervisorTopBar';
import QuotaTracking from '../Components/QuotaTracking';
import AppointmentCalendar from '../Components/AppointmentCalendar';
import { authService } from '../services/authService';
import { 
  BarChart3, 
  Calendar, 
  Home,
  ChevronRight,
  Settings,
  Users,
  Target
} from 'lucide-react';

const SupervisorLayout: React.FC = () => {
  const location = useLocation();
  
  // Navigation items with icons
  const navigationItems = [
    {
      path: '/supervisor/appointments',
      label: 'Gestion des rendez-vous',
      icon: <Calendar className="w-5 h-5" />,
      description: 'Calendrier et planning'
    },
    {
      path: '/supervisor/quotas',
      label: 'Suivi des quotas',
      icon: <BarChart3 className="w-5 h-5" />,
      description: 'Suivi des quotas'
    }
  ];

  const isActivePath = (path: string) => {
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Enhanced Top Bar */}
      <SupervisorTopBar />

      {/* Sidebar + Main Content */}
      <div className="min-h-[calc(100vh-4rem)] flex bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        {/* Enhanced Sidebar */}
        <aside className="w-72 bg-white/80 backdrop-blur-sm shadow-xl border-r border-white/20 flex flex-col justify-between">
          <div>
            {/* Enhanced User Info */}
            <div className="p-6 border-b border-gray-100/50 bg-gradient-to-r from-white to-blue-50/30">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <span className="text-white font-bold text-lg">
                    {authService.getUsername()?.charAt(0).toUpperCase() || 'S'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-800 truncate text-lg">
                    {authService.getUsername() || 'Superviseur'}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold rounded-full">
                      <Target className="w-3 h-3" />
                      SUPERVISEUR
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-sm text-gray-600 bg-white/50 rounded-lg px-3 py-2 border border-gray-100">
                {authService.getRole() || 'Superviseur Principal'}
              </p>
            </div>

            {/* Enhanced Navigation */}
            <nav className="p-4">
              <div className="mb-4 px-2">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Navigation
                </h3>
              </div>
              <ul className="space-y-2">
                {navigationItems.map((item) => {
                  const isActive = isActivePath(item.path);
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className={`
                          flex items-center p-3 rounded-xl transition-all duration-200 group relative
                          ${isActive 
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25' 
                            : 'text-gray-700 hover:bg-white hover:shadow-lg hover:border hover:border-white/50'
                          }
                        `}
                      >
                        <div className={`
                          p-2 rounded-lg transition-all duration-200
                          ${isActive 
                            ? 'bg-white/20' 
                            : 'bg-gray-100 group-hover:bg-blue-100 group-hover:text-blue-600'
                          }
                        `}>
                          {item.icon}
                        </div>
                        <div className="ml-3 flex-1 min-w-0">
                          <p className={`font-semibold text-sm transition-colors ${
                            isActive ? 'text-white' : 'text-gray-800 group-hover:text-blue-600'
                          }`}>
                            {item.label}
                          </p>
                          <p className={`text-xs transition-colors ${
                            isActive ? 'text-blue-100' : 'text-gray-500 group-hover:text-blue-400'
                          }`}>
                            {item.description}
                          </p>
                        </div>
                        {isActive && (
                          <ChevronRight className="w-4 h-4 text-white/80 ml-2" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="p-4 border-t border-gray-100/50">
            <div className="bg-gradient-to-r from-gray-50 to-blue-50/30 rounded-xl p-3 border border-gray-100">
              <div className="flex items-center justify-between text-xs text-gray-600">
                <span>Statut</span>
                <span className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                  En ligne
                </span>
              </div>
            </div>
          </div>
        </aside>

        
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-9xl mx-auto">
            <Routes>
              <Route path="appointments" element={<AppointmentCalendar />} />
              {/* Add both routes for quotas - with and without surveyId */}
              <Route path="quotas" element={<QuotaTracking />} />
              <Route path="quotas/:surveyId" element={<QuotaTracking />} />
              {/* Redirect to appointments as default */}
              <Route path="/" element={<Navigate to="/supervisor/appointments" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </>
  );
};

export default SupervisorLayout;