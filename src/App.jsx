import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import { Loader2 } from 'lucide-react';

// Lazy Loaded Routes for 60%+ smaller initial JS bundle
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const PartnerDashboard = lazy(() => import('./pages/PartnerDashboard'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const PartnersPage = lazy(() => import('./pages/PartnersPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const BroadcastPage = lazy(() => import('./pages/BroadcastPage'));
const ManagementPage = lazy(() => import('./pages/ManagementPage'));
const BannersPage = lazy(() => import('./pages/BannersPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));

// Page Fallback Loader
const PageLoader = () => (
  <div className="h-64 w-full flex items-center justify-center">
    <Loader2 size={24} className="animate-spin text-primary" />
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route 
              path="analytics" 
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                  <AnalyticsPage />
                </ProtectedRoute>
              } 
            />
            <Route path="banners" element={<BannersPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="partners" element={<PartnersPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="broadcast" element={<BroadcastPage />} />
            <Route 
              path="management" 
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
                  <ManagementPage />
                </ProtectedRoute>
              } 
            />
          </Route>
          
          <Route
            path="/partner/dashboard"
            element={
              <ProtectedRoute allowedRoles={['DELIVERY_PARTNER']}>
                <PartnerDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
