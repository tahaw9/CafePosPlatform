/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import CustomerMenu from './pages/CustomerMenu';
import ScanQrPage from './pages/ScanQrPage';
import TableNotFoundPage from './pages/TableNotFoundPage';
import NotFoundPage from './pages/NotFoundPage';
import TableGate from './components/Customer/TableGate';

const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminPOS = lazy(() => import('./pages/AdminPOS'));
const AdminInventory = lazy(() => import('./pages/AdminInventory'));
const AdminTables = lazy(() => import('./pages/AdminTables'));
const AdminReports = lazy(() => import('./pages/AdminReports'));
const AdminProfile = lazy(() => import('./pages/AdminProfile'));
const AdminUnpaidOrders = lazy(() => import('./pages/AdminUnpaidOrders'));
const AdminLayout = lazy(() => import('./components/Admin/AdminLayout'));
const ProtectedRoute = lazy(() => import('./components/Admin/ProtectedRoute'));

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-cafe-bg text-cafe-text flex items-center justify-center p-6">
      <Loader2 size={32} className="animate-spin text-cafe-accent" aria-hidden="true" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-center" toastOptions={{
        style: {
          background: '#0f3229',
          color: '#ffffff',
          border: '1px solid #8fa8a4'
        }
      }} />
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<ScanQrPage />} />
          <Route path="/table-not-found" element={<TableNotFoundPage />} />
          <Route path="/menu" element={<Navigate to="/" replace />} />
          <Route
            path="/menu/:tableId"
            element={
              <TableGate>
                <CustomerMenu />
              </TableGate>
            }
          />
          
          {/* Admin Login */}
          <Route path="/admin/login" element={<AdminLogin />} />
          
          {/* Protected Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin', 'barista']} />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="pos" element={<AdminPOS />} />
              <Route path="unpaid-orders" element={<AdminUnpaidOrders />} />
              <Route path="profile" element={<AdminProfile />} />
              <Route path="inventory" element={<AdminInventory />} />
              
              {/* Routes explicitly for 'admin' role only */}
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="tables" element={<AdminTables />} />
                <Route path="reports" element={<AdminReports />} />
              </Route>
            </Route>
          </Route>

          {/* Catch-all 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
