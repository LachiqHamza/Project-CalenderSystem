// pages/EnqueteurLayout.tsx
import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, Link } from "react-router-dom";
import EnqueteurTopBar from "../Components/EnqueteurTopBar";
import { authService } from "../services/authService";
import EnqueteurCalendrier from "../Components/EnqueteurCalendrier";
import { NavLink } from "react-router-dom";
import QuotaTracking from "../Components/QuotaTracking";

const MySurveysPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Mes Enquêtes</h1>
      <div className="bg-white p-6 rounded-lg shadow">
        <p>Interface Enquêteur - En construction</p>
      </div>
    </div>
  );
};

const EnqueteurLayout: React.FC = () => {
  const [agentId, setAgentId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAgentId = async () => {
      let currentAgentId = authService.getAgentId();
      
      if (!currentAgentId) {
        currentAgentId = await authService.fetchAgentId();
      }
      
      setAgentId(currentAgentId);
      setLoading(false);
    };

    initializeAgentId();
  }, []);

  // SVG Icons
  const SurveyIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );

  const CalendarIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );

  const QuotaIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );

  const BadgeIcon = () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement de l'espace enquêteur...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Top Bar */}
      <EnqueteurTopBar />

      {/* Sidebar + Main Content */}
      <div className="min-h-[calc(100vh-4rem)] flex bg-gradient-to-br from-gray-50 to-blue-50/30">
        {/* Enhanced Sidebar */}
        <aside className="w-72 bg-gradient-to-b from-white to-blue-50/50 shadow-xl border-r border-blue-100/50 flex flex-col">
          {/* User Profile Section */}
          <div className="p-6 border-b border-blue-100/50 bg-white/80 backdrop-blur-sm">
            <div className="flex items-center space-x-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg border-2 border-white">
                <span className="text-white font-bold text-lg">
                  {(authService.getUsername()?.charAt(0) || "E").toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-900 text-lg truncate">
                  {authService.getUsername() || "Enquêteur"}
                </h3>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                    <BadgeIcon />
                    <span className="ml-1">{authService.getRole()}</span>
                  </span>
                  {agentId && (
                    <span className="text-xs text-gray-500 font-medium">
                      ID: {agentId}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Section */}
          <div className="flex-1 p-6">
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4 px-2">
                Navigation
              </h4>
              
              

              <NavLink
                to="/enqueteur/calendar"
                className={({ isActive }) =>
                  `flex items-center space-x-3 p-3 rounded-xl transition-all duration-200 group ${
                    isActive 
                      ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transform scale-105" 
                      : "text-gray-700 hover:bg-white hover:shadow-lg hover:shadow-gray-200/50 border border-transparent hover:border-white"
                  }`
                }
              >
                <div className={`p-2 rounded-lg transition-colors ${
                  ({ isActive }: { isActive: boolean }) => 
                    isActive ? "bg-white/20" : "bg-emerald-100 group-hover:bg-emerald-200"
                }`}>
                  <CalendarIcon />
                </div>
                <span className="font-medium">Mes rendez-vous</span>
              </NavLink>

              {/* New Quota Tracking Link */}
              <NavLink
                to="/enqueteur/quotas"
                className={({ isActive }) =>
                  `flex items-center space-x-3 p-3 rounded-xl transition-all duration-200 group ${
                    isActive 
                      ? "bg-purple-500 text-white shadow-lg shadow-purple-500/25 transform scale-105" 
                      : "text-gray-700 hover:bg-white hover:shadow-lg hover:shadow-gray-200/50 border border-transparent hover:border-white"
                  }`
                }
              >
                <div className={`p-2 rounded-lg transition-colors ${
                  ({ isActive }: { isActive: boolean }) => 
                    isActive ? "bg-white/20" : "bg-purple-100 group-hover:bg-purple-200"
                }`}>
                  <QuotaIcon />
                </div>
                <span className="font-medium">Suivi des quotas</span>
              </NavLink>
            </div>
          </div>

          {/* Footer Section */}
          <div className="p-6 border-t border-blue-100/50 bg-white/80 backdrop-blur-sm">
            <div className="text-center">
              <p className="text-xs text-gray-500 mb-2">
                Plateforme Enquêteur
              </p>
              <div className="w-12 h-1 bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full mx-auto"></div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <Routes>
              <Route 
                path="calendar" 
                element={agentId ? <EnqueteurCalendrier agentId={agentId} /> : <div>Chargement...</div>} 
              />
              {/* Fixed Quota Tracking Routes - Add both patterns like in SupervisorLayout */}
              <Route path="quotas" element={<QuotaTracking />} />
              <Route path="quotas/:surveyId" element={<QuotaTracking />} />
              <Route index element={<Navigate to="my-surveys" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </>
  );
};

export default EnqueteurLayout;