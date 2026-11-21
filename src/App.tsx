import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import LoginForm from './components/auth/LoginForm';
import AdminLayout from './components/layout/AdminLayout';

import Dashboard from './pages/Dashboard';
import GymProviders from './pages/GymProviders';
import ProviderLeadsPage from './pages/ProviderLeadsPage';
import ProviderAnalysisPage from './pages/ProviderAnalysisPage';
import Gyms from './pages/Gyms';
import CustomerLeads from './pages/CustomerLeads';
import Customers from './pages/Customers';
import MasterData from './pages/MasterData';
import AdminUsers from './pages/AdminUsers';
import Blogs from './pages/Blogs';
import Analysis from './pages/Analysis';
import CityAnalysisPage from './pages/CityAnalysisPage';
import GymAnalysisPage from './pages/GymAnalysisPage';
import GymLeadsPage from './pages/GymLeadsPage';
import CreateGym from './pages/CreateGym';

// Guard: Only Super Admin can access Admin Users management
function ProtectedAdminUsersRoute() {
  const { isSuperAdmin } = useAuth();
  if (!isSuperAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  return <AdminUsers />;
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(true);

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to sign out of the Admin Portal?')) {
      setIsLoggedIn(false);
    }
  };

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Login Route */}
          <Route
            path="/login"
            element={
              isLoggedIn ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <LoginForm onSuccess={() => setIsLoggedIn(true)} />
              )
            }
          />

          {/* Authenticated Admin Routes */}
          <Route
            element={
              isLoggedIn ? (
                <AdminLayout onLogout={handleLogout} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          >
            {/* Default redirect to Dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* 1. Dashboard page */}
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Analysis pages */}
            <Route path="/analysis" element={<Analysis />} />
            <Route path="/analysis/city/:cityId" element={<CityAnalysisPage />} />
            <Route path="/analysis/:cityId" element={<CityAnalysisPage />} />
            <Route path="/analysis/gym/:gymId" element={<GymAnalysisPage />} />

            {/* 2. Gym Providers pages (SEPARATE) */}
            <Route path="/providers" element={<GymProviders />} />
            <Route path="/providers/:providerId/analysis" element={<ProviderAnalysisPage />} />
            <Route path="/providers/:providerId/leads" element={<ProviderLeadsPage />} />
            <Route path="/providers/:providerId" element={<GymProviders />} />

            {/* 3. Gyms pages (SEPARATE) */}
            <Route path="/gyms" element={<Gyms />} />
            <Route path="/gyms/new" element={<CreateGym />} />
            <Route path="/gyms/:gymId/analysis" element={<GymAnalysisPage />} />
            <Route path="/gyms/:gymId/leads" element={<GymLeadsPage />} />
            <Route path="/gyms/:gymId/customer-leads" element={<GymLeadsPage />} />
            <Route path="/gyms/:gymId" element={<Gyms />} />

            {/* 3. Customer Leads page */}
            <Route path="/leads" element={<CustomerLeads />} />
            <Route path="/customer-leads" element={<Navigate to="/leads" replace />} />

            {/* 4. Customers pages (List & Dedicated Details) */}
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/:customerId" element={<Customers />} />

            {/* Blog Management page */}
            <Route path="/blogs" element={<Blogs />} />

            {/* 5. Master Data pages with sub-routes */}
            <Route
              path="/master-data"
              element={<Navigate to="/master-data/cities" replace />}
            />
            <Route path="/master-data/:subTab" element={<MasterData />} />

            {/* 6. Admin Users page (Only Super Admin can access) */}
            <Route path="/admins" element={<ProtectedAdminUsersRoute />} />
            <Route path="/admin-users" element={<ProtectedAdminUsersRoute />} />

            {/* Settings removed - redirect to Dashboard */}
            <Route path="/settings" element={<Navigate to="/dashboard" replace />} />
            <Route path="/settings/*" element={<Navigate to="/dashboard" replace />} />

            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
