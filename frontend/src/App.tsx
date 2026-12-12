import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import {
  AdminRoute,
  GuestRoute,
  ProtectedRoute,
} from './components/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { BookEventPage } from './pages/BookEventPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { AdminStudioPlaceholder } from './pages/PlaceholderPages';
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
          <Route path="/" element={<DashboardPage />} />
          <Route path="/events/:id/book" element={<BookEventPage />} />
          <Route path="/bookings" element={<MyBookingsPage />} />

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
