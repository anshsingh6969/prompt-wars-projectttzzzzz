import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LabLayout } from './layouts/LabLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { ResearchLabPage } from './pages/ResearchLabPage';
import { EvidenceVaultPage } from './pages/EvidenceVaultPage';
import { KnowledgeArchivePage } from './pages/KnowledgeArchivePage';
import { ReportViewPage } from './pages/ReportViewPage';
import { AgentControlPage } from './pages/AgentControlPage';
import { SecurityCenterPage } from './pages/SecurityCenterPage';
import { LabSettingsPage } from './pages/LabSettingsPage';
import { ScienceConsolePage } from './pages/ScienceConsolePage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen lab-blueprint-bg flex items-center justify-center font-mono text-sm text-[#53D4DE]">
        INITIALIZING LABORATORY SESSION...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }
  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  if (user?.role !== 'ADMIN') {
    return <Navigate to="/app/command-center" replace />;
  }
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/auth" element={<AuthPage />} />
    <Route
      path="/app"
      element={
        <ProtectedRoute>
          <LabLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<Navigate to="command-center" replace />} />
      <Route path="command-center" element={<CommandCenterPage />} />
      <Route path="research-lab" element={<ResearchLabPage />} />
      <Route path="evidence-vault" element={<EvidenceVaultPage />} />
      <Route path="knowledge-archive" element={<KnowledgeArchivePage />} />
      <Route path="reports/:id" element={<ReportViewPage />} />
      <Route path="agent-control" element={<AgentControlPage />} />
      <Route path="security-center" element={<SecurityCenterPage />} />
      <Route path="settings" element={<LabSettingsPage />} />
      <Route
        path="science-console"
        element={
          <AdminRoute>
            <ScienceConsolePage />
          </AdminRoute>
        }
      />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export const App: React.FC = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
