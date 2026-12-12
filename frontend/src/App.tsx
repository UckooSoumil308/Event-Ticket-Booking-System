import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import {
  AdminRoute,
  GuestRoute,
  ProtectedRoute,
} from './components/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { RegionProvider } from './context/RegionContext';
import { AdminStudioPage } from './pages/AdminStudioPage';
import { BookEventPage } from './pages/BookEventPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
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
            <Route path="/admin" element={<AdminStudioPage />} />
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
      <RegionProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </RegionProvider>
    </BrowserRouter>
  );
}
