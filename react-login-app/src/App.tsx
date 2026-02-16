import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import SupervisorLayout from './pages/SupervisorLayout';
import EnqueteurLayout from './pages/EnqueteurLayout';

import ProtectedRoute from './config/ProtectedRoute';
import UnauthorizedPage from './pages/UnauthorizedPage';

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Supervisor dashboard */}
        <Route
          path="/supervisor/*"
          element={
            <ProtectedRoute requiredRole="SUPERVISEUR">
              <SupervisorLayout />
            </ProtectedRoute>
          }
        />

        {/* Enqueteur dashboard */}
        <Route
          path="/enqueteur/*"
          element={
            <ProtectedRoute requiredRole="ENQUETEUR">
              <EnqueteurLayout />
            </ProtectedRoute>
          }
        />        
        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
