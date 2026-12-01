import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

import LoginForm from './components/auth/LoginForm';
import AdminLayout from './components/layout/AdminLayout';

import Dashboard from './pages/Dashboard';
import GymProviders from './pages/GymProviders';
import ProviderAnalysisPage from './pages/ProviderAnalysisPage';
import Gyms from './pages/Gyms';
import CustomerLeads from './pages/CustomerLeads';
import Customers from './pages/Customers';
import MasterData from './pages/MasterData';
import AdminUsers from './pages/AdminUsers';
import Blogs from './pages/Blogs';
import Faqs from './pages/Faqs';
import Contacts from './pages/Contacts';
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

// Redirect dedicated provider leads URL into provider details leads tab
function ProviderLeadsRedirect() {
  const { providerId } = useParams<{ providerId?: string }>();
  return <Navigate to={`/providers/${providerId}?tab=leads`} replace />;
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
      <Toaster
        position="top-right"
        containerStyle={{ zIndex: 99999 }}
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: '14px',
            fontSize: '12px',
            fontWeight: 600,
            padding: '12px 16px',
            background: '#0F172A',
            color: '#F8FAFC',
            boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
          },
          success: {
            style: {
              background: '#ECFDF5',
              color: '#065F46',
              border: '1px solid #A7F3D0',
            },
            iconTheme: {
              primary: '#00A389',
              secondary: '#FFFFFF',
            },
          },
          error: {
            style: {
              background: '#FFF1F2',
              color: '#9F1239',
              border: '1px solid #FECDD3',
            },
            iconTheme: {
              primary: '#E11D48',
              secondary: '#FFFFFF',
            },
          },
        }}
      />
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
            <Route path="/providers/:providerId/leads" element={<ProviderLeadsRedirect />} />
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

            {/* FAQ Management page */}
            <Route path="/faqs" element={<Faqs />} />

            {/* Contacts Management page */}
            <Route path="/contacts" element={<Contacts />} />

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
