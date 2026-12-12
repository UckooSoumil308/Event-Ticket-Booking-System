import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import {
  AdminRoute,
  GuestRoute,
  ProtectedRoute,
} from './components/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import {
  AdminStudioPlaceholder,
  EventsDashboardPlaceholder,
  MyBookingsPlaceholder,
} from './pages/PlaceholderPages';
import { RegisterPage } from './pages/RegisterPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<EventsDashboardPlaceholder />} />
          <Route path="/bookings" element={<MyBookingsPlaceholder />} />

          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminStudioPlaceholder />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
